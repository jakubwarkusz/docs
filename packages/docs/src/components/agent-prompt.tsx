"use client";

import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import { type Agent, agentUrl, fillPrompt, resolveAgents } from "../agents";
import { useCopy } from "../lib/clipboard";
import { cn } from "../lib/cn";
import { useSite } from "../site-context";
import {
	ChatGPTLogo,
	ClaudeCodeLogo,
	ClaudeLogo,
	CodexLogo,
	CursorLogo,
	GrokLogo,
} from "./agent-logos";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "./icons";

const LOGOS: Record<NonNullable<Agent["logo"]>, ComponentType<{ className?: string }>> = {
	"claude-code": ClaudeCodeLogo,
	claude: ClaudeLogo,
	codex: CodexLogo,
	chatgpt: ChatGPTLogo,
	cursor: CursorLogo,
	grok: GrokLogo,
};

const ACTION =
	"control-raised inline-flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap text-fd-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.97] motion-reduce:active:scale-100";

/**
 * A ready prompt for an AI agent: a title, a sentence on what it does, a button that copies
 * it and one per agent that opens it there. The prompt itself sits behind "Show prompt", so
 * readers can see what they send. Write it in a fenced block; `{page}` becomes this page as
 * Markdown, `{llms}` and `{llms-full}` the site's agent indexes and `{origin}` the site.
 *
 * ````mdx
 * <AgentPrompt title="Set up themes with an agent">
 * Paste it into an agent working in your repository.
 *
 * ```text
 * Add theme switching with @wrksz/themes. Follow {page} and use {llms} for anything else.
 * ```
 * </AgentPrompt>
 * ````
 */
export function AgentPrompt({
	title,
	prompt = "",
	agents,
	className,
	children,
}: {
	/** What the prompt does, e.g. `Migrate with an AI agent`. */
	title: ReactNode;
	/** The prompt; filled in from the fenced block by the content pipeline. */
	prompt?: string;
	/** Agents to offer, by id or `defineAgent`; defaults to the site's `agents`. */
	agents?: (string | Agent)[];
	className?: string;
	/** A sentence or two under the title. */
	children?: ReactNode;
}) {
	const site = useSite();
	const pathname = usePathname();
	const origin = site.url.replace(/\/$/, "");
	const text = fillPrompt(prompt, { origin, page: `${origin}${pathname.replace(/\/$/, "")}.md` });
	const offered = resolveAgents(agents ?? site.agents);
	const { copied, copy } = useCopy();

	return (
		<section
			data-agent-prompt
			className={cn("flex flex-col gap-3.5 rounded-xl bg-fd-card p-4", className)}
		>
			<div className="flex flex-col gap-1">
				<p className="text-[0.9375rem] font-medium text-fd-foreground">{title}</p>
				{children ? (
					<div className="docs-compact text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
						{children}
					</div>
				) : null}
			</div>

			<div className="flex flex-wrap gap-1.5">
				<button type="button" onClick={() => copy(text)} className={ACTION}>
					<span className="swap size-4">
						<CopyIcon data-active={copied ? undefined : ""} className="size-4" />
						<CheckIcon data-active={copied ? "" : undefined} className="size-4" />
					</span>
					Copy prompt
				</button>
				{offered.map((agent) => {
					const Logo = agent.logo ? LOGOS[agent.logo] : undefined;
					const web = /^https?:\/\//.test(agent.url);
					return (
						<a
							key={agent.id}
							href={agentUrl(agent, text)}
							{...(web ? { target: "_blank", rel: "noreferrer noopener" } : {})}
							className={ACTION}
						>
							{Logo ? <Logo className="size-4 shrink-0" /> : null}
							{agent.label}
						</a>
					);
				})}
			</div>

			<details className="docs-details group -mx-1">
				<summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md px-1 py-0.5 text-[0.8125rem] text-fd-muted-foreground outline-none transition-colors duration-150 select-none hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring [&::-webkit-details-marker]:hidden">
					<ChevronDownIcon className="size-3.5 -rotate-90 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-0 motion-reduce:transition-none" />
					Show prompt
				</summary>
				{/* Padding, not margins: `::details-content` clips, and margins collapse through it. */}
				<div className="px-1 pt-2 pb-px">
					<pre className="rounded-lg bg-(--panel) px-3.5 py-3 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-fd-foreground shadow-[0_0_0_1px_var(--control-ring)]">
						{text}
					</pre>
				</div>
			</details>
		</section>
	);
}
