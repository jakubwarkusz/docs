"use client";

import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { type CSSProperties, type ReactNode, useRef } from "react";
import { cn } from "../../lib/cn";

type Axis = "x" | "y";
type Edge = "top" | "bottom" | "left" | "right";

const edges: Record<
	Edge,
	{
		axis: Axis;
		direction: 1 | -1;
		path: string;
		place: string;
		shown: string;
	}
> = {
	top: {
		axis: "y",
		direction: -1,
		path: "m4 10 4-4 4 4",
		place: "top-0.5 left-1/2 h-7 w-20 -translate-x-1/2",
		shown: "group-data-[overflow-y-start]/scroll:group-hover/scroll:pointer-events-auto group-data-[overflow-y-start]/scroll:group-hover/scroll:scale-100 group-data-[overflow-y-start]/scroll:group-hover/scroll:opacity-100",
	},
	bottom: {
		axis: "y",
		direction: 1,
		path: "m4 6 4 4 4-4",
		place: "bottom-0.5 left-1/2 h-7 w-20 -translate-x-1/2",
		shown: "group-data-[overflow-y-end]/scroll:group-hover/scroll:pointer-events-auto group-data-[overflow-y-end]/scroll:group-hover/scroll:scale-100 group-data-[overflow-y-end]/scroll:group-hover/scroll:opacity-100",
	},
	left: {
		axis: "x",
		direction: -1,
		path: "m10 4-4 4 4 4",
		place: "top-1/2 left-0.5 h-20 w-7 -translate-y-1/2",
		shown: "group-data-[overflow-x-start]/scroll:group-hover/scroll:pointer-events-auto group-data-[overflow-x-start]/scroll:group-hover/scroll:scale-100 group-data-[overflow-x-start]/scroll:group-hover/scroll:opacity-100",
	},
	right: {
		axis: "x",
		direction: 1,
		path: "m6 4 4 4-4 4",
		place: "top-1/2 right-0.5 h-20 w-7 -translate-y-1/2",
		shown: "group-data-[overflow-x-end]/scroll:group-hover/scroll:pointer-events-auto group-data-[overflow-x-end]/scroll:group-hover/scroll:scale-100 group-data-[overflow-x-end]/scroll:group-hover/scroll:opacity-100",
	},
};

/**
 * A mask that fades an edge while content hides past it. Base UI reports how far the
 * content overflows on each side, so the fade grows in over the first pixels of scroll
 * instead of switching on.
 */
const shade = (axis: Axis, from: number, to: number) => {
	const [start, end, side] =
		axis === "y"
			? ["--scroll-area-overflow-y-start", "--scroll-area-overflow-y-end", "bottom"]
			: ["--scroll-area-overflow-x-start", "--scroll-area-overflow-x-end", "right"];
	return `linear-gradient(to ${side}, transparent 0, #000 min(${from}px, var(${start}, 0px)), #000 calc(100% - min(${to}px, var(${end}, ${to}px))), transparent 100%)`;
};

/** A fade length for one axis: one size for both edges, or a size per edge. */
type EdgeFade = number | false | { start?: number | false; end?: number | false };

function fadeSizes(fade: EdgeFade | undefined): { start: number; end: number } {
	if (typeof fade === "object") return { start: fade.start || 0, end: fade.end || 0 };
	return { start: fade || 0, end: fade || 0 };
}

const reduced = () =>
	typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export type ScrollAreaProps = {
	/** Axis that scrolls. `both` adds a corner where the scrollbars meet. */
	orientation?: "vertical" | "horizontal" | "both";
	/**
	 * Fade length in pixels at edges that hide content: one number for every edge, `{ x, y }`
	 * per axis, or `{ start, end }` per edge, also inside `x` and `y`. `false` turns it off.
	 */
	fade?: EdgeFade | { x?: EdgeFade; y?: EdgeFade };
	/**
	 * Arrows at edges that hide content, shown on hover for fine pointers. Hovering glides
	 * the content, a click jumps by most of a viewport. Their backdrop uses `--scroll-area-bg`.
	 */
	edgeButtons?: boolean;
	/** Pixels per second the content moves at full speed while an edge button is hovered. */
	glideSpeed?: number;
	/** `auto` shows the scrollbar on hover and while scrolling. */
	scrollbar?: "auto" | "always" | "hidden";
	className?: string;
	contentClassName?: string;
	/** Ref callback for the scrolling element, e.g. to read or watch its scroll position. */
	viewportRef?: (element: HTMLDivElement | null) => void | (() => void);
	children: ReactNode;
};

/**
 * A scroll container with its own thin scrollbar, faded edges where content hides and
 * optional edge buttons. The mask covers only the content, never the scrollbar.
 */
export function ScrollArea({
	orientation = "vertical",
	fade = 32,
	edgeButtons = true,
	glideSpeed = 700,
	scrollbar = "auto",
	className = "",
	contentClassName = "",
	viewportRef,
	children,
}: ScrollAreaProps) {
	const viewport = useRef<HTMLDivElement | null>(null);
	const frame = useRef(0);
	const axes: Axis[] =
		orientation === "both" ? ["y", "x"] : orientation === "horizontal" ? ["x"] : ["y"];

	const stop = () => cancelAnimationFrame(frame.current);

	const glide = (axis: Axis, direction: 1 | -1) => {
		stop();
		const element = viewport.current;
		if (!element) return;
		const calm = reduced();
		const start = performance.now();
		let last = start;
		let position = axis === "y" ? element.scrollTop : element.scrollLeft;
		const step = (now: number) => {
			const ramp = Math.min(1, (now - start) / 500);
			position += direction * glideSpeed * (calm ? 1 : ramp * ramp) * ((now - last) / 1000);
			last = now;
			const max =
				axis === "y"
					? element.scrollHeight - element.clientHeight
					: element.scrollWidth - element.clientWidth;
			position = Math.min(max, Math.max(0, position));
			if (axis === "y") element.scrollTop = position;
			else element.scrollLeft = position;
			if (direction > 0 ? position < max : position > 0)
				frame.current = requestAnimationFrame(step);
		};
		frame.current = requestAnimationFrame(step);
	};

	const jump = (axis: Axis, direction: 1 | -1) => {
		const element = viewport.current;
		if (!element) return;
		const distance = (axis === "y" ? element.clientHeight : element.clientWidth) * 0.8;
		element.scrollBy({
			[axis === "y" ? "top" : "left"]: direction * distance,
			behavior: reduced() ? "auto" : "smooth",
		});
	};

	const layers = axes.flatMap((axis) => {
		const perAxis = typeof fade === "object" && ("x" in fade || "y" in fade);
		const { start, end } = fadeSizes(
			perAxis ? (fade as { x?: EdgeFade; y?: EdgeFade })[axis] : (fade as EdgeFade),
		);
		return start || end ? [shade(axis, start, end)] : [];
	});
	const mask: CSSProperties | undefined =
		layers.length > 0
			? {
					maskImage: layers.join(", "),
					maskComposite: layers.length > 1 ? "intersect" : undefined,
					maskRepeat: "no-repeat",
				}
			: undefined;

	const bar = `z-3 flex touch-none opacity-0 transition-opacity duration-300 select-none group-hover/scroll:opacity-100 group-hover/scroll:duration-150 data-scrolling:opacity-100 data-scrolling:duration-150 before:absolute before:rounded-full before:bg-fd-foreground/6 before:opacity-0 before:transition-opacity before:duration-150 pointer-fine:hover:before:opacity-100 motion-reduce:transition-none ${scrollbar === "always" ? "opacity-100" : ""} ${scrollbar === "hidden" ? "hidden" : ""}`;
	const thumb =
		"relative rounded-full bg-fd-foreground/24 pointer-fine:active:bg-fd-foreground/40";

	return (
		<Base.Root className={cn("group/scroll relative flex min-h-0 min-w-0", className)}>
			<Base.Viewport
				ref={(element: HTMLDivElement | null) => {
					viewport.current = element;
					return viewportRef?.(element);
				}}
				style={mask}
				className={`relative min-h-0 min-w-0 flex-1 rounded-[inherit] outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-fd-ring)] ${orientation === "horizontal" ? "overflow-y-hidden!" : "data-has-overflow-y:overscroll-y-contain"} ${orientation === "vertical" ? "overflow-x-hidden!" : "data-has-overflow-x:overscroll-x-contain"}`}
			>
				<Base.Content className={contentClassName}>{children}</Base.Content>
			</Base.Viewport>

			{edgeButtons &&
				(Object.keys(edges) as Edge[])
					.filter((edge) => axes.includes(edges[edge].axis))
					.map((edge) => {
						const { axis, direction, path, place, shown } = edges[edge];
						return (
							<button
								key={edge}
								type="button"
								tabIndex={-1}
								aria-hidden
								onPointerEnter={() => glide(axis, direction)}
								onPointerLeave={stop}
								onClick={() => {
									stop();
									jump(axis, direction);
								}}
								className={`pointer-events-none absolute z-2 flex scale-90 items-center justify-center bg-[radial-gradient(closest-side,var(--scroll-area-bg,var(--panel))_45%,transparent)] text-fd-muted-foreground opacity-0 transition-[opacity,scale,color] duration-150 ease-out hover:text-fd-foreground active:scale-[0.92] pointer-coarse:hidden motion-reduce:transition-none ${place} ${shown}`}
							>
								<svg
									viewBox="0 0 16 16"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.5"
									strokeLinecap="round"
									strokeLinejoin="round"
									aria-hidden
									className="size-3.5"
								>
									<path d={path} />
								</svg>
							</button>
						);
					})}

			{axes.includes("y") && (
				<Base.Scrollbar
					orientation="vertical"
					className={`${bar} my-1.5 w-4 justify-end pr-1 before:top-0 before:right-1.5 before:bottom-0 before:w-1`}
				>
					<Base.Thumb className={`${thumb} mr-0.5 w-1`} />
				</Base.Scrollbar>
			)}
			{axes.includes("x") && (
				<Base.Scrollbar
					orientation="horizontal"
					className={`${bar} mx-1.5 h-4 items-end pb-1 before:right-0 before:bottom-1.5 before:left-0 before:h-1`}
				>
					<Base.Thumb className={`${thumb} mb-0.5 h-1`} />
				</Base.Scrollbar>
			)}
			{orientation === "both" && <Base.Corner />}
		</Base.Root>
	);
}
