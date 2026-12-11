import {
	cancelUploadBatch,
	finalizeUploadBatch,
	getUploadBatch,
	registerUploadBatch,
} from "#/lib/api-upload-batches";
import type { UploadBatchReport } from "#/lib/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "sonner";

export const uploadBatchKeys = {
	detail: (projectId: string, batchId: string) =>
		["upload-batch", projectId, batchId] as const,
};

export function useRegisterUploadBatch() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: registerUploadBatch,

		onSuccess: (report, variables) => {
			queryClient.setQueryData(
				uploadBatchKeys.detail(variables.projectId, report.batchId),
				report
			);

			toast.success("Upload batch registered.");
		},

		onError: (error) => {
			toast.error(error.message);
		},
	});
}

interface UseUploadBatchOptions {
	enabled?: boolean;
	polling?: boolean;
}

export function useUploadBatch(
	projectId: string,
	batchId: string,
	options: UseUploadBatchOptions = {}
) {
	return useQuery({
		queryKey: uploadBatchKeys.detail(projectId, batchId),

		queryFn: () => getUploadBatch({ projectId, batchId }),

		enabled: (options.enabled ?? true) && Boolean(projectId && batchId),

		refetchInterval: (query) => {
			const status = query.state.data?.status;

			if (status === "PROVISIONING") {
				return 5000;
			}

			if (options.polling && status !== "OPEN") {
				return 5000;
			}

			return false;
		},
	});
}

export function useFinalizeUploadBatch() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: finalizeUploadBatch,

		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: uploadBatchKeys.detail(
					variables.projectId,
					variables.batchId
				),
			});

			toast.success("Batch finalization requested.");
		},

		onError: (error) => {
			toast.error(error.message);
		},
	});
}

export function useCancelUploadBatch() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: cancelUploadBatch,

		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: uploadBatchKeys.detail(
					variables.projectId,
					variables.batchId
				),
			});

			toast.success("Batch cancellation requested.");
		},

		onError: (error) => {
			toast.error(error.message);
		},
	});
}

export function isBatchProvisioning(batch?: UploadBatchReport) {
	return batch?.status === "PROVISIONING";
}
