import { ContentError } from "./errors";
import type { PageStatus } from "./frontmatter";
import type { ContentFolder, ContentPage } from "./scan";

export type TreePage = { type: "page"; title: string; url: string; status?: PageStatus };
export type TreeLink = { type: "link"; title: string; href: string; status?: PageStatus };
export type TreeFolder = {
	type: "folder";
	title: string;
	url?: string;
	status?: PageStatus;
	children: TreeNode[];
};
export type TreeSection = { type: "section"; title: string };
export type TreeNode = TreePage | TreeLink | TreeFolder | TreeSection;

function entryName(page: ContentPage): string {
	return (
		page.path
			.split("/")
			.at(-1)
			?.replace(/\.mdx?$/, "") ?? ""
	);
}

function pageNode(page: ContentPage): TreePage | TreeLink {
	const title = page.data.navTitle ?? page.data.title;
	const status = page.data.status ? { status: page.data.status } : {};
	return page.data.external
		? { type: "link", title, href: page.data.external, ...status }
		: { type: "page", title, url: page.url, ...status };
}

function folderNode(folder: ContentFolder): TreeFolder {
	const index = folder.pages.find((page) => entryName(page) === "index");
	return {
		type: "folder",
		title: folder.meta.title ?? index?.data.navTitle ?? index?.data.title ?? folder.name,
		...(index && !index.data.external ? { url: index.url } : {}),
		...(index?.data.status ? { status: index.data.status } : {}),
		children: children(folder, Boolean(index)),
	};
}

function children(folder: ContentFolder, skipIndex: boolean): TreeNode[] {
	const pages = new Map(folder.pages.map((page) => [entryName(page), page]));
	const folders = new Map(folder.folders.map((child) => [child.name, child]));
	const used = new Set<string>();
	const nodes: TreeNode[] = [];
	const metaFile = folder.path ? `${folder.path}/meta.json` : "meta.json";

	const add = (name: string) => {
		used.add(name);
		const page = pages.get(name);
		if (page) {
			if (!(skipIndex && name === "index") && !page.data.hidden) nodes.push(pageNode(page));
			return;
		}
		const child = folders.get(name);
		if (child) {
			nodes.push(folderNode(child));
			return;
		}
		throw new ContentError(
			metaFile,
			`lists "${name}", but there is no ${name}.mdx or ${name}/ next to it.`,
		);
	};

	for (const item of folder.meta.pages ?? []) {
		if (item.startsWith("# ")) nodes.push({ type: "section", title: item.slice(2).trim() });
		else if (item.startsWith("...")) {
			// `...guides` lays the folder's pages out here, under the section above, with no folder row.
			const name = item.slice(3);
			const child = folders.get(name);
			if (!child)
				throw new ContentError(
					metaFile,
					`lists "${item}", but there is no ${name}/ next to it.`,
				);
			used.add(name);
			nodes.push(...children(child, false));
		} else add(item);
	}
	const rest = [...pages.keys(), ...folders.keys()]
		.filter((name) => !used.has(name))
		.toSorted((a, b) => (a === "index" ? -1 : b === "index" ? 1 : a.localeCompare(b)));
	for (const name of rest) add(name);
	return nodes;
}

export function buildTree(root: ContentFolder): TreeNode[] {
	return children(root, false);
}

export type Crumb = { title: string; url?: string };

export function findTrail(nodes: TreeNode[], url: string): Crumb[] | undefined {
	let section: Crumb[] = [];
	for (const node of nodes) {
		if (node.type === "section") section = [{ title: node.title }];
		if ((node.type === "page" || node.type === "folder") && node.url === url) return section;
		if (node.type !== "folder") continue;
		const trail = findTrail(node.children, url);
		if (trail)
			return [
				...section,
				{ title: node.title, ...(node.url ? { url: node.url } : {}) },
				...trail,
			];
	}
	return undefined;
}

export function flattenTree(nodes: TreeNode[]): TreePage[] {
	return nodes.flatMap((node): TreePage[] => {
		if (node.type === "page") return [node];
		if (node.type === "folder")
			return [
				...(node.url ? [{ type: "page" as const, title: node.title, url: node.url }] : []),
				...flattenTree(node.children),
			];
		return [];
	});
}
