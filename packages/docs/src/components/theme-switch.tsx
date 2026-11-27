"use client";

import { useTheme } from "@wrksz/themes/client";
import { useState } from "react";
import { cn } from "../lib/cn";
import { MoonIcon, SunIcon } from "./icons";

const sunAtRest = "scale-[0.25] opacity-0 blur-xs dark:scale-100 dark:opacity-100 dark:blur-none";
const moonAtRest = "dark:scale-[0.25] dark:opacity-0 dark:blur-xs";
const enter = "animate-[icon-in_300ms_cubic-bezier(0.2,0,0,1)_both]";
const leave = "animate-[icon-out_300ms_cubic-bezier(0.2,0,0,1)_both]";

export function ThemeSwitch({ className }: { className?: string }) {
	const { resolvedTheme, setTheme } = useTheme();
	const [switched, setSwitched] = useState(false);
	const dark = resolvedTheme === "dark";
	const light = resolvedTheme === "light";
	const label = dark ? "Switch to light theme" : "Switch to dark theme";

	return (
		<button
			type="button"
			data-theme-toggle=""
			onClick={() => {
				setSwitched(true);
				setTheme(dark ? "light" : "dark");
			}}
			aria-label={label}
			title={label}
			className={cn(
				"relative flex size-8 shrink-0 items-center justify-center rounded-[9px] text-fd-muted-foreground outline-none transition-[color,background-color,scale] duration-150 ease-out hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.96]",
				className,
			)}
		>
			<SunIcon
				className={cn("absolute size-4", switched ? (dark ? enter : leave) : sunAtRest)}
			/>
			<MoonIcon
				className={cn("absolute size-4", switched ? (light ? enter : leave) : moonAtRest)}
			/>
		</button>
	);
}
