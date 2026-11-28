import type { Metadata } from "next";
import type { Site } from "../site";
import type { ContentPage, Source } from "../source/index";
import { absoluteUrl, ogPagePath, ogSitePath } from "./url";

/** Options for `pageMetadata`. */
export type PageMetadataOptions = {
	/**
	 * Returns an absolute or root-relative Open Graph image URL for a page. Without it, a site
	 * with `ogImages: true` uses the generated `/og/docs/…/image.png`.
	 */
	ogImage?: (page: ContentPage) => string | undefined;
	/** Additional metadata fields merged at the top level. */
	overrides?: Metadata;
};

/**
 * Builds root `Metadata` for `app/layout.tsx` from a `Site` definition.
 */
export function siteMetadata(site: Site, overrides?: Metadata): Metadata {
	const name = site.package.name;
	const url = absoluteUrl(site, "/");
	const image = site.ogImages ? absoluteUrl(site, ogSitePath()) : undefined;

	return {
		metadataBase: new URL(site.url),
		title: {
			default: name,
			template: `%s | ${name}`,
		},
		description: site.description,
		alternates: {
			canonical: url,
		},
		openGraph: {
			type: "website",
			siteName: name,
			title: name,
			description: site.description,
			url,
			...(image ? { images: [{ url: image, width: 1200, height: 630, alt: name }] } : {}),
		},
		twitter: {
			card: "summary_large_image",
			title: name,
			description: site.description,
			...(image ? { images: [image] } : {}),
		},
		...overrides,
	};
}

/**
 * Builds per-page `Metadata` for a documentation page, including canonical URL,
 * Open Graph article timestamps, keywords, and automatic `noindex` for hidden
 * or draft pages.
 */
export function pageMetadata(
	site: Site,
	source: Source,
	page: ContentPage,
	options?: PageMetadataOptions,
): Metadata {
	const title = page.data.title;
	const description = page.data.description ?? site.description;
	const url = absoluteUrl(site, page.url);
	const modified = source.updated(page);
	const imagePath = options?.ogImage?.(page) ?? (site.ogImages ? ogPagePath(page) : undefined);
	const imageUrl = imagePath
		? /^https?:\/\//.test(imagePath)
			? imagePath
			: absoluteUrl(site, imagePath)
		: undefined;
	const hidden = page.data.hidden === true || page.data.draft === true;

	return {
		title,
		description,
		...(page.data.keywords?.length ? { keywords: page.data.keywords } : {}),
		alternates: {
			canonical: url,
		},
		openGraph: {
			type: "article",
			siteName: site.package.name,
			title,
			description,
			url,
			...(modified ? { modifiedTime: modified.toISOString() } : {}),
			...(imageUrl
				? { images: [{ url: imageUrl, width: 1200, height: 630, alt: title }] }
				: {}),
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			...(imageUrl ? { images: [imageUrl] } : {}),
		},
		...(hidden ? { robots: { index: false, follow: false } } : {}),
		...options?.overrides,
	};
}
