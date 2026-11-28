"use client";

import type { ComponentProps, CSSProperties } from "react";

import { cn } from "../../lib/cn";
import { ScrollArea } from "./scroll-area";

export type TableProps = ComponentProps<"table"> & {
	/** `framed` sets the table in a rounded card with a hairline edge; `plain` has no frame. */
	variant?: "framed" | "plain";
	/** Row height: 44px by default, 36px for `compact`. */
	density?: "default" | "compact";
	/** Keeps the header row in view while the body scrolls; pair it with `maxHeight`. */
	stickyHeader?: boolean;
	/** Height after which the body scrolls, in pixels or any CSS length. */
	maxHeight?: number | string;
	/** Keeps the first column in place while the rest scrolls sideways. */
	pinFirstColumn?: boolean;
};

function track(viewport: HTMLDivElement | null) {
	if (!viewport) return;
	const table = viewport.querySelector("table");
	const update = () => {
		table?.toggleAttribute("data-scrolled-x", viewport.scrollLeft > 0);
		table?.toggleAttribute("data-scrolled-y", viewport.scrollTop > 0);
	};
	update();
	viewport.addEventListener("scroll", update, { passive: true });
	return () => viewport.removeEventListener("scroll", update);
}

/**
 * A data table in a scroll area. It fills the width and grows past it when the content
 * needs more room (cells wrap after 20rem), then scrolls sideways with faded edges. Rows
 * tint on hover, and numbers in right-aligned columns line up. Markdown tables use it too.
 */
export function Table({
	variant = "framed",
	density = "default",
	stickyHeader = false,
	maxHeight,
	pinFirstColumn = false,
	className = "",
	style,
	children,
	...props
}: TableProps) {
	const framed = variant === "framed";
	const limit = typeof maxHeight === "number" ? `${maxHeight}px` : (maxHeight ?? "none");
	return (
		<div
			style={
				{
					"--table-bg": "var(--panel)",
					"--table-max": limit,
					...style,
				} as CSSProperties
			}
			className={cn(
				`min-w-0 ${framed ? "overflow-hidden rounded-xl bg-(--table-bg) shadow-[0_0_0_1px_var(--control-ring)]" : ""}`,
				className,
			)}
		>
			<ScrollArea
				orientation={stickyHeader ? "both" : "horizontal"}
				// A pinned column and a sticky header cast their own shadow on the start edge, and a
				// fade there would dim them, so those edges fade only at the end.
				fade={{
					x: pinFirstColumn ? { end: 24 } : 24,
					y: stickyHeader ? { end: 24 } : 24,
				}}
				edgeButtons={false}
				viewportRef={track}
				className="max-h-(--table-max)"
			>
				<table
					data-density={density}
					data-pin={pinFirstColumn ? "" : undefined}
					data-sticky={stickyHeader ? "" : undefined}
					data-framed={framed ? "" : undefined}
					className="group/table w-max min-w-full border-separate border-spacing-0 text-left text-sm text-fd-foreground"
					{...props}
				>
					{children}
				</table>
			</ScrollArea>
		</div>
	);
}

export function TableHeader({ className = "", ...props }: ComponentProps<"thead">) {
	return <thead className={className} {...props} />;
}

export function TableBody({ className = "", ...props }: ComponentProps<"tbody">) {
	return <tbody className={cn(`[&>tr:last-child>*]:border-b-0`, className)} {...props} />;
}

export function TableFooter({ className = "", ...props }: ComponentProps<"tfoot">) {
	return (
		<tfoot
			className={cn(`font-medium [&>tr>*]:border-t [&>tr>*]:border-fd-border`, className)}
			{...props}
		/>
	);
}

export function TableRow({ className = "", ...props }: ComponentProps<"tr">) {
	return <tr className={cn(`group/row`, className)} {...props} />;
}

type Align = "left" | "center" | "right";

const aligns: Record<Align, string> = {
	left: "text-left",
	center: "text-center",
	right: "text-right tabular-nums",
};

const cell =
	"border-b border-fd-border bg-(--table-bg) px-3 align-middle first:pl-4 last:pr-4 group-data-[density=compact]/table:h-9 group-data-[density=default]/table:h-11 group-data-pin/table:first:sticky group-data-pin/table:first:left-0 group-data-pin/table:first:z-1 group-data-pin/table:first:transition-shadow group-data-pin/table:first:duration-150 group-data-pin/table:group-data-scrolled-x/table:first:shadow-[8px_0_12px_-10px_oklch(0%_0_0/18%)]";

/** A column heading; `align` sets the column alignment, `right` also lines up digits. */
export function TableHead({
	align = "left",
	className = "",
	...props
}: ComponentProps<"th"> & { align?: Align }) {
	return (
		<th
			scope="col"
			className={cn(
				`${cell} text-[0.8125rem] font-medium whitespace-nowrap text-fd-muted-foreground group-data-sticky/table:sticky group-data-sticky/table:top-0 group-data-sticky/table:z-2 group-data-sticky/table:group-data-scrolled-y/table:shadow-[0_1px_0_var(--color-fd-border),0_6px_10px_-8px_oklch(0%_0_0/14%)] group-data-pin/table:first:z-3 ${aligns[align]}`,
				className,
			)}
			{...props}
		/>
	);
}

export function TableCell({
	align = "left",
	className = "",
	...props
}: ComponentProps<"td"> & { align?: Align }) {
	return (
		<td
			className={cn(
				`${cell} max-w-80 py-2 text-pretty transition-[background-color] duration-150 in-[tbody]:group-hover/row:bg-[color-mix(in_oklab,var(--color-fd-accent)_55%,var(--table-bg))] ${aligns[align]}`,
				className,
			)}
			{...props}
		/>
	);
}

export function TableCaption({ className = "", ...props }: ComponentProps<"caption">) {
	return (
		<caption
			className={cn(
				`caption-bottom px-4 py-3 text-left text-[0.8125rem] text-fd-muted-foreground`,
				className,
			)}
			{...props}
		/>
	);
}
