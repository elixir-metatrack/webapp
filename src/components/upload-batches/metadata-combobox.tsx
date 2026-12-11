"use client";

import {
	Combobox,
	ComboboxInput,
	ComboboxContent,
	ComboboxList,
	ComboboxItem,
	ComboboxEmpty,
} from "#/components/ui/combobox";

export interface MetadataOption {
	label: string;
	value: string;
}

interface MetadataComboboxProps {
	value: string;
	options: MetadataOption[];
	placeholder?: string;
	disabled?: boolean;
	onChange: (value: string) => void;
}

export function MetadataCombobox({
	value,
	options,
	placeholder = "Select an option",
	disabled = false,
	onChange,
}: MetadataComboboxProps) {
	const selected = options.find((option) => option.value === value) ?? null;

	return (
		<Combobox
			items={options}
			value={selected}
			onValueChange={(option: MetadataOption | null) => {
				onChange(option?.value ?? "");
			}}
			itemToStringLabel={(option: MetadataOption) => option.label}
			itemToStringValue={(option: MetadataOption) => option.value}
			isItemEqualToValue={(
				option: MetadataOption,
				selectedOption: MetadataOption
			) => option.value === selectedOption.value}
		>
			<ComboboxInput
				placeholder={placeholder}
				disabled={disabled}
				showTrigger
				showClear
				className="w-full min-w-44"
			/>

			<ComboboxContent
				onWheel={(e) => e.stopPropagation()}
				className="pointer-events-auto"
			>
				<ComboboxEmpty>No results found.</ComboboxEmpty>

				<ComboboxList>
					{(option: MetadataOption) => (
						<ComboboxItem key={option.value} value={option}>
							{option.label}
						</ComboboxItem>
					)}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}
