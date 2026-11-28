"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "../components/icons";
import { cn } from "../lib/cn";
import type { TocEntry } from "../source";
import { currentSection, jumpTo, watchReading } from "./reading";

const INDENT = 12;

/** Same hit area as the sidebar: flush links, a pixel of padding keeps the rows apart. */
const HIT = "group block py-px outline-none";

const ROW =
	"block h-8 w-full truncate rounded-lg pe-2 text-sm leading-8 transition-[color,background-color,box-shadow] duration-150 group-focus-visible:ring-2 group-focus-visible:ring-fd-ring";

/** Reading progress drawn on the icon grid: 16px, a 1.5px stroke with round ends. */
function ProgressRing({ ringRef }: { ringRef: React.Ref<SVGCircleElement> }) {
	return (
		<svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-4 shrink-0 -rotate-90">
			<circle cx="8" cy="8" r="5.75" stroke="var(--color-fd-border)" strokeWidth="1.5" />
			<circle
				ref={ringRef}
				cx="8"
				cy="8"
				r="5.75"
				pathLength={1}
				strokeDasharray="1"
				strokeDashoffset="1"
				stroke="var(--color-fd-foreground)"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}

/**
 * The table of contents for screens too narrow for its column: a card stuck to the top of
 * the page with the reading progress and the section being read, which opens a plain list
 * of sections styled like the sidebar.
 */
export function TocBar({
	toc,
	label = "On this page",
	className,
}: {
	toc: TocEntry[];
	label?: string;
	className?: string;
}) {
	const barRef = useRef<HTMLDivElement>(null);
	const ringRef = useRef<SVGCircleElement>(null);
	const [current, setCurrent] = useState(-1);
	const [open, setOpen] = useState(false);
	const panel = useId();
	const min = Math.min(...toc.map((entry) => entry.depth));

	useEffect(() => {
		const bar = barRef.current;
		if (!bar) return;
		return watchReading(bar, toc, (reading) => {
			// A round cap on a zero-length dash still draws a dot, so the ring hides at 0.
			const ring = ringRef.current;
			if (ring) {
				ring.style.strokeDashoffset = String(1 - reading.progress);
				ring.style.opacity = reading.progress > 0.005 ? "1" : "0";
			}
			setCurrent(currentSection(reading));
		});
	}, [toc]);

	// Closes on Escape and on a press outside the card.
	useEffect(() => {
		if (!open) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") setOpen(false);
		};
		const onPointer = (event: PointerEvent) => {
			if (!barRef.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("keydown", onKey);
		document.addEventListener("pointerdown", onPointer);
		return () => {
			document.removeEventListener("keydown", onKey);
			document.removeEventListener("pointerdown", onPointer);
		};
	}, [open]);

	if (!toc.length) return null;
	const title = toc[current]?.title;

	return (
		// Only the bar's own height stays in the page; the list opens over the content, so
		// opening and closing it never moves the text a jump has just scrolled to.
		<div ref={barRef} data-open={open ? "" : undefined} className={cn("z-10 h-11", className)}>
			<div className="docs-current absolute inset-x-0 top-0 rounded-xl">
				<button
					type="button"
					aria-expanded={open}
					aria-controls={panel}
					aria-label={title ? `${label}: ${title}` : label}
					onClick={() => setOpen((value) => !value)}
					className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
				>
					<ProgressRing ringRef={ringRef} />
					<span
						key={title ?? ""}
						className={cn(
							"docs-toc-title min-w-0 truncate",
							title ? "text-fd-foreground" : "text-fd-muted-foreground",
						)}
					>
						{title ?? label}
					</span>
					<ChevronDownIcon className="ms-auto size-4 shrink-0 text-fd-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] in-data-open:rotate-180" />
				</button>
				<div
					id={panel}
					inert={!open}
					className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.2,0,0,1)] in-data-open:grid-rows-[1fr] motion-reduce:transition-none"
				>
					<div className="min-h-0 overflow-hidden">
						<nav aria-label={label} className="border-t border-fd-border">
							<ol className="docs-scroll flex max-h-[60svh] flex-col overflow-y-auto overscroll-contain p-1.5">
								{toc.map((entry, index) => (
									<li key={entry.id}>
										<a
											href={`#${entry.id}`}
											onClick={(event) => {
												if (jumpTo(event, entry.id)) setOpen(false);
											}}
											aria-current={
												index === current ? "location" : undefined
											}
											className={HIT}
										>
											<span
												style={{
													paddingInlineStart:
														8 + (entry.depth - min) * INDENT,
												}}
												className={cn(
													ROW,
													index === current
														? "bg-fd-accent text-fd-foreground"
														: "text-fd-foreground/70 group-hover:bg-fd-accent group-hover:text-fd-foreground",
												)}
											>
												{entry.title}
											</span>
										</a>
									</li>
								))}
							</ol>
						</nav>
					</div>
				</div>
			</div>
		</div>
	);
}
