"use client";

import type { ReactNode } from "react";
import { copyText } from "../lib/clipboard";
import { HashIcon } from "./icons";

/**
 * The text of a heading as a link to its own section. A click jumps there as usual and
 * also copies the section's URL, quietly: the jump is the visible feedback.
 */
export function HeadingLink({ id, children }: { id: string; children: ReactNode }) {
	return (
		<a
			href={`#${id}`}
			onClick={() => {
				void copyText(`${location.origin}${location.pathname}#${id}`);
			}}
			className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
		>
			{children}
			<HashIcon
				aria-hidden
				className="ms-1.5 inline-block size-[0.8em] align-[-0.05em] text-fd-muted-foreground opacity-0 transition-opacity duration-150 group-hover/heading:opacity-100 group-focus-within/heading:opacity-100"
			/>
		</a>
	);
}
