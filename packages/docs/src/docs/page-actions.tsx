"use client";

import { Menu } from "@base-ui/react/menu";
import { usePathname } from "next/navigation";
import type { ComponentProps, ReactNode } from "react";
import { type Agent, agentUrl, resolveAgents } from "../agents";
import { AgentLogo, MarkdownLogo } from "../components/agent-logos";
import {
	ArrowUpRightIcon,
	CheckIcon,
	ChevronDownIcon,
	CopyIcon,
	GitHubIcon,
} from "../components/icons";
import { useCopy } from "../lib/clipboard";
import { cn } from "../lib/cn";
import { editUrl } from "../site";
import { useSite } from "../site-context";

/** Agents the Open menu offers when the site names none. */
const OPEN_IN = ["chatgpt", "claude", "grok", "cursor"];

/**
 * Actions sit `gap-2` apart; each reaches 4px past its edges (`after:`), so the hit areas
 * meet in the middle of the gap and the pointer never lands between two of them.
 */
const ACTION =
	"relative flex h-8 shrink-0 after:absolute after:-inset-1 after:content-[''] items-center gap-2 rounded-lg px-2.5 text-sm text-fd-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.97] [&_svg]:size-3.5 [&_svg]:shrink-0";

const VARIANTS = {
	raised: "control-raised",
	ghost: "text-fd-foreground/70 transition-[color,background-color,scale] duration-150 hover:bg-fd-accent hover:text-fd-foreground",
} as const;

type ActionProps = { variant?: keyof typeof VARIANTS; icon?: ReactNode };

export type PageActionProps = ActionProps &
	(({ href: string } & ComponentProps<"a">) | ({ href?: undefined } & ComponentProps<"button">));

export function PageAction({
	variant = "ghost",
	icon,
	className,
	children,
	...props
}: PageActionProps) {
	const classes = cn(ACTION, VARIANTS[variant], className);
	if (props.href !== undefined) {
		const external = /^https?:\/\//.test(props.href);
		return (
			<a
				{...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
				{...(props as ComponentProps<"a">)}
				className={classes}
			>
				{icon}
				{children}
			</a>
		);
	}
	return (
		<button type="button" {...(props as ComponentProps<"button">)} className={classes}>
			{icon}
			{children}
		</button>
	);
}

export function PageActions({ className, ...props }: ComponentProps<"div">) {
	return <div className={cn("flex flex-wrap items-center gap-2", className)} {...props} />;
}

export function EditPageAction({
	path,
	children = "Edit on GitHub",
}: {
	path: string;
	children?: ReactNode;
}) {
	const site = useSite();
	return (
		<PageAction href={editUrl(site, path)} icon={<GitHubIcon />}>
			{children}
		</PageAction>
	);
}

/** This page as Markdown: its path plus `.md`, served by the `withDocs` rewrites. */
function useMarkdownPath(): string {
	return `${usePathname().replace(/\/$/, "")}.md`;
}

/** Copies the page as Markdown, fetched from its `.md` route when clicked. */
export function CopyMarkdownAction({ children = "Copy Markdown" }: { children?: ReactNode }) {
	const path = useMarkdownPath();
	const { copied, copy } = useCopy();

	function onClick() {
		void copy(
			fetch(path).then((response) => {
				if (!response.ok) throw new Error(`${path} answered ${response.status}`);
				return response.text();
			}),
		);
	}

	return (
		<PageAction
			onClick={onClick}
			icon={
				<span className="swap">
					<CopyIcon data-active={copied ? undefined : ""} />
					<CheckIcon data-active={copied ? "" : undefined} />
				</span>
			}
		>
			{children}
		</PageAction>
	);
}

const ITEM =
	"flex h-9 items-center gap-2.5 rounded-lg ps-2.5 pe-2 text-sm text-fd-foreground outline-none select-none data-highlighted:bg-fd-accent [&>svg:first-child]:size-4 [&>svg:first-child]:shrink-0";

function MenuLink({
	href,
	icon,
	children,
}: {
	href: string;
	icon: ReactNode;
	children: ReactNode;
}) {
	return (
		<Menu.LinkItem
			href={href}
			target="_blank"
			rel="noreferrer noopener"
			closeOnClick
			className={ITEM}
		>
			{icon}
			<span className="flex-1">{children}</span>
			<ArrowUpRightIcon className="size-3.5 text-fd-muted-foreground" />
		</Menu.LinkItem>
	);
}

/**
 * "Open" with a menu: the page as Markdown, then each agent with a prompt to read it. The
 * agents come from `agents`, else the site's `openIn`, else ChatGPT, Claude, Grok, Cursor.
 */
export function OpenPageMenu({
	agents,
	prompt = (url) => `Read ${url} so I can ask questions about it.`,
	children = "Open",
}: {
	agents?: (string | Agent)[];
	/** The text each agent gets, from the page's Markdown URL. */
	prompt?: (url: string) => string;
	children?: ReactNode;
}) {
	const site = useSite();
	const path = useMarkdownPath();
	const url = `${site.url.replace(/\/$/, "")}${path}`;
	const offered = resolveAgents(agents ?? site.openIn ?? OPEN_IN);

	return (
		<Menu.Root>
			<Menu.Trigger
				className={cn(
					ACTION,
					VARIANTS.ghost,
					"group data-popup-open:bg-fd-accent data-popup-open:text-fd-foreground",
				)}
			>
				{children}
				<ChevronDownIcon className="transition-[rotate] duration-150 ease-out group-data-popup-open:rotate-180" />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner side="bottom" align="start" sideOffset={6} className="z-50">
					<Menu.Popup className="install-menu flex min-w-56 flex-col rounded-[14px] p-1.5 outline-none">
						<MenuLink href={path} icon={<MarkdownLogo />}>
							View as Markdown
						</MenuLink>
						{offered.map((agent) => (
							<MenuLink
								key={agent.id}
								href={agentUrl(agent, prompt(url))}
								icon={
									agent.logo ? (
										<AgentLogo logo={agent.logo} />
									) : (
										<span className="size-4" />
									)
								}
							>
								Open in {agent.label}
							</MenuLink>
						))}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}
