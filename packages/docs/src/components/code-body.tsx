import type { ComponentProps } from "react";
import { cn } from "../lib/cn";
import { ScrollArea } from "./ui/scroll-area";

/** The scrolling `<pre>` of a code block, without its frame, title or copy button. */
export function CodeBody({ className, children, ...props }: ComponentProps<"pre">) {
	return (
		<ScrollArea orientation="horizontal" edgeButtons={false} className="rounded-b-xl">
			<pre {...props} className={cn("docs-code-pre", className)}>
				<code>{children}</code>
			</pre>
		</ScrollArea>
	);
}
