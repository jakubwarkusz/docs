"use client";

import { useRef, useState } from "react";

export function useCopied(copyValue: () => Promise<void>) {
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

	async function copy() {
		try {
			await copyValue();
			setCopied(true);
			clearTimeout(timer.current);
			timer.current = setTimeout(() => setCopied(false), 2000);
		} catch {}
	}

	return [copied, copy] as const;
}
