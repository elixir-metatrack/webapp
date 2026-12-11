import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import type { BatchEntryReport } from "#/lib/types";

interface BatchEntriesTableProps {
	entries: BatchEntryReport[];
}

export function BatchEntriesTable({ entries }: BatchEntriesTableProps) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Batch entries ({entries.length})</CardTitle>
			</CardHeader>

			<CardContent>
				<div className="overflow-x-auto">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>File</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Transferred bytes</TableHead>
								<TableHead>Attempts</TableHead>
								<TableHead>Error</TableHead>
							</TableRow>
						</TableHeader>

						<TableBody>
							{entries.length === 0 ? (
								<TableRow>
									<TableCell
										colSpan={5}
										className="text-muted-foreground text-center"
									>
										No entries available.
									</TableCell>
								</TableRow>
							) : (
								entries.map((entry, index) => (
									<TableRow key={`${entry.relativePath ?? "file"}-${index}`}>
										<TableCell className="font-mono text-xs">
											{entry.relativePath ?? "—"}
										</TableCell>

										<TableCell>
											<Badge variant="outline">
												{entry.status ?? "Unknown"}
											</Badge>
										</TableCell>

										<TableCell>{entry.bytesTransferred ?? "—"}</TableCell>

										<TableCell>{entry.attempts ?? "—"}</TableCell>

										<TableCell className="max-w-72 whitespace-normal">
											{entry.error ? (
												<span className="text-destructive text-sm">
													{entry.error}
												</span>
											) : (
												"—"
											)}
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</div>
			</CardContent>
		</Card>
	);
}
