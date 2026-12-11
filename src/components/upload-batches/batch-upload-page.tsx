import * as React from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
	useUploadBatch,
	useFinalizeUploadBatch,
	useCancelUploadBatch,
} from "@/hooks/use-upload-batches";

import { BatchStatusCard } from "./batch-status-card";
import { BatchEntriesTable } from "./batch-entries-table";
import { SftpConnectionDetails } from "./sftp-connection-details";

interface BatchUploadPageProps {
	projectId: string;
	batchId: string;
}

export function BatchUploadPage({ projectId, batchId }: BatchUploadPageProps) {
	const navigate = useNavigate();

	const [monitoring, setMonitoring] = React.useState(false);

	const {
		data: batch,
		isPending,
		isError,
		refetch,
		isFetching,
	} = useUploadBatch(projectId, batchId, {
		polling: monitoring,
	});

	const finalizeMutation = useFinalizeUploadBatch();

	const cancelMutation = useCancelUploadBatch();

	function handleFinalize() {
		if (!batch || batch.status !== "OPEN") {
			return;
		}

		finalizeMutation.mutate(
			{ projectId, batchId },
			{
				onSuccess: () => {
					setMonitoring(true);
				},
			}
		);
	}

	function handleCancel() {
		const confirmed = window.confirm(
			"Cancel this batch? Uploaded staging data " + "will not be published."
		);

		if (!confirmed) return;

		cancelMutation.mutate({
			projectId,
			batchId,
		});
	}

	if (isPending) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-20 w-full" />
				<Skeleton className="h-44 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	if (isError || !batch) {
		return (
			<div className="space-y-3">
				<p>Could not load upload batch.</p>

				<Button variant="outline" onClick={() => refetch()}>
					Try again
				</Button>
			</div>
		);
	}

	const isOpen = batch.status === "OPEN";
	const isProvisioning = batch.status === "PROVISIONING";

	const canCancel = isOpen || isProvisioning;

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div className="space-y-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={() =>
							navigate({
								to: "/projects/$projectId",
								params: { projectId },
							})
						}
					>
						<ArrowLeft className="mr-2 size-4" />
						Back to project
					</Button>

					<h1 className="text-2xl font-semibold">SFTP upload batch</h1>

					<p className="text-muted-foreground text-sm">
						Monitor file transfers and batch ingestion.
					</p>
				</div>

				<Button
					variant="outline"
					disabled={isFetching}
					onClick={() => refetch()}
				>
					<RefreshCw className="mr-2 size-4" />
					Refresh
				</Button>
			</div>

			<BatchStatusCard batch={batch} />

			{isProvisioning && (
				<p className="text-muted-foreground text-sm">
					SFTP account provisioning is in progress. Connection details will
					become available when the batch is OPEN.
				</p>
			)}

			{isOpen && <SftpConnectionDetails batch={batch} />}

			{batch.entries && <BatchEntriesTable entries={batch.entries} />}

			<div className="flex flex-wrap justify-end gap-2">
				{monitoring && (
					<Button variant="outline" onClick={() => setMonitoring(false)}>
						Stop auto-refresh
					</Button>
				)}

				{canCancel && (
					<Button
						variant="destructive"
						disabled={cancelMutation.isPending}
						onClick={handleCancel}
					>
						Cancel batch
					</Button>
				)}

				{isOpen && (
					<Button
						disabled={finalizeMutation.isPending}
						onClick={handleFinalize}
					>
						{finalizeMutation.isPending ? "Finalizing..." : "Finalize batch"}
					</Button>
				)}
			</div>
		</div>
	);
}
