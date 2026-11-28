import { unstable_cache } from "next/cache";
import { downloadsUrl, latestUrl, pick } from "./registry";
import { githubUrl, type Site } from "./site";

function githubHeaders() {
	const token = process.env.GITHUB_TOKEN;
	return {
		Accept: "application/vnd.github+json",
		...(token ? { Authorization: `Bearer ${token}` } : {}),
	};
}

async function json<T>(url: string, init?: RequestInit): Promise<T | null> {
	try {
		const res = await fetch(url, init);
		return res.ok ? ((await res.json()) as T) : null;
	} catch {
		return null;
	}
}

export function getGitHubStars(site: Site): Promise<number | null> {
	return unstable_cache(
		async () => {
			const data = await json<{ stargazers_count: number }>(
				githubUrl(site).replace("https://github.com", "https://api.github.com/repos"),
				{ headers: githubHeaders() },
			);
			return data?.stargazers_count ?? null;
		},
		["github-stars", site.repo.owner, site.repo.name],
		{ revalidate: 3600 },
	)();
}

async function weeklyDownloads(pkg: Site["package"]): Promise<number | null> {
	const source = pkg.registry.downloads;
	const url = downloadsUrl(pkg);
	if (!source || !url) return null;
	const value = pick(await json<unknown>(url), source.path);
	return typeof value === "number" ? value : null;
}

export function getWeeklyDownloads(site: Site): Promise<number | null> {
	return unstable_cache(
		() => weeklyDownloads(site.package),
		["weekly-downloads", site.package.registry.id, site.package.name],
		{ revalidate: 3600 },
	)();
}

async function latestVersion(pkg: Site["package"]): Promise<string | null> {
	const url = latestUrl(pkg);
	if (!pkg.registry.latest || !url) return null;
	const value = pick(await json<unknown>(url), pkg.registry.latest.path);
	return typeof value === "string" && value ? value : null;
}

/**
 * The version to show next to the site's name: `site.version` when it is set, nothing when
 * it is `false`, otherwise the latest release from the registry, cached for an hour. A
 * package that is not published yet shows none.
 */
export function getVersion(site: Site): Promise<string | null> {
	if (site.version === false) return Promise.resolve(null);
	if (typeof site.version === "string") return Promise.resolve(site.version);
	return unstable_cache(
		() => latestVersion(site.package),
		["latest-version", site.package.registry.id, site.package.name],
		{ revalidate: 3600 },
	)();
}
