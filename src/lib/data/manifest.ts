import type { ManifestEntry } from "../types";

const MANIFEST_HEADERS = [
	"relativePath",
	"sampleName",
	"assayId",
	"sizeBytes",
	"sha256",
	"readRole",
] as const;

function escapeCsv(value: string | number | undefined) {
	const text = String(value ?? "");

	return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function createManifestFile(entries: ManifestEntry[]): File {
	const rows = [
		MANIFEST_HEADERS.join(","),
		...entries.map((entry) =>
			[
				entry.relativePath,
				entry.sampleName,
				entry.assayId,
				entry.sizeBytes,
				entry.sha256,
				entry.readRole,
			]
				.map(escapeCsv)
				.join(",")
		),
	];

	const csv = rows.join("\r\n") + "\r\n";

	return new File([csv], "metatrack-upload-manifest.csv", {
		type: "text/csv;charset=utf-8",
	});
}
