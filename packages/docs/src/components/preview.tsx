import { Children, isValidElement, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { CodeGroup } from "./code-group";

type FenceProps = { "data-language"?: string; "data-title"?: string };

/** A fenced code block, as MDX hands it over: the highlighted `<pre>` with its fence props. */
function isFence(node: ReactNode): boolean {
	if (!isValidElement<FenceProps>(node)) return false;
	return "data-language" in node.props || "data-title" in node.props;
}

/**
 * A working example on the card ground with its code underneath. Everything that isn't a fenced
 * code block is the example; the fences below it are the code, as tabs when there are several.
 *
 * ```mdx
 * <Preview>
 * <CopyButton />
 *
 * ```tsx title="copy-button.tsx"
 * …
 * ```
 * </Preview>
 * ```
 */
export function Preview({
	align = "center",
	className,
	children,
}: {
	/** Where the example sits in its area. */
	align?: "center" | "start";
	className?: string;
	children: ReactNode;
}) {
	const nodes = Children.toArray(children);
	const code = nodes.filter(isFence);
	const example = nodes.filter((node) => !isFence(node));

	return (
		<div data-preview className={cn("overflow-hidden rounded-xl bg-fd-card", className)}>
			<div
				className={cn(
					"flex min-h-44 flex-wrap items-center gap-4 p-6 sm:p-10",
					align === "center" ? "justify-center" : "justify-start",
				)}
			>
				{example}
			</div>
			{code.length > 0 ? (
				<div className="border-t border-fd-border [&_[data-code-block]]:rounded-none">
					{code.length > 1 ? <CodeGroup label="Code">{code}</CodeGroup> : code}
				</div>
			) : null}
		</div>
	);
}
