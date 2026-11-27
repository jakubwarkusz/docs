import { HeroStage } from "@wrksz/docs/home";

const TOC = { x: 636, y: 57, step: 12, count: 7 };

export function HeroPage() {
	return (
		<HeroStage>
			<div className="hero-page absolute top-0 left-1/2 h-52 w-224 -translate-x-1/2">
				<img src="/hero/page-light.svg" alt="" className="absolute inset-0 dark:hidden" />
				<img
					src="/hero/page-dark.svg"
					alt=""
					className="absolute inset-0 hidden dark:block"
				/>
				<span
					aria-hidden
					className="hero-page-reading absolute h-0.5 w-7 rounded-full bg-fd-foreground"
					style={{ left: TOC.x, top: TOC.y }}
				/>
			</div>
		</HeroStage>
	);
}
