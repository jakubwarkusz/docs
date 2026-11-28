import type { CSSProperties, ReactNode } from "react";
import { cn } from "../lib/cn";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONES: Record<Exclude<BadgeTone, "neutral">, string> = {
	info: "var(--color-info)",
	success: "var(--color-success)",
	warning: "var(--color-warning)",
	danger: "var(--color-danger)",
};

/**
 * A short label inside text, such as a version or `beta`. Neutral by default; a tone tints
 * the text and adds a faint background of the same colour.
 *
 * ```mdx
 * Added in <Badge>v2.1</Badge>. <Badge tone="warning">beta</Badge>
 * ```
 */
export function Badge({
	tone = "neutral",
	className,
	children,
}: {
	/** Colour of the label; `neutral` stays grey. */
	tone?: BadgeTone;
	className?: string;
	children: ReactNode;
}) {
	const color = tone === "neutral" ? undefined : TONES[tone];
	return (
		<span
			style={color ? ({ "--tone": color } as CSSProperties) : undefined}
			className={cn(
				"inline-flex h-5 items-center rounded-md px-1.5 align-[0.1em] text-xs leading-none font-medium whitespace-nowrap",
				color
					? "bg-[color-mix(in_oklab,var(--tone)_12%,transparent)] text-(--tone)"
					: "bg-fd-foreground/6 text-fd-muted-foreground",
				className,
			)}
		>
			{children}
		</span>
	);
}
