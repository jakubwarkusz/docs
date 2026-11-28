import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { npm } from "../registry";
import { defineSite } from "../site";
import { createSource } from "../source/index";
import {
	absoluteUrl,
	createRobots,
	createSitemap,
	pageJsonLd,
	pageMetadata,
	serializeJsonLd,
	siteJsonLd,
	siteMetadata,
} from "./index";

const tempDirs: string[] = [];

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

const testSite = defineSite({
	name: "docs",
	package: { name: "@wrksz/docs", registry: npm },
	description: "A documentation engine for Next.js.",
	url: "https://docs.wrksz.dev/",
	repo: { owner: "jakubwarkusz", name: "docs" },
});

function createFixture(files: Record<string, string>) {
	const dir = mkdtempSync(join(tmpdir(), "wrksz-docs-seo-"));
	tempDirs.push(dir);
	for (const [relativePath, content] of Object.entries(files)) {
		const full = join(dir, relativePath);
		mkdirSync(dirname(full), { recursive: true });
		writeFileSync(full, content);
	}
	return createSource({ dir, drafts: true });
}

describe("absoluteUrl", () => {
	it("normalizes trailing and leading slashes", () => {
		expect(absoluteUrl(testSite, "/")).toBe("https://docs.wrksz.dev");
		expect(absoluteUrl(testSite, "")).toBe("https://docs.wrksz.dev");
		expect(absoluteUrl(testSite, "/docs/guides")).toBe("https://docs.wrksz.dev/docs/guides");
		expect(absoluteUrl(testSite, "sitemap.xml")).toBe("https://docs.wrksz.dev/sitemap.xml");
	});
});

describe("siteMetadata & pageMetadata", () => {
	it("builds root site metadata with canonical, OG, and Twitter defaults", () => {
		const meta = siteMetadata(testSite);
		expect(meta.metadataBase?.toString()).toBe("https://docs.wrksz.dev/");
		expect(meta.title).toEqual({ default: "@wrksz/docs", template: "%s | @wrksz/docs" });
		expect(meta.alternates?.canonical).toBe("https://docs.wrksz.dev");
		expect(meta.openGraph?.url).toBe("https://docs.wrksz.dev");
	});

	it("builds page metadata with keywords, modifiedTime, ogImage, and noindex on hidden/draft", () => {
		const source = createFixture({
			"index.mdx": "---\ntitle: Intro\n---\nHello",
			"guides/seo.mdx":
				"---\ntitle: SEO\ndescription: Metadata and sitemaps.\nkeywords: [seo, sitemap]\nupdated: 2026-11-27\n---\nBody",
			"secret.mdx": "---\ntitle: Secret\nhidden: true\n---\nHidden",
			"wip.mdx": "---\ntitle: WIP\ndraft: true\n---\nDraft",
		});

		const seoPage = source.page(["guides", "seo"])!;
		const meta = pageMetadata(testSite, source, seoPage, {
			ogImage: (p) => `/og${p.url}.png`,
		});

		expect(meta.title).toBe("SEO");
		expect(meta.description).toBe("Metadata and sitemaps.");
		expect(meta.keywords).toEqual(["seo", "sitemap"]);
		expect(meta.alternates?.canonical).toBe("https://docs.wrksz.dev/docs/guides/seo");
		expect(meta.robots).toBeUndefined();
		expect(meta.openGraph).toMatchObject({
			type: "article",
			url: "https://docs.wrksz.dev/docs/guides/seo",
			modifiedTime: "2026-11-27T00:00:00.000Z",
			images: [{ url: "https://docs.wrksz.dev/og/docs/guides/seo.png", alt: "SEO" }],
		});

		const hiddenMeta = pageMetadata(testSite, source, source.page(["secret"])!);
		expect(hiddenMeta.robots).toEqual({ index: false, follow: false });

		const draftMeta = pageMetadata(testSite, source, source.page(["wip"])!);
		expect(draftMeta.robots).toEqual({ index: false, follow: false });
	});

	it("points the site and every page at the generated images with ogImages", () => {
		const site = { ...testSite, ogImages: true };
		const source = createFixture({ "guides/seo.mdx": "---\ntitle: SEO\n---\nBody" });
		expect(siteMetadata(site).openGraph?.images).toEqual([
			{
				url: "https://docs.wrksz.dev/og/image.png",
				width: 1200,
				height: 630,
				alt: "@wrksz/docs",
			},
		]);
		expect(pageMetadata(site, source, source.page(["guides", "seo"])!).twitter?.images).toEqual(
			["https://docs.wrksz.dev/og/docs/guides/seo/image.png"],
		);
		expect(siteMetadata(testSite).openGraph?.images).toBeUndefined();
	});
});

describe("createSitemap & createRobots", () => {
	it("includes home and public pages while excluding hidden and draft pages", () => {
		const source = createFixture({
			"index.mdx": "---\ntitle: Intro\nupdated: 2026-11-20\n---\nHello",
			"guides/index.mdx": "---\ntitle: Guides\n---\nGuides",
			"hidden.mdx": "---\ntitle: Hidden\nhidden: true\n---\nNo",
			"draft.mdx": "---\ntitle: Draft\ndraft: true\n---\nNo",
		});

		const entries = createSitemap(testSite, source, {
			extra: [{ url: "https://docs.wrksz.dev/changelog", priority: 0.5 }],
		});

		expect(entries.map((entry) => entry.url)).toEqual([
			"https://docs.wrksz.dev",
			"https://docs.wrksz.dev/docs",
			"https://docs.wrksz.dev/docs/guides",
			"https://docs.wrksz.dev/changelog",
		]);
		expect(entries[1]?.lastModified).toEqual(new Date("2026-11-20"));
	});

	it("generates robots.txt config with canonical host and sitemap URL", () => {
		const robots = createRobots(testSite, { disallow: "/api/" });
		expect(robots).toEqual({
			rules: { userAgent: "*", allow: "/", disallow: "/api/" },
			sitemap: "https://docs.wrksz.dev/sitemap.xml",
			host: "https://docs.wrksz.dev",
		});
	});
});

describe("JSON-LD", () => {
	it("generates WebSite + SoftwareSourceCode for the site and TechArticle + BreadcrumbList for pages", () => {
		const source = createFixture({
			"index.mdx": "---\ntitle: Documentation\nnavTitle: Docs\n---\nRoot",
			"guides/index.mdx": "---\ntitle: Guides\n---\nGuides",
			"guides/routing.mdx":
				"---\ntitle: Routing\ndescription: How routes resolve.\nupdated: 2026-11-27\n---\nBody",
		});

		const siteLd = siteJsonLd(testSite);
		expect(siteLd["@context"]).toBe("https://schema.org");

		const page = source.page(["guides", "routing"])!;
		const ld = pageJsonLd(testSite, source, page);
		const graph = ld["@graph"] as Array<Record<string, unknown>>;

		expect(graph[0]).toMatchObject({
			"@type": "TechArticle",
			headline: "Routing",
			description: "How routes resolve.",
			url: "https://docs.wrksz.dev/docs/guides/routing",
			dateModified: "2026-11-27T00:00:00.000Z",
		});
		expect(graph[1]).toEqual({
			"@type": "BreadcrumbList",
			itemListElement: [
				{
					"@type": "ListItem",
					position: 1,
					name: "@wrksz/docs",
					item: "https://docs.wrksz.dev",
				},
				{
					"@type": "ListItem",
					position: 2,
					name: "Docs",
					item: "https://docs.wrksz.dev/docs",
				},
				{
					"@type": "ListItem",
					position: 3,
					name: "Guides",
					item: "https://docs.wrksz.dev/docs/guides",
				},
				{
					"@type": "ListItem",
					position: 4,
					name: "Routing",
					item: "https://docs.wrksz.dev/docs/guides/routing",
				},
			],
		});
	});

	it("escapes < characters when serializing JSON-LD to prevent script breakout", () => {
		const raw = serializeJsonLd({ headline: "</script><script>alert(1)</script>" });
		expect(raw).not.toContain("<");
		expect(raw).toContain("\\u003c/script>");
	});
});
