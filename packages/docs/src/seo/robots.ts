import type { MetadataRoute } from "next";
import type { Site } from "../site";
import { absoluteUrl } from "./url";

/** Options for `createRobots`. */
export type RobotsOptions = {
	/** Paths disallowed from crawling. */
	disallow?: string | string[];
	/** Override sitemap path. Defaults to `"/sitemap.xml"`. */
	sitemapPath?: string;
};

/**
 * Generates a Next.js `MetadataRoute.Robots` response pointing crawlers to the
 * site's canonical host and sitemap.
 */
export function createRobots(site: Site, options?: RobotsOptions): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: "/",
			...(options?.disallow ? { disallow: options.disallow } : {}),
		},
		sitemap: absoluteUrl(site, options?.sitemapPath ?? "/sitemap.xml"),
		host: new URL(site.url).origin,
	};
}
