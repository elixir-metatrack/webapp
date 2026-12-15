import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, Info, Loader2Icon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { getEnaChecklists, getEnaReadiness } from "@/lib/api-keycloak";
import type { EnaReadinessAction, EnaReadinessReport } from "@/lib/types";

const REQUIREMENT_LABELS = {
	MANDATORY: "Mandatory",
	RECOMMENDED: "Recommended",
	OPTIONAL: "Optional",
};

interface EnaReadinessProps {
	projectId: string;
}

export function EnaReadiness({ projectId }: EnaReadinessProps) {
	const [checklist, setChecklist] = useState("ERC000011");
	const [checked, setChecked] = useState<string | null>(null);

	const { data: checklists = [] } = useQuery({
		queryKey: ["ena-checklists"],
		queryFn: getEnaChecklists,
		staleTime: Infinity,
	});

	// Runs only on request, and again on every click, since samples may have changed.
	const {
		data: report,
		error,
		isFetching,
		refetch,
	} = useQuery({
		queryKey: ["ena-readiness", projectId, checked],
		queryFn: () => getEnaReadiness(projectId, checked!),
		enabled: checked !== null,
		gcTime: 0,
		retry: false,
	});

	const runCheck = () => {
		if (checked === checklist) void refetch();
		else setChecked(checklist);
	};

	return (
		<div className="space-y-6 py-4">
			<div className="flex flex-wrap items-end gap-4">
				<div className="space-y-2">
					<Label htmlFor="ena-checklist">ENA checklist</Label>
					<Select value={checklist} onValueChange={setChecklist}>
						<SelectTrigger id="ena-checklist" className="w-full sm:w-96">
							<SelectValue placeholder="Choose a checklist" />
						</SelectTrigger>
						<SelectContent>
							{checklists.map(({ id, name }) => (
								<SelectItem key={id} value={id}>
									{name} ({id})
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<Button onClick={runCheck} disabled={isFetching}>
					{isFetching && <Loader2Icon className="size-4 animate-spin" />}
					Check readiness
				</Button>
			</div>

			<p className="text-muted-foreground text-sm">
				Compares the sample metadata with the ENA checklist. Your data is not
				changed and nothing is sent to ENA. Experiments, runs and files are not
				checked.
			</p>

			{error && (
				<Alert variant="destructive">
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			)}

			{report && !error && <Report report={report} />}
		</div>
	);
}

function Report({ report }: { report: EnaReadinessReport }) {
	if (report.sampleCount === 0) {
		return <p>This project has no samples to check.</p>;
	}

	const allReady = report.readySampleCount === report.sampleCount;
	const required = report.actions.filter((action) => action.blocking);
	const suggested = report.actions.filter((action) => !action.blocking);

	return (
		<div className="space-y-6">
			<p className="text-sm font-medium">
				Result for {report.checklistName} ({report.checklistId})
			</p>

			{report.warnings.map((warning) => (
				<Alert key={warning}>
					<Info />
					<AlertDescription>{warning}</AlertDescription>
				</Alert>
			))}

			<div className="grid gap-4 md:grid-cols-3">
				<Card className="bg-muted/30 shadow-none">
					<CardContent className="space-y-2">
						<p className="text-muted-foreground text-sm">Samples ready</p>
						<p className="flex items-center gap-2 text-2xl font-semibold">
							{allReady ? (
								<CircleCheck className="size-6 text-green-600" />
							) : (
								<CircleAlert className="size-6 text-amber-600" />
							)}
							{report.readySampleCount} of {report.sampleCount}
						</p>
						<p className="text-muted-foreground text-xs">
							Ready means all mandatory fields are set and no value is invalid.
						</p>
					</CardContent>
				</Card>

				<Card className="bg-muted/30 shadow-none">
					<CardContent className="space-y-2">
						<p className="text-muted-foreground text-sm">Metadata score</p>
						<p className="text-2xl font-semibold">{report.score} / 100</p>
						<p className="text-muted-foreground text-xs">
							How much of the whole checklist is filled, optional fields
							included. Mandatory fields count most.
						</p>
					</CardContent>
				</Card>

				<Card className="bg-muted/30 shadow-none">
					<CardContent className="space-y-3">
						{report.coverage.map(({ requirement, filled, total }) => {
							const percent = Math.floor((100 * filled) / total);
							return (
								<div key={requirement} className="space-y-1 text-sm">
									<div className="flex justify-between">
										<span>{REQUIREMENT_LABELS[requirement]}</span>
										<span>{percent}%</span>
									</div>
									<Progress
										value={percent}
										aria-label={`${REQUIREMENT_LABELS[requirement]} fields filled`}
									/>
								</div>
							);
						})}
					</CardContent>
				</Card>
			</div>

			<ActionList
				title="Required before submission"
				empty="Nothing. All samples pass this checklist."
				actions={required}
			/>
			{suggested.length > 0 && (
				<ActionList title="Suggested improvements" actions={suggested} />
			)}

			<details>
				<summary className="cursor-pointer text-sm font-medium">
					Results per sample
				</summary>
				<div className="mt-3 max-h-96 overflow-y-auto rounded-md border">
					<Table>
						<TableHeader className="bg-muted">
							<TableRow>
								<TableHead>Sample</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Score</TableHead>
								<TableHead>To fix</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{report.samples.map((sample) => (
								<TableRow key={sample.id}>
									<TableCell className="font-medium">{sample.name}</TableCell>
									<TableCell>{sample.ready ? "Ready" : "Not ready"}</TableCell>
									<TableCell>{sample.score}</TableCell>
									<TableCell className="whitespace-normal">
										{sample.blockingFields.join(", ") || "-"}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			</details>
		</div>
	);
}

interface ActionListProps {
	title: string;
	empty?: string;
	actions: EnaReadinessAction[];
}

function ActionList({ title, empty, actions }: ActionListProps) {
	return (
		<section className="space-y-3">
			<h3 className="!text-base font-semibold">{title}</h3>
			{actions.length === 0 && (
				<p className="text-muted-foreground text-sm">{empty}</p>
			)}
			<ul className="divide-y rounded-md border empty:hidden">
				{actions.map((action) => (
					<li
						key={`${action.field}-${action.problem}`}
						className="flex flex-wrap items-start justify-between gap-2 p-3 text-sm"
					>
						<div className="min-w-0 flex-1 space-y-1">
							<p
								className="font-medium"
								title={action.description ?? undefined}
							>
								{action.field}
							</p>
							<p className="text-muted-foreground">{action.hint}</p>
							<p className="text-muted-foreground text-xs">
								{action.sampleCount === 1 ? "Sample" : "Samples"}:{" "}
								{action.exampleSamples.join(", ")}
								{action.sampleCount > action.exampleSamples.length &&
									` and ${action.sampleCount - action.exampleSamples.length} more`}
							</p>
						</div>
						<Badge variant="outline">
							{REQUIREMENT_LABELS[action.requirement]}
						</Badge>
					</li>
				))}
			</ul>
		</section>
	);
}
