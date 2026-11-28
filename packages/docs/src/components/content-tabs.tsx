"use client";

import type { ReactNode } from "react";
import { Tab, Tabs, TabsList, TabsPanel } from "./ui/tabs";

/**
 * Tabs around any content, laid out like the page's own prose. Every panel stays in the
 * HTML, so search engines and Markdown exports see all of it.
 */
export function ContentTabs({
	label,
	items,
}: {
	/** Names the tab list for screen readers. */
	label: string;
	items: { value: string; label: ReactNode; content: ReactNode }[];
}) {
	return (
		<Tabs defaultValue={items[0]?.value} className="gap-5">
			<TabsList aria-label={label}>
				{items.map((item) => (
					<Tab key={item.value} value={item.value}>
						{item.label}
					</Tab>
				))}
			</TabsList>
			{items.map((item) => (
				<TabsPanel key={item.value} value={item.value} keepMounted className="docs-prose">
					{item.content}
				</TabsPanel>
			))}
		</Tabs>
	);
}
