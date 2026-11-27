"use client";

import type { ComponentProps, ReactNode } from "react";
import { GitHubIcon } from "../components/icons";
import { cn } from "../lib/cn";
import { editUrl } from "../site";
import { useSite } from "../site-context";

const ACTION =
	"flex h-8 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm text-fd-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-[0.97] [&_svg]:size-3.5 [&_svg]:shrink-0";

const VARIANTS = {
	raised: "control-raised",
	ghost: "text-fd-foreground/70 transition-[color,background-color,scale] duration-150 hover:bg-fd-accent hover:text-fd-foreground",
} as const;

type ActionProps = { variant?: keyof typeof VARIANTS; icon?: ReactNode };

export type PageActionProps = ActionProps &
	(({ href: string } & ComponentProps<"a">) | ({ href?: undefined } & ComponentProps<"button">));

export function PageAction({
	variant = "ghost",
	icon,
	className,
	children,
	...props
}: PageActionProps) {
	const classes = cn(ACTION, VARIANTS[variant], className);
	if (props.href !== undefined) {
		const external = /^https?:\/\//.test(props.href);
		return (
			<a
				{...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
				{...(props as ComponentProps<"a">)}
				className={classes}
			>
				{icon}
				{children}
			</a>
		);
	}
	return (
		<button type="button" {...(props as ComponentProps<"button">)} className={classes}>
			{icon}
			{children}
		</button>
	);
}

export function PageActions({ className, ...props }: ComponentProps<"div">) {
	return <div className={cn("flex flex-wrap items-center gap-2", className)} {...props} />;
}

export function EditPageAction({
	path,
	children = "Edit on GitHub",
}: {
	path: string;
	children?: ReactNode;
}) {
	const site = useSite();
	return (
		<PageAction href={editUrl(site, path)} icon={<GitHubIcon />}>
			{children}
		</PageAction>
	);
}
