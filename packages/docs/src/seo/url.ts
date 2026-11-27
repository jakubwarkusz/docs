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
