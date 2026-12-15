import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getEnaChecklists, getEnaReadiness } from "@/lib/api-keycloak";
import type { EnaReadinessReport } from "@/lib/types";
import { EnaReadiness } from "./ena-readiness";

vi.mock("@/lib/api-keycloak", () => ({
	getEnaChecklists: vi.fn(),
	getEnaReadiness: vi.fn(),
}));

const report: EnaReadinessReport = {
	checklistId: "ERC000011",
	checklistName: "ENA default",
	sampleCount: 79,
	readySampleCount: 0,
	score: 34,
	coverage: [{ requirement: "MANDATORY", filled: 1, total: 2 }],
	actions: [
		{
			field: "isolate",
			requirement: "MANDATORY",
			problem: "MISSING",
			blocking: true,
			property: "isolate",
			hint: "Fill in isolate.",
			description: null,
			sampleCount: 79,
			exampleSamples: ["a", "b", "c"],
		},
	],
	samples: [
		{
			id: "1",
			name: "a",
			score: 34,
			ready: false,
			blockingFields: ["isolate"],
		},
	],
	warnings: [],
};

beforeEach(() => {
	vi.mocked(getEnaChecklists).mockResolvedValue([
		{ id: "ERC000011", name: "ENA default" },
	]);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<EnaReadiness projectId="1" />
		</QueryClientProvider>
	);
});
afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

function check() {
	fireEvent.click(screen.getByRole("button", { name: "Check readiness" }));
}

it("checks only on request and shows what to fix", async () => {
	vi.mocked(getEnaReadiness).mockResolvedValue(report);
	expect(getEnaReadiness).not.toHaveBeenCalled();

	check();
	expect(await screen.findByText("0 of 79")).toBeTruthy();
	expect(screen.getByText("34 / 100")).toBeTruthy();
	expect(screen.getByText("Fill in isolate.")).toBeTruthy();
	expect(screen.getByText("Samples: a, b, c and 76 more")).toBeTruthy();

	check();
	await waitFor(() => expect(getEnaReadiness).toHaveBeenCalledTimes(2));
});

it("says so when nothing is left to do or to check", async () => {
	vi.mocked(getEnaReadiness).mockResolvedValue({
		...report,
		readySampleCount: 79,
		actions: [],
	});
	check();
	expect(await screen.findByText(/All samples pass/)).toBeTruthy();

	vi.mocked(getEnaReadiness).mockResolvedValue({ ...report, sampleCount: 0 });
	await waitFor(() =>
		expect(
			screen.getByRole<HTMLButtonElement>("button", { name: "Check readiness" })
				.disabled
		).toBe(false)
	);
	check();
	expect(await screen.findByText(/no samples to check/)).toBeTruthy();
});
