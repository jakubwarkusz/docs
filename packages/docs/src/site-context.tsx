"use client";

import { createContext, type ReactNode, use } from "react";
import type { Site } from "./site";

const SiteContext = createContext<Site | null>(null);

export function SiteProvider({ site, children }: { site: Site; children: ReactNode }) {
	return <SiteContext value={site}>{children}</SiteContext>;
}

export function useSite(): Site {
	const site = use(SiteContext);
	if (!site) throw new Error("useSite needs <DocsRoot site={...}> above it.");
	return site;
}
