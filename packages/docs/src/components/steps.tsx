import type { ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * Numbered steps along a line. Each `###` heading inside starts a step, so steps keep their
 * anchors and show up in the table of contents like any other heading.
 *
 * ```mdx
 * <Steps>
 * ### Install the package
 * …
 * ### Wrap the layout
 * …
 * </Steps>
 * ```
 */
export function Steps({ className, children }: { className?: string; children: ReactNode }) {
	return <div className={cn("docs-steps docs-prose", className)}>{children}</div>;
}
