"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { Banner } from "../components/banner";
import { Brand } from "../components/brand";
import { SearchIcon } from "../components/icons";
import { useSearch } from "../search";
import { useSite } from "../site-context";
import type { TreeNode } from "../source";
import { Sidebar } from "./sidebar";

const ICON_BUTTON =
	"flex size-10 items-center justify-center rounded-lg text-fd-foreground/80 outline-none transition-[color,background-color,scale] duration-150 hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.96]";

const BAR =
	"origin-center transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)] transform-fill motion-reduce:transition-none";

export function DocsShell({ tree, children }: { tree: TreeNode[]; children: ReactNode }) {
	const site = useSite();
	const pathname = usePathname();
	const { setOpen: setSearch } = useSearch();
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);

	return (
		<div className="docs-ground flex h-svh flex-col overflow-hidden">
			<Banner className="lg:-mb-2 lg:h-11 lg:ps-72 lg:pe-14" />
			<div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
				<aside className="hidden min-h-0 lg:block">
					<Sidebar tree={tree} />
				</aside>

				<div className="flex h-14 shrink-0 items-center justify-between px-2 lg:hidden">
					<Link
						href="/"
						aria-label={`${site.name} home`}
						className="flex h-8 items-center rounded-lg px-2 text-[0.9375rem] outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
					>
						<Brand />
					</Link>
					<div className="flex items-center">
						<button
							type="button"
							aria-label="Search the docs"
							onClick={() => setSearch(true)}
							className={ICON_BUTTON}
						>
							<SearchIcon className="size-4" />
						</button>
						<button
							type="button"
							aria-expanded={open}
							aria-controls="docs-mobile-sidebar"
							aria-label={open ? "Close menu" : "Open menu"}
							onClick={() => setOpen((value) => !value)}
							className={ICON_BUTTON}
						>
							<svg
								viewBox="0 0 16 16"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.5"
								strokeLinecap="round"
								aria-hidden
								className="size-4.5"
							>
								<path
									d="M2.75 5.5h10.5"
									className={`${BAR} ${open ? "translate-y-[2.5px] rotate-45" : ""}`}
								/>
								<path
									d="M2.75 10.5h10.5"
									className={`${BAR} ${open ? "translate-y-[-2.5px] -rotate-45" : ""}`}
								/>
							</svg>
						</button>
					</div>
				</div>

				<div
					data-open={open ? "" : undefined}
					className="pointer-events-none fixed inset-0 z-40 data-open:pointer-events-auto lg:hidden"
				>
					<button
						type="button"
						tabIndex={-1}
						aria-label="Close menu"
						onClick={close}
						className="absolute inset-0 bg-black/20 opacity-0 transition-opacity duration-200 in-data-open:opacity-100"
					/>
					<aside
						id="docs-mobile-sidebar"
						inert={!open}
						className="docs-ground absolute inset-y-0 left-0 w-72 max-w-[85vw] -translate-x-full transition-[translate,box-shadow] duration-300 ease-[cubic-bezier(0.2,0,0,1)] in-data-open:translate-x-0 in-data-open:shadow-xl"
					>
						<Sidebar tree={tree} onNavigate={close} />
					</aside>
				</div>

				<main className="flex min-h-0 min-w-0 flex-1 flex-col px-2 pb-2 lg:py-2 lg:pr-2 lg:pl-0">
					<div className="docs-panel relative min-h-0 flex-1 rounded-xl">
						<div
							key={pathname}
							data-scroll-area
							className="docs-scroll h-full overflow-y-auto overscroll-y-contain rounded-xl px-5 py-10 sm:px-8 lg:px-12 lg:py-14"
						>
							{children}
						</div>
					</div>
				</main>
			</div>
		</div>
	);
}
