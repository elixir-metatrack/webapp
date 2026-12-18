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
	type LucideIcon,
} from "lucide-react";
import { IconMicroscope, IconTestPipe, IconSitemap } from "@tabler/icons-react";
import { useUser } from "#/hooks/use-user";
import { VocabulariesDialog } from "#/components/vocabulariesDialog";
import { DeleteAlertButton } from "#/components/delete-alert-button";
import { Separator } from "#/components/ui/separator";

export const Route = createFileRoute("/projects/$projectId")({
	component: RouteComponent,
});

function ProjectInfoItem({
	icon: Icon,
	label,
	value,
}: {
	icon: LucideIcon;
	label: string;
	value: string | number | null | undefined;
}) {
	return (
		<div className="flex min-w-0 items-center gap-3">
			<div className="bg-muted/70 text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg border">
				<Icon className="size-6" />
			</div>

			<div className="min-w-0 space-y-0.5">
				<p className="text-muted-foreground text-xs">{label}</p>

				<p className="text-sm font-semibold break-words">
					{value ?? "Not specified"}
				</p>
			</div>
		</div>
	);
}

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
	const [showProjectDetails, setShowProjectDetails] = useState(true);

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
				<Card className="gap-0 rounded-xl py-0 shadow-sm">
					{/* Project header */}
					<CardHeader className="gap-3 px-4 py-3">
						<div className="flex flex-wrap items-center justify-between gap-3">
							{/* Project title */}
							<div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
								<CardTitle className="text-xl font-semibold tracking-tight break-words">
									{project.name}
								</CardTitle>

								{project.parentProjectId && (
									<Badge variant="secondary" className="rounded-full text-xs">
										Sub-project
										{parentProject && (
											<>
												{" of "}

												<Link
													to="/projects/$projectId"
													params={{
														projectId: String(parentProject.id),
													}}
													className="underline underline-offset-4"
												>
													{parentProject.name}
												</Link>
											</>
										)}
									</Badge>
								)}
							</div>

							{/* Project actions */}
							<div className="flex flex-wrap items-center gap-2">
								<Button
									size="sm"
									variant="outline"
									onClick={() => openEditProjectDialog("general")}
								>
									<SquarePen className="size-4" />
									<span className="hidden sm:inline">Edit Project</span>
								</Button>

								<Button
									size="sm"
									variant="outline"
									onClick={() => openEditProjectDialog("members")}
								>
									<UserRoundCog className="size-4" />
									<span className="hidden sm:inline">Manage Members</span>
								</Button>

								<div className="bg-border mx-1 h-6 w-px" />

								<Button
									size="icon"
									variant="ghost"
									className="size-8"
									onClick={() => setShowProjectDetails((prev) => !prev)}
									aria-expanded={showProjectDetails}
									aria-controls="project-details"
									aria-label={
										showProjectDetails
											? "Collapse project details"
											: "Expand project details"
									}
									title={
										showProjectDetails
											? "Collapse project details"
											: "Expand project details"
									}
								>
									<ChevronDown
										className={`size-5 transition-transform duration-200 ${
											showProjectDetails ? "rotate-180" : ""
										}`}
									/>
								</Button>
							</div>
						</div>

						<Separator />

						{/* Project summary - always visible */}
						<div className="xl:divide-border grid grid-cols-2 gap-y-3 sm:grid-cols-3 xl:grid-cols-5 xl:divide-x">
							<div className="xl:pr-4">
								<ProjectInfoItem
									icon={Database}
									label="Samples"
									value={samples.length}
								/>
							</div>

							<div className="xl:px-4">
								<ProjectInfoItem
									icon={FileText}
									label="Experiments"
									value={assays.length}
								/>
							</div>

							<div className="xl:px-4">
								<ProjectInfoItem
									icon={UserRound}
									label="Project owner"
									value={project.ownerUsername}
								/>
							</div>

							<div className="xl:px-4">
								<ProjectInfoItem
									icon={Building2}
									label="Data owning organization"
									value={project.dataOwningOrganization || "Not specified"}
								/>
							</div>

							<div className="xl:pl-4">
								<ProjectInfoItem
									icon={CalendarDays}
									label="Created on"
									value={formatDateToYMD(project.createdOn)}
								/>
							</div>
						</div>
					</CardHeader>

					{/* Expandable project details */}
					<div
						id="project-details"
						inert={!showProjectDetails}
						aria-hidden={!showProjectDetails}
						className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out ${
							showProjectDetails
								? "grid-rows-[1fr] opacity-100"
								: "grid-rows-[0fr] opacity-0"
						}`}
					>
						<div className="min-h-0 overflow-hidden">
							<CardContent className="space-y-3 border-t px-4 py-3">
								{/* Description */}
								<div className="space-y-1">
									<div className="flex items-center gap-2 text-sm font-medium">
										<FileText className="text-muted-foreground size-4" />
										Description
									</div>

									<p className="text-muted-foreground text-sm leading-relaxed break-words whitespace-pre-wrap">
										{project.description || "No description provided."}
									</p>
								</div>

								{/* Detailed description */}
								{project.detailedDescription && (
									<details
										className="group bg-muted/30 rounded-md border"
										open={showDetailedDescription}
										onToggle={(event) =>
											setShowDetailedDescription(event.currentTarget.open)
										}
									>
										<summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium">
											<FileText className="text-muted-foreground size-4" />

											<span className="flex-1">Detailed description</span>

											<ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
										</summary>

										<p className="text-muted-foreground mx-3 border-t py-3 text-sm leading-relaxed break-words whitespace-pre-wrap">
											{project.detailedDescription}
										</p>
									</details>
								)}

								{/* Comments */}
								{project.comments && (
									<details
										className="group bg-muted/30 rounded-md border"
										open={showComments}
										onToggle={(event) =>
											setShowComments(event.currentTarget.open)
										}
									>
										<summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium">
											<MessageSquare className="text-muted-foreground size-4" />

											<span className="flex-1">Comments</span>

											<ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
										</summary>

										<p className="text-muted-foreground mx-3 border-t py-3 text-sm leading-relaxed break-words whitespace-pre-wrap">
											{project.comments}
										</p>
									</details>
								)}
							</CardContent>
						</div>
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
						</CardContent>
					</Tabs>
				</Card>
			</div>
		</div>
	);
}
