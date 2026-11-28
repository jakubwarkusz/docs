import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createLlmsRoute, llmsFull, llmsIndex, markdownUrl, pageMarkdown } from "./llms";
import { npm } from "./registry";
import { defineSite } from "./site";
import { createSource } from "./source/index";

const tempDirs: string[] = [];

afterEach(() => {
	while (tempDirs.length > 0) {
		const dir = tempDirs.pop();
		if (dir) rmSync(dir, { recursive: true, force: true });
	}
});

const site = defineSite({
	name: "docs",
	package: { name: "@wrksz/docs", registry: npm },
	description: "A documentation engine for Next.js.",
	url: "https://docs.wrksz.dev/",
	repo: { owner: "jakubwarkusz", name: "docs" },
});

function fixture() {
	const dir = mkdtempSync(join(tmpdir(), "wrksz-docs-llms-"));
	tempDirs.push(dir);
	const files: Record<string, string> = {
		"meta.json": JSON.stringify({ pages: ["index", "guides", "# More", "faq"] }),
		"index.mdx":
			"---\ntitle: Introduction\ndescription: What it is.\n---\n\nSee [the guide](/docs/guides).\n",
		"guides/index.mdx": '---\ntitle: Guides\n---\n\n<Install package="@wrksz/docs" />\n',
		"faq.mdx": "---\ntitle: FAQ\n---\n\nAnswers.\n",
	};
	for (const [path, content] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), content);
	}
	return createSource({ dir, drafts: true });
}

describe("llms", () => {
	it("points at the Markdown version of a page", () => {
		expect(markdownUrl(site, "/docs")).toBe("https://docs.wrksz.dev/docs.md");
		expect(markdownUrl(site, "/docs/guides/")).toBe("https://docs.wrksz.dev/docs/guides.md");
	});

	it("lists pages grouped like the sidebar, with descriptions", () => {
		expect(llmsIndex(site, fixture())).toBe(
			[
				"# @wrksz/docs",
				"",
				"> A documentation engine for Next.js.",
				"",
				"## Docs",
				"",
				"- [Introduction](https://docs.wrksz.dev/docs.md): What it is.",
				"- [Guides](https://docs.wrksz.dev/docs/guides.md)",
				"",
				"## More",
				"",
				"- [FAQ](https://docs.wrksz.dev/docs/faq.md)",
				"",
			].join("\n"),
		);
	});

	it("renders one page with absolute links and the site's registry", () => {
		const source = fixture();
		expect(pageMarkdown(site, source, [])).toBe(
			"# Introduction\n\n> What it is.\n\nSee [the guide](https://docs.wrksz.dev/docs/guides.md).\n",
		);
		expect(pageMarkdown(site, source, ["guides"])).toContain("pnpm add @wrksz/docs");
		expect(pageMarkdown(site, source, ["missing"])).toBeUndefined();
	});

	it("joins every page in sidebar order, each with its source", () => {
		const full = llmsFull(site, fixture());
		expect(full.indexOf("# Introduction")).toBeLessThan(full.indexOf("# Guides"));
		expect(full.indexOf("# Guides")).toBeLessThan(full.indexOf("# FAQ"));
		expect(full).toContain("Source: https://docs.wrksz.dev/docs/faq.md");
	});

	it("serves every agent URL from one route", async () => {
		const route = createLlmsRoute(site, fixture());
		const params = route.generateStaticParams();
		expect(params).toHaveLength(5);
		expect(params).toEqual(
			expect.arrayContaining([
				{ path: ["llms.txt"] },
				{ path: ["llms-full.txt"] },
				{ path: ["docs"] },
				{ path: ["docs", "faq"] },
				{ path: ["docs", "guides"] },
			]),
		);
		const get = (path: string[]) =>
			route.GET(new Request("https://docs.wrksz.dev"), { params: Promise.resolve({ path }) });
		expect(await (await get(["llms.txt"])).text()).toContain("# @wrksz/docs");
		expect(await (await get(["llms-full.txt"])).text()).toContain("# FAQ");
		expect(await (await get(["docs", "faq"])).text()).toContain("Answers.");
		expect((await get(["docs", "missing"])).status).toBe(404);
		expect((await get(["other"])).status).toBe(404);
	});
});
