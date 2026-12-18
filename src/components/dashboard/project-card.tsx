"use client";

import * as React from "react";
import {
	flexRender,
	getCoreRowModel,
	getExpandedRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table";
import type {
	ColumnDef,
	ColumnSizingState,
	ExpandedState,
	SortingState,
} from "@tanstack/react-table";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	ChevronRight,
	FolderOpen,
	GitBranch,
	MoreHorizontal,
	SquarePen,
} from "lucide-react";
import { AddProjectDialog } from "./add-project";
import { DataTableColumnHeader } from "../data-table-column-header";
import { DataTablePagination } from "../data-table-pagination";
import { DataTableViewOptions } from "../data-table-column-toggle";
import type { Project } from "@/lib/types";
import { DeleteAlertButton } from "../delete-alert-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";
import { useQueries } from "@tanstack/react-query";
import {
	getProjectMembers,
	getProjectStorageStatistics,
} from "#/lib/api-keycloak";
import { formatStorage } from "#/lib/data/project-metrics";
import { PROJECT_ROLES } from "#/lib/data/roles";

interface DataTableProps {
	projects: Project[];
	onEdit: (project: Project) => void;
	onDelete: (project: Project) => void;
	onOpen: (project: Project) => void;
}

const COLUMN_TOOLTIPS: Record<string, string> = {
	name: "Short title for the project.",
	role: "Your role in the project. This determines what actions you can perform.",
	members: "Number of members associated with the project.",
	description:
		"Description of the sample (example: Staphylococcus aureus isolated from blood culture.)",
	sampleCount: "Number of samples associated with the project.",
	experimentFiles:
		"Number of files(PE or SE fastq) and total storage used by the project.",
	createdOn: "Date of creation",
	modifiedOn: "Last modification date",
};

function getColumnTooltip(key: string) {
	return COLUMN_TOOLTIPS[key] ?? "";
}

export function ProjectsDataTable({
	projects,
	onEdit,
	onDelete,
	onOpen,
}: DataTableProps) {
	const [sorting, setSorting] = React.useState<SortingState>([]);
	const [globalFilter, setGlobalFilter] = React.useState("");
	const [expanded, setExpanded] = React.useState<ExpandedState>({});
	const [searchExpanded, setSearchExpanded] =
		React.useState<ExpandedState>(true);
	const isSearching = globalFilter.trim().length > 0;
	const projectIds = projects
		.filter((project) => project.id != null)
		.map((project) => String(project.id));

	const tableContainerRef = React.useRef<HTMLDivElement>(null);

	const [columnSizing, setColumnSizing] = React.useState<ColumnSizingState>({});

	const [containerWidth, setContainerWidth] = React.useState(0);

	const columnsInitialized = React.useRef(false);

	const [columnMinSizes, setColumnMinSizes] = React.useState<
		Record<string, number>
	>({});

	React.useEffect(() => {
		const container = tableContainerRef.current;

		if (!container) return;

		const observer = new ResizeObserver(() => {
			setContainerWidth(container.clientWidth);
		});

		observer.observe(container);

		return () => observer.disconnect();
	}, []);

	const storageQueries = useQueries({
		queries: projectIds.map((projectId) => ({
			queryKey: ["project-storage-statistics", projectId],
			queryFn: () => getProjectStorageStatistics(projectId),
			staleTime: 60_000,
		})),
	});

	const membersQueries = useQueries({
		queries: projectIds.map((projectId) => ({
			queryKey: ["projectMembers", projectId],
			queryFn: () => getProjectMembers(projectId),
			staleTime: 60_000,
		})),
	});

	const storageStatsByProjectId = React.useMemo(
		() =>
			new Map(
				projectIds.map((projectId, index) => [projectId, storageQueries[index]])
			),
		[projectIds.join(","), storageQueries]
	);

	const membersByProjectId = React.useMemo(
		() =>
			new Map(
				projectIds.map((projectId, index) => [projectId, membersQueries[index]])
			),
		[projectIds.join(","), membersQueries]
	);

	const { rootProjects, childrenByParent } = React.useMemo(() => {
		const visibleIds = new Set(
			projects
				.filter((project) => project.id != null)
				.map((project) => String(project.id))
		);
		const roots: Project[] = [];
		const children = new Map<string, Project[]>();
		for (const project of projects) {
			const parentId = project.parentProjectId;
			if (parentId != null && visibleIds.has(String(parentId))) {
				const siblings = children.get(String(parentId)) ?? [];
				siblings.push(project);
				children.set(String(parentId), siblings);
			} else {
				// Keep projects visible when the user cannot access their parent.
				roots.push(project);
			}
		}
		return { rootProjects: roots, childrenByParent: children };
	}, [projects]);

	const columns: ColumnDef<Project>[] = [
		{
			accessorKey: "name",
			size: 250,
			maxSize: 1000,
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Title" className="pl-9" />
			),
			cell: ({ row }) => (
				<div
					className="flex w-full min-w-0 items-center gap-2 overflow-hidden"
					style={{ paddingLeft: `${row.depth * 1.5}rem` }}
				>
					{row.getCanExpand() ? (
						<Button
							variant="ghost"
							size="icon"
							className="size-7 shrink-0"
							onClick={(event) => {
								event.stopPropagation();
								row.toggleExpanded();
							}}
						>
							<ChevronRight
								className={cn(
									"transition-transform",
									row.getIsExpanded() && "rotate-90"
								)}
							/>
						</Button>
					) : (
						<span className="size-7 shrink-0" />
					)}

					{row.original.parentProjectId != null && (
						<GitBranch className="text-muted-foreground size-4 shrink-0" />
					)}

					<span
						className="min-w-0 flex-1 truncate font-medium"
						title={row.original.name}
					>
						{row.original.name}
					</span>

					{row.original.parentProjectId != null && (
						<Badge variant="secondary" className="shrink-0">
							Sub-project
						</Badge>
					)}
				</div>
			),
		},
		{
			accessorKey: "role",
			header: "Role",
			cell: ({ row }) => {
				const role = row.original.role;

				if (!role) return null;

				return (
					<Badge className={cn(PROJECT_ROLES[role].color)}>
						{PROJECT_ROLES[role].label}
					</Badge>
				);
			},
		},
		{
			id: "members",
			size: 300,
			maxSize: 300,
			accessorFn: (project) => {
				if (project.id == null) return 0;

				return membersByProjectId.get(String(project.id))?.data?.length ?? 0;
			},
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Members" />
			),
			cell: ({ row }) => {
				if (row.original.id == null) return "-";

				const query = membersByProjectId.get(String(row.original.id));

				if (query?.isPending) return "Loading...";
				if (query?.isError) return "-";

				return query?.data?.length ?? 0;
			},
		},
		{
			accessorKey: "description",
			size: 300,
			maxSize: 300,
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Description" />
			),
			cell: ({ row }) => (
				<div
					className="w-full min-w-0 truncate"
					title={row.original.description || ""}
				>
					{row.original.description || "-"}
				</div>
			),
		},
		{
			accessorKey: "sampleCount",
			size: 300,
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Samples in Project" />
			),
			cell: ({ row }) => row.original.sampleCount ?? 0,
		},

		{
			id: "experimentFiles",
			size: 300,
			accessorFn: (project) => {
				if (project.id == null) return 0;

				return (
					storageStatsByProjectId.get(String(project.id))?.data?.fileCount ?? 0
				);
			},
			header: ({ column }) => (
				<DataTableColumnHeader
					column={column}
					title="Experiment files in Project"
				/>
			),
			cell: ({ row }) => {
				if (row.original.id == null) return "-";

				const query = storageStatsByProjectId.get(String(row.original.id));

				if (query?.isPending) return "Loading...";
				if (query?.isError) return "-";

				const fileCount = query?.data?.fileCount ?? 0;
				const totalBytes = query?.data?.totalBytes ?? 0;

				return (
					<span>
						{fileCount} ({formatStorage(totalBytes).label})
					</span>
				);
			},
		},

		{
			accessorKey: "createdOn",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Created On" />
			),
			cell: ({ row }) =>
				new Date(row.getValue("createdOn")).toISOString().split("T")[0] || "-",
		},
		{
			accessorKey: "modifiedOn",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} title="Modified On" />
			),
			cell: ({ row }) =>
				new Date(row.getValue("modifiedOn")).toISOString().split("T")[0] || "-",
		},
		{
			id: "actions",
			enableHiding: false,
			enableResizing: false,
			cell: ({ row }) => {
				const project = row.original;

				return (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant="ghost"
								size="sm"
								onClick={(event) => event.stopPropagation()}
							>
								<MoreHorizontal size={16} />
							</Button>
						</DropdownMenuTrigger>

						<DropdownMenuContent onClick={(event) => event.stopPropagation()}>
							<DropdownMenuItem
								onClick={() => onOpen(project)}
								className="flex items-center gap-2"
							>
								<FolderOpen />
								Open
							</DropdownMenuItem>

							<DropdownMenuItem
								onClick={() => onEdit(project)}
								className="flex items-center gap-2"
							>
								<SquarePen />
								Edit
							</DropdownMenuItem>

							<DropdownMenuItem asChild>
								<DeleteAlertButton
									projectId={project.id}
									item={{ id: project.id! }}
									entityName="project"
									onDeleted={() => onDelete(project)}
								/>
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				);
			},
		},
	];

	const table = useReactTable({
		data: rootProjects,
		columns: columns.map((column) => {
			const columnId =
				column.id ??
				("accessorKey" in column ? String(column.accessorKey) : "");

			const minSize = columnMinSizes[columnId];

			if (minSize === undefined) return column;

			return {
				...column,
				minSize,
				maxSize: Math.max(minSize, column.maxSize ?? 1000),
			};
		}),
		enableColumnResizing: true,
		columnResizeMode: "onChange",
		onColumnSizingChange: setColumnSizing,

		defaultColumn: {
			size: 150,
			maxSize: 1000,
		},
		getRowId: (project, index) =>
			project.id != null ? String(project.id) : `project-${index}`,
		getSubRows: (project) => childrenByParent.get(String(project.id)),
		enableSubRowSelection: false,
		filterFromLeafRows: true,
		paginateExpandedRows: false,
		initialState: {
			pagination: {
				pageSize: 15,
			},
		},
		state: {
			sorting,
			globalFilter: globalFilter.trim(),
			expanded: isSearching ? searchExpanded : expanded,
			columnSizing,
		},
		onExpandedChange: isSearching ? setSearchExpanded : setExpanded,
		onSortingChange: setSorting,
		onGlobalFilterChange: setGlobalFilter,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getExpandedRowModel: getExpandedRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
	});

	const visibleColumnIds = table
		.getVisibleLeafColumns()
		.map((column) => column.id)
		.join("|");

	React.useLayoutEffect(() => {
		const container = tableContainerRef.current;

		if (!container) return;

		const calculateMinSizes = () => {
			const minSizes: Record<string, number> = {};

			const headers =
				container.querySelectorAll<HTMLElement>("[data-column-id]");

			headers.forEach((header) => {
				const columnId = header.dataset.columnId;

				const content = header.querySelector<HTMLElement>(
					"[data-column-header-content]"
				);

				if (!columnId || !content) return;

				const styles = window.getComputedStyle(header);

				const paddingLeft = parseFloat(styles.paddingLeft) || 0;
				const paddingRight = parseFloat(styles.paddingRight) || 0;

				const resizeHandleWidth = table.getColumn(columnId)?.getCanResize()
					? 10
					: 0;

				minSizes[columnId] = Math.ceil(
					content.getBoundingClientRect().width +
						paddingLeft +
						Math.max(paddingRight, resizeHandleWidth + 4)
				);
			});

			setColumnMinSizes((previous) =>
				JSON.stringify(previous) === JSON.stringify(minSizes)
					? previous
					: minSizes
			);
		};

		calculateMinSizes();

		const observer = new ResizeObserver(calculateMinSizes);

		container
			.querySelectorAll("[data-column-header-content]")
			.forEach((element) => observer.observe(element));

		return () => observer.disconnect();
	}, [table, visibleColumnIds]);

	React.useEffect(() => {
		if (
			!containerWidth ||
			!Object.keys(columnMinSizes).length ||
			columnsInitialized.current
		)
			return;

		const visibleColumns = table.getVisibleLeafColumns();
		const resizableColumns = visibleColumns.filter((column) =>
			column.getCanResize()
		);

		const totalSize = table.getTotalSize();
		const remainingSpace = containerWidth - totalSize;

		if (remainingSpace > 0 && resizableColumns.length > 0) {
			const extraPerColumn = remainingSpace / resizableColumns.length;

			const newSizing: ColumnSizingState = {};

			resizableColumns.forEach((column) => {
				newSizing[column.id] = Math.min(
					column.getSize() + extraPerColumn,
					column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER
				);
			});

			setColumnSizing((previous) => ({
				...previous,
				...newSizing,
			}));
		}

		columnsInitialized.current = true;
	}, [containerWidth, table, columnMinSizes]);

	return (
		<div className="w-full min-w-0 space-y-4">
			<div className="flex items-center justify-between space-x-4">
				<Input
					placeholder="Filter projects..."
					value={globalFilter}
					onChange={(e) => {
						setGlobalFilter(e.target.value);
						setSearchExpanded(true);
					}}
					className="max-w-sm"
				/>
				<DataTableViewOptions table={table} />
				<AddProjectDialog />
			</div>

			<div
				ref={tableContainerRef}
				className="w-full min-w-0 overflow-x-auto rounded-md border"
			>
				<Table
					className="min-w-full table-fixed"
					style={{
						width: table.getTotalSize(),
					}}
				>
					<TableHeader className="bg-muted sticky top-0">
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => (
									<TableHead
										key={header.id}
										data-column-id={header.column.id}
										style={{
											width: header.getSize(),
										}}
										className={cn(
											"group relative",
											header.id === "name" && "pl-7"
										)}
									>
										{header.isPlaceholder ? null : (
											<div
												data-column-header-content
												className="flex w-max shrink-0 items-center gap-1 whitespace-nowrap"
											>
												<Tooltip>
													<TooltipTrigger asChild>
														<div>
															{flexRender(
																header.column.columnDef.header,
																header.getContext()
															)}
														</div>
													</TooltipTrigger>
													<TooltipContent>
														<p>{getColumnTooltip(header.id)}</p>
													</TooltipContent>
												</Tooltip>
											</div>
										)}

										{header.column.getCanResize() && (
											<div
												onMouseDown={header.getResizeHandler()}
												onTouchStart={header.getResizeHandler()}
												onDoubleClick={() => header.column.resetSize()}
												onClick={(event) => event.stopPropagation()}
												className={cn(
													"absolute top-0 right-0 z-10 h-full w-2.5",
													"cursor-col-resize touch-none select-none",
													"after:absolute after:top-0 after:right-0",
													"after:h-full after:w-0.5",
													"after:bg-border after:transition-colors",
													"hover:after:bg-primary",
													header.column.getIsResizing() && "after:bg-primary"
												)}
											/>
										)}
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows.length ? (
							table.getRowModel().rows.map((row) => (
								<TableRow
									key={row.id}
									data-state={row.getIsSelected() && "selected"}
									className="cursor-pointer hover:bg-neutral-300 [&_*]:cursor-pointer"
									onClick={() => onOpen(row.original)}
								>
									{row.getVisibleCells().map((cell) => (
										<TableCell
											key={cell.id}
											className={cell.column.id === "name" ? "pl-6" : ""}
										>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext()
											)}
										</TableCell>
									))}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center hover:bg-neutral-300"
								>
									No results.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>

			<DataTablePagination table={table} pageSizeLabel="Groups per page" />
		</div>
	);
}
