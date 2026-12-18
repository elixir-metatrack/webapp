import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
	BookOpen,
	ChevronLeft,
	ChevronRight,
	ClipboardList,
	Menu,
	X,
} from "lucide-react";

import {
	isDocumentationSectionId,
	sections,
	type DocumentationSectionId,
} from "@/content/get-started/sections";

import { MarkdownContent } from "@/components/documentation/markdown-content";

type GetStartedSearch = {
	section?: DocumentationSectionId;
};

export const Route = createFileRoute("/get-started")({
	validateSearch: (search: Record<string, unknown>): GetStartedSearch => {
		return {
			section: isDocumentationSectionId(search.section)
				? search.section
				: undefined,
		};
	},
	component: RouteComponent,
});

function RouteComponent() {
	const [sidebarOpen, setSidebarOpen] = useState(false);

	const { section } = Route.useSearch();
	const navigate = Route.useNavigate();

	const activeSectionIndex = Math.max(
		0,
		sections.findIndex((item) => item.id === section)
	);

	const activeSection = sections[activeSectionIndex]!;
	const previousSection = sections[activeSectionIndex - 1];
	const nextSection = sections[activeSectionIndex + 1];

	const setActiveSectionIndex = (index: number) => {
		const next = sections[index];

		if (!next) return;

		void navigate({
			search: (prev) => ({
				...prev,
				section: next.id,
			}),
		});
	};

	return (
		<div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
			{/* Page header */}
			<div className="mb-10 border-b pb-8">
				<div className="text-muted-foreground mb-3 flex items-center gap-2 text-sm">
					<BookOpen className="size-4" />
					Documentation
					<ChevronRight className="size-4" />
					Get Started
				</div>

				<h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
					Get Started with Metatrack
				</h1>

				<p className="text-muted-foreground max-w-3xl text-lg">
					Learn how to use the Metatrack to organize your research projects,
					register samples, manage sequencing data and collaborate with
					researchers.
				</p>
			</div>

			{/* Mobile sidebar toggle */}
			<div className="mb-5 lg:hidden">
				<button
					onClick={() => setSidebarOpen(!sidebarOpen)}
					className="flex w-full items-center justify-between rounded-lg border p-3 text-sm font-medium"
				>
					On this page
					{sidebarOpen ? <X className="size-4" /> : <Menu className="size-4" />}
				</button>
			</div>

			<div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
				{/* Sidebar */}
				<aside
					className={`lg:sticky lg:top-20 lg:block lg:h-fit ${
						sidebarOpen ? "block" : "hidden"
					}`}
				>
					<div className="space-y-6">
						<div>
							<h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
								Getting started
							</h2>

							<nav className="space-y-1">
								{sections.map((section, index) => {
									const isActive = index === activeSectionIndex;

									return (
										<button
											key={section.id}
											onClick={() => {
												setActiveSectionIndex(index);
												setSidebarOpen(false);
											}}
											className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
												isActive
													? "bg-primary/10 text-primary font-medium"
													: "text-muted-foreground hover:bg-muted"
											}`}
										>
											<span className="text-xs opacity-70">
												{String(index + 1).padStart(2, "0")}
											</span>

											{section.title}
										</button>
									);
								})}
							</nav>
						</div>

						<div className="bg-muted/30 rounded-lg border p-4">
							<div className="mb-2 flex items-center gap-2">
								<BookOpen className="text-primary size-4" />
								<span className="text-sm font-semibold">Need help?</span>
							</div>
							<p className="text-muted-foreground text-xs leading-5">
								Contact the{" "}
								<Link
									to="/help-and-support"
									className="text-blue-600 hover:underline"
								>
									Metatrack support team
								</Link>{" "}
								if you need assistance using the platform.
							</p>
						</div>
					</div>
				</aside>

				{/* Main content */}
				<main className="min-w-0">
					<div className="mb-8 flex items-center justify-between">
						<div className="text-muted-foreground flex items-center gap-2 text-sm">
							<ClipboardList className="size-4" />
							Getting started guide
						</div>
						<span className="text-muted-foreground text-xs">
							Last updated: 3 November 2026
						</span>
					</div>

					{/* Markdown content */}
					<MarkdownContent content={activeSection.content} />

					{/* Next chapter */}
					<div className="mt-12 flex items-center justify-between border-t pt-6">
						{previousSection ? (
							<button
								onClick={() => setActiveSectionIndex(activeSectionIndex - 1)}
								className="hover:bg-muted inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium"
							>
								<ChevronLeft className="size-4" />
								{previousSection.title}
							</button>
						) : (
							<div />
						)}

						{nextSection && (
							<div className="text-right">
								<span className="text-muted-foreground mb-2 block text-xs">
									NEXT SECTION
								</span>

								<button
									onClick={() => setActiveSectionIndex(activeSectionIndex + 1)}
									className="hover:bg-muted inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium"
								>
									{nextSection.title}
									<ChevronRight className="size-4" />
								</button>
							</div>
						)}
					</div>
				</main>
			</div>
		</div>
	);
}
