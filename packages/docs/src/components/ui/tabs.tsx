"use client";

import { Tabs as Base } from "@base-ui/react/tabs";
import { type ComponentProps, createContext, type ReactNode, use, useRef } from "react";

import { cn } from "../../lib/cn";
import { ScrollArea } from "./scroll-area";

type Variant = "underline" | "pill";

const VariantContext = createContext<Variant>("underline");

const EASE = "cubic-bezier(0.2, 0, 0, 1)";

/**
 * Root of a tab set. Pass `value` and `onValueChange` to control it, or `defaultValue`. When
 * the panels differ in height, the set grows or shrinks to the new one in step with the
 * indicator instead of jumping, so the page below doesn't lurch.
 */
export function Tabs({
	className = "",
	onValueChange,
	...props
}: Omit<ComponentProps<typeof Base.Root>, "className"> & {
	className?: string;
}) {
	const root = useRef<HTMLDivElement>(null);
	const running = useRef<Animation | null>(null);

	const resize: typeof onValueChange = (value, details) => {
		onValueChange?.(value, details);
		const element = root.current;
		if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const from = element.getBoundingClientRect().height;
		running.current?.cancel();
		// The new panel is in the DOM by the next frame, before it is painted.
		requestAnimationFrame(() => {
			const to = element.getBoundingClientRect().height;
			if (Math.abs(to - from) < 1) return;
			const overflow = element.style.overflow;
			element.style.overflow = "hidden";
			const animation = element.animate([{ height: `${from}px` }, { height: `${to}px` }], {
				duration: 300,
				easing: EASE,
			});
			running.current = animation;
			const done = () => {
				if (running.current === animation) running.current = null;
				element.style.overflow = overflow;
			};
			animation.addEventListener("finish", done, { once: true });
			animation.addEventListener("cancel", done, { once: true });
		});
	};

	return (
		<Base.Root
			ref={root}
			className={cn("flex min-w-0 flex-col gap-4", className)}
			onValueChange={resize}
			{...props}
		/>
	);
}

export type TabsListProps = {
	/** `underline` draws a line under the active tab, `pill` a raised pill behind it. */
	variant?: Variant;
	/** Stretch the tabs to share the full width. */
	fill?: boolean;
	/** Select a tab as soon as it gets keyboard focus, not only on Enter or Space. */
	activateOnFocus?: boolean;
	"aria-label"?: string;
	className?: string;
	children: ReactNode;
};

/**
 * The row of tabs, with one indicator under all of them that slides to the active tab. The
 * row scrolls sideways with faded edges when the tabs do not fit.
 */
export function TabsList({
	variant = "underline",
	fill = false,
	activateOnFocus = false,
	"aria-label": ariaLabel,
	className = "",
	children,
}: TabsListProps) {
	const pill = variant === "pill";
	return (
		<VariantContext value={variant}>
			<ScrollArea
				orientation="horizontal"
				fade={24}
				scrollbar="hidden"
				className={cn(
					pill
						? "w-fit max-w-full rounded-[10px] bg-fd-muted shadow-[inset_0_1px_2px_oklch(0%_0_0/7%)]"
						: "w-full shadow-[inset_0_-1px_0_var(--color-fd-border)]",
					fill && "w-full",
					className,
				)}
				contentClassName={pill ? "p-0.5" : ""}
			>
				<Base.List
					aria-label={ariaLabel}
					activateOnFocus={activateOnFocus}
					className={`relative flex ${fill ? "w-full *:flex-1" : "w-max"} ${pill ? "gap-0" : "gap-1"}`}
				>
					{children}
					<Base.Indicator
						data-tabs-indicator
						renderBeforeHydration
						className={
							pill
								? "absolute top-(--active-tab-top) left-(--active-tab-left) z-0 h-(--active-tab-height) w-(--active-tab-width) rounded-lg bg-linear-to-b from-(--control-raised-top) to-(--control-raised-bottom) shadow-[0_0_0_1px_var(--control-ring),0_1px_2px_var(--control-shade)] transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
								: "absolute bottom-0 left-(--active-tab-left) h-0.5 w-(--active-tab-width) rounded-full bg-fd-foreground transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none"
						}
					/>
				</Base.List>
			</ScrollArea>
		</VariantContext>
	);
}

/** A tab. `value` pairs it with the `TabsPanel` of the same value. */
export type TabProps = Omit<ComponentProps<typeof Base.Tab>, "className" | "children"> & {
	/** Icon before the label. */
	icon?: ReactNode;
	/** Small count after the label, e.g. the number of results. */
	count?: ReactNode;
	className?: string;
	children: ReactNode;
};

export function Tab({ icon, count, className = "", children, ...props }: TabProps) {
	const variant = use(VariantContext);
	const pill = variant === "pill";
	return (
		<Base.Tab
			onFocus={(event) =>
				event.currentTarget.scrollIntoView({
					block: "nearest",
					inline: "nearest",
				})
			}
			className={cn(
				"group/tab relative z-1 flex shrink-0 cursor-default items-center justify-center gap-2 text-sm font-medium whitespace-nowrap text-fd-muted-foreground transition-colors duration-150 outline-none select-none hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-fd-ring data-active:text-fd-foreground data-disabled:pointer-events-none data-disabled:opacity-45 [&>svg]:size-4 [&>svg]:shrink-0",
				pill
					? "h-7 rounded-lg px-3 focus-visible:outline-offset-1"
					: "h-10 rounded-md px-2.5 focus-visible:-outline-offset-2",
				className,
			)}
			{...props}
		>
			{icon}
			{children}
			{count !== undefined && (
				<span className="min-w-5 rounded-full bg-fd-foreground/7 px-1.5 text-center text-xs text-fd-muted-foreground tabular-nums group-data-active/tab:bg-fd-foreground group-data-active/tab:text-fd-background">
					{count}
				</span>
			)}
		</Base.Tab>
	);
}

/**
 * Content of the tab with the same `value`. It swaps at once, and the one leaving hides right
 * away instead of sharing a frame with the new one; the set's height moves instead.
 */
export function TabsPanel({
	className = "",
	...props
}: Omit<ComponentProps<typeof Base.Panel>, "className"> & {
	className?: string;
}) {
	return (
		<Base.Panel
			className={cn(
				"outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fd-ring data-ending-style:hidden",
				className,
			)}
			{...props}
		/>
	);
}
