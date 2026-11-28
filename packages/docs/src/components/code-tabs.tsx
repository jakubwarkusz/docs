"use client";

import type { ReactNode } from "react";
import { CopyCode } from "./copy-code";
import { Tab, Tabs, TabsList, TabsPanel } from "./ui/tabs";

export type CodeTab = {
	/** Key of the tab; for package managers it is the manager's name. */
	value: string;
	/** Text on the tab, usually a file name. */
	label: ReactNode;
	/** The tab's code, typically a `CodeBody`. */
	content: ReactNode;
};

/**
 * Code blocks behind tabs in one frame: the tabs take the place of the title bar and the
 * copy button copies the open tab. Every panel stays in the HTML, so all of the code is
 * there for search engines and Markdown exports. Controlled with `value`, otherwise the
 * first tab opens.
 */
export function CodeTabs({
	tabs,
	label,
	value,
	onValueChange,
	persist,
}: {
	tabs: CodeTab[];
	/** Names the tab list for screen readers. */
	label: string;
	value?: string;
	onValueChange?: (value: string) => void;
	/**
	 * Marks the tabs as a saved package manager choice, so `packageManagerScript` can show
	 * the saved tab before hydration. `ready` comes from `usePmReady`.
	 */
	persist?: { registry: string; ready: boolean };
}) {
	return (
		<Tabs
			data-code-block
			data-pm-registry={persist?.registry}
			data-pm-ready={persist?.ready ? "" : undefined}
			{...(value === undefined ? { defaultValue: tabs[0]?.value } : { value })}
			{...(onValueChange
				? { onValueChange: (next: unknown) => onValueChange(String(next)) }
				: {})}
			className="docs-code relative gap-0 overflow-hidden rounded-xl bg-fd-card [--scroll-area-bg:var(--color-fd-card)]"
		>
			<div className="flex items-center border-b border-fd-border pe-1">
				<TabsList aria-label={label} className="min-w-0 flex-1 shadow-none ps-1.5">
					{tabs.map((tab) => (
						<Tab
							key={tab.value}
							value={tab.value}
							{...(persist ? { "data-pm-tab": "", "data-pm": tab.value } : {})}
							className="h-10 px-2.5 font-mono text-[0.8125rem] font-normal"
						>
							{tab.label}
						</Tab>
					))}
				</TabsList>
				<CopyCode />
			</div>
			{tabs.map((tab) => (
				<TabsPanel
					key={tab.value}
					value={tab.value}
					keepMounted
					// Hidden through `data-hidden` in CSS instead, which the pre-paint script can
					// override; Tailwind hides `[hidden]` with an !important it cannot beat.
					hidden={false}
					data-code-panel
					{...(persist ? { "data-pm-panel": "", "data-pm": tab.value } : {})}
					className="focus-visible:-outline-offset-2"
				>
					{tab.content}
				</TabsPanel>
			))}
		</Tabs>
	);
}
