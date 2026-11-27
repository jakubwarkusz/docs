import type { ReactNode } from "react";
import { MotionProvider } from "../components/motion-provider";
import type { Site } from "../site";
import { Footer } from "./footer";
import { HomeHeader } from "./home-header";

export function HomeLayout({ site, children }: { site: Site; children: ReactNode }) {
	return (
		<>
			<HomeHeader />
			<main className="relative flex flex-1 flex-col items-center overflow-hidden px-4">
				<MotionProvider>{children}</MotionProvider>
				<div className="flex-1" />
				<Footer site={site} />
			</main>
		</>
	);
}
