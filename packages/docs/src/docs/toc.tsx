"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";
import type { TocEntry } from "../source";
import { jumpTo, type Reading, watchReading } from "./reading";

/** Text indent per heading level below the top one, in pixels. */
const INDENT = 12;
/** Share of an item's height the thumb has to cover before the item counts as read. */
const COVER = 0.5;

type Span = { top: number; bottom: number };
type Range = { from: number; to: number };

/**
 * Projects the visible part of the page onto the list. A point a third of the way through
 * a section lands a third of the way down that section's item, so the thumb moves with the
 * scroll pixel by pixel instead of jumping between items, and the end of a page fills the
 * last items however short their sections are.
 */
function project(reading: Reading, items: Span[]): Span {
	const at = (y: number) => {
		const first = reading.starts[0] ?? reading.end;
		if (y <= first) return items[0]?.top ?? 0;
		for (let index = 0; index < reading.starts.length; index++) {
			const start = reading.starts[index] ?? 0;
			const stop = reading.starts[index + 1] ?? reading.end;
			if (y < stop) {
				const share = stop > start ? (y - start) / (stop - start) : 1;
				const item = items[index];
				return item ? item.top + share * (item.bottom - item.top) : 0;
			}
		}
		return items.at(-1)?.bottom ?? 0;
	};
	return { top: at(reading.top), bottom: at(reading.bottom) };
}

function covered(thumb: Span, items: Span[]): Range | null {
	let from = -1;
	let to = -1;
	items.forEach((item, index) => {
		const overlap = Math.min(item.bottom, thumb.bottom) - Math.max(item.top, thumb.top);
		if (overlap >= (item.bottom - item.top) * COVER) {
			if (from < 0) from = index;
			to = index;
		}
	});
	return from < 0 ? null : { from, to };
}

/**
 * The contents column: headings on a single guide line, like the sidebar's nested pages,
 * with a thumb that slides along the line over the part of the page on screen.
 */
export function TableOfContents({
	toc,
	label = "On this page",
	className,
}: {
	toc: TocEntry[];
	label?: string;
	className?: string;
}) {
	const scrollerRef = useRef<HTMLDivElement>(null);
	const listRef = useRef<HTMLOListElement>(null);
	const thumbRef = useRef<HTMLDivElement>(null);
	const [range, setRange] = useState<Range | null>(null);
	const min = Math.min(...toc.map((entry) => entry.depth));

	// The thumb is written straight to the DOM every frame; React only hears about the
	// read range, which changes a few times per page.
	useEffect(() => {
		const list = listRef.current;
		const scroller = scrollerRef.current;
		if (!list) return;
		let last = "";
		return watchReading(list, toc, (reading) => {
			const thumb = thumbRef.current;
			if (!thumb) return;
			const items = Array.from(list.children, (item) => {
				const element = item as HTMLElement;
				return { top: element.offsetTop, bottom: element.offsetTop + element.offsetHeight };
			});
			const span = project(reading, items);
			const height = Math.max(0, span.bottom - span.top);
			thumb.style.transform = `translateY(${span.top}px)`;
			thumb.style.height = `${height}px`;
			thumb.style.opacity = height > 0.5 ? "1" : "0";

			const next = height > 0.5 ? covered(span, items) : null;
			const key = next ? `${next.from}:${next.to}` : "";
			if (key !== last) {
				last = key;
				setRange(next);
			}

			// Keeps the top of the thumb in view when the list is taller than the column.
			if (scroller && scroller.scrollHeight > scroller.clientHeight) {
				if (span.top < scroller.scrollTop + 8) scroller.scrollTop = span.top - 8;
				else if (span.top > scroller.scrollTop + scroller.clientHeight - 32)
					scroller.scrollTop = span.top - scroller.clientHeight + 32;
			}
		});
	}, [toc]);

	if (!toc.length) return null;

	return (
		<nav aria-label={label} className={cn("flex min-h-0 flex-col", className)}>
			<p className="pb-3 text-xs font-medium text-fd-muted-foreground">{label}</p>
			<div
				ref={scrollerRef}
				className="docs-scroll min-h-0 overflow-y-auto overscroll-contain"
			>
				<div className="relative border-s border-fd-border">
					<div
						ref={thumbRef}
						aria-hidden
						className="docs-toc-thumb absolute top-0 -left-px w-0.5 rounded-full bg-fd-foreground"
					/>
					<ol ref={listRef} className="flex flex-col">
						{toc.map((entry, index) => {
							const active =
								range !== null && index >= range.from && index <= range.to;
							return (
								<li key={entry.id}>
									<a
										href={`#${entry.id}`}
										onClick={(event) => jumpTo(event, entry.id)}
										aria-current={active ? "location" : undefined}
										style={{
											paddingInlineStart: 12 + (entry.depth - min) * INDENT,
										}}
										className={cn(
											"block rounded-sm py-1 text-sm leading-5 text-pretty outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-fd-ring",
											active
												? "text-fd-foreground"
												: "text-fd-muted-foreground hover:text-fd-foreground",
										)}
									>
										{entry.title}
									</a>
								</li>
							);
						})}
					</ol>
				</div>
			</div>
		</nav>
	);
}
