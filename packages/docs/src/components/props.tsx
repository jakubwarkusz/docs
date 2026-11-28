import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";

/**
 * A list of props or options, one `<Prop>` per entry. It stacks instead of using a table,
 * so long types wrap and nothing scrolls sideways on a phone.
 *
 * ```mdx
 * <Props>
 * <Prop name="defaultTheme" type="string" default='"system"'>
 * Theme used when no preference is stored.
 * </Prop>
 * </Props>
 * ```
 */
export function Props({ className, children }: { className?: string; children: ReactNode }) {
	return (
		<div
			data-props-table
			className={cn("divide-y divide-fd-border border-y border-fd-border", className)}
		>
			{children}
		</div>
	);
}

/**
 * One entry of `<Props>`: name, type and default on the first line, the description below.
 * `data-prop-name` and `data-prop-type` let other components read the list, e.g. to preview
 * a type on hover.
 */
export function Prop({
	name,
	type,
	default: fallback,
	required = false,
	deprecated = false,
	since,
	children,
}: {
	/** Name of the prop or option. */
	name: string;
	/** Its TypeScript type, written out as text. */
	type?: string;
	/** Value used when it is left out, written as code, e.g. `'"system"'`. */
	default?: string;
	/** Marks the prop as one that has to be passed. */
	required?: boolean;
	/** Marks the prop as one to stop using; say what replaces it in the description. */
	deprecated?: boolean;
	/** Version that added the prop, e.g. `v2.1`. */
	since?: string;
	children?: ReactNode;
}) {
	return (
		<div data-prop-name={name} data-prop-type={type} className="py-3.5">
			<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<code
					className={cn(
						"font-mono text-sm font-medium text-fd-foreground",
						deprecated && "line-through decoration-fd-muted-foreground",
					)}
				>
					{name}
				</code>
				{type ? (
					<code className="min-w-0 font-mono text-[0.8125rem] wrap-anywhere text-(--code-command)">
						{type}
					</code>
				) : null}
				{fallback ? (
					<span className="text-[0.8125rem] text-fd-muted-foreground">
						Default <code className="font-mono text-fd-foreground">{fallback}</code>
					</span>
				) : null}
				{required || deprecated || since ? (
					<span className="flex items-center gap-1.5 self-center">
						{required ? <Badge>required</Badge> : null}
						{deprecated ? <Badge tone="warning">deprecated</Badge> : null}
						{since ? <Badge>{since}</Badge> : null}
					</span>
				) : null}
			</div>
			{children ? (
				<div className="docs-compact mt-1.5 text-[0.9375rem] leading-relaxed text-fd-muted-foreground">
					{children}
				</div>
			) : null}
		</div>
	);
}
