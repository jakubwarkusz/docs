import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { ChevronDownIcon } from "./icons";

/**
 * A closed section for side notes. It is a native `<details>`, so it works without
 * JavaScript, find-in-page opens it, and its content is in the HTML. Browsers that support
 * `::details-content` animate the height; the rest open it at once.
 *
 * ```mdx
 * <Details title="Why not next-themes?">
 * …
 * </Details>
 * ```
 */
export function Details({
	title,
	open = false,
	className,
	children,
}: {
	/** Text on the row that opens the section. */
	title: ReactNode;
	/** Starts open. */
	open?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<details open={open} className={cn("docs-details group rounded-xl bg-fd-card", className)}>
			<summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-xl px-4 py-2.5 text-[0.9375rem] font-medium text-fd-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring [&::-webkit-details-marker]:hidden">
				<ChevronDownIcon className="size-4 shrink-0 -rotate-90 text-fd-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-0 motion-reduce:transition-none" />
				{title}
			</summary>
			<div className="docs-prose px-4 pt-1 pb-4 ps-10.5">{children}</div>
		</details>
	);
}
