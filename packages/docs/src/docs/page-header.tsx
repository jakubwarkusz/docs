import Link from "next/link";
import type { ReactNode } from "react";
import { Status } from "../components/status";
import type { ContentPage, Crumb, Source } from "../source";
import { Lead, Title } from "../typography";
import { CopyMarkdownAction, OpenPageMenu, PageActions } from "./page-actions";

export type PageHeaderContext = { page: ContentPage; defaults: ReactNode };

export type PageHeaderProps = {
	source: Source;
	page: ContentPage;
	actions?: ReactNode | ((context: PageHeaderContext) => ReactNode);
};

function Trail({ crumbs }: { crumbs: Crumb[] }) {
	return (
		<nav aria-label="Breadcrumb">
			<ol className="flex flex-wrap items-center gap-x-1.5 text-sm text-fd-muted-foreground">
				{crumbs.map((crumb, index) => (
					<li key={`${crumb.title}-${index}`} className="flex items-center gap-x-1.5">
						{index > 0 ? (
							<span aria-hidden className="text-fd-muted-foreground/50">
								/
							</span>
						) : null}
						{crumb.url ? (
							<Link
								href={crumb.url}
								className="rounded-sm outline-none transition-colors duration-150 hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring"
							>
								{crumb.title}
							</Link>
						) : (
							crumb.title
						)}
					</li>
				))}
			</ol>
		</nav>
	);
}

export function PageHeader({ source, page, actions }: PageHeaderProps) {
	const crumbs = source.breadcrumbs(page);
	const { title, description, status } = page.data;
	const defaults = (
		<>
			<CopyMarkdownAction />
			<OpenPageMenu />
		</>
	);
	const content =
		typeof actions === "function" ? actions({ page, defaults }) : (actions ?? defaults);

	return (
		<header className="flex flex-col">
			{crumbs.length ? <Trail crumbs={crumbs} /> : null}
			<div className={`flex items-baseline gap-3 ${crumbs.length ? "mt-3" : ""}`}>
				<Title>{title}</Title>
				<Status {...(status ? { status } : {})} className="text-sm" />
			</div>
			{description ? <Lead className="mt-3 max-w-xl">{description}</Lead> : null}
			{content ? <PageActions className="mt-6 -ms-2.5">{content}</PageActions> : null}
		</header>
	);
}
