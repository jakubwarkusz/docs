import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { cache, createElement } from "react";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { Changelog } from "../changelog/changelog";
import { changelogMarkdown, isLegacy, parseChangelog, type Release } from "../changelog/parse";
import type { SearchEntry } from "../search";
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

export {
	type ChangelogGroup,
	type ChangelogItem,
	changelogMarkdown,
	parseChangelog,
	type Release,
} from "../changelog/parse";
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

export type ChangelogOptions = {
	/** The `CHANGELOG.md`, relative to the working directory, e.g. `../../CHANGELOG.md`. */
	file: string;
	/** Links to migration guides by version, e.g. `{ "2.0.0": "/docs/migration" }`. */
	migrations?: Record<string, string>;
};

export type SourceOptions = {
	dir: string;
	baseUrl?: string;
	drafts?: boolean;
	/**
	 * The project's changelog, for pages with `<Changelog />`: a path to the
	 * `CHANGELOG.md` git-cliff writes, or the path with migration guide links.
	 */
	changelog?: string | ChangelogOptions;
};

export type Source = ReturnType<typeof createSource>;

function allPages(folder: ContentFolder): ContentPage[] {
	return [...folder.pages, ...folder.folders.flatMap(allPages)];
}

export function createSource({
	dir,
	baseUrl = "/docs",
	drafts = process.env.NODE_ENV !== "production",
	changelog,
}: SourceOptions) {
	const log = typeof changelog === "string" ? { file: changelog } : changelog;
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

	let releasesCache: Release[] | undefined;

	/** The parsed changelog; empty without one. Read again on every request in development. */
	function releases(): Release[] {
		if (!log) return [];
		if (releasesCache && !fresh) return releasesCache;
		try {
			releasesCache = parseChangelog(readFileSync(resolve(log.file), "utf8"));
		} catch {
			releasesCache = [];
		}
		return releasesCache;
	}

	const hasChangelog = (page: ContentPage) => Boolean(log) && /<Changelog\b/.test(page.body);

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
			const log = hasChangelog(page) ? changelogMarkdown(releases()) : undefined;
			return mdxToMarkdown(page.body, {
				baseUrl,
				pageUrl: page.url,
				...options,
				components: {
					...(log
						? {
								Changelog: () =>
									unified().use(remarkParse).use(remarkGfm).parse(log).children,
							}
						: {}),
					...options.components,
				},
				title: page.data.title,
				...(page.data.description ? { description: page.data.description } : {}),
			});
		},
		/** Releases from the changelog, newest first; empty without one. */
		releases,
		/**
		 * Compiles the page. A page with `<Changelog />` gets the releases bound to it and
		 * one table of contents entry per release, plus "Older releases" when `0.x` folds away.
		 */
		async render(page: ContentPage): Promise<Compiled> {
			const compiled = await render(page.path, page.body);
			if (!hasChangelog(page)) return compiled;
			const list = releases();
			const migrations = log?.migrations ?? {};
			const folded = list.some((release) => !isLegacy(release));
			const shown = folded ? list.filter((release) => !isLegacy(release)) : list;
			const Inner = compiled.Body;
			const Body: Compiled["Body"] = (props) =>
				createElement(Inner, {
					...props,
					components: {
						...props.components,
						Changelog: (extra: object) =>
							createElement(Changelog, { releases: list, migrations, ...extra }),
					},
				});
			return {
				Body,
				toc: [
					...compiled.toc,
					...shown.map((release) => ({
						id: release.id,
						title: release.version,
						depth: 2 as const,
					})),
					...(folded && shown.length < list.length
						? [{ id: "older-releases", title: "Older releases", depth: 2 as const }]
						: []),
				],
			};
		},
		/**
		 * Everything the search palette can find: every page, then every `##` and `###`
		 * heading as its own result pointing at its anchor, with the page's title alongside.
		 * Compiles each page once, so call it from a server component such as the root layout.
		 */
		async search(): Promise<SearchEntry[]> {
			const pages = this.pages();
			const sections = await Promise.all(
				pages.map(async (page) => {
					const { toc } = await this.render(page);
					return toc
						.filter((entry) => entry.depth <= 3)
						.map((entry) => ({
							url: `${page.url}#${entry.id}`,
							title: entry.title,
							page: page.data.title,
						}));
				}),
			);
			return [
				...pages.map((page) => ({
					url: page.url,
					title: page.data.title,
					...(page.data.description ? { description: page.data.description } : {}),
				})),
				...sections.flat(),
			];
		},
		updated(page: ContentPage): Date | undefined {
			return page.data.updated ?? updated(page.path);
		},
	};
}
