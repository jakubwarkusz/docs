"use client";

import Link from "next/link";
import type { ComponentProps, CSSProperties, MouseEvent } from "react";
import { SearchIcon } from "../components/icons";
import { Banner } from "../components/banner";
import { Brand } from "../components/brand";
import { ThemeSwitch } from "../components/theme-switch";
import { Shortcut } from "../components/ui/kbd";
import { githubUrl } from "../site";
import { useSearch } from "../search";
import { useSite } from "../site-context";

const MENU = "home-menu";

const RAISED_ICON =
	"control-raised flex size-9 shrink-0 items-center justify-center rounded-[10px] text-fd-foreground outline-none focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-96";

function external(href: string) {
	return href.startsWith("http") ? { target: "_blank", rel: "noreferrer noopener" } : {};
}

function MenuLink({ onClick, ...props }: ComponentProps<typeof Link>) {
	const close = (event: MouseEvent<HTMLAnchorElement>) => {
		onClick?.(event);
		event.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
	};
	return <Link onClick={close} {...props} />;
}

export function HomeHeader() {
	const site = useSite();
	const LINKS = [
		{ label: "Docs", href: "/docs" },
		...(site.nav ?? []),
		{ label: "GitHub", href: githubUrl(site) },
	];
	const { setOpen } = useSearch();
	const search = () => {
		document.getElementById(MENU)?.hidePopover();
		setOpen(true);
	};

	return (
		<header className="home-header sticky top-0 z-40 w-full pb-4">
			<Banner />
			<div className="mx-auto flex h-10 w-[calc(100%-2rem)] max-w-4xl items-center justify-between gap-4 mt-4 sm:mt-6">
				<span className="flex min-w-0 items-center gap-2.5 text-sm">
					<Link
						href="/"
						aria-label={`${site.name} home`}
						className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
					>
						<Brand />
					</Link>
				</span>

				<nav aria-label="Main" className="flex shrink-0 items-center gap-2 sm:gap-6">
					<ul className="hidden items-center gap-6 sm:flex">
						{LINKS.map((link) => (
							<li key={link.href}>
								<Link
									href={link.href}
									{...external(link.href)}
									className="rounded-sm text-sm text-fd-foreground outline-none transition-colors duration-150 hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring"
								>
									{link.label}
								</Link>
							</li>
						))}
					</ul>

					<button
						type="button"
						onClick={search}
						aria-keyshortcuts="Meta+K Control+K"
						className="group flex shrink-0 items-center gap-2 rounded-sm text-sm text-fd-foreground outline-none transition-colors duration-150 hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring max-sm:hidden"
					>
						Search
						<Shortcut keys="mod+k" size="sm" />
					</button>

					<ThemeSwitch className="-mx-2 max-sm:hidden" />

					<button
						type="button"
						onClick={search}
						aria-label="Search the docs"
						className={`${RAISED_ICON} sm:hidden`}
					>
						<SearchIcon className="size-4" />
					</button>
					<button
						type="button"
						popoverTarget={MENU}
						aria-label="Open menu"
						className={`${RAISED_ICON} sm:hidden`}
					>
						<svg
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.5"
							strokeLinecap="round"
							aria-hidden
							className="size-4"
						>
							<path d="M3.5 5.75h9M3.5 10.25h9" />
						</svg>
					</button>

					<div
						id={MENU}
						popover="auto"
						className="menu-panel fixed inset-0 m-0 size-auto max-h-none max-w-none flex-col bg-fd-background/60 px-4 pt-4 pb-8 text-fd-foreground backdrop-blur-2xl backdrop-saturate-150 open:flex sm:hidden"
					>
						<div className="flex h-10 shrink-0 items-center justify-between">
							<MenuLink href="/" aria-label={`${site.name} home`} className="text-sm">
								<Brand />
							</MenuLink>
							<button
								type="button"
								popoverTarget={MENU}
								popoverTargetAction="hide"
								aria-label="Close menu"
								className={RAISED_ICON}
							>
								<svg
									viewBox="0 0 16 16"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.5"
									strokeLinecap="round"
									aria-hidden
									className="size-4"
								>
									<path className="menu-x" d="M3.5 8h9" />
									<path className="menu-x" d="M3.5 8h9" />
								</svg>
							</button>
						</div>
						<ul className="mt-16 flex flex-col">
							{LINKS.map((link, i) => (
								<li
									key={link.href}
									className="menu-item"
									style={{ "--i": i } as CSSProperties}
								>
									<MenuLink
										href={link.href}
										{...external(link.href)}
										className="block py-1 text-5xl font-medium tracking-[-0.02em] transition-colors duration-150 active:text-fd-muted-foreground"
									>
										{link.label}
									</MenuLink>
								</li>
							))}
						</ul>
						<div
							className="menu-item mt-auto flex items-center gap-3 pt-16"
							style={{ "--i": LINKS.length } as CSSProperties}
						>
							<button
								type="button"
								onClick={search}
								className="control-ink flex h-12 flex-1 items-center justify-center gap-2.5 rounded-[11px] text-[15px] font-medium outline-none active:scale-96"
							>
								<SearchIcon className="size-4" />
								Search the docs
							</button>
							<ThemeSwitch className="control-raised size-12 rounded-[11px] text-fd-foreground" />
						</div>
					</div>
				</nav>
			</div>
		</header>
	);
}
