import type { MetadataRoute } from "next";
import type { Site } from "../site";
import type { Source } from "../source/index";
import { absoluteUrl } from "./url";

/** Options for `createSitemap`. */
export type SitemapOptions = {
	/** Include the root `/` home page entry. Defaults to `true`. */
	includeHome?: boolean;
	/** Additional sitemap entries appended after documentation pages. */
	extra?: MetadataRoute.Sitemap;
};

/**
 * Generates a Next.js `MetadataRoute.Sitemap` from `site` and `source`.
 * Automatically excludes `hidden` and `draft` pages and attaches `lastModified`
 * timestamps when available.
 */
export function createSitemap(
	site: Site,
	source: Source,
	options?: SitemapOptions,
): MetadataRoute.Sitemap {
	const entries: MetadataRoute.Sitemap = [];

	if (options?.includeHome !== false) {
		entries.push({
			url: absoluteUrl(site, "/"),
			priority: 1,
		});
	}

	for (const page of source.pages()) {
		if (page.data.hidden || page.data.draft) continue;
		const modified = source.updated(page);
		entries.push({
			url: absoluteUrl(site, page.url),
			...(modified ? { lastModified: modified } : {}),
			priority: page.slugs.length === 0 ? 0.9 : 0.7,
		});
	}

	if (options?.extra?.length) {
		entries.push(...options.extra);
	}

	return entries;
}
