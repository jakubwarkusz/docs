/** One line of a release: what changed, where, by whom and in which commit. */
export type ChangelogItem = {
	/** The commit's scope, e.g. `docs` from `feat(docs): …`. */
	scope?: string;
	breaking: boolean;
	/** The change itself, with inline `code` kept as backticks. */
	text: string;
	commit?: { hash: string; url: string };
	/** Set when the line credits someone; `first` marks their first change in the log. */
	author?: { login: string; url: string; first: boolean };
};

export type ChangelogGroup = { name: string; items: ChangelogItem[] };

export type Release = {
	/** Anchor of the release on the page, e.g. `v0-1-1`. */
	id: string;
	version: string;
	/** `YYYY-MM-DD`, missing for "Unreleased". */
	date?: string;
	/** Compare link from the footer of the file. */
	url?: string;
	groups: ChangelogGroup[];
};

const slug = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

/** `0.x` releases, folded away once a `1.0.0` or later exists. */
export const isLegacy = (release: Release): boolean => release.version.startsWith("0.");

export const isMajor = (release: Release): boolean => /^[1-9]\d*\.0\.0$/.test(release.version);

/**
 * Reads a `CHANGELOG.md` in the Keep a Changelog layout git-cliff writes: `## [1.2.0] - date`
 * per release, `### Added` per group, one `- *(scope)* text by [@login](url) ([hash](url))`
 * per change, compare links at the end. Newest first, as in the file; releases without
 * changes are left out.
 */
export function parseChangelog(markdown: string): Release[] {
	const links = new Map<string, string>();
	const releases: Release[] = [];
	let item: ChangelogItem | undefined;

	for (const line of markdown.split("\n")) {
		const link = /^\[(.+?)\]:\s*(\S+)/.exec(line);
		if (link?.[1] && link[2]) {
			links.set(link[1].toLowerCase(), link[2]);
			continue;
		}

		const heading = /^## \[(.+?)\](?:\s*-\s*(\S+))?/.exec(line);
		if (heading?.[1]) {
			releases.push({
				id: /^\d/.test(heading[1]) ? `v${slug(heading[1])}` : slug(heading[1]),
				version: heading[1],
				...(heading[2] ? { date: heading[2] } : {}),
				groups: [],
			});
			item = undefined;
			continue;
		}

		const release = releases.at(-1);
		if (!release) continue;

		const group = /^### (.+)/.exec(line);
		if (group?.[1]) {
			release.groups.push({ name: group[1].trim(), items: [] });
			item = undefined;
			continue;
		}

		const entry = /^- (?:[*_]\((.+?)\)[*_]\s+)?(\[[*_]{2}breaking[*_]{2}\]\s+)?(.+)/.exec(line);
		if (entry?.[3]) {
			item = {
				...(entry[1] ? { scope: entry[1] } : {}),
				breaking: Boolean(entry[2]),
				text: entry[3].trim(),
			};
			release.groups.at(-1)?.items.push(item);
			continue;
		}

		if (item && /^\s+\S/.test(line)) item.text += ` ${line.trim()}`;
		else if (!line.trim()) item = undefined;
	}

	for (const release of releases) {
		const url = links.get(release.version.toLowerCase());
		if (url) release.url = url;
		for (const group of release.groups)
			for (const entry of group.items) {
				const commit = /\s*\(\[([0-9a-f]{7,40})\]\((\S+?)\)\)$/.exec(entry.text);
				if (!commit?.[1] || !commit[2]) continue;
				entry.commit = { hash: commit[1], url: commit[2] };
				entry.text = entry.text.slice(0, commit.index).trim();
				const author = /\s+by \[@([\w-]+)\]\((\S+?)\)$/.exec(entry.text);
				if (!author?.[1] || !author[2]) continue;
				entry.author = { login: author[1], url: author[2], first: false };
				entry.text = entry.text.slice(0, author.index).trim();
			}
	}

	// Oldest first, so the first line credited to someone is the one marked.
	const seen = new Set<string>();
	for (const release of releases.toReversed())
		for (const group of release.groups)
			for (const entry of group.items.toReversed()) {
				if (!entry.author || seen.has(entry.author.login)) continue;
				seen.add(entry.author.login);
				entry.author.first = true;
			}

	return releases.filter((release) => release.groups.some((group) => group.items.length));
}

/** `owner/repo` on GitHub, read from the commit and compare links in the log. */
export function changelogRepo(releases: Release[]): { owner: string; repo: string } | undefined {
	for (const release of releases) {
		const urls = [
			release.url,
			...release.groups.flatMap((group) => group.items.map((item) => item.commit?.url)),
		];
		for (const url of urls) {
			const match = url && /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\//.exec(url);
			if (match?.[1] && match[2]) return { owner: match[1], repo: match[2] };
		}
	}
	return undefined;
}

/** The log as plain Markdown for agents: releases as `##`, groups as `###`, one list item per change. */
export function changelogMarkdown(releases: Release[]): string {
	return releases
		.map((release) => {
			const meta = [release.date, release.url && `[Compare](${release.url})`]
				.filter(Boolean)
				.join(" · ");
			const groups = release.groups
				.filter((group) => group.items.length)
				.map((group) =>
					[
						`### ${group.name}`,
						"",
						...group.items.map((item) => {
							const breaking = item.breaking ? "**Breaking:** " : "";
							const scope = item.scope ? `**${item.scope}:** ` : "";
							const author = item.author
								? ` by [@${item.author.login}](${item.author.url})${item.author.first ? " (first contribution)" : ""}`
								: "";
							const commit = item.commit
								? ` ([${item.commit.hash}](${item.commit.url}))`
								: "";
							return `- ${breaking}${scope}${item.text}${author}${commit}`;
						}),
					].join("\n"),
				);
			return [
				`## ${release.version}`,
				...(meta ? ["", meta] : []),
				"",
				groups.join("\n\n"),
			].join("\n");
		})
		.join("\n\n");
}
