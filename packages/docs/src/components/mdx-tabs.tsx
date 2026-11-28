import { Children, isValidElement, type ReactNode } from "react";
import { ContentTabs } from "./content-tabs";

type TabProps = { title: string; children?: ReactNode };

/** One tab of `<Tabs>`; `title` is the text on the tab. Renders nothing on its own. */
export function MdxTab({ children }: TabProps) {
	return <>{children}</>;
}

/**
 * Tabs for any content in MDX, one per `<Tab title="…">`.
 *
 * ```mdx
 * <Tabs>
 * <Tab title="App Router">…</Tab>
 * <Tab title="Pages Router">…</Tab>
 * </Tabs>
 * ```
 */
export function MdxTabs({ label = "Options", children }: { label?: string; children: ReactNode }) {
	const tabs = Children.toArray(children).filter(
		(child): child is React.ReactElement<TabProps> =>
			isValidElement<TabProps>(child) && typeof child.props.title === "string",
	);
	return (
		<ContentTabs
			label={label}
			items={tabs.map((tab, index) => ({
				value: String(index),
				label: tab.props.title,
				content: tab.props.children,
			}))}
		/>
	);
}
