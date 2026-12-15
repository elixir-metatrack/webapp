import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ExternalLink, Loader2Icon, Search } from "lucide-react";
import { AccessionLink } from "@/components/accession-link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { ApiError, getEnaSample, searchEnaSamples } from "@/lib/api-keycloak";
import type { EnaSampleFilter } from "@/lib/types";

const EMPTY_FILTER = {
	q: "",
	taxId: "",
	country: "",
	fromYear: "",
	toYear: "",
};

function errorMessage(error: Error): string {
	return error instanceof ApiError && error.status === 502
		? "ENA cannot be reached at the moment. Please try again later."
		: error.message;
}

export function EnaSearch() {
	const [form, setForm] = useState(EMPTY_FILTER);
	const [filter, setFilter] = useState<EnaSampleFilter | null>(null);
	const [page, setPage] = useState(0);
	const [selected, setSelected] = useState<string | null>(null);

	const { data, error, isFetching } = useQuery({
		queryKey: ["ena-samples", filter, page],
		queryFn: () => searchEnaSamples(filter!, page),
		enabled: filter !== null,
		placeholderData: keepPreviousData,
		retry: false,
	});

	const canSearch = Object.values(form).some((value) => value.trim());

	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!canSearch) return;
		setPage(0);
		setFilter({ ...form });
	};

	const field = (name: keyof typeof form) => ({
		id: `ena-${name}`,
		value: form[name],
		onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
			setForm({ ...form, [name]: event.target.value }),
	});

	return (
		<div className="space-y-6 p-4 md:p-6">
			<div>
				<h1 className="text-2xl font-semibold">Search ENA</h1>
				<p className="text-muted-foreground">
					Find public samples in the European Nucleotide Archive. Nothing is
					copied into MetaTrack.
				</p>
			</div>

			<form onSubmit={submit} className="space-y-4">
				<div className="flex gap-2">
					<Input
						{...field("q")}
						aria-label="Search text"
						placeholder="Organism, sample name, institution or accession"
						maxLength={200}
					/>
					<Button type="submit" disabled={!canSearch}>
						<Search className="size-4" />
						Search
					</Button>
				</div>
				<div className="grid grid-cols-2 gap-4 md:grid-cols-4">
					<div className="space-y-2">
						<Label htmlFor="ena-country">Country</Label>
						<Input {...field("country")} placeholder="Norway" maxLength={200} />
					</div>
					<div className="space-y-2">
						<Label htmlFor="ena-taxId">NCBI tax ID</Label>
						<Input
							{...field("taxId")}
							type="number"
							min={1}
							max={2147483647}
							placeholder="287"
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="ena-fromYear">Collected from (year)</Label>
						<Input
							{...field("fromYear")}
							type="number"
							min={1000}
							max={form.toYear || 9999}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="ena-toYear">Collected to (year)</Label>
						<Input
							{...field("toYear")}
							type="number"
							min={form.fromYear || 1000}
							max={9999}
						/>
					</div>
				</div>
			</form>

			{error && (
				<Alert variant="destructive">
					<AlertTitle>Search failed</AlertTitle>
					<AlertDescription>{errorMessage(error)}</AlertDescription>
				</Alert>
			)}

			{isFetching && !data && (
				<Loader2Icon
					aria-label="Searching"
					className="mx-auto size-8 animate-spin"
				/>
			)}

			{data && !error && (
				<div className={isFetching ? "space-y-4 opacity-60" : "space-y-4"}>
					<div className="flex items-center justify-between gap-4">
						<p className="text-muted-foreground text-sm">
							{data.totalElements.toLocaleString("en")} samples found
						</p>
						{data.totalPages > 1 && (
							<div className="flex items-center gap-2 text-sm">
								<Button
									variant="outline"
									size="sm"
									disabled={page === 0 || isFetching}
									onClick={() => setPage(page - 1)}
								>
									Previous
								</Button>
								Page {data.page + 1} of {data.totalPages.toLocaleString("en")}
								<Button
									variant="outline"
									size="sm"
									disabled={page + 1 >= data.totalPages || isFetching}
									onClick={() => setPage(page + 1)}
								>
									Next
								</Button>
							</div>
						)}
					</div>

					<div className="rounded-md border">
						<Table>
							<TableHeader className="bg-muted">
								<TableRow>
									<TableHead>Accession</TableHead>
									<TableHead>Title</TableHead>
									<TableHead>Organism</TableHead>
									<TableHead>Country</TableHead>
									<TableHead>Collected</TableHead>
									<TableHead>Host</TableHead>
									<TableHead>Center</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{data.items.map((sample) => (
									<TableRow key={sample.accession}>
										<TableCell>
											<Button
												variant="link"
												className="h-auto p-0"
												onClick={() => setSelected(sample.accession)}
											>
												{sample.accession}
											</Button>
										</TableCell>
										<TableCell className="max-w-72 truncate">
											{sample.title ?? "-"}
										</TableCell>
										<TableCell className="italic">
											{sample.scientificName ?? "-"}
										</TableCell>
										<TableCell>{sample.country ?? "-"}</TableCell>
										<TableCell>{sample.collectionYear ?? "-"}</TableCell>
										<TableCell>{sample.host ?? "-"}</TableCell>
										<TableCell className="max-w-64 truncate">
											{sample.centerName ?? "-"}
										</TableCell>
									</TableRow>
								))}
								{data.items.length === 0 && (
									<TableRow>
										<TableCell colSpan={7} className="h-24 text-center">
											No samples match this search.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</div>
				</div>
			)}

			<EnaSampleSheet accession={selected} onClose={() => setSelected(null)} />
		</div>
	);
}

interface EnaSampleSheetProps {
	accession: string | null;
	onClose: () => void;
}

function EnaSampleSheet({ accession, onClose }: EnaSampleSheetProps) {
	const { data, error, isLoading } = useQuery({
		queryKey: ["ena-sample", accession],
		queryFn: () => getEnaSample(accession!),
		enabled: accession !== null,
		retry: false,
	});

	const rows: [string, React.ReactNode][] = data
		? [
				["Organism", data.scientificName],
				["NCBI tax ID", data.taxId],
				["BioSamples", <AccessionLink accession={data.accession} />],
				["ENA checklist", data.checklist],
				["Center", data.centerName],
				["Broker", data.brokerName],
				...Object.entries(data.attributes),
			]
		: [];

	return (
		<Sheet
			open={accession !== null}
			onOpenChange={(open) => !open && onClose()}
		>
			<SheetContent className="overflow-y-auto sm:max-w-lg">
				<SheetHeader>
					<SheetTitle className="pr-8 !text-xl break-words">
						{data?.title ?? accession}
					</SheetTitle>
					<SheetDescription>{accession}</SheetDescription>
				</SheetHeader>
				<div className="space-y-4 px-4 pb-6">
					{isLoading && (
						<Loader2Icon
							aria-label="Loading sample"
							className="mx-auto size-8 animate-spin"
						/>
					)}
					{error && (
						<p className="text-destructive text-sm">{errorMessage(error)}</p>
					)}
					{data && (
						<>
							<Button asChild variant="outline" size="sm">
								<a
									href={`https://www.ebi.ac.uk/ena/browser/view/${data.accession}`}
									target="_blank"
									rel="noopener noreferrer"
								>
									Open in ENA
									<ExternalLink className="size-4" />
								</a>
							</Button>
							<dl className="divide-y text-sm">
								{rows
									.filter(([, value]) => value !== null)
									.map(([name, value]) => (
										<div key={name} className="grid grid-cols-2 gap-4 py-2">
											<dt className="text-muted-foreground">{name}</dt>
											<dd className="break-words">{value}</dd>
										</div>
									))}
							</dl>
						</>
					)}
				</div>
			</SheetContent>
		</Sheet>
	);
}
