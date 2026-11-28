"use client";

import { PreviewCard } from "@base-ui/react/preview-card";
import type { ReactNode } from "react";
import { ArrowUpRightIcon } from "../components/icons";
import type { GitHubUser } from "../server";

/** Someone in the changelog: their profile and what they have done across releases. */
export type Person = {
	login: string;
	user: GitHubUser | null;
	/** Changes credited to them in the whole log. */
	total: number;
	/** The release with their first change. */
	first: { version: string; id: string };
};

const tag = (version: string) => (/^\d/.test(version) ? `v${version}` : version);
const COUNT = new Intl.NumberFormat("en-US", { notation: "compact" });

/** One figure in the card's row of three: a number on top, what it counts below. */
function Figure({ value, label }: { value: ReactNode; label: string }) {
	return (
		<span className="flex min-w-0 flex-col gap-0.5 px-3.5 py-2.5">
			<span className="truncate text-sm font-medium text-fd-foreground tabular-nums">
				{value}
			</span>
			<span className="truncate text-xs text-fd-muted-foreground">{label}</span>
		</span>
	);
}

/**
 * A GitHub avatar or name that opens a card about the person on hover or focus. The card
 * reads like the rest of the docs' popovers: who they are and their bio on top, then a row
 * of figures (changes in this release, in total, and the release they started in), and a
 * footer with where they are, their followers and a link to their profile.
 */
export function AuthorCard({
	person,
	release,
	inRelease,
	href,
	label,
	className,
	children,
}: {
	person: Person;
	/** The release this trigger sits in. */
	release?: string;
	/** Their changes in that release. */
	inRelease?: number;
	href: string;
	/** Accessible name for a trigger without text, e.g. an avatar. */
	label?: string;
	className?: string;
	children: ReactNode;
}) {
	const { login, user } = person;
	const profile = `https://github.com/${login}`;
	const footer = [user?.location, user ? `${COUNT.format(user.followers)} followers` : undefined]
		.filter(Boolean)
		.join(" · ");

	return (
		<PreviewCard.Root>
			<PreviewCard.Trigger
				href={href}
				target="_blank"
				rel="noreferrer noopener"
				delay={400}
				closeDelay={150}
				{...(label ? { "aria-label": label } : {})}
				className={className}
			>
				{children}
			</PreviewCard.Trigger>
			<PreviewCard.Portal>
				<PreviewCard.Positioner
					side="bottom"
					align="start"
					sideOffset={8}
					collisionPadding={12}
					className="z-50"
				>
					<PreviewCard.Popup className="install-menu flex w-72 flex-col overflow-hidden rounded-[14px] outline-none">
						<span className="flex flex-col gap-3 p-3.5">
							<span className="flex items-center gap-3">
								<img
									src={`https://github.com/${login}.png?size=80`}
									alt=""
									width={40}
									height={40}
									className="size-10 shrink-0 rounded-full bg-fd-accent shadow-[0_0_0_1px_var(--control-ring)]"
								/>
								<span className="flex min-w-0 flex-col">
									<span className="truncate text-[0.9375rem] font-medium text-fd-foreground">
										{user?.name ?? login}
									</span>
									<span className="truncate text-[0.8125rem] text-fd-muted-foreground">
										@{login}
									</span>
								</span>
							</span>
							{user?.bio ? (
								<span className="line-clamp-3 text-[0.8125rem] leading-relaxed text-pretty text-fd-muted-foreground">
									{user.bio}
								</span>
							) : null}
						</span>

						<span className="grid grid-cols-3 divide-x divide-fd-border border-y border-fd-border">
							<Figure
								value={release && inRelease ? inRelease : "–"}
								label={release ? `in ${tag(release)}` : "here"}
							/>
							<Figure value={person.total} label="in total" />
							<a
								href={`#${person.first.id}`}
								className="min-w-0 outline-none transition-colors duration-150 hover:bg-fd-accent focus-visible:bg-fd-accent"
							>
								<Figure value={tag(person.first.version)} label="first release" />
							</a>
						</span>

						<span className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs text-fd-muted-foreground">
							<span className="min-w-0 truncate">{footer}</span>
							<a
								href={profile}
								target="_blank"
								rel="noreferrer noopener"
								className="flex shrink-0 items-center gap-1 rounded-sm text-fd-foreground outline-none transition-colors duration-150 hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring"
							>
								GitHub
								<ArrowUpRightIcon className="size-3" />
							</a>
						</span>
					</PreviewCard.Popup>
				</PreviewCard.Positioner>
			</PreviewCard.Portal>
		</PreviewCard.Root>
	);
}
