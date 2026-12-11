import { api } from "./api-keycloak";
import type {
	BatchResourceInput,
	RegisterUploadBatchInput,
	UploadBatchReport,
} from "./types";

export async function registerUploadBatch({
	projectId,
	manifest,
	sshPublicKey,
}: RegisterUploadBatchInput): Promise<UploadBatchReport> {
	const formData = new FormData();

	formData.append("manifest", manifest);
	formData.append("sshPublicKey", sshPublicKey.trim());

	return api<UploadBatchReport>(`projects/${projectId}/upload-batches`, {
		method: "POST",
		body: formData,
	});
}

export async function getUploadBatch({
	projectId,
	batchId,
}: BatchResourceInput): Promise<UploadBatchReport> {
	return api<UploadBatchReport>(
		`projects/${projectId}/upload-batches/${batchId}`
	);
}

export async function finalizeUploadBatch({
	projectId,
	batchId,
}: BatchResourceInput): Promise<void> {
	await api<unknown>(
		`projects/${projectId}/upload-batches/${batchId}/finalize`,
		{
			method: "POST",
		}
	);
}

export async function cancelUploadBatch({
	projectId,
	batchId,
}: BatchResourceInput): Promise<void> {
	await api<unknown>(`projects/${projectId}/upload-batches/${batchId}`, {
		method: "DELETE",
	});
}
