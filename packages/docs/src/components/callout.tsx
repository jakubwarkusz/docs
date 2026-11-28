import type { ComponentType, CSSProperties, ReactNode } from "react";
import { cn } from "../lib/cn";
import { DangerIcon, InfoIcon, SuccessIcon, WarningIcon } from "./icons";

export type CalloutType = "note" | "info" | "tip" | "warning" | "danger";

const TYPES: Record<CalloutType, { Icon: ComponentType<{ className?: string }>; tone: string }> = {
	note: { Icon: InfoIcon, tone: "var(--color-fd-muted-foreground)" },
	info: { Icon: InfoIcon, tone: "var(--color-info)" },
	tip: { Icon: SuccessIcon, tone: "var(--color-success)" },
	warning: { Icon: WarningIcon, tone: "var(--color-warning)" },
	danger: { Icon: DangerIcon, tone: "var(--color-danger)" },
};

/**
 * A note set apart from the text. By default only the icon carries the colour of its type,
 * so a page full of callouts still reads as one page; `tinted` also tints the card, for
 * notes the reader must not skip. The text stays neutral either way.
 *
 * ```mdx
 * <Callout type="warning" title="Server only">
 * `getTheme` reads cookies, so call it in a Server Component.
 * </Callout>
 * <Callout type="danger" variant="tinted">This deletes the saved theme.</Callout>
 * ```
 */
export function Callout({
	type = "note",
	variant = "plain",
	title,
	className,
	children,
}: {
	/** What kind of note it is; sets the icon and its colour. */
	type?: CalloutType;
	/** `tinted` colours the card with the type's colour too, not only the icon. */
	variant?: "plain" | "tinted";
	/** A short heading in bold above the text. */
	title?: ReactNode;
	className?: string;
	children?: ReactNode;
}) {
	const { Icon, tone } = TYPES[type];
	return (
		<aside
			data-callout={type}
			data-variant={variant}
			style={{ "--tone": tone } as CSSProperties}
			className={cn(
				"docs-callout flex gap-3 rounded-xl px-4 py-3.5",
				variant === "tinted"
					? "bg-[color-mix(in_oklab,var(--tone)_9%,var(--color-fd-card))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tone)_22%,transparent)]"
					: "bg-fd-card",
				className,
			)}
		>
			<Icon className="mt-[0.2em] size-4 shrink-0 text-(--tone)" />
			<div className="min-w-0 flex-1 text-[0.9375rem] leading-relaxed text-fd-foreground">
				{title ? <p className="font-medium">{title}</p> : null}
				{children ? <div className="docs-callout-body">{children}</div> : null}
			</div>
		</aside>
	);
}
