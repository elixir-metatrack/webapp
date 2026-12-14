import { useEffect, useState } from "react";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { searchOrganizations } from "@/lib/api-keycloak";
import type { OrganizationSuggestion } from "@/lib/types";

type OrganizationInputProps = {
	id: string;
	name: string;
	rorId: string | null;
	onChange: (name: string, rorId: string | null) => void;
	placeholder?: string;
};

/**
 * Free text input for an organization name that suggests organizations from ROR while typing.
 * Picking a suggestion sets the name and its ROR ID; typing anything else keeps the text and drops the ID.
 */
export function OrganizationInput({
	id,
	name,
	rorId,
	onChange,
	placeholder,
}: OrganizationInputProps) {
	// Only what the user types is looked up, not a name loaded from the project or taken from a suggestion.
	const [searchTerm, setSearchTerm] = useState("");
	const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

	useEffect(() => {
		const timeout = setTimeout(() => {
			setDebouncedSearchTerm(searchTerm.trim());
		}, 300);

		return () => clearTimeout(timeout);
	}, [searchTerm]);

	const canSearch = debouncedSearchTerm.length >= 2;

	const {
		data = [],
		isFetching,
		isError,
	} = useQuery({
		queryKey: ["organization-search", debouncedSearchTerm],
		queryFn: () => searchOrganizations(debouncedSearchTerm),
		enabled: canSearch,
		placeholderData: keepPreviousData,
		staleTime: 5 * 60 * 1000,
		retry: false,
	});

	const suggestions = canSearch && !isError ? data : [];
	const isWaiting = isFetching || searchTerm.trim() !== debouncedSearchTerm;

	let status: string | null = null;
	if (canSearch && !isError && suggestions.length === 0) {
		status = isWaiting
			? "Searching ROR..."
			: "No match in ROR. The name is saved as you typed it.";
	}

	return (
		<div className="space-y-1">
			<Autocomplete.Root<OrganizationSuggestion>
				items={suggestions}
				value={name}
				onValueChange={(value, details) => {
					// A picked suggestion is handled by its onClick, which also knows the ROR ID.
					if (details.reason === "item-press") return;

					setSearchTerm(value);
					onChange(value, null);
				}}
				itemToStringValue={(organization) => organization.name}
				filter={null}
			>
				<Autocomplete.Input
					id={id}
					placeholder={placeholder}
					required
					autoComplete="off"
					render={<Input />}
				/>

				<Autocomplete.Portal hidden={suggestions.length === 0 && !status}>
					<Autocomplete.Positioner
						sideOffset={6}
						align="start"
						className="isolate z-50"
					>
						<Autocomplete.Popup
							onWheel={(e) => e.stopPropagation()}
							className="bg-popover text-popover-foreground ring-foreground/10 pointer-events-auto w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-md shadow-md ring-1"
						>
							<Autocomplete.Status>
								{status && (
									<div className="text-muted-foreground px-3 py-2 text-sm">
										{status}
									</div>
								)}
							</Autocomplete.Status>

							<Autocomplete.List className="max-h-72 scroll-py-1 overflow-y-auto p-1 data-empty:p-0">
								{(organization: OrganizationSuggestion) => (
									<Autocomplete.Item
										key={organization.rorId}
										value={organization}
										onClick={() => {
											setSearchTerm("");
											onChange(organization.name, organization.rorId);
										}}
										className="data-highlighted:bg-accent data-highlighted:text-accent-foreground flex w-full cursor-default flex-col rounded-sm px-2 py-1.5 text-sm outline-hidden select-none"
									>
										<span>
											{organization.name}
											{organization.acronyms.length > 0 &&
												` (${organization.acronyms.join(", ")})`}
										</span>
										<span className="text-muted-foreground text-xs">
											{[organization.city, organization.country]
												.filter(Boolean)
												.join(", ")}
										</span>
									</Autocomplete.Item>
								)}
							</Autocomplete.List>
						</Autocomplete.Popup>
					</Autocomplete.Positioner>
				</Autocomplete.Portal>
			</Autocomplete.Root>

			{rorId && (
				<p className="text-muted-foreground text-xs">
					Linked to ROR:{" "}
					<a
						href={rorId}
						target="_blank"
						rel="noreferrer"
						className="underline underline-offset-2"
					>
						{rorId}
					</a>
				</p>
			)}
		</div>
	);
}
