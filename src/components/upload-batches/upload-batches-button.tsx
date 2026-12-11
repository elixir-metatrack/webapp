import * as React from "react";
import { FolderUp } from "lucide-react";

import { Button } from "@/components/ui/button";

import { NewBatchDialog } from "@/components/upload-batches/new-batch-dialog";
import type { Assay, Sample } from "#/lib/types";

interface ProjectBatchUploadActionProps {
	projectId: string;
	canUpload: boolean;
	samples: Sample[];
	assays: Assay[];
}

export function ProjectBatchUploadAction({
	projectId,
	canUpload,
	samples,
	assays,
}: ProjectBatchUploadActionProps) {
	const [open, setOpen] = React.useState(false);

	if (!canUpload) {
		return null;
	}

	return (
		<>
			<Button variant="outline" onClick={() => setOpen(true)}>
				<FolderUp className="mr-2 size-4" />
				SFTP Batch Upload
			</Button>

			<NewBatchDialog
				projectId={projectId}
				samples={samples}
				assays={assays}
				open={open}
				onOpenChange={setOpen}
			/>
		</>
	);
}
