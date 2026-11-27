import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { ContentError } from "./errors";
import { type Frontmatter, parseFrontmatter } from "./frontmatter";

export type ContentPage = {
	path: string;
	slugs: string[];
	url: string;
	data: Frontmatter;
	body: string;
};

export type ContentMeta = { title?: string; pages?: string[] };

export type ContentFolder = {
	path: string;
	name: string;
	meta: ContentMeta;
	pages: ContentPage[];
	folders: ContentFolder[];
};

const EXTENSIONS = [".mdx", ".md"];

function readMeta(file: string, display: string): ContentMeta {
	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(file, "utf8"));
	} catch (error) {
		throw new ContentError(display, `is not valid JSON. ${(error as Error).message}`);
	}
	if (raw === null || typeof raw !== "object" || Array.isArray(raw))
		throw new ContentError(display, "should be an object.");
	const meta: ContentMeta = {};
	for (const [key, value] of Object.entries(raw)) {
		if (key === "title") {
			if (typeof value !== "string")
				throw new ContentError(display, `"title" should be a string.`);
			meta.title = value;
		} else if (key === "pages") {
			if (!Array.isArray(value) || value.some((item) => typeof item !== "string"))
				throw new ContentError(display, `"pages" should be a list of strings.`);
			meta.pages = value;
		} else {
			throw new ContentError(
				display,
				`"${key}" is not a meta.json field. Use "title" or "pages".`,
			);
		}
	}
	return meta;
}

function toSlugs(path: string): string[] {
	const parts = path.replace(/\.mdx?$/, "").split("/");
	if (parts.at(-1) === "index") parts.pop();
	return parts;
}

export function scanContent(root: string, baseUrl: string, drafts: boolean): ContentFolder {
	const base = baseUrl.replace(/\/$/, "");

	function walk(dir: string): ContentFolder {
		const path = relative(root, dir).split(sep).join("/");
		const folder: ContentFolder = {
			path,
			name: path.split("/").at(-1) ?? "",
			meta: {},
			pages: [],
			folders: [],
		};
		for (const entry of readdirSync(dir).toSorted()) {
			if (entry.startsWith(".") || entry.startsWith("_")) continue;
			const absolute = join(dir, entry);
			const file = relative(root, absolute).split(sep).join("/");
			if (statSync(absolute).isDirectory()) {
				folder.folders.push(walk(absolute));
			} else if (entry === "meta.json") {
				folder.meta = readMeta(absolute, file);
			} else if (EXTENSIONS.some((ext) => entry.endsWith(ext))) {
				const { data, body } = parseFrontmatter(file, readFileSync(absolute, "utf8"));
				if (data.draft && !drafts) continue;
				const slugs = toSlugs(file);
				folder.pages.push({
					path: file,
					slugs,
					url: slugs.length ? `${base}/${slugs.join("/")}` : base || "/",
					data,
					body,
				});
			}
		}
		return folder;
	}

	return walk(root);
}
