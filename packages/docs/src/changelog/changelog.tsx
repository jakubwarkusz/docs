import type { ReactNode } from "react";
import { Badge } from "../components/badge";
import { Heading } from "../components/heading";
import { ChevronDownIcon } from "../components/icons";
import { cn } from "../lib/cn";
import { getGitHubUser, getReleaseReactions, type ReleaseReactions } from "../server";
import { AuthorCard, type Person } from "./author-card";
import { More } from "./more";
import { type ChangelogItem, changelogRepo, isLegacy, isMajor, type Release } from "./parse";
import { RegistryLink } from "./registry-link";
import { Tab, Tabs, TabsList, TabsPanel } from "../components/ui/tabs";

const DATE = new Intl.DateTimeFormat("en-US", {
	month: "short",
	day: "numeric",
	year: "numeric",
	timeZone: "UTC",
});

const QUIET =
	"w-fit rounded-sm text-sm text-fd-muted-foreground outline-none transition-colors duration-150 hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring";

const CODE =
	"rounded-[5px] bg-fd-card px-[0.3em] py-[0.1em] font-mono text-[0.9em] text-fd-foreground";

/** Inline `code` and `#123` issue links in a change's text. */
function Inline({ text, repo }: { text: string; repo: string | undefined }) {
	let offset = 0;
	return text.split(/(`[^`]+`|#\d+\b)/).map((part) => {
		const at = offset;
		offset += part.length;
		if (/^`.+`$/.test(part))
			return (
				<code key={at} className={CODE}>
					{part.slice(1, -1)}
				</code>
			);
		if (repo && /^#\d+$/.test(part))
			return (
				<a
					key={at}
					href={`${repo}/issues/${part.slice(1)}`}
					target="_blank"
					rel="noreferrer noopener"
					className="underline decoration-fd-border underline-offset-[0.2em] transition-[text-decoration-color] duration-150 hover:decoration-fd-foreground"
				>
					{part}
				</a>
			);
		return part;
	});
}

function Avatar({ login, size }: { login: string; size: number }) {
	return (
		<img
			src={`https://github.com/${login}.png?size=${size * 2}`}
			alt=""
			width={size}
			height={size}
			loading="lazy"
			className="rounded-full bg-fd-accent"
			style={{ width: size, height: size }}
		/>
	);
}

/** Everyone credited in the log, with their totals and first release; unsigned lines go to `owner`. */
async function peopleOf(releases: Release[], owner: string | undefined) {
	const totals = new Map<string, number>();
	const first = new Map<string, Person["first"]>();
	for (const release of releases.toReversed())
		for (const group of release.groups)
			for (const item of group.items) {
				const login = item.author?.login ?? owner;
				if (!login) continue;
				totals.set(login, (totals.get(login) ?? 0) + 1);
				if (!first.has(login))
					first.set(login, { version: release.version, id: release.id });
			}
	const people = await Promise.all(
		[...totals].map(async ([login, total]): Promise<[string, Person]> => [
			login,
			{
				login,
				user: await getGitHubUser(login),
				total,
				first: first.get(login) ?? { version: "", id: "" },
			},
		]),
	);
	return Object.fromEntries(people);
}

/** Who worked on a release and how much, the owner first, then by number of changes. */
function contributorsOf(release: Release, owner: string | undefined): [string, number][] {
	const counts = new Map<string, number>();
	for (const group of release.groups)
		for (const item of group.items) {
			const login = item.author?.login ?? owner;
			if (login) counts.set(login, (counts.get(login) ?? 0) + 1);
		}
	return [...counts].toSorted(([a, x], [b, y]) => (a === owner ? -1 : b === owner ? 1 : y - x));
}

type EntryProps = {
	release: Release;
	latest: boolean;
	owner: string | undefined;
	repo: string | undefined;
	people: Record<string, Person>;
	reactions: ReleaseReactions | undefined;
	migration: string | undefined;
};

/** Breaking changes first within a group, the rest in the order of the log. */
const ordered = (items: ChangelogItem[]) =>
	items.toSorted((a, b) => Number(b.breaking) - Number(a.breaking));

/** Groups longer than this show their first rows and a row that opens the rest. */
const SHOWN = 6;

const NAME =
	"rounded-sm text-fd-foreground outline-none transition-colors duration-150 hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring";

/**
 * `Jakub`, `Jakub and Martijn`, `Jakub, Martijn and Sam`, or the first two and `2 others`;
 * every name opens the person's card.
 */
function Names({
	contributors,
	people,
	release,
}: {
	contributors: [string, number][];
	people: Record<string, Person>;
	release: string;
}) {
	const shown = contributors.length > 3 ? contributors.slice(0, 2) : contributors;
	const rest = contributors.length - shown.length;
	const parts = shown.map(([login, count]) => {
		const person = people[login];
		const name = person?.user?.name ?? login;
		return person ? (
			<AuthorCard
				key={login}
				person={person}
				release={release}
				inRelease={count}
				href={`https://github.com/${login}`}
				className={NAME}
			>
				{name}
			</AuthorCard>
		) : (
			<span key={login} className="text-fd-foreground">
				{name}
			</span>
		);
	});
	const last = rest ? <span key="rest">{rest} others</span> : parts.pop();
	return (
		<>
			{parts.map((part, index) => (
				<span key={index}>
					{part}
					{index < parts.length - 1 ? ", " : " and "}
				</span>
			))}
			{last}
		</>
	);
}

function Change({
	item,
	release,
	repo,
	people,
	counts,
}: {
	item: ChangelogItem;
	release: Release;
	repo: string | undefined;
	people: Record<string, Person>;
	counts: Record<string, number>;
}) {
	const author = item.author ? people[item.author.login] : undefined;
	return (
		<li className="group/item flex min-w-0 items-start gap-3 px-4 py-2.5">
			<span className="min-w-0 flex-1 text-pretty">
				{item.breaking ? (
					<Badge tone="danger" className="me-2">
						Breaking
					</Badge>
				) : null}
				{item.scope ? (
					<Badge className="me-2 font-mono font-normal">{item.scope}</Badge>
				) : null}
				<Inline text={item.text} repo={repo} />
				{item.author?.first ? (
					<Badge tone="success" className="ms-2">
						First contribution
					</Badge>
				) : null}
			</span>
			<span className="flex h-[1.625em] shrink-0 items-center gap-2.5">
				{item.author && author ? (
					<AuthorCard
						person={author}
						release={release.version}
						inRelease={counts[item.author.login] ?? 1}
						href={item.author.url}
						label={`@${item.author.login}`}
						className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
					>
						<Avatar login={item.author.login} size={18} />
					</AuthorCard>
				) : null}
				{item.commit ? (
					<a
						href={item.commit.url}
						target="_blank"
						rel="noreferrer noopener"
						aria-label={`Commit ${item.commit.hash}`}
						className="rounded-sm font-mono text-xs text-fd-muted-foreground/70 outline-none transition-colors duration-150 group-hover/item:text-fd-muted-foreground hover:text-fd-foreground! focus-visible:ring-2 focus-visible:ring-fd-ring max-sm:hidden"
					>
						{item.commit.hash}
					</a>
				) : null}
			</span>
		</li>
	);
}

function ReleaseEntry({ release, latest, owner, repo, people, reactions, migration }: EntryProps) {
	const contributors = contributorsOf(release, owner);
	const counts = Object.fromEntries(contributors);
	const groups = release.groups.filter((group) => group.items.length);
	const links = [
		migration ? { href: migration, label: "Migration guide", external: false } : undefined,
		release.url ? { href: release.url, label: "Compare", external: true } : undefined,
		reactions ? { href: reactions.url, label: "Release", external: true } : undefined,
	].filter((link) => link !== undefined);

	return (
		<section className="relative ps-9 pb-14 before:absolute before:start-[0.6875rem] before:top-4 before:-bottom-2 before:w-px before:bg-fd-border last:pb-2 last:before:hidden">
			<span
				aria-hidden
				className={cn(
					"absolute start-1.5 top-[0.4375rem] size-3 rounded-full",
					latest
						? "bg-fd-foreground shadow-[0_0_0_4px_var(--panel),0_0_0_5.5px_color-mix(in_oklab,var(--color-fd-foreground)_28%,transparent)]"
						: "bg-(--panel) shadow-[0_0_0_1.5px_color-mix(in_oklab,var(--color-fd-foreground)_28%,transparent),0_0_0_5px_var(--panel)]",
				)}
			/>
			<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
				<Heading level={2} id={release.id}>
					{release.version}
				</Heading>
				{latest ? <Badge tone="success">Latest</Badge> : null}
				{isMajor(release) ? <Badge>Major</Badge> : null}
			</div>
			<p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-fd-muted-foreground">
				{release.date ? (
					<time dateTime={release.date}>{DATE.format(new Date(release.date))}</time>
				) : null}
				{links.map((link) => (
					<span key={link.label} className="flex items-center gap-x-2">
						<span aria-hidden className="text-fd-muted-foreground/50">
							·
						</span>
						<a
							href={link.href}
							{...(link.external
								? { target: "_blank", rel: "noreferrer noopener" }
								: {})}
							className={QUIET}
						>
							{link.label}
						</a>
					</span>
				))}
				{release.date ? (
					<span className="flex items-center gap-x-2">
						<span aria-hidden className="text-fd-muted-foreground/50">
							·
						</span>
						<RegistryLink version={release.version} className={QUIET} />
					</span>
				) : null}
			</p>

			<Tabs
				defaultValue={groups[0]?.name}
				className="mt-5 gap-0 overflow-hidden rounded-xl bg-fd-card [--scroll-area-bg:var(--color-fd-card)]"
			>
				<TabsList aria-label={`Changes in ${release.version}`} className="ps-1.5">
					{groups.map((group) => (
						<Tab key={group.name} value={group.name} count={group.items.length}>
							{group.name}
						</Tab>
					))}
				</TabsList>
				{groups.map((group) => (
					<TabsPanel key={group.name} value={group.name} keepMounted>
						<More
							limit={SHOWN}
							className="flex min-w-0 flex-col divide-y divide-fd-border/70 text-[0.9375rem] leading-relaxed text-fd-foreground"
							buttonClassName="flex h-10 w-full items-center border-t border-fd-border/70 px-4 -mt-px text-start text-[0.8125rem] text-fd-muted-foreground outline-none transition-colors duration-150 hover:bg-fd-foreground/3 hover:text-fd-foreground focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-fd-ring"
						>
							{ordered(group.items).map((item) => (
								<Change
									key={item.commit?.hash ?? `${item.scope ?? ""}${item.text}`}
									item={item}
									release={release}
									repo={repo}
									people={people}
									counts={counts}
								/>
							))}
						</More>
					</TabsPanel>
				))}
			</Tabs>

			{contributors.length || reactions?.reactions.length ? (
				<div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 ps-1">
					{contributors.length ? (
						<span className="flex min-w-0 items-center gap-2.5 text-sm text-fd-muted-foreground">
							<span className="flex -space-x-1.5">
								{contributors.map(([login, count]) => {
									const person = people[login];
									if (!person) return null;
									return (
										<AuthorCard
											key={login}
											person={person}
											release={release.version}
											inRelease={count}
											href={`https://github.com/${login}`}
											label={`@${login}`}
											className="rounded-full outline-none ring-2 ring-fd-background focus-visible:ring-fd-ring"
										>
											<Avatar login={login} size={20} />
										</AuthorCard>
									);
								})}
							</span>
							<span className="min-w-0">
								By{" "}
								<Names
									contributors={contributors}
									people={people}
									release={release.version}
								/>
							</span>
						</span>
					) : (
						<span />
					)}
					{reactions?.reactions.length ? (
						<a
							href={reactions.url}
							target="_blank"
							rel="noreferrer noopener"
							aria-label="Reactions on the GitHub release"
							className="group flex w-fit flex-wrap gap-1 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
						>
							{reactions.reactions.map((reaction) => (
								<span
									key={reaction.emoji}
									className="inline-flex h-6 items-center gap-1 rounded-full bg-fd-card px-2 text-xs text-fd-muted-foreground tabular-nums transition-colors duration-150 group-hover:text-fd-foreground"
								>
									<span aria-hidden>{reaction.emoji}</span>
									{reaction.count}
								</span>
							))}
						</a>
					) : null}
				</div>
			) : null}
		</section>
	);
}

/**
 * Every release from the site's `CHANGELOG.md`, newest first. The column on the left
 * stays in view while its release scrolls: version, date, Latest and Major badges,
 * compare, GitHub release and registry links, who contributed and the reactions on
 * the GitHub release. `0.x` releases fold away once a `1.0.0` exists.
 */
export async function Changelog({
	releases,
	migrations = {},
	empty = "No releases yet.",
}: {
	releases: Release[];
	/** Links to migration guides by version, e.g. `{ "2.0.0": "/docs/migration" }`. */
	migrations?: Record<string, string>;
	empty?: ReactNode;
}) {
	if (!releases.length) return <p className="text-fd-muted-foreground">{empty}</p>;

	const github = changelogRepo(releases);
	const owner = github?.owner;
	const repo = github ? `https://github.com/${github.owner}/${github.repo}` : undefined;
	const [people, reactions] = await Promise.all([
		peopleOf(releases, owner),
		github
			? getReleaseReactions(github.owner, github.repo)
			: Promise.resolve<Record<string, ReleaseReactions>>({}),
	]);
	const latest = releases.find((release) => release.date)?.id;
	const folded = releases.some((release) => !isLegacy(release));
	const current = folded ? releases.filter((release) => !isLegacy(release)) : releases;
	const legacy = folded ? releases.filter(isLegacy) : [];

	const entry = (release: Release) => (
		<ReleaseEntry
			key={release.id}
			release={release}
			latest={release.id === latest}
			owner={owner}
			repo={repo}
			people={people}
			reactions={reactions[release.version]}
			migration={migrations[release.version]}
		/>
	);

	return (
		<div
			data-changelog
			className={cn(
				"flex min-w-0 flex-col",
				legacy.length &&
					"[&>section:last-of-type]:before:block [&>section:last-of-type]:pb-14",
			)}
		>
			{current.map(entry)}
			{legacy.length ? (
				<div className="relative ps-9">
					<span
						aria-hidden
						className="absolute start-1.5 top-[0.9375rem] size-3 rounded-full border-[1.5px] border-dashed border-[color-mix(in_oklab,var(--color-fd-foreground)_28%,transparent)] bg-(--panel)"
					/>
					<details id="older-releases" className="docs-details group">
						<summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-xl bg-fd-card px-4 py-2.5 text-[0.9375rem] font-medium text-fd-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring [&::-webkit-details-marker]:hidden">
							<ChevronDownIcon className="size-4 shrink-0 -rotate-90 text-fd-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-0 motion-reduce:transition-none" />
							Older releases
							<span className="ms-auto text-sm font-normal text-fd-muted-foreground tabular-nums">
								{legacy.at(-1)?.version} to {legacy[0]?.version}
							</span>
						</summary>
						<div className="-ms-9 flex flex-col pt-10">{legacy.map(entry)}</div>
					</details>
				</div>
			) : null}
		</div>
	);
}
