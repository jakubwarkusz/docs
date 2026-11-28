import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import type { TocEntry } from "../source";
import { TableOfContents } from "./toc";
import { TocBar } from "./toc-bar";

export type DocsPageProps = {
	/** Headings from `source.render(page)`. An empty list keeps the column, so pages line up. */
	toc?: TocEntry[];
	tocLabel?: string;
	className?: string;
	children: ReactNode;
};

/**
 * The article and its table of contents. The pair is centred in the panel; the article
 * keeps a reading width and the contents column sticks to the top while the page scrolls.
 * Below `xl` the column gives way to a card stuck to the top of the page.
 */
export function DocsPage({ toc = [], tocLabel, className, children }: DocsPageProps) {
	return (
		<div data-docs-page className={cn("mx-auto w-full max-w-176 xl:max-w-264", className)}>
			{toc.length ? (
				// The negative top cancels the scroll area's padding, leaving a small gap above.
				<TocBar
					toc={toc}
					{...(tocLabel ? { label: tocLabel } : {})}
					className="sticky -top-7 mb-8 lg:-top-11 xl:hidden"
				/>
			) : null}
			<div className="grid xl:grid-cols-[minmax(0,44rem)_13rem] xl:justify-between xl:gap-x-12">
				<article data-docs-content className="min-w-0">
					{children}
				</article>
				<aside className="hidden xl:block">
					<div className="sticky top-0 flex max-h-[calc(100svh-8rem)] flex-col">
						<TableOfContents toc={toc} {...(tocLabel ? { label: tocLabel } : {})} />
					</div>
				</aside>
			</div>
		</div>
	);
}
