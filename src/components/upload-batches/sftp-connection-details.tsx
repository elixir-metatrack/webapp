import { toast } from "sonner";
import { Copy, Terminal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { UploadBatchReport } from "#/lib/types";

interface SftpConnectionDetailsProps {
	batch: UploadBatchReport;
}

export function SftpConnectionDetails({ batch }: SftpConnectionDetailsProps) {
	const { sftpUsername, sftpHost, sftpPort, expiresAt } = batch;

	if (batch.status !== "OPEN" || !sftpUsername || !sftpHost || !sftpPort) {
		return null;
	}

	const command =
		`sftp -i ~/.ssh/metatrack-batch ` +
		`-P ${sftpPort} ` +
		`${sftpUsername}@${sftpHost}`;

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(command);
			toast.success("Command copied");
		} catch {
			toast.error("Could not copy command");
		}
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Terminal className="size-5" />
					SFTP connection
				</CardTitle>
			</CardHeader>

			<CardContent className="space-y-4">
				<div className="grid gap-4 sm:grid-cols-2">
					{[
						{ label: "Host", value: sftpHost },
						{ label: "Port", value: sftpPort },
						{ label: "Username", value: sftpUsername },
						{
							label: "Expires",
							value: expiresAt
								? new Date(expiresAt).toLocaleString()
								: "Unknown",
						},
					].map(({ label, value }) => (
						<div key={label} className="space-y-1">
							<p className="text-muted-foreground text-sm">{label}</p>

							<Input readOnly value={String(value)} />
						</div>
					))}
				</div>

				<div className="space-y-2">
					<p className="text-sm font-medium">Connection command</p>

					<div className="bg-muted flex items-center gap-2 rounded-md p-3">
						<code className="min-w-0 flex-1 overflow-x-auto text-xs">
							{command}
						</code>

						<Button
							size="icon"
							variant="ghost"
							aria-label="Copy SFTP command"
							onClick={handleCopy}
						>
							<Copy className="size-4" />
						</Button>
					</div>
				</div>

				<p className="text-muted-foreground text-sm">
					Connect using the private key corresponding to the public key
					registered for this batch. Verify the server host key before
					connecting.
				</p>
			</CardContent>
		</Card>
	);
}
