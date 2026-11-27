import { unstable_cache } from "next/cache";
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

async function weeklyDownloads({ name, registry }: Site["package"]): Promise<number | null> {
	if (registry === "pypi") {
		const data = await json<{ data?: { last_week?: number } }>(
			`https://pypistats.org/api/packages/${name}/recent`,
		);
		return data?.data?.last_week ?? null;
	}
	const data = await json<{ downloads?: number }>(
		`https://api.npmjs.org/downloads/point/last-week/${name}`,
	);
	return typeof data?.downloads === "number" ? data.downloads : null;
}

export function getWeeklyDownloads(site: Site): Promise<number | null> {
	return unstable_cache(
		() => weeklyDownloads(site.package),
		["weekly-downloads", site.package.registry, site.package.name],
		{ revalidate: 3600 },
	)();
}
