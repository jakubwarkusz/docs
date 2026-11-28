"use client";

import { Dialog } from "@base-ui/react/dialog";
import { type KeyboardEvent, type MouseEvent, type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "../lib/cn";
import { CloseIcon, ZoomInIcon, ZoomOutIcon } from "./icons";

/** Zoom levels of the viewer, relative to the image fitted to the screen. */
const STEPS = [1, 1.5, 2, 3, 4] as const;

const TOOL =
	"grid size-10 shrink-0 place-items-center rounded-full text-white/80 outline-none transition-[background-color,color,opacity] duration-150 hover:bg-white/12 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 disabled:pointer-events-none disabled:opacity-35";

type ImageProps = {
	/** Image for the light theme, or for both when `dark` is left out. */
	src: string;
	/** Image for the dark theme. */
	dark?: string;
	/** What the image shows, read by screen readers; leave empty only for decoration. */
	alt?: string;
	/** Text under the image, also shown above it in the viewer. */
	caption?: ReactNode;
	/** Intrinsic size, which reserves the space before the file loads. */
	width?: number | string;
	height?: number | string;
	className?: string;
};

/**
 * The full-screen view: the image fitted to the screen, a bar with its description, zoom
 * buttons and a close button. A click on the image zooms to 200% around the point under the
 * pointer and back; `+`, `-` and `0` do the same from the keyboard, and a zoomed image pans
 * by scrolling or dragging a finger. A click outside the image closes the viewer.
 */
function Viewer({
	src: light,
	dark,
	alt,
	title,
	onClose,
}: {
	src: string;
	dark?: string | undefined;
	alt: string;
	title: ReactNode;
	onClose: () => void;
}) {
	const scroller = useRef<HTMLDivElement>(null);
	const image = useRef<HTMLImageElement>(null);
	// Mounted only while open, in the browser, so it can read the theme directly.
	const [src] = useState(() =>
		dark && document.documentElement.classList.contains("dark") ? dark : light,
	);
	const [step, setStep] = useState(0);
	// Width of the image fitted to the screen, measured when zooming starts.
	const [fitted, setFitted] = useState(0);
	const scale = STEPS[step] ?? 1;

	/** Zooms to `next`, keeping the point under `at` (viewport pixels) where it is. */
	function zoomTo(next: number, at?: { x: number; y: number }) {
		const box = scroller.current;
		const img = image.current;
		if (!box || !img) return;
		const clamped = Math.min(Math.max(next, 0), STEPS.length - 1);
		if (clamped === step) return;

		const frame = box.getBoundingClientRect();
		const point = at ?? { x: frame.left + frame.width / 2, y: frame.top + frame.height / 2 };
		const rect = img.getBoundingClientRect();
		const share = {
			x: Math.min(Math.max((point.x - rect.left) / rect.width, 0), 1),
			y: Math.min(Math.max((point.y - rect.top) / rect.height, 0), 1),
		};

		flushSync(() => {
			if (step === 0) setFitted(img.clientWidth);
			setStep(clamped);
		});

		const after = img.getBoundingClientRect();
		box.scrollLeft += after.left + share.x * after.width - point.x;
		box.scrollTop += after.top + share.y * after.height - point.y;
	}

	function onImageClick(event: MouseEvent<HTMLButtonElement>) {
		// From the keyboard the click has no position, so it zooms around the centre.
		const at = event.detail === 0 ? undefined : { x: event.clientX, y: event.clientY };
		zoomTo(step === 0 ? STEPS.indexOf(2) : 0, at);
	}

	/** A click that lands on the space around the image, not on the image or the bar. */
	function onPopupClick(event: MouseEvent<HTMLDivElement>) {
		if ((event.target as HTMLElement).hasAttribute("data-viewer-space")) onClose();
	}

	function onKeyDown(event: KeyboardEvent) {
		if (event.key === "+" || event.key === "=") zoomTo(step + 1);
		else if (event.key === "-") zoomTo(step - 1);
		else if (event.key === "0") zoomTo(0);
		else return;
		event.preventDefault();
	}

	const size = step > 0 && fitted ? fitted * scale : undefined;

	return (
		<Dialog.Popup
			onKeyDown={onKeyDown}
			onClick={onPopupClick}
			className="fixed inset-0 z-50 flex flex-col outline-none transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none"
		>
			<div className="flex min-h-14 shrink-0 items-center gap-3 px-3 py-2 sm:px-4">
				<Dialog.Title className="min-w-0 flex-1 truncate ps-1 text-sm text-white/85">
					{title}
				</Dialog.Title>
				<div className="flex items-center">
					<button
						type="button"
						aria-label="Zoom out"
						disabled={step === 0}
						onClick={() => zoomTo(step - 1)}
						className={TOOL}
					>
						<ZoomOutIcon className="size-4" />
					</button>
					<output
						aria-live="polite"
						className="w-12 text-center text-xs text-white/70 tabular-nums"
					>
						{Math.round(scale * 100)}%
					</output>
					<button
						type="button"
						aria-label="Zoom in"
						disabled={step === STEPS.length - 1}
						onClick={() => zoomTo(step + 1)}
						className={TOOL}
					>
						<ZoomInIcon className="size-4" />
					</button>
					<Dialog.Close aria-label="Close" className={cn(TOOL, "ms-1")}>
						<CloseIcon className="size-4" />
					</Dialog.Close>
				</div>
			</div>
			<div
				ref={scroller}
				data-viewer-space
				className="min-h-0 flex-1 overflow-auto overscroll-contain"
			>
				<div
					data-viewer-space
					className="grid min-h-full w-max min-w-full place-items-center px-4 pb-6 sm:px-8"
				>
					<button
						type="button"
						aria-label={step === 0 ? "Zoom in" : "Zoom out"}
						onClick={onImageClick}
						className={cn(
							"block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white/70",
							step === 0 ? "cursor-zoom-in" : "cursor-zoom-out",
						)}
					>
						<img
							ref={image}
							src={src}
							alt={alt}
							draggable={false}
							style={
								size
									? { width: size, maxWidth: "none", maxHeight: "none" }
									: undefined
							}
							className={cn(
								"block h-auto rounded-lg select-none",
								step === 0 &&
									"max-h-[calc(100svh-6rem)] max-w-[calc(100vw-2rem)] object-contain sm:max-w-[calc(100vw-4rem)]",
							)}
						/>
					</button>
				</div>
			</div>
		</Dialog.Popup>
	);
}

/**
 * An image of the docs, with an optional caption and a separate file for the dark theme.
 * A click opens it in a full-screen viewer with zoom. The light and dark files swap through
 * CSS, so the right one shows on the first paint.
 *
 * ```mdx
 * <Image src="/toggle.png" dark="/toggle-dark.png" alt="The theme toggle" caption="…" />
 * ![The theme toggle](/toggle.png)
 * ```
 */
export function Image({ src, dark, alt = "", caption, width, height, className }: ImageProps) {
	const [open, setOpen] = useState(false);
	const size = { width, height };
	const thumb = "block h-auto w-full max-w-full rounded-xl";

	return (
		<figure className={cn("flex flex-col gap-2.5", className)}>
			<Dialog.Root open={open} onOpenChange={setOpen}>
				<Dialog.Trigger
					aria-label={alt ? `View full size: ${alt}` : "View full size"}
					className="group relative block cursor-zoom-in rounded-xl shadow-[0_0_0_1px_var(--control-ring)] outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
				>
					<img
						src={src}
						alt={alt}
						{...size}
						loading="lazy"
						decoding="async"
						className={cn(thumb, dark && "dark:hidden")}
					/>
					{dark ? (
						<img
							src={dark}
							alt={alt}
							{...size}
							loading="lazy"
							decoding="async"
							className={cn(thumb, "hidden dark:block")}
						/>
					) : null}
					<span className="absolute top-2 right-2 grid size-8 place-items-center rounded-lg bg-black/55 text-white opacity-0 backdrop-blur-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:hidden">
						<ZoomInIcon className="size-4" />
					</span>
				</Dialog.Trigger>
				<Dialog.Portal>
					<Dialog.Backdrop className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
					<Viewer
						src={src}
						dark={dark}
						alt={alt}
						title={caption ?? alt}
						onClose={() => setOpen(false)}
					/>
				</Dialog.Portal>
			</Dialog.Root>
			{caption ? (
				<figcaption className="text-center text-sm text-pretty text-fd-muted-foreground">
					{caption}
				</figcaption>
			) : null}
		</figure>
	);
}
