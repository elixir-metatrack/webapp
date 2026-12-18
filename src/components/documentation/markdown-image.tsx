import { useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type MarkdownImageProps = {
	src?: string;
	alt?: string;
};

export function MarkdownImage({ src, alt }: MarkdownImageProps) {
	const [isExpanded, setIsExpanded] = useState(false);

	if (!src) return null;

	return (
		<>
			<figure className="my-4">
				<button
					type="button"
					onClick={() => setIsExpanded(true)}
					className="mx-auto block w-full max-w-xl cursor-zoom-in"
					aria-label={`Expand image: ${alt || "Screenshot"}`}
				>
					<img
						src={src}
						alt={alt || ""}
						className="w-full rounded-lg border transition-opacity hover:opacity-90"
						loading="lazy"
					/>
				</button>

				{alt && (
					<figcaption className="text-muted-foreground mt-2 text-center text-xs">
						{alt}
					</figcaption>
				)}
			</figure>

			<Dialog open={isExpanded} onOpenChange={setIsExpanded}>
				<DialogContent
					className="w-fit max-w-[95vw] border-none bg-transparent p-2 shadow-none sm:max-w-[95vw]"
					aria-describedby={undefined}
				>
					<DialogTitle className="sr-only">
						{alt || "Expanded image"}
					</DialogTitle>

					<img
						src={src}
						alt={alt || ""}
						className="max-h-[85vh] max-w-full rounded-lg object-contain"
					/>
				</DialogContent>
			</Dialog>
		</>
	);
}
