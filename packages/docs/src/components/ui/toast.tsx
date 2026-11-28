"use client";

import {
	type CSSProperties,
	type KeyboardEvent as ReactKeyboardEvent,
	type PointerEvent as ReactPointerEvent,
	type ReactNode,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

import { matchShortcut } from "./kbd";
import {
	CloseIcon,
	DangerIcon,
	InfoIcon,
	RetryIcon,
	SpinnerIcon,
	SuccessIcon,
	WarningIcon,
} from "../icons";
import { Tooltip } from "./tooltip";

export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger" | "loading";

export type ToastAction = {
	label: ReactNode;
	onClick: () => unknown;
};

export type ToastOptions = {
	id?: string;
	description?: ReactNode;
	tone?: ToastTone;
	icon?: ReactNode | false;
	duration?: number;
	action?: ToastAction;
	undo?: () => void;
	retry?: () => unknown;
	success?: ReactNode;
	dismissible?: boolean;
	onDismiss?: () => void;
};

type Leaving = "close" | "swipe";

export type ToastData = Omit<ToastOptions, "id" | "tone"> & {
	id: string;
	title: ReactNode;
	tone: ToastTone;
	count: number;
	busy: boolean;
	leaving: Leaving | null;
};

type Timer = {
	remaining: number;
	started: number;
	handle: ReturnType<typeof setTimeout> | null;
};

const empty: ToastData[] = [];
const timers = new Map<string, Timer>();
const listeners = new Set<() => void>();
const holds = new Set<string>();
let toasts: ToastData[] = empty;
let limit = 3;
let sequence = 0;

function emit() {
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function lifetime(toast: ToastData) {
	if (toast.tone === "loading") return Infinity;
	if (toast.duration !== undefined) return toast.duration;
	if (toast.tone === "danger" || toast.action || toast.undo || toast.retry) return 7000;
	return 4000;
}

function stop(timer: Timer) {
	if (timer.handle === null) return;
	clearTimeout(timer.handle);
	timer.handle = null;
	timer.remaining -= Date.now() - timer.started;
}

function arm() {
	let shown = 0;
	for (const toast of toasts) {
		if (toast.leaving) continue;
		const timer = timers.get(toast.id);
		const running =
			holds.size === 0 &&
			shown < limit &&
			!toast.busy &&
			timer !== undefined &&
			Number.isFinite(timer.remaining);
		shown++;
		if (!timer) continue;
		if (running && timer.handle === null) {
			timer.started = Date.now();
			timer.handle = setTimeout(() => dismiss(toast.id), Math.max(0, timer.remaining));
		} else if (!running) stop(timer);
	}
}

function restart(toast: ToastData) {
	const timer = timers.get(toast.id);
	if (timer) stop(timer);
	timers.set(toast.id, {
		remaining: lifetime(toast),
		started: 0,
		handle: null,
	});
}

function commit(next: ToastData[]) {
	toasts = next;
	arm();
	emit();
}

function plain(options: ToastOptions) {
	return !options.action && !options.undo && !options.retry;
}

function show(title: ReactNode, options: ToastOptions = {}) {
	const { id: wanted, ...rest } = options;

	if (wanted) {
		const current = toasts.find((toast) => toast.id === wanted && !toast.leaving);
		if (current) {
			const next: ToastData = {
				...current,
				...rest,
				title,
				tone: options.tone ?? current.tone,
				busy: false,
			};
			restart(next);
			commit([next, ...toasts.filter((toast) => toast.id !== wanted)]);
			return wanted;
		}
	} else if (typeof title === "string" && plain(options)) {
		const tone = options.tone ?? "neutral";
		const twin = toasts.find(
			(toast) =>
				!toast.leaving &&
				toast.title === title &&
				toast.tone === tone &&
				toast.description === options.description &&
				plain(toast),
		);
		if (twin) {
			const next = { ...twin, count: twin.count + 1 };
			restart(next);
			commit([next, ...toasts.filter((toast) => toast.id !== twin.id)]);
			return twin.id;
		}
	}

	sequence += 1;
	const id = wanted ?? `toast-${sequence}`;
	const created: ToastData = {
		...rest,
		id,
		title,
		tone: options.tone ?? "neutral",
		count: 1,
		busy: false,
		leaving: null,
	};
	restart(created);
	commit([created, ...toasts.filter((toast) => toast.id !== id)]);
	return id;
}

function patch(id: string, changes: Partial<ToastData>) {
	commit(toasts.map((toast) => (toast.id === id ? { ...toast, ...changes } : toast)));
}

function remove(id: string) {
	toasts = toasts.filter((toast) => !(toast.id === id && toast.leaving));
	if (toasts.length === 0)
		for (const reason of holds)
			if (reason !== "hidden" && reason !== "blur") holds.delete(reason);
	emit();
}

function dismiss(id?: string, reason: Leaving = "close") {
	let changed = false;
	const next = toasts.map((toast) => {
		if (toast.leaving || (id !== undefined && toast.id !== id)) return toast;
		changed = true;
		const timer = timers.get(toast.id);
		if (timer) stop(timer);
		timers.delete(toast.id);
		toast.onDismiss?.();
		setTimeout(() => remove(toast.id), 400);
		return { ...toast, leaving: reason };
	});
	if (changed) commit(next);
}

function hold(reason: string, on: boolean) {
	if (on) holds.add(reason);
	else holds.delete(reason);
	arm();
}

function thenable(value: unknown): value is PromiseLike<unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as PromiseLike<unknown>).then === "function"
	);
}

function run(toast: ToastData, kind: "action" | "undo" | "retry") {
	const handler =
		kind === "undo" ? toast.undo : kind === "retry" ? toast.retry : toast.action?.onClick;
	if (!handler || toast.busy) return;
	const result = handler();
	if (kind === "undo") {
		dismiss(toast.id);
		return;
	}
	const current = toasts.find((item) => item.id === toast.id);
	if (current?.tone === "loading" || current?.leaving) return;
	if (thenable(result)) {
		patch(toast.id, { busy: true });
		result.then(
			() => {
				const done = toasts.find((item) => item.id === toast.id);
				if (!done || done.leaving) return;
				if (done.success === undefined) {
					dismiss(toast.id);
					return;
				}
				show(done.success, {
					id: toast.id,
					tone: "success",
					description: undefined,
					action: undefined,
					undo: undefined,
					retry: undefined,
					success: undefined,
				});
			},
			() => {
				const failed = toasts.find((item) => item.id === toast.id);
				if (!failed || failed.leaving) return;
				const next = { ...failed, busy: false };
				restart(next);
				commit(toasts.map((item) => (item.id === toast.id ? next : item)));
			},
		);
		return;
	}
	if (current === toast) dismiss(toast.id);
}

function undoLatest() {
	let shown = 0;
	for (const toast of toasts) {
		if (toast.leaving) continue;
		if (shown >= limit) return false;
		shown++;
		if (toast.undo) {
			run(toast, "undo");
			return true;
		}
	}
	return false;
}

type Message<T> = ReactNode | ((value: T) => ReactNode);

function resolve<T>(message: Message<T>, value: T): ReactNode {
	return typeof message === "function" ? (message as (value: T) => ReactNode)(value) : message;
}

export type ToastPromiseMessages<T> = {
	loading: ReactNode;
	success: Message<T>;
	error: Message<unknown>;
};

export type ToastPromiseOptions = Omit<ToastOptions, "tone" | "retry" | "undo" | "success"> & {
	retry?: boolean;
};

function promise<T>(
	task: Promise<T> | (() => Promise<T>),
	messages: ToastPromiseMessages<T>,
	options: ToastPromiseOptions = {},
) {
	const { retry = true, ...rest } = options;
	sequence += 1;
	const id = rest.id ?? `toast-${sequence}`;
	const attempt = (): Promise<T> => {
		const pending = typeof task === "function" ? task() : task;
		show(messages.loading, {
			...rest,
			id,
			tone: "loading",
		});
		pending.then(
			(value) => {
				show(resolve(messages.success, value), {
					...rest,
					id,
					tone: "success",
					retry: undefined,
				});
			},
			(error: unknown) => {
				show(resolve(messages.error, error), {
					...rest,
					id,
					tone: "danger",
					retry:
						retry && typeof task === "function"
							? () => {
									attempt().catch(() => undefined);
								}
							: undefined,
				});
			},
		);
		return pending;
	};
	return attempt();
}

type Shorthand = (title: ReactNode, options?: Omit<ToastOptions, "tone">) => string;

const tone =
	(value: ToastTone): Shorthand =>
	(title, options) =>
		show(title, { ...options, tone: value });

export const toast = Object.assign(
	(title: ReactNode, options?: ToastOptions) => show(title, options),
	{
		info: tone("info"),
		success: tone("success"),
		warning: tone("warning"),
		error: tone("danger"),
		loading: tone("loading"),
		promise,
		dismiss: (id?: string) => dismiss(id),
		undo: () => undoLatest(),
	},
);

const tones: Record<ToastTone, string> = {
	neutral: "[--tone:var(--color-fd-muted-foreground)]",
	info: "[--tone:var(--color-info)]",
	success: "[--tone:var(--color-success)]",
	warning: "[--tone:var(--color-warning)]",
	danger: "[--tone:var(--color-danger)]",
	loading: "[--tone:var(--color-fd-muted-foreground)]",
};

const ease = "ease-[cubic-bezier(0.32,0.72,0,1)]";

const button =
	"inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-linear-to-b from-(--control-raised-top) to-(--control-raised-bottom) px-2.5 text-[0.8125rem] font-medium whitespace-nowrap text-fd-foreground shadow-[0_0_0_1px_var(--control-ring),0_1px_2px_oklch(0%_0_0/8%)] transition-[background-color,scale] duration-150 ease-out outline-offset-2 select-none hover:to-(--control-raised-top) focus-visible:outline-2 focus-visible:outline-fd-ring active:scale-[0.96]";

function ToneIcon({ tone }: { tone: ToastTone }) {
	const Icon = tone === "loading" ? SpinnerIcon : TONE_ICONS[tone];
	return <Icon />;
}

const TONE_ICONS: Record<Exclude<ToastTone, "loading">, typeof InfoIcon> = {
	neutral: InfoIcon,
	info: InfoIcon,
	success: SuccessIcon,
	warning: WarningIcon,
	danger: DangerIcon,
};

export type ToastLabels = {
	region?: string;
	close?: string;
	undo?: string;
	retry?: string;
	times?: (count: number) => string;
};

type BodyProps = {
	toast: Pick<
		ToastData,
		"title" | "description" | "tone" | "icon" | "count" | "busy" | "action" | "undo" | "retry"
	>;
	labels?: ToastLabels;
	undoHotkey?: string | false;
	onRun?: (kind: "action" | "undo" | "retry") => void;
};

function Body({ toast: item, labels, undoHotkey, onRun }: BodyProps) {
	const resting = item.tone === "loading" || item.busy;
	const buttons = Boolean(item.undo || item.retry || item.action);
	const lead = buttons && !item.description ? "h-7" : "h-5";
	const icon =
		item.icon === false
			? null
			: resting
				? "spinner"
				: item.icon
					? "custom"
					: item.tone === "neutral"
						? null
						: item.tone;
	const undo = (
		<button type="button" onClick={() => onRun?.("undo")} className={button}>
			{labels?.undo ?? "Undo"}
		</button>
	);

	return (
		<div className="flex items-start gap-3 py-3.5 pr-3.5 pl-4">
			{icon && (
				<span
					key={icon}
					className={`flex ${lead} shrink-0 items-center text-(--tone) transition-[scale,opacity,filter] duration-300 ease-[cubic-bezier(0.2,0,0,1)] starting:scale-25 starting:opacity-0 starting:blur-xs motion-reduce:transition-none [&>svg]:size-4`}
				>
					{icon === "spinner" ? (
						<SpinnerIcon className="animate-spin text-fd-muted-foreground" />
					) : icon === "custom" ? (
						item.icon
					) : (
						<ToneIcon tone={item.tone} />
					)}
				</span>
			)}
			<div
				className={`flex min-w-0 flex-1 flex-col justify-center gap-0.5 ${lead === "h-7" ? "min-h-7" : ""}`}
			>
				<p className="text-sm leading-5 font-medium text-pretty wrap-break-word">
					{item.title}
					{item.count > 1 && (
						<>
							<span
								key={item.count}
								aria-hidden
								className="ml-1.5 inline-flex h-4.5 min-w-4.5 -translate-y-px items-center justify-center rounded-full bg-fd-foreground/8 px-1.5 align-middle text-[0.6875rem] font-medium text-fd-muted-foreground tabular-nums transition-[scale] duration-300 ease-[cubic-bezier(0.2,0,0,1)] starting:scale-125 motion-reduce:transition-none"
							>
								{item.count}
							</span>
							<span className="sr-only">
								{labels?.times?.(item.count) ?? `, ${item.count} times`}
							</span>
						</>
					)}
				</p>
				{item.description && (
					<div className="text-[0.8125rem] leading-5 text-pretty wrap-break-word text-fd-foreground/70">
						{item.description}
					</div>
				)}
			</div>
			{buttons && (
				<div
					data-gone={resting ? "" : undefined}
					inert={resting}
					className="-my-1 -mr-1 -ml-3 grid shrink-0 grid-cols-[1fr] self-center transition-[grid-template-columns,opacity] duration-300 ease-[cubic-bezier(0.2,0,0,1)] data-gone:grid-cols-[0fr] data-gone:opacity-0 motion-reduce:transition-none"
				>
					<div className="flex min-w-0 items-center gap-1.5 overflow-hidden py-1 pr-1 pl-3">
						{item.undo &&
							(undoHotkey ? (
								<Tooltip content={labels?.undo ?? "Undo"} shortcut={undoHotkey}>
									{undo}
								</Tooltip>
							) : (
								undo
							))}
						{item.retry && (
							<button
								type="button"
								onClick={() => onRun?.("retry")}
								className={button}
							>
								<RetryIcon className="size-3.5" />
								{labels?.retry ?? "Retry"}
							</button>
						)}
						{item.action && !item.retry && (
							<button
								type="button"
								onClick={() => onRun?.("action")}
								className={button}
							>
								{item.action.label}
							</button>
						)}
					</div>
				</div>
			)}
		</div>
	);
}

function Close({
	label,
	shown,
	side = "left",
	onClick,
}: {
	label: string;
	shown: boolean;
	side?: "left" | "right";
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			onClick={onClick}
			className={`absolute -top-1.5 z-1 ${side === "left" ? "-left-1.5" : "-right-1.5"} grid size-5 place-items-center rounded-full bg-(--panel) text-fd-muted-foreground opacity-0 shadow-[0_0_0_1px_var(--control-ring),0_1px_2px_oklch(0%_0_0/8%)] transition-[opacity,scale,color] duration-150 outline-offset-1 hover:text-fd-foreground focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-fd-ring active:scale-[0.9] pointer-coarse:hidden ${shown ? "group-hover/toast:opacity-100" : ""}`}
		>
			<CloseIcon className="size-2.5" />
		</button>
	);
}

const card =
	"rounded-[14px] bg-(--panel) text-fd-foreground shadow-[0_0_0_1px_var(--control-ring),0_6px_16px_-6px_oklch(0%_0_0/10%),0_18px_40px_-14px_oklch(0%_0_0/16%)]";

export type ToastCardProps = {
	title: ReactNode;
	description?: ReactNode;
	tone?: ToastTone;
	icon?: ReactNode | false;
	action?: ToastAction;
	undo?: () => void;
	retry?: () => unknown;
	count?: number;
	dismissible?: boolean;
	labels?: ToastLabels;
	className?: string;
};

export function ToastCard({
	tone: value = "neutral",
	count = 1,
	dismissible = true,
	labels,
	className = "",
	...props
}: ToastCardProps) {
	const item = { ...props, tone: value, count, busy: false };
	return (
		<div
			className={`group/toast relative w-full max-w-90 ${card} ${tones[value]} ${className}`}
		>
			<Body
				toast={item}
				labels={labels}
				undoHotkey="mod+z"
				onRun={(kind) => {
					if (kind === "undo") item.undo?.();
					else if (kind === "retry") item.retry?.();
					else item.action?.onClick();
				}}
			/>
			{dismissible && (
				<Close label={labels?.close ?? "Close"} shown onClick={() => undefined} />
			)}
		</div>
	);
}

type Drag = {
	pointer: number;
	start: number;
	offset: number;
	active: boolean;
	samples: { y: number; time: number }[];
};

type ItemProps = {
	toast: ToastData;
	y: number;
	scale: number;
	height: number | undefined;
	layer: number;
	front: boolean;
	hidden: boolean;
	top: boolean;
	closeSide: "left" | "right";
	labels?: ToastLabels;
	undoHotkey: string | false;
	onHeight: (id: string, height: number) => void;
	onDrag: (dragging: boolean) => void;
	onLeave: (node: HTMLLIElement) => void;
};

function Item({
	toast: item,
	y,
	scale,
	height,
	layer,
	front,
	hidden,
	top,
	closeSide,
	labels,
	undoHotkey,
	onHeight,
	onDrag,
	onLeave,
}: ItemProps) {
	const node = useRef<HTMLLIElement | null>(null);
	const drag = useRef<Drag | null>(null);
	const direction = top ? -1 : 1;
	const dismissible = item.dismissible !== false;

	const measure = (content: HTMLDivElement | null) => {
		if (!content || typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver(() => onHeight(item.id, content.offsetHeight));
		observer.observe(content);
		onHeight(item.id, content.offsetHeight);
		return () => observer.disconnect();
	};

	const leave = (then: () => void) => {
		const li = node.current;
		const active = document.activeElement;
		const focused =
			active !== null && (li?.contains(active) ?? false) && active.matches(":focus-visible");
		then();
		const after = toasts.find((entry) => entry.id === item.id);
		if (li && focused && (!after || after.leaving)) onLeave(li);
	};

	const down = (event: ReactPointerEvent<HTMLLIElement>) => {
		if (event.button !== 0 || item.leaving || !dismissible) return;
		if ((event.target as Element).closest("button, a, input, textarea")) return;
		drag.current = {
			pointer: event.pointerId,
			start: event.clientY,
			offset: 0,
			active: false,
			samples: [{ y: event.clientY, time: event.timeStamp }],
		};
	};

	const move = (event: ReactPointerEvent<HTMLLIElement>) => {
		const state = drag.current;
		const li = node.current;
		if (!state || !li || event.pointerId !== state.pointer) return;
		const toward = (event.clientY - state.start) * direction;
		if (!state.active) {
			if (Math.abs(toward) < 5) return;
			state.active = true;
			li.setPointerCapture(event.pointerId);
			li.dataset.swiping = "";
			onDrag(true);
		}
		state.offset = toward > 0 ? toward : -Math.sqrt(-toward) * 2;
		state.samples.push({ y: event.clientY, time: event.timeStamp });
		if (state.samples.length > 6) state.samples.shift();
		li.style.transform = `translateY(${state.offset * direction}px)`;
	};

	const up = (event: ReactPointerEvent<HTMLLIElement>) => {
		const state = drag.current;
		const li = node.current;
		drag.current = null;
		if (!state?.active || !li || event.pointerId !== state.pointer) return;
		delete li.dataset.swiping;
		onDrag(false);
		const first = state.samples[0];
		const last = state.samples.at(-1);
		const velocity =
			first && last && last.time > first.time
				? ((last.y - first.y) * direction) / (last.time - first.time)
				: 0;
		if (state.offset > 44 || velocity > 0.4) {
			li.style.transform = `translateY(${(li.offsetHeight + 32) * direction}px)`;
			leave(() => dismiss(item.id, "swipe"));
		} else li.style.transform = "";
	};

	const urgent = item.tone === "danger" || item.tone === "warning";

	return (
		// oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<li
			ref={node}
			data-toast=""
			data-leaving={item.leaving ?? undefined}
			data-front={front ? "" : undefined}
			role={urgent ? "alert" : "status"}
			aria-atomic
			tabIndex={hidden || item.leaving ? -1 : 0}
			inert={hidden || item.leaving !== null}
			onPointerDown={down}
			onPointerMove={move}
			onPointerUp={up}
			onPointerCancel={up}
			onKeyDown={(event: ReactKeyboardEvent<HTMLLIElement>) => {
				if (event.key !== "Escape" || !dismissible) return;
				event.preventDefault();
				leave(() => dismiss(item.id));
			}}
			style={
				{
					"--y": `${y}px`,
					"--s": scale,
					height: height === undefined ? undefined : `${height}px`,
					zIndex: layer,
				} as CSSProperties
			}
			className={`group/toast absolute inset-x-0 translate-y-(--y) scale-(--s) touch-none transition-[translate,scale,opacity,height,transform] duration-400 ${ease} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-ring data-leaving:pointer-events-none data-leaving:opacity-0 data-leaving:duration-300 data-swiping:transition-none data-swiping:select-none motion-reduce:transition-opacity ${top ? "top-0 origin-top starting:-translate-y-full" : "bottom-0 origin-bottom starting:translate-y-full"} starting:opacity-0 ${hidden ? "pointer-events-none opacity-0" : ""} ${card} ${tones[item.tone]}`}
		>
			<div className="h-full overflow-hidden rounded-[inherit]">
				<div
					ref={measure}
					className={`transition-opacity duration-300 ${front ? "" : "opacity-0"}`}
				>
					<Body
						toast={item}
						labels={labels}
						undoHotkey={undoHotkey}
						onRun={(kind) => leave(() => run(item, kind))}
					/>
				</div>
			</div>
			{dismissible && (
				<Close
					label={labels?.close ?? "Close"}
					shown={front}
					side={closeSide}
					onClick={() => leave(() => dismiss(item.id))}
				/>
			)}
		</li>
	);
}

const placements = {
	"top-left": "top-4 left-4 sm:top-6 sm:left-6",
	"top-center": "top-4 left-1/2 -translate-x-1/2 sm:top-6",
	"top-right": "top-4 right-4 sm:top-6 sm:right-6",
	"bottom-left": "bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 sm:bottom-6 sm:left-6",
	"bottom-center":
		"bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 sm:bottom-6",
	"bottom-right":
		"right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6",
} as const;

export type ToasterProps = {
	position?: keyof typeof placements;
	visible?: number;
	hotkey?: string | false;
	undoHotkey?: string | false;
	labels?: ToastLabels;
	className?: string;
};

const gap = 10;
const strip = 8;
const shrink = 0.05;

function arrange(list: ToastData[], heights: Record<string, number>, visible: number) {
	let slot = 0;
	let offset = 0;
	const layout = [];
	for (const [index, item] of list.entries()) {
		layout.push({ item, slot, offset, layer: list.length - index });
		if (item.leaving) continue;
		slot += 1;
		if (slot <= visible) offset += (heights[item.id] ?? 0) + gap;
	}
	return { layout, offset };
}

function visibility() {
	hold("hidden", document.hidden);
}

function focusChange() {
	hold("blur", !document.hasFocus());
}

function editable(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable ||
			target.closest("input, textarea, select, [contenteditable]") !== null)
	);
}

export function Toaster({
	position = "bottom-right",
	visible = 3,
	hotkey = "alt+t",
	undoHotkey = "mod+z",
	labels,
	className = "",
}: ToasterProps) {
	const list = useSyncExternalStore(
		subscribe,
		() => toasts,
		() => empty,
	);
	const [heights, setHeights] = useState<Record<string, number>>({});
	const [expanded, setExpanded] = useState(false);
	const returnFocus = useRef<HTMLElement | null>(null);
	const stack = useRef<HTMLOListElement | null>(null);
	const top = position.startsWith("top");
	const sign = top ? 1 : -1;

	const active = list.filter((item) => !item.leaving);
	if (expanded && active.length === 0) setExpanded(false);

	const outside = (event: PointerEvent) => {
		if (event.pointerType === "mouse") return;
		if (stack.current?.contains(event.target as Node)) return;
		setExpanded(false);
		hold("touch", false);
	};

	const connect = (node: HTMLElement | null) => {
		if (!node) return;
		limit = visible;
		arm();
		const keydown = (event: KeyboardEvent) => {
			if (hotkey && matchShortcut(event, hotkey)) {
				const first = node.querySelector<HTMLElement>(
					"li[data-toast]:not([data-leaving]):not([inert])",
				);
				if (!first) return;
				event.preventDefault();
				if (!node.contains(document.activeElement))
					returnFocus.current =
						document.activeElement instanceof HTMLElement
							? document.activeElement
							: null;
				first.focus({ focusVisible: true });
				return;
			}
			if (
				undoHotkey &&
				!editable(event.target) &&
				matchShortcut(event, undoHotkey) &&
				undoLatest()
			)
				event.preventDefault();
		};
		document.addEventListener("keydown", keydown);
		document.addEventListener("pointerdown", outside);
		document.addEventListener("visibilitychange", visibility);
		window.addEventListener("blur", focusChange);
		window.addEventListener("focus", focusChange);
		visibility();
		focusChange();
		return () => {
			window.removeEventListener("blur", focusChange);
			window.removeEventListener("focus", focusChange);
			document.removeEventListener("keydown", keydown);
			document.removeEventListener("pointerdown", outside);
			document.removeEventListener("visibilitychange", visibility);
		};
	};

	const onHeight = (id: string, height: number) =>
		setHeights((current) => (current[id] === height ? current : { ...current, [id]: height }));

	const onLeave = (node: HTMLLIElement) => {
		const all = [...(stack.current?.querySelectorAll<HTMLElement>("li[data-toast]") ?? [])];
		const index = all.indexOf(node);
		const open = all.filter(
			(item) => item !== node && !item.hasAttribute("data-leaving") && !item.inert,
		);
		const next = open.find((item) => all.indexOf(item) > index) ?? open.at(-1);
		if (next) next.focus({ focusVisible: true });
		else {
			returnFocus.current?.focus();
			returnFocus.current = null;
			hold("focus", false);
		}
	};

	const frontHeight = active[0] ? (heights[active[0].id] ?? 0) : 0;
	const shown = Math.min(active.length, visible);
	const { layout, offset } = arrange(list, heights, visible);
	const height = expanded
		? Math.max(0, offset - gap)
		: shown
			? frontHeight + strip * (shown - 1)
			: 0;

	return (
		<section
			ref={connect}
			aria-label={labels?.region ?? "Notifications"}
			className={`pointer-events-none fixed z-50 w-90 max-sm:inset-x-4 max-sm:w-auto max-sm:translate-x-0 ${placements[position]} ${className}`}
		>
			{/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
			<ol
				ref={stack}
				style={{ height: `${height}px` }}
				onPointerEnter={(event) => {
					if (event.pointerType !== "mouse") return;
					setExpanded(true);
					hold("hover", true);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType !== "mouse") return;
					hold("hover", false);
					setExpanded(event.currentTarget.matches(":has(:focus-visible)"));
				}}
				onPointerDown={(event) => {
					if (event.pointerType === "mouse" || expanded) return;
					if (active.length < 2) return;
					setExpanded(true);
					hold("touch", true);
				}}
				onFocus={(event) => {
					if (!event.target.matches(":focus-visible")) return;
					setExpanded(true);
					hold("focus", true);
				}}
				onBlur={(event) => {
					if (event.currentTarget.contains(event.relatedTarget)) return;
					hold("focus", false);
					setExpanded(event.currentTarget.matches(":hover"));
				}}
				className={`relative transition-[height] duration-400 ${ease} ${active.length ? "pointer-events-auto" : ""}`}
			>
				{layout.map(({ item, slot: place, offset: distance, layer }) => {
					const own = heights[item.id];
					const behind = !expanded && place > 0;
					const y = expanded
						? sign * distance
						: sign * (strip * place + frontHeight * shrink * place);
					const scale =
						(expanded ? 1 : 1 - shrink * place) * (item.leaving === "close" ? 0.96 : 1);
					return (
						<Item
							key={item.id}
							toast={item}
							y={y}
							scale={scale}
							height={behind && frontHeight ? frontHeight : own}
							layer={layer}
							front={expanded || place === 0}
							hidden={place >= visible}
							top={top}
							closeSide={position.endsWith("right") ? "left" : "right"}
							labels={labels}
							undoHotkey={undoHotkey}
							onHeight={onHeight}
							onDrag={(dragging) => hold("drag", dragging)}
							onLeave={onLeave}
						/>
					);
				})}
			</ol>
		</section>
	);
}
