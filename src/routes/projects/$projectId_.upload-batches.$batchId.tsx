import { createFileRoute } from "@tanstack/react-router";

import { BatchUploadPage } from "@/components/upload-batches/batch-upload-page";

export const Route = createFileRoute(
	"/projects/$projectId_/upload-batches/$batchId"
)({
	component: RouteComponent,
});

function RouteComponent() {
	const { projectId, batchId } = Route.useParams();

	return <BatchUploadPage projectId={projectId} batchId={batchId} />;
}
