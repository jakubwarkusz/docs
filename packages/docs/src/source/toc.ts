import GithubSlugger from "github-slugger";
import type { Element, Root } from "hast";
import { toString as textOf } from "hast-util-to-string";
import { visit } from "unist-util-visit";

export type TocEntry = { id: string; title: string; depth: 2 | 3 | 4 };

const DEPTHS: Record<string, TocEntry["depth"]> = { h2: 2, h3: 3, h4: 4 };

export function rehypeToc(options: { toc: TocEntry[] }) {
	return (tree: Root) => {
		const slugger = new GithubSlugger();
		visit(tree, "element", (node: Element) => {
			if (!/^h[1-6]$/.test(node.tagName)) return;
			const title = textOf(node).trim();
			const existing = node.properties.id;
			const id = typeof existing === "string" && existing ? existing : slugger.slug(title);
			node.properties.id = id;
			const depth = DEPTHS[node.tagName];
			if (depth && title) options.toc.push({ id, title, depth });
		});
	};
}
