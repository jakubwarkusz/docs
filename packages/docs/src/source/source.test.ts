import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseFrontmatter } from "./frontmatter";
import { createSource } from "./index";

const roots: string[] = [];

function content(files: Record<string, string>): string {
	const root = mkdtempSync(join(tmpdir(), "wrksz-docs-"));
	roots.push(root);
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), text);
	}
	return root;
}

const page = (title: string, extra = "", body = "") => `---\ntitle: ${title}\n${extra}---\n${body}`;

afterEach(() => {
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("frontmatter", () => {
	it("reads every field", () => {
		const { data, body } = parseFrontmatter(
			"a.mdx",
			"---\ntitle: Styling\ndescription: Tokens\nnavTitle: Style\nstatus: beta\nhidden: true\ntoc: false\nkeywords: [css, theme]\nupdated: 2026-11-27\n---\nBody",
		);
		expect(data).toEqual({
			title: "Styling",
			description: "Tokens",
			navTitle: "Style",
			status: "beta",
			hidden: true,
			toc: false,
			keywords: ["css", "theme"],
			updated: new Date("2026-11-27"),
		});
		expect(body).toBe("Body");
	});

	it("requires a title", () => {
		expect(() => parseFrontmatter("a.mdx", "---\ndescription: x\n---\n")).toThrow(
			'a.mdx: "title" is required.',
		);
	});

	it("rejects unknown fields and suggests the closest one", () => {
		expect(() => parseFrontmatter("a.mdx", "---\ntitel: x\n---\n")).toThrow(
			'a.mdx: "titel" is not a frontmatter field. Did you mean "title"?',
		);
	});

	it("checks value types", () => {
		expect(() => parseFrontmatter("a.mdx", "---\ntitle: x\nstatus: soon\n---\n")).toThrow(
			'"status" should be one of "new", "beta", "deprecated"',
		);
		expect(() => parseFrontmatter("a.mdx", "---\ntitle: x\nexternal: /docs\n---\n")).toThrow(
			'"external" should be an absolute http(s) URL',
		);
		expect(() => parseFrontmatter("a.mdx", "---\ntitle: x\nhidden: yes please\n---\n")).toThrow(
			'"hidden" should be true or false',
		);
	});
});

describe("source", () => {
	it("orders pages by meta.json, with sections, then the rest alphabetically", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"styling.mdx": page("Styling"),
			"async.mdx": page("Async"),
			"pages.mdx": page("Nested pages"),
			"meta.json": JSON.stringify({ pages: ["index", "# Guides", "pages", "styling"] }),
		});
		const source = createSource({ dir });
		expect(source.tree()).toEqual([
			{ type: "page", title: "Introduction", url: "/docs" },
			{ type: "section", title: "Guides" },
			{ type: "page", title: "Nested pages", url: "/docs/pages" },
			{ type: "page", title: "Styling", url: "/docs/styling" },
			{ type: "page", title: "Async", url: "/docs/async" },
		]);
	});

	it("lays a folder's pages out in place with ...folder, keeping their URLs", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"changelog.mdx": page("Changelog"),
			"guides/content.mdx": page("Writing content"),
			"guides/seo.mdx": page("SEO"),
			"guides/meta.json": JSON.stringify({ pages: ["seo", "content"] }),
			"meta.json": JSON.stringify({ pages: ["index", "changelog", "# Guides", "...guides"] }),
		});
		const source = createSource({ dir });
		expect(source.tree()).toEqual([
			{ type: "page", title: "Introduction", url: "/docs" },
			{ type: "page", title: "Changelog", url: "/docs/changelog" },
			{ type: "section", title: "Guides" },
			{ type: "page", title: "SEO", url: "/docs/guides/seo" },
			{ type: "page", title: "Writing content", url: "/docs/guides/content" },
		]);
		expect(source.breadcrumbs(source.page(["guides", "seo"]) as never)).toEqual([
			{ title: "Guides" },
		]);
	});

	it("indexes every page and its ## and ### headings for search", async () => {
		const dir = content({
			"index.mdx": page(
				"Introduction",
				"description: What it is.\n",
				"## Install\n\n### With pnpm\n\n#### Deep\n",
			),
			"guides/seo.mdx": page("SEO", "", "## Sitemaps\n"),
		});
		const source = createSource({ dir });
		expect(await source.search()).toEqual([
			{ url: "/docs", title: "Introduction", description: "What it is." },
			{ url: "/docs/guides/seo", title: "SEO" },
			{ url: "/docs#install", title: "Install", page: "Introduction" },
			{ url: "/docs#with-pnpm", title: "With pnpm", page: "Introduction" },
			{ url: "/docs/guides/seo#sitemaps", title: "Sitemaps", page: "SEO" },
		]);
	});

	it("turns folders into groups whose index page is the folder link", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"api/index.mdx": page("API", "navTitle: Reference\n"),
			"api/dialog.mdx": page("Cue.Dialog"),
			"api/meta.json": JSON.stringify({ title: "API reference" }),
		});
		const source = createSource({ dir });
		expect(source.tree()[1]).toEqual({
			type: "folder",
			title: "API reference",
			url: "/docs/api",
			children: [{ type: "page", title: "Cue.Dialog", url: "/docs/api/dialog" }],
		});
		expect(source.page(["api", "dialog"])?.data.title).toBe("Cue.Dialog");
		expect(source.params()).toContainEqual({ slug: [] });
	});

	it("keeps external pages in the tree but out of the routes", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"changelog.mdx": page("Changelog", "external: https://github.com/x/y/releases\n"),
		});
		const source = createSource({ dir });
		expect(source.tree()).toContainEqual({
			type: "link",
			title: "Changelog",
			href: "https://github.com/x/y/releases",
		});
		expect(source.page(["changelog"])).toBeUndefined();
	});

	it("routes hidden pages without listing them, and drops drafts in production", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"secret.mdx": page("Secret", "hidden: true\n"),
			"wip.mdx": page("Work in progress", "draft: true\n"),
		});
		const production = createSource({ dir, drafts: false });
		expect(production.tree()).toEqual([{ type: "page", title: "Introduction", url: "/docs" }]);
		expect(production.page(["secret"])?.data.title).toBe("Secret");
		expect(production.page(["wip"])).toBeUndefined();
		expect(createSource({ dir, drafts: true }).page(["wip"])).toBeDefined();
	});

	it("names the meta.json entry that has no page", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"meta.json": JSON.stringify({ pages: ["index", "missing"] }),
		});
		expect(() => createSource({ dir }).tree()).toThrow(
			'meta.json: lists "missing", but there is no missing.mdx or missing/ next to it.',
		);
	});

	it("links each page to the ones before and after it in reading order", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"api/index.mdx": page("API"),
			"api/dialog.mdx": page("Dialog"),
			"meta.json": JSON.stringify({ pages: ["index", "api"] }),
		});
		const source = createSource({ dir });
		const api = source.page(["api"]);
		if (!api) throw new Error("missing page");
		expect(source.neighbours(api)).toEqual({
			previous: { type: "page", title: "Introduction", url: "/docs" },
			next: { type: "page", title: "Dialog", url: "/docs/api/dialog" },
		});
	});

	it("lists the sections and folders above a page as breadcrumbs", () => {
		const dir = content({
			"index.mdx": page("Introduction"),
			"api/index.mdx": page("API"),
			"api/hooks/use-dialog.mdx": page("useDialog"),
			"api/hooks/meta.json": JSON.stringify({ title: "Hooks" }),
			"changelog.mdx": page("Changelog"),
			"meta.json": JSON.stringify({ pages: ["index", "api", "# Project", "changelog"] }),
		});
		const source = createSource({ dir });
		const crumbs = (slugs: string[]) => {
			const found = source.page(slugs);
			if (!found) throw new Error("missing page");
			return source.breadcrumbs(found);
		};
		expect(crumbs([])).toEqual([]);
		expect(crumbs(["api"])).toEqual([]);
		expect(crumbs(["api", "hooks", "use-dialog"])).toEqual([
			{ title: "API", url: "/docs/api" },
			{ title: "Hooks" },
		]);
		expect(crumbs(["changelog"])).toEqual([{ title: "Project" }]);
	});

	it("compiles MDX and collects headings with unique ids", async () => {
		const dir = content({
			"index.mdx": page(
				"Introduction",
				"",
				"## Install\n\nText\n\n### Options\n\n## Install\n\n| a | b |\n| - | - |\n| 1 | 2 |\n",
			),
		});
		const source = createSource({ dir });
		const intro = source.page();
		if (!intro) throw new Error("missing page");
		const { toc, Body } = await source.render(intro);
		expect(toc).toEqual([
			{ id: "install", title: "Install", depth: 2 },
			{ id: "options", title: "Options", depth: 3 },
			{ id: "install-1", title: "Install", depth: 2 },
		]);
		expect(typeof Body).toBe("function");
	});

	it("reports MDX errors with the file name", async () => {
		const dir = content({ "index.mdx": page("Broken", "", "<Unclosed>\n") });
		const source = createSource({ dir });
		const broken = source.page();
		if (!broken) throw new Error("missing page");
		await expect(source.render(broken)).rejects.toThrow("index.mdx: MDX does not compile");
	});
});
