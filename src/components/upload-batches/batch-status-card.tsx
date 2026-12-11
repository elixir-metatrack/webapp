import {
	CheckCircle2,
	Clock3,
	LoaderCircle,
	CircleAlert,
	FolderUp,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import type { UploadBatchReport } from "#/lib/types";

interface BatchStatusCardProps {
	batch: UploadBatchReport;
}

export function BatchStatusCard({ batch }: BatchStatusCardProps) {
	const entries = batch.entries ?? [];

	const transferredBytes = entries.reduce(
		(total, entry) => total + (entry.bytesTransferred ?? 0),
		0
	);

	const statusIcon =
		batch.status === "OPEN" ? (
			<FolderUp className="size-5" />
		) : batch.status === "PROVISIONING" ? (
			<LoaderCircle className="size-5 animate-spin" />
		) : batch.status === "COMPLETED" ? (
			<CheckCircle2 className="size-5" />
		) : batch.status === "FAILED" ? (
			<CircleAlert className="size-5" />
		) : (
			<Clock3 className="size-5" />
		);

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					{statusIcon}
					Batch status
				</CardTitle>
			</CardHeader>

			<CardContent className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="space-y-1">
						<p className="text-muted-foreground text-sm">Batch ID</p>

						<p className="font-mono text-xs break-all">{batch.batchId}</p>
					</div>

					<Badge variant="secondary">{batch.status}</Badge>
				</div>

				<div className="grid grid-cols-2 gap-4">
					<div>
						<p className="text-muted-foreground text-sm">Manifest entries</p>
						<p className="text-2xl font-semibold">{entries.length}</p>
					</div>

					<div>
						<p className="text-muted-foreground text-sm">
							Reported transferred bytes
						</p>
						<p className="text-2xl font-semibold">
							{formatBytes(transferredBytes)}
						</p>
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

function formatBytes(bytes: number): string {
	if (bytes === 0) return "0 B";

	const units = ["B", "KB", "MB", "GB", "TB"];
	const index = Math.min(
		Math.floor(Math.log(bytes) / Math.log(1024)),
		units.length - 1
	);

	return (bytes / 1024 ** index).toFixed(2) + " " + units[index];
}
