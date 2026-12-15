"use client";

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/dashboard/site-header";

import {
	getAssays,
	getProjectsByUser,
	getSamples as getSamplesNew,
	getSubProjects,
} from "@/lib/api-keycloak";
import { DataTable } from "@/components/dashboard/dataTable";
import { AddSampleDialog } from "@/components/dashboard/add-sample";
import type { Assay, Project, Sample } from "@/lib/types";
import { UploadTableDialog } from "@/components/dashboard/upload-table";
import type { ColumnDef } from "@tanstack/react-table";
import { formatDateToYMD, NON_VIEWED_COLUMNS } from "@/lib/utils";
import { DownloadTemplateButton } from "@/components/dashboard/download-template-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { EnaReadiness } from "@/components/dashboard/ena-readiness";
import { AssayTable } from "@/components/dashboard/assayTable";
import { AddAssayDialog } from "@/components/dashboard/add-assay";
import { Button } from "@/components/ui/button";
import { EditProjectDialog } from "@/components/dashboard/edit-project-dialog";
import { AddSubProjectDialog } from "@/components/dashboard/add-subproject";
import { SubProjectsTable } from "@/components/dashboard/subproject-table";
import { Badge } from "@/components/ui/badge";
import {
	CalendarDays,
	ChevronDown,
	ChevronUp,
	Database,
	FileText,
	Building2,
	MessageSquare,
	SquarePen,
	UserRound,
	UserRoundCog,
} from "lucide-react";
import {
	IconClipboardCheck,
	IconMicroscope,
	IconTestPipe,
	IconSitemap,
} from "@tabler/icons-react";
import { useUser } from "#/hooks/use-user";
import { VocabulariesDialog } from "#/components/vocabulariesDialog";
import { DeleteAlertButton } from "#/components/delete-alert-button";

export const Route = createFileRoute("/projects/$projectId")({
	component: RouteComponent,
});

function RouteComponent() {
	const { projectId } = Route.useParams();
	const navigate = useNavigate();
	const [activeTab, setActiveTab] = useState("samples");
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [editDialogInitialTab, setEditDialogInitialTab] = useState<
		"general" | "members"
	>("general");
	const [showDetailedDescription, setShowDetailedDescription] = useState(false);
	const [showComments, setShowComments] = useState(false);

	const handleAssayClick = (assayId: string) => {
		setActiveTab("experiments");
		setActiveAssayTab(assayId);
	};

	useEffect(() => {
		setActiveTab("samples");
	}, [projectId]);

	const { data: user } = useUser();

	const isSystemAdmin = user?.roles?.includes("system-admin");

	const openEditProjectDialog = (tab: "general" | "members") => {
		setEditDialogInitialTab(tab);
		setEditDialogOpen(true);
	};

	const {
		data: projects,
		isLoading: projectLoading,
		error: projectError,
	} = useQuery<Project[]>({
		queryKey: ["projects"],
		queryFn: () => getProjectsByUser(),
	});

	const project = projects?.find((p) => String(p.id) === projectId);

	const { data: samples = [] } = useQuery<Sample[]>({
		queryKey: ["samples", projectId],
		queryFn: () => getSamplesNew(projectId),
		enabled: !!projectId,
	});

	const { data: assays = [] } = useQuery<Assay[]>({
		queryKey: ["assays", projectId],
		queryFn: () => getAssays(projectId),
		enabled: !!projectId,
	});

	const { data: subProjects = [] } = useQuery<Project[]>({
		queryKey: ["subprojects", projectId],
		queryFn: () => getSubProjects(projectId),
		enabled: !!projectId,
	});

	const parentProject = project?.parentProjectId
		? projects?.find((p) => String(p.id) === String(project.parentProjectId))
		: undefined;

	const [activeAssayTab, setActiveAssayTab] = useState<string | undefined>(
		undefined
	);

	const selectedAssayId = activeAssayTab ?? assays[0]?.id;

	if (projectLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-8 w-64" />
				<Skeleton className="h-4 w-96" />
			</div>
		);
	}

	if (projectError) {
		return <div>Failed to load sample.</div>;
	}

	if (!project) {
		return <div>Sample not found</div>;
	}

	const dynamicColumns: ColumnDef<Sample>[] =
		samples.length > 0 && samples[0]
			? Object.keys(samples[0])
					.filter((key) => !NON_VIEWED_COLUMNS.includes(String(key)))
					.map((key) => ({
						accessorKey: key,
						header: key.charAt(0).toUpperCase() + key.slice(1),
					}))
			: [];

	return (
		<div className="w-full min-w-0">
			<SiteHeader
				items={[
					{ label: "My Projects", href: "/projects" },
					...(parentProject
						? [
								{
									label: parentProject.name,
									href: `/projects/${parentProject.id}`,
								},
							]
						: []),
					{
						label: project.name,
						href: `/projects/${project.id}`,
					},
				]}
			/>
			<div className="space-y-6 p-4">
				<Card className="grid grid-cols-1 gap-2 rounded-2xl border shadow-sm lg:grid-cols-[minmax(0,1fr)_220px]">
					<CardHeader className="pb-2">
						<div className="flex flex-wrap items-center gap-3">
							<CardTitle className="text-2xl font-bold tracking-tight break-words">
								{project.name}
							</CardTitle>

							{project.parentProjectId && (
								<Badge
									variant="secondary"
									className="rounded-full px-3 py-1 text-xs font-medium"
								>
									Sub-project
									{parentProject && (
										<>
											{" of "}
											<Link
												to="/projects/$projectId"
												params={{ projectId: String(parentProject.id) }}
												className="underline underline-offset-4"
											>
												{parentProject.name}
											</Link>
										</>
									)}
								</Badge>
							)}
						</div>
					</CardHeader>

					<CardContent className="space-y-5 lg:col-start-1 lg:row-start-2">
						{/* Description */}
						<div className="space-y-2">
							<div className="flex items-center gap-2 text-sm font-medium">
								<FileText className="text-muted-foreground size-4" />
								Description
							</div>

							<p className="text-primary text-sm leading-6 break-words whitespace-pre-wrap">
								{project.description || "No description provided."}
							</p>
						</div>

						{/* Detailed description */}
						{project.detailedDescription && (
							<Card
								className={`shadow-none transition-colors ${
									showDetailedDescription
										? "border-primary/30 bg-muted"
										: "border-border bg-muted/30 hover:bg-muted"
								}`}
							>
								<CardContent
									className={showDetailedDescription ? "p-4" : "p-1"}
								>
									<button
										type="button"
										onClick={() => setShowDetailedDescription((prev) => !prev)}
										className="flex w-full items-center gap-2 text-left text-sm"
										aria-expanded={showDetailedDescription}
									>
										{showDetailedDescription ? (
											<ChevronUp className="text-primary size-4 shrink-0" />
										) : (
											<ChevronDown className="text-primary size-4 shrink-0" />
										)}

										<FileText className="text-primary size-4 shrink-0" />
										<span>Detailed description</span>
									</button>

									{showDetailedDescription && (
										<p className="border-border/70 text-primary mt-3 border-t pt-3 text-sm leading-6 break-words whitespace-pre-wrap">
											{project.detailedDescription}
										</p>
									)}
								</CardContent>
							</Card>
						)}

						{/* Project statistics */}
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<Card className="border-border bg-muted/30 shadow-none">
								<CardContent className="p-4">
									<div className="text-muted-foreground mb-3 flex items-center gap-2 text-sm">
										<Database className="size-4" />
										<span>Samples</span>
									</div>

									<p className="text-2xl font-semibold tracking-tight">
										{samples.length}
									</p>

									<p className="text-muted-foreground mt-1 text-xs">
										Total samples
									</p>
								</CardContent>
							</Card>

							<Card className="border-border bg-muted/30 shadow-none">
								<CardContent className="p-4">
									<div className="text-muted-foreground mb-3 flex items-center gap-2 text-sm">
										<CalendarDays className="size-4" />
										<span>Created on</span>
									</div>

									<p className="text-lg font-semibold tracking-tight">
										{formatDateToYMD(project.createdOn)}
									</p>
								</CardContent>
							</Card>
						</div>

						{/* Project owner and organization */}
						<div className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-2">
							<Card className="border-border bg-muted/30 shadow-none">
								<CardContent className="flex items-center gap-3 p-4">
									<div className="bg-background flex size-11 shrink-0 items-center justify-center rounded-full border">
										<UserRound className="text-primary size-5" />
									</div>

									<div className="min-w-0 flex-1 space-y-1">
										<p className="text-muted-foreground mb-3 text-sm">
											Project owner
										</p>
										<p className="text-base font-semibold break-words">
											{project.ownerUsername}
										</p>
									</div>
								</CardContent>
							</Card>

							<Card className="border-border bg-muted/30 shadow-none">
								<CardContent className="flex items-center gap-3 p-4">
									<div className="bg-background flex size-11 shrink-0 items-center justify-center rounded-full border">
										<Building2 className="text-primary size-5" />
									</div>

									<div className="min-w-0 flex-1 space-y-1">
										<p className="text-muted-foreground mb-3 text-sm">
											Data owning organization
										</p>
										<p
											className={`text-base break-words ${
												project.dataOwningOrganization
													? "font-semibold"
													: "text-muted-foreground text-sm italic"
											}`}
										>
											{project.dataOwningOrganization || "Not specified"}
										</p>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Comments */}
						{project.comments && (
							<Card
								className={`shadow-none transition-colors ${
									showComments
										? "border-primary/30 bg-muted"
										: "border-border bg-muted/30 hover:bg-muted"
								}`}
							>
								<CardContent className={showComments ? "py-4" : "p-1"}>
									<button
										type="button"
										onClick={() => setShowComments((prev) => !prev)}
										className="flex w-full items-center gap-2 text-left text-sm"
										aria-expanded={showComments}
									>
										{showComments ? (
											<ChevronUp className="text-primary size-4 shrink-0" />
										) : (
											<ChevronDown className="text-primary size-4 shrink-0" />
										)}

										<MessageSquare className="text-primary size-4 shrink-0" />
										<span>Comments</span>
									</button>

									{showComments && (
										<p className="text-primary border-border/70 mt-3 border-t pt-3 text-sm leading-6 break-words whitespace-pre-wrap">
											{project.comments}
										</p>
									)}
								</CardContent>
							</Card>
						)}
					</CardContent>

					<div className="flex flex-col gap-3 px-6 pb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:justify-center lg:border-l lg:py-6">
						<Button
							size="lg"
							className="w-full justify-start rounded-xl"
							onClick={() => openEditProjectDialog("general")}
						>
							<SquarePen className="mr-1 size-4" />
							Edit Project
						</Button>

						<Button
							size="lg"
							variant="outline"
							className="w-full justify-start rounded-xl"
							onClick={() => openEditProjectDialog("members")}
						>
							<UserRoundCog className="mr-1 size-4" />
							Manage Members
						</Button>
					</div>
				</Card>

				<EditProjectDialog
					project={project}
					open={editDialogOpen}
					onOpenChange={setEditDialogOpen}
					initialTab={editDialogInitialTab}
				/>

				<Card className="pt-2">
					<Tabs value={activeTab} onValueChange={setActiveTab}>
						<CardHeader className="pb-0">
							<div className="flex w-full items-center justify-between">
								<TabsList className="w-fit">
									<TabsTrigger
										value="samples"
										className="text-lg font-semibold text-gray-500 [&_svg:not([class*='size-'])]:size-5"
									>
										<IconTestPipe />
										Samples
									</TabsTrigger>

									<TabsTrigger
										value="experiments"
										className="text-lg font-semibold text-gray-500 [&_svg:not([class*='size-'])]:size-5"
									>
										<IconMicroscope />
										Experiments
									</TabsTrigger>

									{!project.parentProjectId && (
										<TabsTrigger
											value="subprojects"
											className="text-lg font-semibold text-gray-500 [&_svg:not([class*='size-'])]:size-5"
										>
											<IconSitemap />
											Sub-Projects
										</TabsTrigger>
									)}

									<TabsTrigger
										value="ena-readiness"
										className="text-lg font-semibold text-gray-500 [&_svg:not([class*='size-'])]:size-5"
									>
										<IconClipboardCheck />
										ENA Readiness
									</TabsTrigger>
								</TabsList>

								<div className="flex items-center gap-2">
									{/* Admin global vocabulary */}
									{isSystemAdmin && (
										<VocabulariesDialog
											projectId={projectId}
											dataType={activeTab === "samples" ? "sample" : "assay"}
											isSystemAdmin={true}
										/>
									)}
								</div>
							</div>
						</CardHeader>

						<CardContent className="pt-6">
							<TabsContent value="samples">
								<div className="flex flex-wrap justify-end gap-2 py-8">
									<DownloadTemplateButton type="sample" />
									<UploadTableDialog projectId={projectId} />
								</div>
								<DataTable
									data={samples}
									columns={dynamicColumns}
									onEdit={(sample) => console.log("Edit sample", sample)}
									onDelete={(sample) => console.log("Delete sample", sample)}
									dataType="sample"
									project={project}
									showAddButton={<AddSampleDialog projectId={projectId} />}
									onAssayClick={handleAssayClick}
								/>
							</TabsContent>

							<TabsContent value="experiments">
								{assays.length > 0 ? (
									<Tabs
										value={activeAssayTab ?? assays[0].id}
										onValueChange={setActiveAssayTab}
									>
										<div className="mb-4 flex items-center gap-2">
											<TabsList>
												{assays.map((assay) => (
													<TabsTrigger key={assay.id} value={assay.id}>
														{assay.name}
													</TabsTrigger>
												))}
											</TabsList>

											{!project.parentProjectId && (
												<>
													<AddAssayDialog projectId={projectId} />

													{selectedAssayId && (
														<DeleteAlertButton
															projectId={projectId}
															assayId={selectedAssayId}
															item={{ id: selectedAssayId }}
															entityName="assayTable"
															insideDropdown={false}
															onDeleted={(deletedIds) => {
																const remainingAssays = assays.filter(
																	(assay) => !deletedIds.includes(assay.id)
																);

																setActiveAssayTab(remainingAssays[0]?.id);
															}}
														/>
													)}
												</>
											)}
										</div>

										{assays.map((assay) => (
											<TabsContent key={assay.id} value={assay.id}>
												<Card>
													<CardContent className="pt-6">
														<div className="mb-4 flex flex-wrap justify-end gap-2">
															<DownloadTemplateButton type="experiment" />
															<UploadTableDialog
																projectId={projectId}
																assayId={assay.id}
															/>
														</div>
														<AssayTable assay={assay} project={project} />
													</CardContent>
												</Card>
											</TabsContent>
										))}
									</Tabs>
								) : (
									<div className="flex flex-wrap justify-center gap-2 py-8">
										{project.parentProjectId ? (
											<p className="text-muted-foreground">
												No experiments are linked to this sub-project's samples.
											</p>
										) : (
											<AddAssayDialog projectId={projectId} />
										)}
										<DownloadTemplateButton type="experiment" />
									</div>
								)}
							</TabsContent>

							{!project.parentProjectId && (
								<TabsContent value="subprojects">
									<SubProjectsTable
										subProjects={subProjects}
										onOpen={(subProject) =>
											navigate({
												to: "/projects/$projectId",
												params: { projectId: subProject.id! },
											})
										}
										showAddButton={
											<AddSubProjectDialog parentProjectId={projectId} />
										}
									/>
								</TabsContent>
							)}

							<TabsContent value="ena-readiness">
								<EnaReadiness key={projectId} projectId={projectId} />
							</TabsContent>
						</CardContent>
					</Tabs>
				</Card>
			</div>
		</div>
	);
}
