import type { MouseEvent } from "react";
import type { TocEntry } from "../source";

/** Where the page stands on one frame, in viewport pixels. */
export type Reading = {
	/** Top of the reading area: the scroll area's top plus the headings' `scroll-margin-top`. */
	top: number;
	bottom: number;
	/** Top of each heading; a section runs from its heading to the next one. */
	starts: number[];
	/** Bottom of the article, where the last section ends. */
	end: number;
	/** How far the scroll area has scrolled, from 0 to 1. */
	progress: number;
};

/** Index of the section being read: the last heading at or above the reading line. */
export function currentSection(reading: Reading): number {
	let index = -1;
	reading.starts.forEach((start, position) => {
		if (start <= reading.top + 1) index = position;
	});
	return index;
}

/**
 * Calls `onFrame` with the reading state once per animation frame while the page scrolls
 * or resizes, and once at the start. Reads layout only, so it never forces extra layout.
 */
export function watchReading(
	anchor: HTMLElement,
	toc: TocEntry[],
	onFrame: (reading: Reading) => void,
): () => void {
	const area = anchor.closest<HTMLElement>("[data-scroll-area]");
	const content =
		anchor.closest("[data-docs-page]")?.querySelector<HTMLElement>("[data-docs-content]") ??
		document.body;
	const headings = toc
		.map((entry) => document.getElementById(entry.id))
		.filter((heading): heading is HTMLElement => heading !== null);

	let frame = 0;
	const update = () => {
		frame = 0;
		const box = area ? area.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
		const margin = headings[0]
			? Number.parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0
			: 0;
		const scroller = area ?? document.documentElement;
		const range = scroller.scrollHeight - scroller.clientHeight;
		onFrame({
			top: box.top + margin,
			bottom: box.bottom,
			starts: headings.map((heading) => heading.getBoundingClientRect().top),
			end: content.getBoundingClientRect().bottom,
			progress: range > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / range)) : 1,
		});
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};

	update();
	const target: HTMLElement | Window = area ?? window;
	target.addEventListener("scroll", schedule, { passive: true });
	const observer = new ResizeObserver(schedule);
	observer.observe(content);
	return () => {
		cancelAnimationFrame(frame);
		target.removeEventListener("scroll", schedule);
		observer.disconnect();
	};
}

/** Scrolls to a heading the way an anchor would, smoothly unless motion is reduced. */
export function jumpTo(event: MouseEvent<HTMLAnchorElement>, id: string): boolean {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
		return false;
	const target = document.getElementById(id);
	if (!target) return false;
	event.preventDefault();
	const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
	window.history.replaceState(null, "", `#${id}`);
	return true;
}
