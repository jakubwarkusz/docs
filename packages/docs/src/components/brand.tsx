"use client";

import { useSite } from "../site-context";
import { WrkszMark } from "./wrksz-mark";

export function Brand() {
	const { name, version } = useSite();
	return (
		<span className="flex items-center gap-1.5">
			<WrkszMark aria-label="wrksz" className="h-4 w-7 text-fd-foreground" />
			<span className="text-fd-muted-foreground">/</span>
			<span className="inline-flex items-baseline gap-1.5">
				<span className="font-medium">{name}</span>
				{version ? (
					// Up 1px from the shared baseline, so the label's middle sits on the mark's middle.
					<span className="relative -top-px text-xs text-fd-muted-foreground tabular-nums">
						v{version}
					</span>
				) : null}
			</span>
		</span>
	);
}
