import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { cache } from "react";
import { type Compiled, compileMdx } from "./compile";
import { type MarkdownOptions, mdxToMarkdown } from "./markdown";
import { type ContentFolder, type ContentPage, scanContent } from "./scan";
import {
	buildTree,
	type Crumb,
	findTrail,
	flattenTree,
	type TreeNode,
	type TreePage,
} from "./tree";

export { ContentError } from "./errors";
export {
	builtInLowerings,
	type JsxElement,
	type LowerContext,
	type Lowering,
	type MarkdownOptions,
	mdxToMarkdown,
} from "./markdown";
export type { Frontmatter, PageStatus } from "./frontmatter";
export type { ContentPage } from "./scan";
export type { TocEntry } from "./toc";
export type { Crumb, TreeFolder, TreeLink, TreeNode, TreePage, TreeSection } from "./tree";

export type SourceOptions = {
	dir: string;
	baseUrl?: string;
	drafts?: boolean;
};

export type Source = ReturnType<typeof createSource>;

function allPages(folder: ContentFolder): ContentPage[] {
	return [...folder.pages, ...folder.folders.flatMap(allPages)];
}

export function createSource({
	dir,
	baseUrl = "/docs",
	drafts = process.env.NODE_ENV !== "production",
}: SourceOptions) {
	const root = resolve(dir);
	const fresh = process.env.NODE_ENV === "development";
	let snapshot: { pages: ContentPage[]; tree: TreeNode[]; order: TreePage[] } | undefined;

	function load() {
		if (snapshot && !fresh) return snapshot;
		const content = scanContent(root, baseUrl, drafts);
		const tree = buildTree(content);
		snapshot = { pages: allPages(content), tree, order: flattenTree(tree) };
		return snapshot;
	}

	const render = cache((path: string, body: string): Promise<Compiled> =>
		compileMdx(path, body, path.endsWith(".md") ? "md" : "mdx"),
	);

	const updated = cache((path: string): Date | undefined => {
		try {
			const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", join(root, path)], {
				cwd: root,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"],
			}).trim();
			return out ? new Date(out) : undefined;
		} catch {
			return undefined;
		}
	});

	return {
		/** Path the docs are served under, e.g. `/docs`. */
		baseUrl,
		pages(): ContentPage[] {
			return load().pages.filter((page) => !page.data.external);
		},
		page(slugs: string[] = []): ContentPage | undefined {
			const key = slugs.map(decodeURIComponent).join("/");
			return this.pages().find((page) => page.slugs.join("/") === key);
		},
		tree(): TreeNode[] {
			return load().tree;
		},
		breadcrumbs(page: ContentPage): Crumb[] {
			return findTrail(load().tree, page.url) ?? [];
		},
		neighbours(page: ContentPage): { previous?: TreePage; next?: TreePage } {
			const order = load().order;
			const index = order.findIndex((item) => item.url === page.url);
			if (index < 0) return {};
			const previous = order[index - 1];
			const next = order[index + 1];
			return { ...(previous ? { previous } : {}), ...(next ? { next } : {}) };
		},
		params(): { slug: string[] }[] {
			return this.pages().map((page) => ({ slug: page.slugs }));
		},
		/**
		 * The page as plain Markdown for agents and `.md` exports, with its title and
		 * description on top. See `mdxToMarkdown` for what happens to components and code.
		 */
		markdown(page: ContentPage, options: MarkdownOptions = {}): string {
			return mdxToMarkdown(page.body, {
				baseUrl,
				pageUrl: page.url,
				...options,
				title: page.data.title,
				...(page.data.description ? { description: page.data.description } : {}),
			});
		},
		render(page: ContentPage): Promise<Compiled> {
			return render(page.path, page.body);
		},
		updated(page: ContentPage): Date | undefined {
			return page.data.updated ?? updated(page.path);
		},
	};
}
