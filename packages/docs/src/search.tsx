"use client";

import { Cue } from "@wrksz/cue";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useMemo, useState } from "react";
import { HashIcon, PageIcon } from "./components/icons";

/**
 * One result in the search palette: a page, or a section of one (`page` names the page it
 * sits on, and `url` carries the heading's anchor). Build the list with `source.search()`.
 */
export type SearchEntry = {
	url: string;
	title: string;
	/** Title of the page a section belongs to; left out for pages. */
	page?: string;
	/** The page's description, shown under page results. */
	description?: string;
};

type SearchState = { open: boolean; setOpen: (open: boolean) => void };

const SearchContext = createContext<SearchState | null>(null);

export function useSearch(): SearchState {
	const state = use(SearchContext);
	if (!state) throw new Error("useSearch needs <DocsRoot> above it.");
	return state;
}

/**
 * The search palette. Pages are listed straight away; sections join once the reader types,
 * each with its page's name beside it, so a query like "install" lands on the heading itself.
 */
export function SearchProvider({ pages, children }: { pages: SearchEntry[]; children: ReactNode }) {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const state = useMemo(() => ({ open, setOpen }), [open]);
	const docs = pages.filter((entry) => !entry.page);
	const sections = pages.filter((entry) => entry.page);

	return (
		<SearchContext value={state}>
			{children}
			<Cue.Dialog
				open={open}
				onOpenChange={setOpen}
				query={query}
				onQueryChange={setQuery}
				label="Search the docs"
				mobileSheet
			>
				<Cue.Input placeholder="Search the docs" />
				<Cue.List label="Results">
					<Cue.Group id="pages" heading="Pages">
						{docs.map((entry) => (
							<Cue.Item
								key={entry.url}
								id={entry.url}
								label={entry.title}
								onSelect={() => router.push(entry.url)}
							>
								<Cue.Icon>
									<PageIcon />
								</Cue.Icon>
								<Cue.Highlight />
							</Cue.Item>
						))}
					</Cue.Group>
					{query.trim() ? (
						<Cue.Group id="sections" heading="Sections">
							{sections.map((entry) => (
								<Cue.Item
									key={entry.url}
									id={entry.url}
									label={entry.title}
									keywords={entry.page ? [entry.page] : undefined}
									onSelect={() => router.push(entry.url)}
								>
									<Cue.Icon>
										<HashIcon />
									</Cue.Icon>
									<Cue.Highlight />
									<span className="min-w-0 shrink truncate text-sm text-fd-muted-foreground">
										{entry.page}
									</span>
								</Cue.Item>
							))}
						</Cue.Group>
					) : null}
					<Cue.Empty>Nothing matches that.</Cue.Empty>
				</Cue.List>
				<Cue.Footer />
			</Cue.Dialog>
		</SearchContext>
	);
}
