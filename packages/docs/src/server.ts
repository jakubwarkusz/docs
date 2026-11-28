import { unstable_cache } from "next/cache";
import { downloadsUrl } from "./registry";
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
	const data = await json<unknown>(url);
	const value = source.path
		.split(".")
		.reduce<unknown>(
			(node, key) =>
				node && typeof node === "object"
					? (node as Record<string, unknown>)[key]
					: undefined,
			data,
		);
	return typeof value === "number" ? value : null;
}

export function getWeeklyDownloads(site: Site): Promise<number | null> {
	return unstable_cache(
		() => weeklyDownloads(site.package),
		["weekly-downloads", site.package.registry.id, site.package.name],
		{ revalidate: 3600 },
	)();
}
