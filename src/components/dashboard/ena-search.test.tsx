import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, getEnaSample, searchEnaSamples } from "@/lib/api-keycloak";
import { EnaSearch } from "./ena-search";

vi.mock("@/lib/api-keycloak", () => ({
	ApiError: class extends Error {
		constructor(
			message: string,
			readonly status: number
		) {
			super(message);
		}
	},
	searchEnaSamples: vi.fn(),
	getEnaSample: vi.fn(),
}));

const sample = {
	accession: "SAMEA120648595",
	secondaryAccession: "ERS28170707",
	title: "NorPa_0003",
	taxId: 287,
	scientificName: "Pseudomonas aeruginosa",
	country: "Norway",
	collectionYear: 2021,
	host: null,
	strain: null,
	centerName: "K-res",
};

beforeEach(() => {
	vi.mocked(searchEnaSamples).mockImplementation(async (_, page) => ({
		items: [sample],
		page,
		size: 25,
		totalElements: 30,
		totalPages: 2,
	}));
	render(
		<QueryClientProvider client={new QueryClient()}>
			<EnaSearch />
		</QueryClientProvider>
	);
});
afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

function search(text: string) {
	fireEvent.change(screen.getByLabelText("Search text"), {
		target: { value: text },
	});
	fireEvent.click(screen.getByRole("button", { name: "Search" }));
}

it("only searches on submit and starts over at the first page", async () => {
	const button = screen.getByRole<HTMLButtonElement>("button", {
		name: "Search",
	});
	expect(button.disabled).toBe(true);
	expect(searchEnaSamples).not.toHaveBeenCalled();

	search("norpa");
	await screen.findByText("30 samples found");
	fireEvent.click(screen.getByRole("button", { name: "Next" }));
	await screen.findByText(/Page 2 of 2/);

	search("blood");
	await waitFor(() =>
		expect(searchEnaSamples).toHaveBeenLastCalledWith(
			expect.objectContaining({ q: "blood" }),
			0
		)
	);
});

it("opens all submitted attributes of a sample", async () => {
	vi.mocked(getEnaSample).mockResolvedValue({
		...sample,
		checklist: "ERC000011",
		brokerName: "ELIXIR-Norway",
		attributes: { isolation_source: "Blood" },
	});
	search("norpa");
	fireEvent.click(
		await screen.findByRole("button", { name: "SAMEA120648595" })
	);

	expect(await screen.findByText("ELIXIR-Norway")).toBeTruthy();
	expect(screen.getByText("isolation_source")).toBeTruthy();
	expect(getEnaSample).toHaveBeenCalledWith("SAMEA120648595");
});

it("explains an ENA outage", async () => {
	vi.mocked(searchEnaSamples).mockRejectedValue(new ApiError("x", 502));
	search("norpa");
	expect(await screen.findByText(/ENA cannot be reached/)).toBeTruthy();
});
