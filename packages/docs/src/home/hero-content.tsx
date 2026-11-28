"use client";

import Link from "next/link";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import {
	ArrowRightIcon,
	DownloadIcon,
	GitHubIcon,
	NpmIcon,
	PyPIIcon,
	StarIcon,
} from "../components/icons";
import { Shortcut } from "../components/ui/kbd";
import { formatCount } from "../lib/format";
import { registryUrl } from "../registry";
import { githubUrl } from "../site";
import { useSite } from "../site-context";
import { Caption, Lead, Title } from "../typography";
import { HeroInstall } from "./hero-install";

const BUTTON =
	"inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[10px] px-3.5 text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring focus-visible:ring-offset-2 focus-visible:ring-offset-fd-background active:scale-[0.97]";

const REGISTRY_ICONS: Record<string, ComponentType<{ className?: string }> | undefined> = {
	npm: NpmIcon,
	pypi: PyPIIcon,
};

/**
 * Gap between the hero's pieces as they come in: the name and lead first, then the picture,
 * the actions and the search hint. The features below pick up after them (`docs-reveal`).
 */
const HERO_STEP = 70;

function enterDelay(ms: number): CSSProperties {
	return { "--docs-enter-delay": `${ms}ms` } as CSSProperties;
}

function ExternalButton({
	href,
	icon: Icon,
	label,
	stat,
	statIcon: StatIcon,
}: {
	href: string;
	icon?: ComponentType<{ className?: string }> | undefined;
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
			{Icon ? <Icon className="size-4" /> : null}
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

	return (
		<>
			{art ? (
				<div className="docs-enter" style={enterDelay(HERO_STEP)}>
					{art}
				</div>
			) : null}

			<div
				className={`docs-enter ${art ? "mt-8 sm:mt-10" : "pt-16 sm:pt-24"}`}
				style={enterDelay(0)}
			>
				<Title className="text-lg leading-snug tracking-normal">{site.package.name}</Title>
				<Lead className="max-w-xl text-base">{site.description}</Lead>
			</div>

			<div
				className="docs-enter mt-6 flex flex-wrap items-center gap-2.5"
				style={enterDelay(HERO_STEP * (art ? 2 : 1))}
			>
				<Link href="/docs" className={`${BUTTON} control-ink ps-4 pe-3.5`}>
					Get started
					<ArrowRightIcon className="size-4" />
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
					icon={REGISTRY_ICONS[site.package.registry.icon ?? ""]}
					label={site.package.registry.label}
					stat={downloads != null ? `${formatCount(downloads)}/wk` : null}
					statIcon={DownloadIcon}
				/>
				<HeroInstall />
			</div>

			<div
				className="docs-enter mt-4 max-sm:hidden"
				style={enterDelay(HERO_STEP * (art ? 3 : 2))}
			>
				<Caption>
					Press <Shortcut keys="mod+k" size="sm" className="mx-0.5 align-middle" /> to
					search the docs.
				</Caption>
			</div>
		</>
	);
}
