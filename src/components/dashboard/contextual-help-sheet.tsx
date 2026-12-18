import { useState } from "react";
import { Link } from "@tanstack/react-router";

import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";

import { ArrowRight, BookOpen, CircleHelp, FileText } from "lucide-react";

import {
	getDocumentationSection,
	type DocumentationSectionId,
} from "@/content/get-started/sections";

import { MarkdownContent } from "@/components/documentation/markdown-content";

type ContextualHelpSheetProps = {
	section: DocumentationSectionId;
};

export function ContextualHelpSheet({ section }: ContextualHelpSheetProps) {
	const [open, setOpen] = useState(false);

	const documentation = getDocumentationSection(section);

	if (!documentation) return null;

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				className="bg-primary text-primary-foreground fixed top-55 right-0 z-40 flex -translate-y-1/2 flex-col items-center gap-2 rounded-l-lg px-2.5 py-3 shadow-md transition-all duration-200 hover:pr-4"
				aria-label={`Help: ${documentation.title}`}
			>
				<CircleHelp className="size-5" />

				<span className="rotate-180 text-sm font-medium [writing-mode:vertical-rl]">
					Help & Guides
				</span>
			</SheetTrigger>

			<SheetContent
				side="right"
				className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-xl"
			>
				{/* Header */}
				<SheetHeader className="shrink-0 border-b px-5 py-4">
					<SheetTitle className="flex items-center gap-2 text-lg">
						<BookOpen className="text-primary size-5" />
						Help & Guides
					</SheetTitle>

					<SheetDescription>Getting started guide</SheetDescription>
				</SheetHeader>

				{/* Documentation */}
				<div
					key={section}
					className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-5"
				>
					{documentation.content.trim() ? (
						<MarkdownContent content={documentation.content} compact />
					) : (
						<div className="flex flex-col items-center gap-3 py-12 text-center">
							<div className="bg-muted flex size-12 items-center justify-center rounded-full">
								<FileText className="text-muted-foreground size-6" />
							</div>

							<h3 className="font-semibold">Documentation coming soon</h3>

							<p className="text-muted-foreground max-w-xs text-sm">
								The guide for {documentation.title.toLowerCase()} is currently
								under development.
							</p>
						</div>
					)}
				</div>

				{/* Footer */}
				<div className="bg-muted/30 shrink-0 space-y-3 border-t p-5">
					<div className="space-y-1">
						<p className="text-sm font-semibold">Want to learn more?</p>

						<p className="text-muted-foreground text-xs leading-relaxed">
							Explore the complete MetaTrack documentation, including tutorials
							and available resources.
						</p>
					</div>

					<Link
						to="/get-started"
						search={{ section }}
						onClick={() => setOpen(false)}
						className="bg-primary text-primary-foreground hover:bg-primary/90 flex h-9 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors"
					>
						<BookOpen className="size-4" />
						Open Get Started
						<ArrowRight className="ml-auto size-4" />
					</Link>
				</div>
			</SheetContent>
		</Sheet>
	);
}
