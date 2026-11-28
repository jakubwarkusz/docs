import type { Site } from "../site";

/**
 * Joins a site's base URL with a relative path, normalizing leading and
 * trailing slashes so canonical URLs, sitemaps, and JSON-LD stay consistent.
 */
export function absoluteUrl(site: Pick<Site, "url">, path = "/"): string {
	const base = site.url.replace(/\/+$/, "");
	if (!path || path === "/") return base;
	const clean = path.startsWith("/") ? path : `/${path}`;
	return `${base}${clean}`;
}

/** Last segment of every generated Open Graph image, so the route serves `…/image.png`. */
export const OG_FILE = "image.png";

/** The home page's generated image: `/og/image.png`. */
export function ogSitePath(): string {
	return `/og/${OG_FILE}`;
}

/** A docs page's generated image, e.g. `/og/docs/guides/components/image.png`. */
export function ogPagePath(page: { slugs: string[] }): string {
	return `/og/${["docs", ...page.slugs, OG_FILE].join("/")}`;
}
