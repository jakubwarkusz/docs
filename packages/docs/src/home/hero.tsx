import type { ReactNode } from "react";
import { getGitHubStars, getWeeklyDownloads } from "../server";
import type { Site } from "../site";
import { HeroContent } from "./hero-content";

export async function Hero({ site, art }: { site: Site; art?: ReactNode }) {
	const [stars, downloads] = await Promise.all([getGitHubStars(site), getWeeklyDownloads(site)]);

	return (
		<section className="relative flex w-full max-w-4xl flex-col pt-6 pb-16 sm:pt-8 sm:pb-24">
			<HeroContent stars={stars} downloads={downloads} art={art} />
		</section>
	);
}
