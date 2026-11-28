"use client";

import { useRef, useState } from "react";
import { toast } from "../components/ui/toast";

/**
 * Writes text to the clipboard and reports whether it worked. A failure always gets an error
 * toast, since the reader would otherwise paste something stale; with `notify` a success
 * gets a toast too, for copies that happen as a side effect of another action.
 */
export async function copyText(
	text: string,
	{ notify = false }: { notify?: boolean } = {},
): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		toast.error("Could not copy", { description: "Select the text and copy it instead." });
		return false;
	}
	if (notify) {
		toast.success("Copied to clipboard", {
			description: <code className="font-mono text-[0.8125rem] break-all">{text}</code>,
		});
	}
	return true;
}

/**
 * For copy buttons: `copy(text)` goes through `copyText`, and `copied` stays true for two
 * seconds after a successful copy, long enough to show a check mark.
 */
export function useCopy(): { copied: boolean; copy: (text: string) => Promise<void> } {
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	async function copy(text: string) {
		if (!(await copyText(text))) return;
		setCopied(true);
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(false), 2000);
	}

	return { copied, copy };
}
