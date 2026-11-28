"use client";

import { useRef } from "react";
import { cn } from "../lib/cn";
import { useCopy } from "../lib/clipboard";
import { CheckIcon, CopyIcon } from "./icons";

/**
 * The code a reader would paste: every line of the open tab, or of the block when it has
 * no tabs, except the ones a diff removes.
 */
function codeOf(frame: Element | null): string {
	if (!frame) return "";
	const block =
		frame.querySelector("[data-code-panel]:not([hidden]):not([data-hidden])") ?? frame;
	const lines = block.querySelectorAll(".line");
	if (!lines.length) return block.querySelector("pre")?.textContent ?? "";
	return Array.from(lines, (line) =>
		line.classList.contains("remove") ? null : line.textContent,
	)
		.filter((line): line is string => line !== null)
		.join("\n");
}

/** Copies the code of the `[data-code-block]` it sits in. */
export function CopyCode({ className }: { className?: string }) {
	const ref = useRef<HTMLButtonElement>(null);
	const { copied, copy } = useCopy();

	return (
		<button
			ref={ref}
			type="button"
			onClick={() => copy(codeOf(ref.current?.closest("[data-code-block]") ?? null))}
			aria-label={copied ? "Copied" : "Copy code"}
			className={cn(
				"flex size-8 shrink-0 items-center justify-center rounded-lg bg-fd-card text-fd-muted-foreground outline-none transition-[color,background-color,scale] duration-150 hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-96",
				className,
			)}
		>
			<span className="swap size-4">
				<CopyIcon data-active={copied ? undefined : ""} className="size-4" />
				<CheckIcon data-active={copied ? "" : undefined} className="size-4" />
			</span>
		</button>
	);
}
