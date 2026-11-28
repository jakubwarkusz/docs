"use client";

import { type ComponentProps, useEffect, useRef } from "react";

/**
 * Holds its `docs-reveal` items until the block comes into view, then lets them in one after
 * another. When it is on screen from the start, it waits for the hero to finish first.
 */
export function Reveal({ className, ...props }: ComponentProps<"div">) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const node = ref.current;
		if (!node) return;
		let first = true;
		const observer = new IntersectionObserver(
			(entries) => {
				const seen = entries.some((entry) => entry.isIntersecting);
				if (seen) {
					node.dataset.shown = first ? "load" : "scroll";
					observer.disconnect();
				}
				first = false;
			},
			{ rootMargin: "0px 0px -10% 0px" },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);

	return <div ref={ref} className={`docs-reveal ${className ?? ""}`} {...props} />;
}
