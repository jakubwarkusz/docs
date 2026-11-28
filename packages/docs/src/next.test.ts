import { describe, expect, it } from "vitest";
import { withDocs } from "./next";

describe("withDocs", () => {
	it("maps the agent URLs onto the llms route and keeps the rest of the config", async () => {
		const config = withDocs({ reactStrictMode: true, transpilePackages: ["other"] });
		expect(config.reactStrictMode).toBe(true);
		expect(config.transpilePackages).toEqual(["other", "@wrksz/docs"]);
		expect(await config.rewrites?.()).toEqual([
			{ source: "/llms.txt", destination: "/llms.mdx/llms.txt" },
			{ source: "/llms-full.txt", destination: "/llms.mdx/llms-full.txt" },
			{ source: "/docs.md", destination: "/llms.mdx/docs" },
			{ source: "/docs/:path(.*)\\.md", destination: "/llms.mdx/docs/:path" },
		]);
	});

	it("puts its rewrites before the app's own", async () => {
		const own = { source: "/old", destination: "/new" };
		const listed = await withDocs({ rewrites: async () => [own] }).rewrites?.();
		expect(Array.isArray(listed) && listed.at(-1)).toEqual(own);
		const grouped = await withDocs({
			rewrites: async () => ({ beforeFiles: [own], afterFiles: [], fallback: [] }),
		}).rewrites?.();
		expect(!Array.isArray(grouped) && grouped?.beforeFiles?.at(-1)).toEqual(own);
	});
});
