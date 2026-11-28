import type { NextConfig } from "next";

type Rewrite = { source: string; destination: string };

export type DocsConfigOptions = {
	/** Path the docs are served under; match `createSource({ baseUrl })`. */
	baseUrl?: string;
	/** Where `createLlmsRoute` lives, e.g. `app/llms.mdx/[[...path]]/route.ts`. */
	route?: string;
};

/**
 * Adds what the docs engine needs to a Next config: the public URLs for agents, mapped
 * onto the route of `createLlmsRoute`. `/llms.txt`, `/llms-full.txt`, `/docs.md` and
 * `/docs/<page>.md` then work without anything else in the app. Kept free of the engine's
 * other modules, since Next loads its config outside the bundler.
 *
 * ```ts
 * export default withDocs({ reactStrictMode: true });
 * ```
 */
export function withDocs(
	config: NextConfig = {},
	{ baseUrl = "/docs", route = "/llms.mdx" }: DocsConfigOptions = {},
): NextConfig {
	const ours: Rewrite[] = [
		{ source: "/llms.txt", destination: `${route}/llms.txt` },
		{ source: "/llms-full.txt", destination: `${route}/llms-full.txt` },
		{ source: `${baseUrl}.md`, destination: `${route}${baseUrl}` },
		{ source: `${baseUrl}/:path(.*)\\.md`, destination: `${route}${baseUrl}/:path` },
	];

	return {
		...config,
		transpilePackages: [...new Set([...(config.transpilePackages ?? []), "@wrksz/docs"])],
		async rewrites() {
			const existing = await config.rewrites?.();
			if (!existing) return ours;
			if (Array.isArray(existing)) return [...ours, ...existing];
			return { ...existing, beforeFiles: [...ours, ...(existing.beforeFiles ?? [])] };
		},
	};
}
