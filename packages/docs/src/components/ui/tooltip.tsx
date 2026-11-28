"use client";

import { Tooltip as Base } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

import { Shortcut } from "./kbd";

export type TooltipProps = {
	content: ReactNode;
	shortcut?: string;
	side?: "top" | "bottom" | "left" | "right";
	align?: "start" | "center" | "end";
	sideOffset?: number;
	delay?: number;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	disabled?: boolean;
	children: ReactElement;
};

export function Tooltip({
	content,
	shortcut,
	side = "top",
	align = "center",
	sideOffset = 8,
	delay,
	open,
	onOpenChange,
	disabled = false,
	children,
}: TooltipProps) {
	return (
		<Base.Root open={disabled ? false : open} onOpenChange={onOpenChange} disableHoverablePopup>
			<Base.Trigger delay={delay} render={children} />
			<Base.Portal>
				<Base.Positioner
					side={side}
					align={align}
					sideOffset={sideOffset}
					collisionPadding={8}
					className="z-50"
				>
					<Base.Popup className="pointer-events-none flex min-h-7 max-w-70 origin-(--transform-origin) items-center gap-2 rounded-[10px] bg-fd-foreground px-2.5 py-1.5 text-xs leading-[1.35] font-medium text-pretty text-fd-background shadow-[0_8px_24px_-6px_oklch(0%_0_0/28%),0_2px_4px_oklch(0%_0_0/10%)] transition-[opacity,scale,translate] duration-150 ease-[cubic-bezier(0.2,0,0,1)] data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:duration-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-0.5 data-[side=left]:data-starting-style:translate-x-0.5 data-[side=right]:data-starting-style:-translate-x-0.5 data-[side=top]:data-starting-style:translate-y-0.5 motion-reduce:transition-none dark:bg-[oklch(30%_0_0)] dark:text-fd-foreground dark:shadow-[inset_0_0_0_1px_oklch(100%_0_0/6%),0_8px_24px_-6px_oklch(0%_0_0/50%)]">
						{content}
						{shortcut && <Shortcut keys={shortcut} size="sm" className="-mr-1" />}
					</Base.Popup>
				</Base.Positioner>
			</Base.Portal>
		</Base.Root>
	);
}

export function TooltipProvider({
	delay = 500,
	closeDelay = 0,
	timeout = 400,
	children,
}: {
	delay?: number;
	closeDelay?: number;
	timeout?: number;
	children: ReactNode;
}) {
	return (
		<Base.Provider delay={delay} closeDelay={closeDelay} timeout={timeout}>
			{children}
		</Base.Provider>
	);
}
