import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { ArrowRightIcon, ArrowUpRightIcon } from "./icons";

/**
 * Links to other pages as a grid of cards, two across on wider screens.
 *
 * ```mdx
 * <Cards>
 * <Card href="/docs/guides" title="Guides">Step-by-step setups for common apps.</Card>
 * </Cards>
 * ```
 */
export function Cards({ className, children }: { className?: string; children: ReactNode }) {
	return <div className={cn("grid gap-3 sm:grid-cols-2", className)}>{children}</div>;
}

/**
 * One card of `<Cards>`: a title and a sentence about the page. Links that leave the site
 * open in a new tab and show an outward arrow.
 */
export function Card({
	href,
	title,
	children,
}: {
	/** Where the card leads, a path on this site or a full URL. */
	href: string;
	/** Name of the page. */
	title: ReactNode;
	/** One sentence on what the reader finds there. */
	children?: ReactNode;
}) {
	const external = /^https?:\/\//.test(href);
	const Arrow = external ? ArrowUpRightIcon : ArrowRightIcon;
	const className =
		"group flex flex-col gap-1 rounded-xl bg-fd-card px-4 py-3.5 outline-none transition-colors duration-150 hover:bg-fd-accent focus-visible:ring-2 focus-visible:ring-fd-ring";
	const content = (
		<>
			<span className="flex items-center gap-2 text-[0.9375rem] font-medium text-fd-foreground">
				{title}
				<Arrow className="size-3.5 shrink-0 text-fd-muted-foreground" />
			</span>
			{children ? (
				<span className="text-sm leading-relaxed text-pretty text-fd-muted-foreground">
					{children}
				</span>
			) : null}
		</>
	);

	return external ? (
		<a href={href} target="_blank" rel="noreferrer noopener" className={className}>
			{content}
		</a>
	) : (
		<Link href={href} className={className}>
			{content}
		</Link>
	);
}
