import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AddProjectDialog } from "./add-project";
import { OrganizationInput } from "./organization-input";
import { createInvestigation, searchOrganizations } from "@/lib/api-keycloak";

vi.mock("@/lib/api-keycloak", () => ({
	searchOrganizations: vi.fn(),
	createInvestigation: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const uit = {
	rorId: "https://ror.org/00wge5k78",
	name: "UiT The Arctic University of Norway",
	acronyms: ["UiT"],
	city: "Tromsø",
	country: "Norway",
};

const onChange = vi.fn();

function Form({ initialName = "", initialRorId = null as string | null }) {
	const [name, setName] = useState(initialName);
	const [rorId, setRorId] = useState(initialRorId);

	return (
		<OrganizationInput
			id="organization"
			placeholder="Organization"
			name={name}
			rorId={rorId}
			onChange={(nextName, nextRorId) => {
				onChange(nextName, nextRorId);
				setName(nextName);
				setRorId(nextRorId);
			}}
		/>
	);
}

function renderForm(props?: Parameters<typeof Form>[0]) {
	const client = new QueryClient();
	render(
		<QueryClientProvider client={client}>
			<Form {...props} />
		</QueryClientProvider>
	);
	return screen.getByPlaceholderText<HTMLInputElement>("Organization");
}

// The popup only opens for real typing, which carries an inputType (autofill does not).
function type(input: HTMLInputElement, value: string) {
	fireEvent.input(input, { target: { value }, inputType: "insertText" });
}

beforeEach(() => {
	vi.resetAllMocks();
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		}
	);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

it("fills in name and ROR ID when a suggestion is picked", async () => {
	vi.mocked(searchOrganizations).mockResolvedValue([uit]);
	const input = renderForm();

	type(input, "univ trom");
	expect(onChange).toHaveBeenLastCalledWith("univ trom", null);

	fireEvent.click(await screen.findByText(/UiT The Arctic University/));

	expect(searchOrganizations).toHaveBeenCalledWith("univ trom");
	expect(onChange).toHaveBeenLastCalledWith(uit.name, uit.rorId);
	expect(input.value).toBe(uit.name);
	expect(screen.getByRole("link", { name: uit.rorId })).toBeTruthy();
});

it("picks a suggestion with the keyboard", async () => {
	vi.mocked(searchOrganizations).mockResolvedValue([uit]);
	const input = renderForm();

	type(input, "uit");
	await screen.findByText(/UiT The Arctic University/);
	fireEvent.keyDown(input, { key: "ArrowDown" });
	fireEvent.keyDown(input, { key: "Enter" });

	expect(onChange).toHaveBeenLastCalledWith(uit.name, uit.rorId);
	expect(input.value).toBe(uit.name);
});

it("drops the ROR ID as soon as the name is edited", () => {
	const input = renderForm({ initialName: uit.name, initialRorId: uit.rorId });
	expect(screen.getByRole("link", { name: uit.rorId })).toBeTruthy();

	type(input, "My lab at UiT");

	expect(onChange).toHaveBeenLastCalledWith("My lab at UiT", null);
	expect(screen.queryByRole("link")).toBeNull();
});

it("does not look up a name that is already there", async () => {
	renderForm({ initialName: uit.name, initialRorId: uit.rorId });

	await new Promise((resolve) => setTimeout(resolve, 400));

	expect(searchOrganizations).not.toHaveBeenCalled();
});

it("keeps free text when ROR has no match", async () => {
	vi.mocked(searchOrganizations).mockResolvedValue([]);
	const input = renderForm();

	type(input, "Our small lab");

	expect(await screen.findByText(/No match in ROR/)).toBeTruthy();
	expect(input.value).toBe("Our small lab");
	expect(onChange).toHaveBeenLastCalledWith("Our small lab", null);
});

it("stays a plain text field when the search fails", async () => {
	vi.mocked(searchOrganizations).mockRejectedValue(new Error("502"));
	const input = renderForm();

	type(input, "Our small lab");

	await waitFor(() => expect(searchOrganizations).toHaveBeenCalled());
	expect(input.value).toBe("Our small lab");
	expect(screen.queryByText(/ROR/)).toBeNull();
});

it("creates a project with the picked organization and keeps the dialog open while picking", async () => {
	vi.mocked(searchOrganizations).mockResolvedValue([uit]);
	vi.mocked(createInvestigation).mockResolvedValue({
		id: "1",
		name: "Project",
	});
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AddProjectDialog />
		</QueryClientProvider>
	);

	fireEvent.click(screen.getByRole("button", { name: "Create Project" }));
	fireEvent.change(screen.getByPlaceholderText("Project Title"), {
		target: { value: "Project" },
	});
	type(
		screen.getByPlaceholderText<HTMLInputElement>(
			"Organization responsible for the data"
		),
		"univ trom"
	);

	const suggestion = await screen.findByText(/UiT The Arctic University/);
	fireEvent.pointerDown(suggestion);
	fireEvent.click(suggestion);

	expect(screen.getByRole("dialog")).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: "Create Project" }));

	await waitFor(() => expect(createInvestigation).toHaveBeenCalled());
	expect(vi.mocked(createInvestigation).mock.calls[0][0]).toMatchObject({
		name: "Project",
		dataOwningOrganization: uit.name,
		dataOwningOrganizationRorId: uit.rorId,
	});
});
