import { githubUrl, type Site } from "../site";
import type { ContentPage, Source } from "../source/index";
import { absoluteUrl } from "./url";

export type JsonLd = Record<string, unknown>;

/**
 * Builds Schema.org `WebSite` + `SoftwareSourceCode` JSON-LD for the home page.
 */
export function siteJsonLd(site: Site): JsonLd {
	const url = absoluteUrl(site, "/");
	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				name: site.package.name,
				description: site.description,
				url,
			},
			{
				"@type": "SoftwareSourceCode",
				name: site.package.name,
				description: site.description,
				codeRepository: githubUrl(site),
				url,
			},
		],
	};
}

/**
 * Builds Schema.org `TechArticle` + `BreadcrumbList` JSON-LD for a docs page.
 */
export function pageJsonLd(site: Site, source: Source, page: ContentPage): JsonLd {
	const homeUrl = absoluteUrl(site, "/");
	const pageUrl = absoluteUrl(site, page.url);
	const modified = source.updated(page);

	const crumbs: Array<{ name: string; item: string }> = [
		{ name: site.package.name, item: homeUrl },
	];

	const baseUrl = page.slugs.length
		? page.url.slice(0, page.url.length - page.slugs.join("/").length - 1) || "/"
		: page.url;

	const indexPage = source.page([]);
	if (page.slugs.length > 0) {
		crumbs.push({
			name: indexPage?.data.navTitle ?? indexPage?.data.title ?? "Docs",
			item: absoluteUrl(site, baseUrl),
		});
		for (let i = 0; i < page.slugs.length; i++) {
			const slice = page.slugs.slice(0, i + 1);
			const match = source.page(slice);
			const isLast = i === page.slugs.length - 1;
			crumbs.push({
				name: isLast
					? page.data.title
					: (match?.data.navTitle ?? match?.data.title ?? slice[i] ?? ""),
				item: absoluteUrl(site, match?.url ?? `${baseUrl}/${slice.join("/")}`),
			});
		}
	} else {
		crumbs.push({ name: page.data.title, item: pageUrl });
	}

	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "TechArticle",
				headline: page.data.title,
				description: page.data.description ?? site.description,
				url: pageUrl,
				...(page.data.keywords?.length ? { keywords: page.data.keywords.join(", ") } : {}),
				...(modified ? { dateModified: modified.toISOString() } : {}),
				isPartOf: {
					"@type": "WebSite",
					name: site.package.name,
					url: homeUrl,
				},
			},
			{
				"@type": "BreadcrumbList",
				itemListElement: crumbs.map((crumb, index) => ({
					"@type": "ListItem",
					position: index + 1,
					name: crumb.name,
					item: crumb.item,
				})),
			},
		],
	};
}

/**
 * Safely serializes a JSON-LD object for embedding inside a `<script type="application/ld+json">`
 * tag by escaping `<` characters so closing script tags cannot break out.
 */
export function serializeJsonLd(data: JsonLd): string {
	return JSON.stringify(data).replaceAll("<", "\\u003c");
}
