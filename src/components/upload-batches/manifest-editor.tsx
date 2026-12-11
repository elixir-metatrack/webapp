import * as React from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Assay, ManifestEditorEntry, Sample } from "#/lib/types";
import { MetadataCombobox } from "./metadata-combobox";

interface ManifestEditorProps {
	entries: ManifestEditorEntry[];
	samples: Sample[];
	assays: Assay[];
	onChange: (entries: ManifestEditorEntry[]) => void;
}

export function ManifestEditor({
	entries,
	onChange,
	samples,
	assays,
}: ManifestEditorProps & { samples: Sample[]; assays: Assay[] }) {
	function updateEntry(id: string, patch: Partial<ManifestEditorEntry>) {
		onChange(
			entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry))
		);
	}

	function addFiles(event: React.ChangeEvent<HTMLInputElement>) {
		const files = Array.from(event.target.files ?? []);

		const newEntries: ManifestEditorEntry[] = files.map((file) => ({
			id: crypto.randomUUID(),
			relativePath: file.name,
			sampleName: "",
			assayId: "",
			sizeBytes: file.size,
			sha256: "",
		}));

		onChange([...entries, ...newEntries]);

		event.target.value = "";
	}

	function addEmptyRow() {
		onChange([
			...entries,
			{
				id: crypto.randomUUID(),
				relativePath: "",
				sampleName: "",
				assayId: "",
				sizeBytes: 0,
				sha256: "",
			},
		]);
	}

	function removeEntry(id: string) {
		onChange(entries.filter((entry) => entry.id !== id));
	}

	const sampleOptions = React.useMemo(
		() =>
			samples.map((sample) => ({
				label: sample.name,
				value: sample.name,
			})),
		[samples]
	);

	const assayOptions = React.useMemo(
		() =>
			assays.map((assay) => ({
				label: assay.name,
				value: assay.id,
			})),
		[assays]
	);

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap gap-2">
				<label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
					<Plus className="size-4" />
					Select files
					<input type="file" multiple className="hidden" onChange={addFiles} />
				</label>

				<Button type="button" variant="outline" onClick={addEmptyRow}>
					Add row
				</Button>
			</div>

			<div className="overflow-x-auto rounded-md border">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Relative path</TableHead>
							<TableHead>Sample</TableHead>
							<TableHead>Assay ID</TableHead>
							<TableHead>Size (bytes)</TableHead>
							<TableHead>SHA-256</TableHead>
							<TableHead>Read role</TableHead>
							<TableHead />
						</TableRow>
					</TableHeader>

					<TableBody>
						{entries.map((entry) => (
							<TableRow key={entry.id}>
								<TableCell>
									<Input
										className="min-w-44"
										value={entry.relativePath}
										onChange={(e) =>
											updateEntry(entry.id, {
												relativePath: e.target.value,
											})
										}
									/>
								</TableCell>

								<TableCell>
									<MetadataCombobox
										value={entry.sampleName}
										options={sampleOptions}
										placeholder="Select sample"
										onChange={(value) =>
											updateEntry(entry.id, {
												sampleName: value,
												assayId: "",
											})
										}
									/>
								</TableCell>

								<TableCell>
									<MetadataCombobox
										value={entry.assayId}
										options={assayOptions}
										placeholder="Select experiment"
										disabled={!entry.sampleName}
										onChange={(value) =>
											updateEntry(entry.id, {
												assayId: value,
											})
										}
									/>
								</TableCell>

								<TableCell>
									<Input
										className="min-w-36"
										type="number"
										min={1}
										value={entry.sizeBytes}
										onChange={(e) =>
											updateEntry(entry.id, {
												sizeBytes: Number(e.target.value),
											})
										}
									/>
								</TableCell>

								<TableCell>
									<Input
										className="min-w-64 font-mono"
										placeholder="64-character SHA-256"
										value={entry.sha256}
										onChange={(e) =>
											updateEntry(entry.id, {
												sha256: e.target.value,
											})
										}
									/>
								</TableCell>

								<TableCell>
									<select
										className="bg-background min-w-28 rounded-md border p-2 text-sm"
										value={entry.readRole ?? ""}
										onChange={(e) =>
											updateEntry(entry.id, {
												readRole: (e.target.value ||
													undefined) as ManifestEditorEntry["readRole"],
											})
										}
									>
										<option value="">Unspecified</option>
										<option value="SINGLE">SINGLE</option>
										<option value="FORWARD">FORWARD</option>
										<option value="REVERSE">REVERSE</option>
									</select>
								</TableCell>

								<TableCell>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										aria-label="Remove entry"
										onClick={() => removeEntry(entry.id)}
									>
										<Trash2 className="size-4" />
									</Button>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			<p className="text-muted-foreground text-sm">
				{entries.length} file(s) in manifest.
			</p>
		</div>
	);
}
