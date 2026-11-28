import type { Agent } from "./agents";
import type { Package } from "./registry";

export type SiteLink = { label: string; href: string };

/** An announcement shown in a bar above every page. */
export type SiteBanner = {
	/** Identifies this announcement; a reader who closes it sees the next one with a new id. */
	id: string;
	/** The announcement itself, e.g. `@wrksz/docs 0.2.0 is out.` */
	text: string;
	/** Where the link goes, e.g. `/docs/changelog`. */
	href?: string;
	/** Text of the link. Defaults to `Read more`. */
	link?: string;
	/** Whether the bar has a close button. Defaults to `true`. */
	dismissible?: boolean;
};

export type Site = {
	name: string;
	package: Package;
	description: string;
	url: string;
	repo: { owner: string; name: string; branch?: string; docsDir?: string };
	footer?: { label: string; links: SiteLink[] }[];
	nav?: SiteLink[];
	/**
	 * Agents `<AgentPrompt>` offers, by id (`claude-code`, `codex`, `cursor`, `claude`,
	 * `chatgpt`, `grok`) or as `defineAgent` objects. Defaults to Claude Code, Codex, Cursor.
	 */
	agents?: (string | Agent)[];
	/**
	 * Where a page's Open menu sends it, after "View as Markdown": agents by id or
	 * `defineAgent`. Defaults to ChatGPT, Claude, Grok and Cursor.
	 */
	openIn?: (string | Agent)[];
	/**
	 * Version shown next to the name. Left out, it is the latest release from the package's
	 * registry; a string pins it; `false` hides it.
	 */
	version?: string | false;
	/**
	 * Point the Open Graph and X images of every page at the ones `createOgRoute` draws.
	 * Mount the route at `app/og/[[...path]]/route.tsx` first.
	 */
	ogImages?: boolean;
	/** An announcement bar above every page, e.g. for a new release. */
	banner?: SiteBanner;
};

export function defineSite(site: Site): Site {
	return site;
}

export function githubUrl(site: Site): string {
	return `https://github.com/${site.repo.owner}/${site.repo.name}`;
}

export function editUrl(site: Site, path: string): string {
	const branch = site.repo.branch ?? "main";
	const dir = site.repo.docsDir ?? "apps/docs/content/docs";
	return `${githubUrl(site)}/blob/${branch}/${dir}/${path}`;
}
