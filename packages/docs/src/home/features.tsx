import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Reveal } from "./reveal";

/**
 * The features of the project on the home page: a label and a grid of tiles, three across
 * on a wide screen, two on a tablet and one on a phone. They come in one after another when
 * the section scrolls into view, or right after the hero when it is already on screen.
 *
 * ```tsx
 * <Features>
 * 	<Feature image={{ src: "/features/toc-light.png", dark: "/features/toc-dark.png" }} title="…">
 * 		The marker covers every section on screen.
 * 	</Feature>
 * </Features>
 * ```
 */
export function Features({
	label = "Features",
	className,
	children,
}: {
	/** The line above the grid. */
	label?: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	return (
		<section
			aria-label={typeof label === "string" ? label : undefined}
			className={cn("w-full max-w-4xl pb-24 sm:pb-32", className)}
		>
			<Reveal className="flex flex-col gap-8">
				<p data-reveal-item className="text-[0.9375rem] text-fd-muted-foreground">
					{label}
				</p>
				<div className="docs-reveal-grid grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
					{children}
				</div>
			</Reveal>
		</section>
	);
}

/** A picture of a feature: one file, or one per theme. */
export type FeatureImage = { src: string; dark?: string };

/**
 * One tile: a picture of the feature on the card ground, its name and a sentence or two.
 * The picture is an image (`image`, with an optional dark file) or anything drawn in place
 * (`art`, which gets the tile's hover through `group-hover/feature:`). Images fill the tile
 * at its 36:25 ratio, so export them at that size, e.g. 1152 x 800.
 */
export function Feature({
	image,
	art,
	title,
	className,
	children,
}: {
	image?: FeatureImage;
	art?: ReactNode;
	title: ReactNode;
	className?: string;
	/** What it does, in a sentence or two. */
	children: ReactNode;
}) {
	const picture = "absolute inset-0 size-full object-cover object-top";
	return (
		<div data-reveal-item className={cn("group/feature flex flex-col", className)}>
			<div
				aria-hidden
				className="relative grid aspect-[36/25] place-items-center overflow-hidden rounded-2xl bg-fd-card select-none"
			>
				{image ? (
					<>
						<img
							src={image.src}
							alt=""
							loading="lazy"
							decoding="async"
							className={cn(picture, image.dark && "dark:hidden")}
						/>
						{image.dark ? (
							<img
								src={image.dark}
								alt=""
								loading="lazy"
								decoding="async"
								className={cn(picture, "hidden dark:block")}
							/>
						) : null}
					</>
				) : (
					art
				)}
			</div>
			<h3 className="mt-4 text-[0.9375rem] font-medium text-fd-foreground">{title}</h3>
			<p className="mt-1 text-[0.9375rem] leading-relaxed text-pretty text-fd-muted-foreground">
				{children}
			</p>
		</div>
	);
}
