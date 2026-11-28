"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { ArrowRightIcon, SearchIcon } from "../components/icons";
import { Shortcut } from "../components/ui/kbd";
import { useSearch } from "../search";
import { Lead, Title } from "../typography";

const BUTTON =
	"inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-offset-2 focus-visible:ring-offset-fd-background active:scale-[0.97]";

/** A page the reader might have meant. */
export type NotFoundPage = { url: string; title: string };

const words = (text: string) =>
	text
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter((word) => word.length > 1);

/**
 * Pages whose address or title shares words with the missing path, best first: `/docs/instal`
 * finds Installation, `/docs/guides/seo` finds SEO and agents. Words from the last segment
 * weigh most, and pages far behind the best match are left out, so sharing a folder name
 * alone does not make a page a suggestion.
 */
function suggest(path: string, pages: NotFoundPage[], limit: number): NotFoundPage[] {
	const segments = path.split("/").filter(Boolean);
	const last = words(segments.at(-1) ?? "");
	const wanted = words(path).filter((word) => word !== "docs");
	if (!wanted.length) return [];
	const scored = pages
		.map((page) => {
			const have = [...words(page.url), ...words(page.title)];
			const hit = (word: string) =>
				have.includes(word)
					? 2
					: have.some((it) => it.startsWith(word) || word.startsWith(it))
						? 1
						: 0;
			const score = wanted.reduce(
				(total, word) => total + hit(word) * (last.includes(word) ? 3 : 1),
				0,
			);
			return { page, score };
		})
		.filter((entry) => entry.score > 0)
		.toSorted((a, b) => b.score - a.score);
	const best = scored[0]?.score ?? 0;
	return scored
		.filter((entry) => entry.score * 2 >= best)
		.slice(0, limit)
		.map((entry) => entry.page);
}

function enter(ms: number): CSSProperties {
	return { "--docs-enter-delay": `${ms}ms` } as CSSProperties;
}

/**
 * The 404 page: the missing address, the pages it most likely meant, and a way back to the
 * docs or into search. Render it from `app/not-found.tsx`, inside the home layout.
 *
 * ```tsx
 * export default function NotFound() {
 * 	return (
 * 		<HomeLayout site={site}>
 * 			<NotFound pages={source.pages().map((page) => ({ url: page.url, title: page.data.title }))} />
 * 		</HomeLayout>
 * 	);
 * }
 * ```
 */
export function NotFound({
	pages = [],
	home = "/docs",
}: {
	/** Pages to suggest from; usually every page of the source. */
	pages?: NotFoundPage[];
	/** Where "Back to the docs" goes. */
	home?: string;
}) {
	const pathname = usePathname();
	const { setOpen } = useSearch();
	const suggestions = suggest(pathname, pages, 3);

	return (
		<section className="flex w-full max-w-4xl flex-col pt-16 pb-24 sm:pt-24 sm:pb-32">
			<div className="docs-enter flex flex-col gap-2" style={enter(0)}>
				<p className="font-mono text-sm text-fd-muted-foreground tabular-nums">404</p>
				<Title className="text-lg leading-snug tracking-normal">
					This page does not exist
				</Title>
				<Lead className="max-w-xl text-base">
					Nothing lives at{" "}
					<code className="rounded-[5px] bg-fd-card px-[0.3em] py-[0.1em] font-mono text-[0.9em] break-all text-fd-foreground">
						{pathname}
					</code>
					. It may have moved, or the link has a typo.
				</Lead>
			</div>

			<div className="docs-enter mt-6 flex flex-wrap items-center gap-2.5" style={enter(70)}>
				<Link href={home} className={`${BUTTON} control-ink ps-4 pe-3.5`}>
					Back to the docs
					<ArrowRightIcon className="size-4" />
				</Link>
				<button
					type="button"
					onClick={() => setOpen(true)}
					className={`${BUTTON} control-raised text-fd-foreground`}
				>
					<SearchIcon className="size-4" />
					Search
					<Shortcut keys="mod+k" size="sm" className="-me-1" />
				</button>
			</div>

			{suggestions.length ? (
				<div className="docs-enter mt-12 flex max-w-xl flex-col gap-3" style={enter(140)}>
					<p className="text-sm text-fd-muted-foreground">Maybe you meant</p>
					<ul className="flex flex-col overflow-hidden rounded-xl bg-fd-card">
						{suggestions.map((page) => (
							<li
								key={page.url}
								className="border-t border-fd-border/70 first:border-t-0"
							>
								<Link
									href={page.url}
									className="flex items-center justify-between gap-4 px-4 py-3 outline-none transition-colors duration-150 hover:bg-fd-foreground/3 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-fd-ring"
								>
									<span className="flex min-w-0 flex-col">
										<span className="truncate text-[0.9375rem] font-medium text-fd-foreground">
											{page.title}
										</span>
										<span className="truncate font-mono text-xs text-fd-muted-foreground">
											{page.url}
										</span>
									</span>
									<ArrowRightIcon className="size-4 shrink-0 text-fd-muted-foreground" />
								</Link>
							</li>
						))}
					</ul>
				</div>
			) : null}
		</section>
	);
}
