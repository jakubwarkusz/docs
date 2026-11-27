import type { ReactNode } from "react";

export function HeroStage({ children }: { children: ReactNode }) {
	return (
		<div className="relative h-40 w-full overflow-hidden rounded-2xl bg-fd-card sm:h-52">
			{children}
		</div>
	);
}
