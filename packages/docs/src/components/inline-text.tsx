import type { ReactNode } from "react";

/**
 * Renders `code` in backticks inside text that arrives as a plain string, such as an MDX
 * attribute, which MDX never parses as Markdown. Anything that is not a string passes through.
 */
export function InlineText({ children }: { children: ReactNode }) {
	if (typeof children !== "string") return children;
	return children.split(/(`[^`]+`)/).map((part, index) =>
		part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
			<code
				key={index}
				className="rounded-[5px] bg-fd-foreground/7 px-[0.3em] py-[0.1em] font-mono text-[0.9em] text-fd-foreground"
			>
				{part.slice(1, -1)}
			</code>
		) : (
			part
		),
	);
}
