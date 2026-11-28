import type { ComponentProps } from "react";
import { cn } from "../lib/cn";
import { HeadingLink } from "./heading-link";

const HEADINGS = {
	2: "text-xl leading-snug font-medium tracking-[-0.01em]",
	3: "text-base leading-snug font-medium",
	4: "text-[0.9375rem] leading-snug font-medium text-fd-muted-foreground",
} as const;

export function Heading({
	level = 2,
	id,
	className,
	children,
	...props
}: Omit<ComponentProps<"h2">, "id"> & { level?: 2 | 3 | 4; id?: string | undefined }) {
	const Tag = `h${level}` as const;
	return (
		<Tag
			id={id}
			className={cn(
				"group/heading scroll-mt-20 text-fd-foreground xl:scroll-mt-8",
				HEADINGS[level],
				className,
			)}
			{...props}
		>
			{id ? <HeadingLink id={id}>{children}</HeadingLink> : children}
		</Tag>
	);
}
