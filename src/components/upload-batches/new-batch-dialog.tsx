import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useRegisterUploadBatch } from "@/hooks/use-upload-batches";

import { createManifestFile } from "@/lib/data/manifest";
import type { Assay, ManifestEditorEntry, Sample } from "@/lib/types";

import { ManifestEditor } from "./manifest-editor";
import { SshPublicKeyForm } from "./ssh-public-key-form";

interface NewBatchDialogProps {
	projectId: string;
	samples: Sample[];
	assays: Assay[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function NewBatchDialog({
	projectId,
	samples,
	assays,
	open,
	onOpenChange,
}: NewBatchDialogProps) {
	const navigate = useNavigate();

	const registerMutation = useRegisterUploadBatch();

	const [mode, setMode] = React.useState<"csv" | "editor">("csv");

	const [manifestFile, setManifestFile] = React.useState<File | null>(null);

	const [entries, setEntries] = React.useState<ManifestEditorEntry[]>([]);

	const [sshPublicKey, setSshPublicKey] = React.useState("");

	function resetForm() {
		setManifestFile(null);
		setEntries([]);
		setSshPublicKey("");
		setMode("csv");
	}

	async function handleRegister() {
		try {
			const manifest =
				mode === "csv" ? manifestFile : createManifestFile(entries);

			if (!manifest) {
				toast.error("Please provide a manifest.");
				return;
			}

			if (!sshPublicKey.trim()) {
				toast.error("SSH public key is required.");
				return;
			}

			const report = await registerMutation.mutateAsync({
				projectId,
				manifest,
				sshPublicKey,
			});

			resetForm();
			onOpenChange(false);

			await navigate({
				to: "/projects/$projectId/upload-batches/$batchId",
				params: {
					projectId,
					batchId: report.batchId,
				},
			});
		} catch (error) {
			// The manifest generator can throw validation errors.
			// API errors are also handled by the mutation.
			if (error instanceof Error && !registerMutation.isError) {
				toast.error(error.message);
			}
		}
	}

	const canSubmit =
		sshPublicKey.trim().length > 0 &&
		(mode === "csv" ? Boolean(manifestFile) : entries.length > 0);

	return (
		<Dialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen && !registerMutation.isPending) {
					resetForm();
				}

				onOpenChange(nextOpen);
			}}
		>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-6xl">
				<DialogHeader>
					<DialogTitle>Register SFTP upload batch</DialogTitle>

					<DialogDescription>
						Prepare a manifest and register a new batch for SFTP transfer.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-6">
					<Tabs
						value={mode}
						onValueChange={(value) => setMode(value as "csv" | "editor")}
					>
						<TabsList>
							<TabsTrigger value="csv">Import CSV</TabsTrigger>

							<TabsTrigger value="editor">Create manifest</TabsTrigger>
						</TabsList>

						<TabsContent value="csv" className="space-y-3">
							<input
								type="file"
								accept=".csv,text/csv"
								onChange={(e) => {
									setManifestFile(e.target.files?.[0] ?? null);
								}}
							/>

							{manifestFile && (
								<p className="text-muted-foreground text-sm">
									Selected: {manifestFile.name}
								</p>
							)}
						</TabsContent>

						<TabsContent value="editor">
							<ManifestEditor
								entries={entries}
								onChange={setEntries}
								samples={samples}
								assays={assays}
							/>
						</TabsContent>
					</Tabs>

					<SshPublicKeyForm value={sshPublicKey} onChange={setSshPublicKey} />
				</div>

				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						disabled={registerMutation.isPending}
						onClick={() => onOpenChange(false)}
					>
						Cancel
					</Button>

					<Button
						type="button"
						disabled={!canSubmit || registerMutation.isPending}
						onClick={handleRegister}
					>
						{registerMutation.isPending ? "Registering..." : "Register batch"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
