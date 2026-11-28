import { Hero } from "@wrksz/docs/home";
import { site } from "../../site";
import { HomeFeatures } from "./features";
import { HeroPage } from "./hero-page";

export default function HomePage() {
	return (
		<>
			<Hero site={site} art={<HeroPage />} />
			<HomeFeatures />
		</>
	);
}
