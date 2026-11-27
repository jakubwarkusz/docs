"use client";

import { Cue } from "@wrksz/cue";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useMemo, useState } from "react";

export type SearchPage = { url: string; title: string };

type SearchState = { open: boolean; setOpen: (open: boolean) => void };

const SearchContext = createContext<SearchState | null>(null);

export function useSearch(): SearchState {
	const state = use(SearchContext);
	if (!state) throw new Error("useSearch needs <DocsRoot> above it.");
	return state;
}

export function SearchProvider({ pages, children }: { pages: SearchPage[]; children: ReactNode }) {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const state = useMemo(() => ({ open, setOpen }), [open]);

	return (
		<SearchContext value={state}>
			{children}
			<Cue.Dialog open={open} onOpenChange={setOpen} label="Search the docs" mobileSheet>
				<Cue.Input placeholder="Search the docs" />
				<Cue.List label="Pages">
					<Cue.Group id="pages" heading="Pages">
						{pages.map((page) => (
							<Cue.Item
								key={page.url}
								id={page.url}
								label={page.title}
								onSelect={() => router.push(page.url)}
							>
								<Cue.Highlight />
							</Cue.Item>
						))}
					</Cue.Group>
					<Cue.Empty>Nothing matches that.</Cue.Empty>
				</Cue.List>
			</Cue.Dialog>
		</SearchContext>
	);
}
