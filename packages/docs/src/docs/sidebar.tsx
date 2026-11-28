"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Brand } from "../components/brand";
import { ArrowUpRightIcon, GitHubIcon, SearchIcon } from "../components/icons";
import { Status } from "../components/status";
import { ThemeSwitch } from "../components/theme-switch";
import { useSearch } from "../search";
import { githubUrl } from "../site";
import { useSite } from "../site-context";
import type { TreeNode } from "../source";

/**
 * Rows sit flush with no gap between them, so the pointer never falls between two links.
 * The link is the hit area; a pixel of padding on each side keeps the drawn rows apart.
 */
const HIT = "group block py-px outline-none";

const ROW =
	"flex h-8 w-full items-center gap-2 rounded-lg px-2 text-sm transition-[color,background-color,box-shadow] duration-150 group-focus-visible:ring-2 group-focus-visible:ring-fd-ring";

const IDLE = "text-fd-foreground/70 group-hover:bg-fd-accent group-hover:text-fd-foreground";

const CURRENT = "docs-current text-fd-foreground";

const ICON_BUTTON =
	"flex size-8 items-center justify-center rounded-lg text-fd-foreground/70 outline-none transition-[color,background-color,scale] duration-150 hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.96]";

function PageRow({
	href,
	current,
	onNavigate,
	children,
}: {
	href: string;
	current: boolean;
	onNavigate?: () => void;
	children: ReactNode;
}) {
	return (
		<Link
			href={href}
			onClick={onNavigate}
			aria-current={current ? "page" : undefined}
			className={HIT}
		>
			<span className={`${ROW} ${current ? CURRENT : IDLE}`}>{children}</span>
		</Link>
	);
}

function Nodes({
	nodes,
	pathname,
	onNavigate,
}: {
	nodes: TreeNode[];
	pathname: string;
	onNavigate?: () => void;
}) {
	return (
		<ul className="flex flex-col">
			{nodes.map((node, index) => {
				if (node.type === "section") {
					return (
						<li key={`section-${node.title}`} className={index > 0 ? "pt-6" : ""}>
							<h2 className="px-2 pb-1.5 text-xs font-medium text-fd-muted-foreground">
								{node.title}
							</h2>
						</li>
					);
				}
				if (node.type === "link") {
					return (
						<li key={node.href}>
							<a
								href={node.href}
								target="_blank"
								rel="noreferrer noopener"
								className={HIT}
							>
								<span className={`${ROW} ${IDLE}`}>
									<span className="truncate">{node.title}</span>
									<Status
										{...(node.status ? { status: node.status } : {})}
										iconOnly
										className="ms-auto"
									/>
									<ArrowUpRightIcon
										className={`size-3 shrink-0 text-fd-muted-foreground ${node.status ? "" : "ms-auto"}`}
									/>
								</span>
							</a>
						</li>
					);
				}
				if (node.type === "folder") {
					return (
						<li key={`folder-${node.title}`} className="flex flex-col">
							{node.url ? (
								<PageRow
									href={node.url}
									current={pathname === node.url}
									onNavigate={onNavigate}
								>
									<span className="truncate">{node.title}</span>
									<Status
										{...(node.status ? { status: node.status } : {})}
										iconOnly
										className="ms-auto"
									/>
								</PageRow>
							) : (
								<span className="block py-px">
									<span className={`${ROW} text-fd-foreground/70`}>
										<span className="truncate">{node.title}</span>
									</span>
								</span>
							)}
							<div className="ms-4 border-s border-fd-border ps-2">
								<Nodes
									nodes={node.children}
									pathname={pathname}
									onNavigate={onNavigate}
								/>
							</div>
						</li>
					);
				}
				return (
					<li key={node.url}>
						<PageRow
							href={node.url}
							current={pathname === node.url}
							onNavigate={onNavigate}
						>
							<span className="truncate">{node.title}</span>
							<Status
								{...(node.status ? { status: node.status } : {})}
								iconOnly
								className="ms-auto"
							/>
						</PageRow>
					</li>
				);
			})}
		</ul>
	);
}

export function Sidebar({ tree, onNavigate }: { tree: TreeNode[]; onNavigate?: () => void }) {
	const site = useSite();
	const pathname = usePathname();
	const { setOpen } = useSearch();

	return (
		<div className="flex h-full flex-col">
			<div className="flex h-14 shrink-0 items-center justify-between px-3">
				<Link
					href="/"
					onClick={onNavigate}
					aria-label={`${site.name} home`}
					className="flex h-8 items-center rounded-lg px-2 text-[0.9375rem] outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
				>
					<Brand />
				</Link>
				{onNavigate ? null : (
					<button
						type="button"
						aria-label="Search the docs"
						aria-keyshortcuts="Meta+K Control+K"
						onClick={() => setOpen(true)}
						className={ICON_BUTTON}
					>
						<SearchIcon className="size-4" />
					</button>
				)}
			</div>
			<nav
				aria-label="Documentation"
				className="docs-scroll min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-6"
			>
				<Nodes nodes={tree} pathname={pathname} {...(onNavigate ? { onNavigate } : {})} />
			</nav>
			<div className="flex shrink-0 items-center justify-between px-3 pt-2 pb-4">
				<a
					href={githubUrl(site)}
					target="_blank"
					rel="noreferrer noopener"
					aria-label="GitHub"
					className={ICON_BUTTON}
				>
					<GitHubIcon className="size-4" />
				</a>
				<ThemeSwitch />
			</div>
		</div>
	);
}
