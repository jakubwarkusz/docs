"use client";

import { useRef, useState } from "react";
import { toast } from "../components/ui/toast";

/**
 * Writes text to the clipboard and reports whether it worked. The text can be a promise, for
 * copies that fetch first: it goes in as a `ClipboardItem`, so Safari still treats the write
 * as part of the click. A failure always gets an error
 * toast, since the reader would otherwise paste something stale; with `notify` a success
 * gets a toast too, for copies that happen as a side effect of another action.
 */
export async function copyText(
	text: string | Promise<string>,
	{ notify = false }: { notify?: boolean } = {},
): Promise<boolean> {
	let value: string;
	try {
		if (typeof text === "string") {
			value = text;
			await navigator.clipboard.writeText(text);
		} else if (typeof ClipboardItem !== "undefined") {
			const blob = text.then((it) => new Blob([it], { type: "text/plain" }));
			await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
			value = await text;
		} else {
			value = await text;
			await navigator.clipboard.writeText(value);
		}
	} catch {
		toast.error("Could not copy", { description: "Select the text and copy it instead." });
		return false;
	}
	if (notify) {
		toast.success("Copied to clipboard", {
			description: <code className="font-mono text-[0.8125rem] break-all">{value}</code>,
		});
	}
	return true;
}

/**
 * For copy buttons: `copy(text)` goes through `copyText`, and `copied` stays true for two
 * seconds after a successful copy, long enough to show a check mark.
 */
export function useCopy(): {
	copied: boolean;
	copy: (text: string | Promise<string>) => Promise<void>;
} {
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	async function copy(text: string | Promise<string>) {
		if (!(await copyText(text))) return;
		setCopied(true);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(false), 2000);
	}

	return { copied, copy };
}
