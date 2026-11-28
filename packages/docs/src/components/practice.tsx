import type { ReactNode } from "react";
import { DangerIcon, SuccessIcon } from "./icons";
import { InlineText } from "./inline-text";

function Practice({
	good,
	caption,
	children,
}: {
	good: boolean;
	caption?: ReactNode;
	children: ReactNode;
}) {
	const Icon = good ? SuccessIcon : DangerIcon;
	return (
		<div data-practice={good ? "do" : "dont"} className="flex flex-col gap-2.5">
			<p className="flex items-center gap-2 text-sm">
				<Icon
					className={`size-4 shrink-0 ${good ? "text-(--color-success)" : "text-(--color-danger)"}`}
				/>
				<span className="font-medium text-fd-foreground">{good ? "Do" : "Don't"}</span>
				{caption ? (
					<span className="text-fd-muted-foreground">
						<InlineText>{caption}</InlineText>
					</span>
				) : null}
			</p>
			<div className="docs-prose">{children}</div>
		</div>
	);
}

/**
 * An example to follow, usually a code block, with a short caption saying what it shows.
 *
 * ```mdx
 * <Do caption="Rendering it in the root layout">
 * ```tsx …
 * </Do>
 * ```
 */
export function Do({ caption, children }: { caption?: ReactNode; children: ReactNode }) {
	return (
		<Practice good caption={caption}>
			{children}
		</Practice>
	);
}

/** An example to avoid; pair it with a `<Do>` that shows the fix. */
export function Dont({ caption, children }: { caption?: ReactNode; children: ReactNode }) {
	return (
		<Practice good={false} caption={caption}>
			{children}
		</Practice>
	);
}

/**
 * Mistakes next to what to do instead, one `<Pair>` per row. Two columns on wide screens,
 * one under the other on a phone.
 *
 * ```mdx
 * <Pairs left="Avoid" right="Use instead">
 * <Pair label="Two theme providers on one root">One provider in the root layout.</Pair>
 * </Pairs>
 * ```
 */
export function Pairs({
	left = "Avoid",
	right = "Use instead",
	children,
}: {
	/** Heading of the first column. */
	left?: ReactNode;
	/** Heading of the second column. */
	right?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="text-[0.9375rem] leading-relaxed">
			<div className="hidden grid-cols-2 gap-6 pb-2 text-sm text-fd-muted-foreground sm:grid">
				<span className="flex items-center gap-2">
					<DangerIcon className="size-4 text-(--color-danger)" />
					{left}
				</span>
				<span className="flex items-center gap-2">
					<SuccessIcon className="size-4 text-(--color-success)" />
					{right}
				</span>
			</div>
			<div className="divide-y divide-fd-border border-y border-fd-border">{children}</div>
		</div>
	);
}

/** One row of `<Pairs>`: `label` is the mistake, the content is what to do instead. */
export function Pair({ label, children }: { label: ReactNode; children: ReactNode }) {
	return (
		<div className="grid gap-1 py-3 sm:grid-cols-2 sm:gap-6">
			<div className="flex gap-2 text-fd-muted-foreground">
				<DangerIcon className="mt-[0.3em] size-4 shrink-0 text-(--color-danger) sm:hidden" />
				<span className="docs-compact">
					<InlineText>{label}</InlineText>
				</span>
			</div>
			<div className="flex gap-2 text-fd-foreground">
				<SuccessIcon className="mt-[0.3em] size-4 shrink-0 text-(--color-success) sm:hidden" />
				<div className="docs-compact min-w-0">{children}</div>
			</div>
		</div>
	);
}
