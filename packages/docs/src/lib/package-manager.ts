"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { defaultManager, type Registry } from "../registry";
import { PM_PREFIX as PREFIX } from "./package-manager-script";

const listeners = new Set<() => void>();
const memory: Record<string, string> = {};

function read(registry: Registry): string {
	try {
		const stored = localStorage.getItem(PREFIX + registry.id);
		if (stored && registry.managers.some((manager) => manager.name === stored)) return stored;
	} catch {}
	return memory[registry.id] ?? defaultManager(registry);
}

/** Saves the reader's package manager for a registry and updates every picker on the page. */
export function writePm(registry: Registry, manager: string) {
	memory[registry.id] = manager;
	try {
		localStorage.setItem(PREFIX + registry.id, manager);
	} catch {}
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	const onStorage = (event: StorageEvent) => {
		if (event.key?.startsWith(PREFIX)) listener();
	};
	listeners.add(listener);
	window.addEventListener("storage", onStorage);
	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", onStorage);
	};
}

const noop = () => () => {};

/**
 * True one frame after hydration, once React shows the saved package manager itself. Until
 * then the pre-paint CSS from `packageManagerScript` does, and the sliding indicator and
 * panel fade stay off so nothing travels from the default to the saved choice.
 */
export function usePmReady(): boolean {
	const hydrated = useSyncExternalStore(
		noop,
		() => true,
		() => false,
	);
	const [ready, setReady] = useState(false);
	// Waits a frame so the switch to the saved choice has painted before motion turns on.
	useEffect(() => {
		if (!hydrated) return;
		const frame = requestAnimationFrame(() => setReady(true));
		return () => cancelAnimationFrame(frame);
	}, [hydrated]);
	return ready;
}

/** The reader's package manager for a registry, shared across tabs. */
export function usePackageManager(registry: Registry): string {
	return useSyncExternalStore(
		subscribe,
		() => read(registry),
		() => defaultManager(registry),
	);
}
