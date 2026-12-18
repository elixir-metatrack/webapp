import ReactMarkdown, { type Components } from "react-markdown";
import { MarkdownImage } from "./markdown-image";
import { cn } from "@/lib/utils";

type MarkdownContentProps = {
	content: string;
	compact?: boolean;
	className?: string;
};

function getMarkdownComponents(compact: boolean): Components {
	return {
		h1: ({ children }) => (
			<h1
				className={cn(
					"font-bold tracking-tight",
					compact ? "mb-4 text-2xl" : "mb-5 text-3xl"
				)}
			>
				{children}
			</h1>
		),

		h2: ({ children }) => (
			<h2
				className={cn(
					"scroll-mt-24 border-b pb-2 font-semibold",
					compact ? "mt-6 mb-3 text-lg" : "mt-10 mb-4 text-xl"
				)}
			>
				{children}
			</h2>
		),

		h3: ({ children }) => (
			<h3
				className={cn(
					"font-semibold",
					compact ? "mt-5 mb-2 text-base" : "mt-7 mb-3 text-lg"
				)}
			>
				{children}
			</h3>
		),

		p: ({ children, node }) => {
			const imageCount =
				node?.children?.filter(
					(child) => child.type === "element" && child.tagName === "img"
				).length ?? 0;

			if (imageCount > 0) {
				return (
					<div
						className={cn(
							"grid grid-cols-1 gap-3",
							compact ? "my-3" : "my-6",
							imageCount >= 2 && !compact && "sm:grid-cols-2"
						)}
					>
						{children}
					</div>
				);
			}

			return (
				<p
					className={cn(
						"text-muted-foreground break-words",
						compact ? "mb-3 text-sm leading-6" : "mb-4 leading-7"
					)}
				>
					{children}
				</p>
			);
		},

		ul: ({ children }) => (
			<ul
				className={cn(
					"text-muted-foreground ml-5 list-disc",
					compact ? "mb-4 space-y-1.5 text-sm" : "mb-5 space-y-2"
				)}
			>
				{children}
			</ul>
		),

		ol: ({ children }) => (
			<ol
				className={cn(
					"text-muted-foreground ml-5 list-decimal",
					compact ? "mb-4 space-y-1.5 text-sm" : "mb-5 space-y-2"
				)}
			>
				{children}
			</ol>
		),

		li: ({ children }) => <li className="pl-1">{children}</li>,

		a: ({ href, children }) => (
			<a
				href={href}
				className="text-primary break-words underline underline-offset-4"
			>
				{children}
			</a>
		),

		hr: () => <hr className={cn("border-border", compact ? "my-5" : "my-8")} />,

		input: ({ checked }) => (
			<input
				type="checkbox"
				checked={checked}
				readOnly
				className="accent-primary mr-2"
			/>
		),

		strong: ({ children }) => (
			<strong className="text-foreground font-semibold">{children}</strong>
		),

		img: ({ src, alt }) => (
			<MarkdownImage
				src={typeof src === "string" ? src : undefined}
				alt={alt}
			/>
		),
	};
}

const defaultComponents = getMarkdownComponents(false);
const compactComponents = getMarkdownComponents(true);

export function MarkdownContent({
	content,
	compact = false,
	className,
}: MarkdownContentProps) {
	return (
		<article className={cn("max-w-none min-w-0", className)}>
			<ReactMarkdown
				components={compact ? compactComponents : defaultComponents}
			>
				{content}
			</ReactMarkdown>
		</article>
	);
}
