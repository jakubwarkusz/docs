import { Children, isValidElement, type ReactNode } from "react";
import { CodeBody } from "./code-body";
import { CodeTabs } from "./code-tabs";

type FenceProps = {
	"data-title"?: string;
	"data-language"?: string;
	className?: string;
	children?: ReactNode;
};

/**
 * Fenced code blocks shown as tabs, one per block, named by each fence's `title="…"`
 * (or its language when it has none).
 *
 * ```mdx
 * <CodeGroup>
 * ```ts title="app/theme.ts"
 * …
 * ```
 * ```tsx title="app/layout.tsx"
 * …
 * ```
 * </CodeGroup>
 * ```
 */
export function CodeGroup({ label = "Files", children }: { label?: string; children: ReactNode }) {
	const blocks = Children.toArray(children).filter(isValidElement<FenceProps>);

	return (
		<CodeTabs
			label={label}
			tabs={blocks.map((block, index) => {
				const { "data-title": title, "data-language": language, className } = block.props;
				// MDX renders the inner <code> with the inline `code` component; keep only its lines.
				const code = block.props.children;
				const lines = isValidElement<{ children?: ReactNode }>(code)
					? code.props.children
					: code;
				return {
					value: String(index),
					label: title ?? language ?? `Tab ${index + 1}`,
					content: (
						<CodeBody data-language={language} className={className}>
							{lines}
						</CodeBody>
					),
				};
			})}
		/>
	);
}
