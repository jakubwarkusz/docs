"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import {
	ArrowRightIcon,
	DownloadIcon,
	GitHubIcon,
	NpmIcon,
	PyPIIcon,
	StarIcon,
} from "../components/icons";
import { registryLabel, registryUrl } from "../registry";
import { Shortcut } from "../components/ui/kbd";
import { formatCount } from "../lib/format";
import { githubUrl } from "../site";
import { useSite } from "../site-context";
import { HeroInstall } from "./hero-install";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const BUTTON =
	"inline-flex h-9 shrink-0 cursor-default items-center gap-2 rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-offset-2 focus-visible:ring-offset-fd-background active:scale-[0.97]";

function ExternalButton({
	href,
	icon: Icon,
	label,
	stat,
	statIcon: StatIcon,
}: {
	href: string;
	icon: ComponentType<{ className?: string }>;
	label: string;
	stat: ReactNode;
	statIcon: ComponentType<{ className?: string }>;
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={`${BUTTON} control-raised group text-fd-foreground`}
		>
			<Icon className="size-4" />
			{label}
			{stat != null ? (
				<span className="-me-0.5 flex items-center gap-1 border-s border-fd-border ps-2 font-normal text-fd-muted-foreground tabular-nums transition-colors duration-150 group-hover:text-fd-foreground">
					<StatIcon className="size-3.5" />
					{stat}
				</span>
			) : null}
		</a>
	);
}

export function HeroContent({
	stars,
	downloads,
	art,
}: {
	stars: number | null;
	downloads: number | null;
	art?: ReactNode;
}) {
	const site = useSite();
	const reduceMotion = useReducedMotion();

	function fadeUp(delay: number) {
		return {
			initial: {
				opacity: 0,
				transform: reduceMotion ? "translateY(0px)" : "translateY(12px)",
			},
			animate: { opacity: 1, transform: "translateY(0px)" },
			transition: { duration: reduceMotion ? 0.3 : 0.5, ease: EASE_OUT, delay },
		};
	}

	return (
		<>
			{art ? <m.div {...fadeUp(0)}>{art}</m.div> : null}

			<m.div className={art ? "mt-8 sm:mt-10" : "pt-16 sm:pt-24"} {...fadeUp(0.06)}>
				<h1 className="text-lg font-medium leading-snug text-fd-foreground">
					{site.package.name}
				</h1>
				<p className="max-w-xl text-base leading-relaxed text-fd-muted-foreground">
					{site.description}
				</p>
			</m.div>

			<m.div className="mt-6 flex flex-wrap items-center gap-2.5" {...fadeUp(0.12)}>
				<Link href="/docs" className={`${BUTTON} control-ink group ps-4 pe-3.5`}>
					Get started
					<ArrowRightIcon className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
				</Link>
				<ExternalButton
					href={githubUrl(site)}
					icon={GitHubIcon}
					label="GitHub"
					stat={stars != null ? formatCount(stars) : null}
					statIcon={StarIcon}
				/>
				<ExternalButton
					href={registryUrl(site.package)}
					icon={site.package.registry === "pypi" ? PyPIIcon : NpmIcon}
					label={registryLabel(site.package)}
					stat={downloads != null ? `${formatCount(downloads)}/wk` : null}
					statIcon={DownloadIcon}
				/>
				<HeroInstall />
			</m.div>

			<m.p className="mt-4 text-sm text-fd-muted-foreground max-sm:hidden" {...fadeUp(0.18)}>
				Press <Shortcut keys="mod+k" size="sm" className="mx-0.5 align-middle" /> to search
				the docs.
			</m.p>
		</>
	);
}
