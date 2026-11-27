"use client";

import { useSyncExternalStore } from "react";
import { REGISTRIES, type Registry } from "../registry";

const listeners = new Set<() => void>();
const memory: Partial<Record<Registry, string>> = {};

const key = (registry: Registry) => `wrksz-docs:package-manager:${registry}`;

function read(registry: Registry): string {
	const { managers, fallback } = REGISTRIES[registry];
	try {
		const stored = localStorage.getItem(key(registry));
		if (stored && managers.some((mgr) => mgr.label === stored)) return stored;
	} catch {}
	return memory[registry] ?? fallback;
}

export function writePm(registry: Registry, pm: string) {
	memory[registry] = pm;
	try {
		localStorage.setItem(key(registry), pm);
	} catch {}
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	const onStorage = (event: StorageEvent) => {
		if (event.key?.startsWith("wrksz-docs:package-manager")) listener();
	};
	listeners.add(listener);
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", onStorage);
	};
}

export function usePackageManager(registry: Registry): string {
	return useSyncExternalStore(
		subscribe,
		() => read(registry),
		() => REGISTRIES[registry].fallback,
	);
}
