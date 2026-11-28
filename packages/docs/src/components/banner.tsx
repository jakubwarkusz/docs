"use client";

import Link from "next/link";
import { useState } from "react";
import { BANNER_KEY } from "../lib/banner-script";
import { cn } from "../lib/cn";
import { useSite } from "../site-context";
import { ArrowRightIcon, CloseIcon } from "./icons";

/**
 * The site's announcement (`defineSite({ banner })`): one line, an optional link, and a close
 * button that remembers the banner's `id`, so a new announcement shows again. It has no
 * surface of its own and sits on whatever it is placed on: the home page's sticky header, or
 * the docs' ground above the sidebar and panel. A closed banner stays hidden from the first
 * paint on (`bannerScript`).
 */
export function Banner({ className }: { className?: string }) {
	const { banner } = useSite();
	const [closed, setClosed] = useState(false);
	if (!banner || closed) return null;
	const { id } = banner;
	const dismissible = banner.dismissible !== false;

	function close() {
		try {
			localStorage.setItem(BANNER_KEY, id);
		} catch {}
		document.documentElement.dataset.bannerClosed = "";
		setClosed(true);
	}

	const external = banner.href && /^https?:\/\//.test(banner.href);
	return (
		<div
			data-docs-banner
			className={cn(
				"relative flex h-9 shrink-0 items-center justify-center gap-2 px-12 text-[0.8125rem] text-fd-muted-foreground",
				className,
			)}
		>
			<span className="truncate">{banner.text}</span>
			{banner.href ? (
				<Link
					href={banner.href}
					{...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
					className="flex shrink-0 items-center gap-1 rounded-sm font-medium text-fd-foreground outline-none transition-colors duration-150 hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring"
				>
					{banner.link ?? "Read more"}
					<ArrowRightIcon className="size-3.5" />
				</Link>
			) : null}
			{dismissible ? (
				<button
					type="button"
					aria-label="Close announcement"
					onClick={close}
					className="absolute inset-e-2 grid size-7 place-items-center rounded-md text-fd-muted-foreground outline-none transition-colors duration-150 hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring"
				>
					<CloseIcon className="size-3.5" />
				</button>
			) : null}
		</div>
	);
}
