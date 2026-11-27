"use client";

import { type ComponentProps, Fragment, type ReactNode, useSyncExternalStore } from "react";

const sizes = {
	sm: "h-5 min-w-5 rounded-[5px] px-1 text-[0.6875rem] [--glyph:0.75rem] [--side:4px]",
	md: "h-6 min-w-6 rounded-md px-1.5 text-xs [--glyph:0.8125rem] [--side:5px]",
} as const;

export type KbdProps = ComponentProps<"kbd"> & {
	size?: keyof typeof sizes;
};

export function Kbd({ size = "md", className = "", ...props }: KbdProps) {
	return (
		<kbd
			className={`relative inline-flex items-center justify-center bg-current/8 font-sans font-medium text-[color-mix(in_oklab,currentColor_62%,transparent)] select-none [&>svg]:size-(--glyph) ${sizes[size]} ${className}`}
			{...props}
		/>
	);
}

export function KbdGroup({ className = "", ...props }: ComponentProps<"span">) {
	return <span className={`inline-flex shrink-0 items-center gap-1 ${className}`} {...props} />;
}

function Glyph({ d }: { d: string }) {
	return (
		<svg
			viewBox="0 0 16 16"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden
		>
			<path d={d} />
		</svg>
	);
}

const glyphs = {
	command:
		"M6 6V4.5A1.5 1.5 0 1 0 4.5 6H6Zm0 0v4m0-4h4m-4 4H4.5A1.5 1.5 0 1 0 6 11.5V10Zm0 0h4m0 0v1.5a1.5 1.5 0 1 0 1.5-1.5H10Zm0 0V6m0 0h1.5A1.5 1.5 0 1 0 10 4.5V6Z",
	shift: "M8 2.75 2.75 8.25h2.75v5h5v-5h2.75Z",
	option: "M2.75 4.5h3.5l3.5 7h3.5M10 4.5h3.25",
	control: "m4.25 7.75 3.75-3.5 3.75 3.5",
	enter: "M12.75 3.5v4.75a1.75 1.75 0 0 1-1.75 1.75H3.5m0 0 2.75-2.75M3.5 10l2.75 2.75",
	backspace:
		"M5.75 4h6.5A1.75 1.75 0 0 1 14 5.75v4.5A1.75 1.75 0 0 1 12.25 12h-6.5L2 8Z M8.25 6.5l3 3m0-3-3 3",
	up: "M8 12.75v-9.5m0 0L4.5 6.75M8 3.25l3.5 3.5",
	down: "M8 3.25v9.5m0 0L4.5 9.25M8 12.75l3.5-3.5",
	left: "M12.75 8h-9.5m0 0 3.5-3.5M3.25 8l3.5 3.5",
	right: "M3.25 8h9.5m0 0-3.5-3.5M12.75 8l-3.5 3.5",
} as const;

type Platform = "mac" | "other";

function detect(): Platform {
	const agent =
		(navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
			?.platform ?? navigator.platform;
	return /mac|iphone|ipad|ipod/i.test(agent) ? "mac" : "other";
}

const subscribe = () => () => {};

export function usePlatform() {
	return useSyncExternalStore<Platform>(subscribe, detect, () => "mac");
}

type Key = { label: ReactNode; name: string };

function describe(key: string, platform: Platform): Key {
	const mac = platform === "mac";
	switch (key) {
		case "mod":
			return mac
				? { label: <Glyph d={glyphs.command} />, name: "Command" }
				: { label: "Ctrl", name: "Control" };
		case "cmd":
		case "command":
		case "meta":
			return { label: <Glyph d={glyphs.command} />, name: "Command" };
		case "ctrl":
		case "control":
			return mac
				? { label: <Glyph d={glyphs.control} />, name: "Control" }
				: { label: "Ctrl", name: "Control" };
		case "alt":
		case "option":
			return mac
				? { label: <Glyph d={glyphs.option} />, name: "Option" }
				: { label: "Alt", name: "Alt" };
		case "shift":
			return { label: <Glyph d={glyphs.shift} />, name: "Shift" };
		case "enter":
		case "return":
			return { label: <Glyph d={glyphs.enter} />, name: "Enter" };
		case "backspace":
		case "delete":
			return { label: <Glyph d={glyphs.backspace} />, name: "Backspace" };
		case "up":
		case "down":
		case "left":
		case "right":
			return {
				label: <Glyph d={glyphs[key]} />,
				name: `${key[0]?.toUpperCase()}${key.slice(1)} arrow`,
			};
		case "esc":
		case "escape":
			return { label: "Esc", name: "Escape" };
		case "tab":
			return { label: "Tab", name: "Tab" };
		case "space":
			return { label: "Space", name: "Space" };
		case "+":
		case "plus":
			return { label: "+", name: "Plus" };
		case "-":
		case "minus":
			return { label: "-", name: "Minus" };
		default:
			if (/^f([1-9]|1\d|2[0-4])$/.test(key))
				return { label: key.toUpperCase(), name: key.toUpperCase() };
			if (named[key]) return named[key];
			return {
				label: key.toUpperCase(),
				name: key.toUpperCase(),
			};
	}
}

const named: Record<string, Key> = {
	home: { label: "Home", name: "Home" },
	end: { label: "End", name: "End" },
	pageup: { label: "PgUp", name: "Page Up" },
	pagedown: { label: "PgDn", name: "Page Down" },
	capslock: { label: "Caps", name: "Caps Lock" },
	fn: { label: "fn", name: "Function" },
	insert: { label: "Ins", name: "Insert" },
};

const knownWords = new Set([
	"enter",
	"return",
	"backspace",
	"delete",
	"up",
	"down",
	"left",
	"right",
	"esc",
	"escape",
	"tab",
	"space",
	"plus",
	"minus",
	...Object.keys(named),
]);

function isKnownKey(key: string) {
	return key.length === 1 || knownWords.has(key) || /^f([1-9]|1\d|2[0-4])$/.test(key);
}

const modifiers = {
	mod: "mod",
	cmd: "meta",
	command: "meta",
	meta: "meta",
	ctrl: "ctrl",
	control: "ctrl",
	alt: "alt",
	option: "alt",
	shift: "shift",
} as const;

type Modifier = "ctrl" | "alt" | "shift" | "meta";
type Side = "left" | "right" | null;

export type ParsedShortcut = Record<Modifier, number> & {
	sides: Partial<Record<Modifier, Side>>;
	keys: { value: string; literal: boolean }[];
};

function readModifier(part: string, platform: Platform) {
	const side: Side = /^(left|l)(?=[a-z])/.test(part)
		? "left"
		: /^(right|r)(?=[a-z])/.test(part)
			? "right"
			: null;
	const name = side ? part.replace(/^(left|right|l|r)/, "") : part;
	const modifier = modifiers[name as keyof typeof modifiers];
	if (!modifier) return null;
	return {
		modifier: (modifier === "mod"
			? platform === "mac"
				? "meta"
				: "ctrl"
			: modifier) as Modifier,
		side,
	};
}

function tokens(step: string) {
	const out: string[] = [];
	let current = "";
	let quoted = false;
	for (const char of step) {
		if (char === '"') {
			quoted = !quoted;
			current += char;
		} else if (char === "+" && !quoted && current.trim() !== "") {
			out.push(current.trim());
			current = "";
		} else current += char;
	}
	if (current.trim()) out.push(current.trim());
	return out;
}

function warn(message: string) {
	if (process.env.NODE_ENV !== "production") console.warn(message);
}

export function parseShortcut(keys: string, platform: Platform): ParsedShortcut {
	const parsed: ParsedShortcut = {
		ctrl: 0,
		alt: 0,
		shift: 0,
		meta: 0,
		sides: {},
		keys: [],
	};
	const add = (value: string, literal: boolean) => {
		if (!parsed.keys.some((entry) => entry.value === value))
			parsed.keys.push({ value, literal });
	};
	for (const token of tokens(keys)) {
		if (token.length > 1 && token.startsWith('"') && token.endsWith('"')) {
			add(token.slice(1, -1), true);
			continue;
		}
		const part = token.toLowerCase();
		const found = readModifier(part, platform);
		if (found) {
			parsed[found.modifier] = Math.min(2, parsed[found.modifier] + 1);
			if (found.side) parsed.sides[found.modifier] = found.side;
		} else if (isKnownKey(part)) {
			add(part, false);
		} else
			warn(
				`Shortcut "${keys}": "${token}" isn't a key. Wrap custom labels in quotes, like cmd+"Hyper".`,
			);
	}
	return parsed;
}

export function splitShortcut(keys: string) {
	return keys.replace(/\s*\+\s*/g, "+").match(/(?:"[^"]*"|\S)+/g) ?? [];
}

const sideGlyphs = {
	left: "M151 0 150 1440H365L364 179H1054V0Z",
	right: "M150 0V1440H720Q1211 1440 1212 1051Q1210 659 708 659H365V0ZM976 0 597 718H837L1217 0ZM364 832H715Q850 832 923 887.5Q996 943 995 1048Q996 1154 923 1210.5Q850 1267 714 1267H364Z",
};

function sided(key: Key, side: Side | undefined): Key {
	if (!side) return key;
	return {
		label: (
			<>
				{key.label}
				<span aria-hidden className="absolute right-0.75 bottom-0.75 flex h-(--side)">
					<svg
						viewBox={side === "left" ? "150 0 904 1440" : "150 0 1067 1440"}
						fill="currentColor"
						stroke="currentColor"
						strokeWidth={40}
						strokeLinejoin="round"
						className="h-full w-auto overflow-visible"
					>
						<path
							transform="matrix(1 0 0 -1 0 1440)"
							d={side === "left" ? sideGlyphs.left : sideGlyphs.right}
						/>
					</svg>
				</span>
			</>
		),
		name: `${side === "left" ? "Left" : "Right"} ${key.name}`,
	};
}

function modifierKeys(parsed: ParsedShortcut, platform: Platform): Key[] {
	const mac = platform === "mac";
	const base: Record<Modifier, Key> = {
		ctrl: mac
			? { label: <Glyph d={glyphs.control} />, name: "Control" }
			: { label: "Ctrl", name: "Control" },
		alt: mac
			? { label: <Glyph d={glyphs.option} />, name: "Option" }
			: { label: "Alt", name: "Alt" },
		shift: { label: <Glyph d={glyphs.shift} />, name: "Shift" },
		meta: mac
			? { label: <Glyph d={glyphs.command} />, name: "Command" }
			: { label: "Win", name: "Windows" },
	};
	const list: Key[] = [];
	for (const modifier of ["ctrl", "alt", "shift", "meta"] as const) {
		const key = base[modifier];
		if (parsed[modifier] === 2) list.push(sided(key, "left"), sided(key, "right"));
		else if (parsed[modifier] === 1) list.push(sided(key, parsed.sides[modifier]));
	}
	return list;
}

export type ShortcutProps = {
	keys: string;
	size?: keyof typeof sizes;
	labels?: { then?: string };
	className?: string;
};

export function Shortcut({ keys, size = "md", labels, className = "" }: ShortcutProps) {
	const platform = usePlatform();
	const then = labels?.then ?? "then";
	const steps: { id: string; parts: Key[] }[] = [];
	let position = 0;
	for (const step of splitShortcut(keys)) {
		const parsed = parseShortcut(step, platform);
		const parts = modifierKeys(parsed, platform);
		for (const key of parsed.keys)
			parts.push(
				key.literal ? { label: key.value, name: key.value } : describe(key.value, platform),
			);
		steps.push({ id: `${position}-${step}`, parts });
		position += step.length + 1;
	}

	return (
		<KbdGroup className={className}>
			<span aria-hidden className="contents">
				{steps.map(({ id, parts }, index) => (
					<Fragment key={id}>
						{index > 0 && (
							<span className="px-0.5 text-[0.75em] text-current/50">{then}</span>
						)}
						{parts.map((part) => (
							<Kbd key={part.name} size={size}>
								{part.label}
							</Kbd>
						))}
					</Fragment>
				))}
			</span>
			<span className="sr-only">
				{steps
					.map(({ parts }) => parts.map((part) => part.name).join(" "))
					.join(`, ${then} `)}
			</span>
		</KbdGroup>
	);
}

const codes: Record<string, string> = {
	enter: "Enter",
	return: "Enter",
	esc: "Escape",
	escape: "Escape",
	tab: "Tab",
	space: " ",
	backspace: "Backspace",
	delete: "Backspace",
	up: "ArrowUp",
	down: "ArrowDown",
	left: "ArrowLeft",
	right: "ArrowRight",
	plus: "+",
	minus: "-",
};

export function matchShortcut(event: KeyboardEvent, keys: string) {
	const steps = splitShortcut(keys);
	if (steps.length !== 1 || !steps[0]) return false;
	const parsed = parseShortcut(steps[0], detect());
	if (
		parsed.keys.length > 1 ||
		parsed.keys[0]?.literal ||
		[parsed.ctrl, parsed.alt, parsed.shift, parsed.meta].some((count) => count > 1)
	)
		return false;
	const only = parsed.keys[0]?.value;
	if (!only) {
		const held = (Object.keys(parsed.sides) as Modifier[])[0];
		const code = {
			ctrl: "Control",
			alt: "Alt",
			shift: "Shift",
			meta: "Meta",
		};
		if (!held) return false;
		const side = parsed.sides[held] === "left" ? "Left" : "Right";
		return event.code === `${code[held]}${side}`;
	}
	const key = codes[only] ?? only;
	const pressed = event.key.length === 1 ? event.key.toLowerCase() : event.key;
	const target = key.length === 1 ? key.toLowerCase() : key;
	return (
		pressed === target &&
		event.metaKey === parsed.meta > 0 &&
		event.ctrlKey === parsed.ctrl > 0 &&
		event.altKey === parsed.alt > 0 &&
		(event.shiftKey === parsed.shift > 0 || (target.length === 1 && !/[a-z0-9]/.test(target)))
	);
}
