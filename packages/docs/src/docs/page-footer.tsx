import Link from "next/link";
import { ArrowRightIcon } from "../components/icons";
import { cn } from "../lib/cn";
import type { ContentPage, Source, TreePage } from "../source";
import { EditPageAction } from "./page-actions";

export type PageFooterProps = {
	source: Source;
	page: ContentPage;
	/** Hide "Edit on GitHub", e.g. for generated pages. */
	edit?: boolean;
	className?: string;
};

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function Neighbour({ page, direction }: { page: TreePage; direction: "previous" | "next" }) {
	const next = direction === "next";
	return (
		<Link
			href={page.url}
			className={cn(
				"flex flex-col gap-1 rounded-xl px-4 py-3.5 shadow-[0_0_0_1px_var(--control-ring)] outline-none transition-colors duration-150 hover:bg-fd-card focus-visible:ring-2 focus-visible:ring-fd-ring",
				next && "col-start-2 items-end text-end",
			)}
		>
			<span className="flex items-center gap-1.5 text-[0.8125rem] text-fd-muted-foreground">
				{next ? null : <ArrowRightIcon className="size-3.5 -scale-x-100" />}
				{next ? "Next" : "Previous"}
				{next ? <ArrowRightIcon className="size-3.5" /> : null}
			</span>
			<span className="text-[0.9375rem] font-medium text-pretty text-fd-foreground">
				{page.title}
			</span>
		</Link>
	);
}

/**
 * The end of a page: "Edit on GitHub" and when the file last changed, then links to the
 * previous and next pages in the sidebar's order.
 */
export function PageFooter({ source, page, edit = true, className }: PageFooterProps) {
	const { previous, next } = source.neighbours(page);
	const updated = source.updated(page);

	return (
		<footer className={cn("mt-16 flex flex-col gap-6", className)}>
			{edit || updated ? (
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
					{edit ? (
						<div className="-ms-2.5">
							<EditPageAction path={page.path} />
						</div>
					) : null}
					{updated ? (
						<p className="text-[0.8125rem] text-fd-muted-foreground">
							Updated{" "}
							<time dateTime={updated.toISOString()}>{DATE.format(updated)}</time>
						</p>
					) : null}
				</div>
			) : null}
			{previous || next ? (
				<nav aria-label="More pages" className="grid gap-3 sm:grid-cols-2">
					{previous ? <Neighbour page={previous} direction="previous" /> : null}
					{next ? <Neighbour page={next} direction="next" /> : null}
				</nav>
			) : null}
		</footer>
	);
}
