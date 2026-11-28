import { BUILT_IN_REGISTRIES } from "./registry";
import type { Site } from "./site";
import type { ContentPage, MarkdownOptions, Source, TreeNode } from "./source";

/** Options the Markdown exports share: absolute links on the site and its own registry. */
function markdownOptions(site: Site, source: Source, extra: MarkdownOptions = {}): MarkdownOptions {
	return {
		origin: site.url,
		baseUrl: source.baseUrl,
		registry: site.package.registry,
		registries: { ...BUILT_IN_REGISTRIES, [site.package.registry.id]: site.package.registry },
		...extra,
	};
}

/** Absolute URL of a page's Markdown version: `/docs/guides` → `https://…/docs/guides.md`. */
export function markdownUrl(site: Site, url: string): string {
	return `${site.url.replace(/\/$/, "")}${url.replace(/\/$/, "")}.md`;
}

/** A page as Markdown, or `undefined` when no published page has these slugs. */
export function pageMarkdown(
	site: Site,
	source: Source,
	slugs: string[] = [],
	extra?: MarkdownOptions,
): string | undefined {
	const page = source.page(slugs);
	return page ? source.markdown(page, markdownOptions(site, source, extra)) : undefined;
}

function entry(site: Site, page: ContentPage | undefined, title: string, url: string): string {
	const description = page?.data.description ? `: ${page.data.description}` : "";
	return `- [${title}](${markdownUrl(site, url)})${description}`;
}

/**
 * `llms.txt` in the format of llmstxt.org: the site's name and description, then every page
 * as a link to its Markdown version with its description, grouped like the sidebar.
 */
export function llmsIndex(site: Site, source: Source): string {
	const pages = new Map(source.pages().map((page) => [page.url, page]));
	const lines = [`# ${site.package.name}`, "", `> ${site.description}`];
	let opened = false;

	const walk = (nodes: TreeNode[], depth: number) => {
		for (const node of nodes) {
			const indent = "  ".repeat(depth);
			if (node.type === "section") {
				lines.push("", `## ${node.title}`, "");
				opened = true;
				continue;
			}
			if (!opened) {
				lines.push("", "## Docs", "");
				opened = true;
			}
			if (node.type === "page")
				lines.push(indent + entry(site, pages.get(node.url), node.title, node.url));
			else if (node.type === "link") lines.push(`${indent}- [${node.title}](${node.href})`);
			else {
				lines.push(
					node.url
						? indent + entry(site, pages.get(node.url), node.title, node.url)
						: `${indent}- ${node.title}`,
				);
				walk(node.children, depth + 1);
			}
		}
	};
	walk(source.tree(), 0);
	return `${lines.join("\n")}\n`;
}

/** Every page as Markdown in sidebar order, for agents that read the whole docs at once. */
export function llmsFull(site: Site, source: Source, extra?: MarkdownOptions): string {
	const pages = new Map(source.pages().map((page) => [page.url, page]));
	const ordered: ContentPage[] = [];
	const walk = (nodes: TreeNode[]) => {
		for (const node of nodes) {
			const url =
				node.type === "page" ? node.url : node.type === "folder" ? node.url : undefined;
			const page = url ? pages.get(url) : undefined;
			if (page) ordered.push(page);
			if (node.type === "folder") walk(node.children);
		}
	};
	walk(source.tree());
	const options = markdownOptions(site, source, extra);
	return ordered
		.map(
			(page) => `${source.markdown(page, options)}\nSource: ${markdownUrl(site, page.url)}\n`,
		)
		.join("\n---\n\n");
}

const MARKDOWN = { "Content-Type": "text/markdown; charset=utf-8" };

/**
 * Everything a site serves for agents from one route handler: `llms.txt`, `llms-full.txt`
 * and every page as Markdown. Put it at `app/llms.mdx/[[...path]]/route.ts`; `withDocs` in
 * `next.config.ts` maps the public URLs onto it.
 *
 * ```ts
 * export const { GET, generateStaticParams } = createLlmsRoute(site, source);
 * ```
 */
export function createLlmsRoute(site: Site, source: Source, extra?: MarkdownOptions) {
	const base = source.baseUrl.split("/").filter(Boolean);

	return {
		/** Every response is built at build time. */
		generateStaticParams(): { path: string[] }[] {
			return [
				{ path: ["llms.txt"] },
				{ path: ["llms-full.txt"] },
				...source.params().map(({ slug }) => ({ path: [...base, ...slug] })),
			];
		},

		async GET(_request: Request, context: { params: Promise<{ path?: string[] }> }) {
			const { path = [] } = await context.params;
			const [first] = path;
			if (path.length === 1 && first === "llms.txt") {
				return new Response(llmsIndex(site, source), { headers: MARKDOWN });
			}
			if (path.length === 1 && first === "llms-full.txt") {
				return new Response(llmsFull(site, source, extra), { headers: MARKDOWN });
			}
			const inDocs = base.every((segment, index) => path[index] === segment);
			const markdown = inDocs
				? pageMarkdown(site, source, path.slice(base.length), extra)
				: undefined;
			return markdown === undefined
				? new Response("Not found", { status: 404 })
				: new Response(markdown, { headers: MARKDOWN });
		},
	};
}
