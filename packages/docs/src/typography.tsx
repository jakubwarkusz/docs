import Link from "next/link";
import { Children, type ComponentProps, isValidElement, type ReactNode } from "react";
import { AgentPrompt } from "./components/agent-prompt";
import { AutoTypeTable } from "./components/auto-type-table";
import { Badge } from "./components/badge";
import { Callout } from "./components/callout";
import { Card, Cards } from "./components/cards";
import { CodeBody } from "./components/code-body";
import { CodeGroup } from "./components/code-group";
import { CopyCode } from "./components/copy-code";
import { Details } from "./components/details";
import { Heading } from "./components/heading";
import { Image } from "./components/image";
import { Install } from "./components/install";
import { Kbd } from "./components/keys";
import { Do, Dont, Pair, Pairs } from "./components/practice";
import { Preview } from "./components/preview";
import { Prop, Props as PropList } from "./components/props";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "./components/ui/table";
import { Steps } from "./components/steps";
import { MdxTab, MdxTabs } from "./components/mdx-tabs";
import { cn } from "./lib/cn";

type Props<T extends keyof React.JSX.IntrinsicElements> = ComponentProps<T>;

export function Prose({ className, ...props }: Props<"div">) {
	return <div className={cn("docs-prose", className)} {...props} />;
}

export function Title({ className, children, ...props }: Props<"h1">) {
	return (
		<h1
			className={cn(
				"text-[1.75rem] leading-tight font-medium tracking-[-0.015em] text-balance text-fd-foreground",
				className,
			)}
			{...props}
		>
			{children}
		</h1>
	);
}

export function Lead({ className, ...props }: Props<"p">) {
	return (
		<p
			className={cn(
				"text-[1.0625rem] leading-relaxed text-pretty text-fd-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export { Heading } from "./components/heading";

export function Text({ className, ...props }: Props<"p">) {
	return (
		<p
			className={cn("text-base leading-[1.7] text-pretty text-fd-foreground", className)}
			{...props}
		/>
	);
}

export function Caption({ className, ...props }: Props<"p">) {
	return (
		<p
			className={cn("text-sm leading-normal text-pretty text-fd-muted-foreground", className)}
			{...props}
		/>
	);
}

export function Code({ className, ...props }: Props<"code">) {
	return (
		<code
			className={cn(
				"rounded-[5px] bg-fd-card px-[0.3em] py-[0.1em] font-mono text-[0.9em] text-fd-foreground wrap-anywhere",
				className,
			)}
			{...props}
		/>
	);
}

const LINK =
	"rounded-sm text-fd-foreground underline decoration-fd-border underline-offset-[0.2em] outline-none transition-[text-decoration-color] duration-150 hover:decoration-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring";

export function TextLink({ href = "", className, children, ...props }: Props<"a">) {
	if (href.startsWith("/") || href.startsWith("#")) {
		return (
			<Link href={href} className={cn(LINK, className)} {...props}>
				{children}
			</Link>
		);
	}
	return (
		<a
			href={href}
			target="_blank"
			rel="noreferrer noopener"
			className={cn(LINK, className)}
			{...props}
		>
			{children}
		</a>
	);
}

export function Strong({ className, ...props }: Props<"strong">) {
	return <strong className={cn("font-medium text-fd-foreground", className)} {...props} />;
}

export type ListProps = ({ ordered?: false } & Props<"ul">) | ({ ordered: true } & Props<"ol">);

export function List(props: ListProps) {
	if (props.ordered) {
		const { ordered: _ordered, className, ...rest } = props;
		return (
			<ol
				className={cn(
					"docs-list docs-list-ordered flex flex-col gap-2 text-base leading-[1.7]",
					className,
				)}
				{...rest}
			/>
		);
	}
	const { ordered: _ordered, className, ...rest } = props;
	return (
		<ul
			className={cn(
				"docs-list docs-list-bullets flex flex-col gap-2 text-base leading-[1.7]",
				className,
			)}
			{...rest}
		/>
	);
}

export function ListItem({ className, ...props }: Props<"li">) {
	return <li className={cn("text-pretty", className)} {...props} />;
}

export function Blockquote({ className, ...props }: Props<"blockquote">) {
	return (
		<blockquote
			className={cn(
				"border-s-2 border-fd-border ps-4 text-base leading-[1.7] text-pretty text-fd-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

export function Separator({ className, ...props }: Props<"hr">) {
	return <hr className={cn("border-fd-border", className)} {...props} />;
}

export {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableFooter,
	TableHead,
	TableHeader,
	type TableProps,
	TableRow,
} from "./components/ui/table";

type Align = "left" | "center" | "right";

/** GFM alignment (`:---:`) arrives as an `align` attribute; anything else means left. */
function alignOf(value: unknown): Align {
	return value === "center" || value === "right" ? value : "left";
}

function MdxHeadCell({ align, ...props }: Props<"th">) {
	return <TableHead align={alignOf(align)} {...props} />;
}

function MdxCell({ align, ...props }: Props<"td">) {
	return <TableCell align={alignOf(align)} {...props} />;
}

type PreProps = Props<"pre"> & { "data-title"?: string; "data-language"?: string };

/**
 * A highlighted code block. `rehypeHighlight` renders the `<pre>`; this frames it with the
 * file name from the fence's `title="…"`, a copy button that leaves out lines a diff
 * removes, and a horizontal scroll area.
 */
export function CodeBlock({
	"data-title": title,
	"data-language": language,
	className,
	children,
	...props
}: PreProps) {
	// MDX renders the inner <code> with the inline `code` component.
	const lines = isValidElement<{ children?: ReactNode }>(children)
		? children.props.children
		: children;

	return (
		<figure
			data-code-block
			className="docs-code relative overflow-hidden rounded-xl bg-fd-card [--scroll-area-bg:var(--color-fd-card)]"
		>
			{title ? (
				<figcaption className="flex h-10 items-center border-b border-fd-border ps-4 pe-12 font-mono text-[0.8125rem] text-fd-muted-foreground">
					<span className="truncate">{title}</span>
				</figcaption>
			) : null}
			{title ? (
				<CopyCode className="absolute top-1 right-1" />
			) : (
				<span className="absolute top-2 right-0 z-3 flex bg-[linear-gradient(to_right,transparent,var(--color-fd-card)_1.25rem)] ps-6 pe-2">
					<CopyCode />
				</span>
			)}
			<CodeBody {...props} data-language={language} className={className}>
				{lines}
			</CodeBody>
		</figure>
	);
}

export { AgentPrompt } from "./components/agent-prompt";
export { Badge, type BadgeTone } from "./components/badge";
export { Callout, type CalloutType } from "./components/callout";
export { Card, Cards } from "./components/cards";
export { CodeGroup } from "./components/code-group";
export { ContentTabs } from "./components/content-tabs";
export { CodeTabs, type CodeTab } from "./components/code-tabs";
export { Details } from "./components/details";
export { Image } from "./components/image";
export { Install } from "./components/install";
export { Kbd } from "./components/keys";
export { Do, Dont, Pair, Pairs } from "./components/practice";
export { Preview } from "./components/preview";
export { Prop, Props } from "./components/props";
export { Steps } from "./components/steps";

export function Mark({ children }: { children: ReactNode }) {
	return <mark className="rounded-[3px] bg-fd-accent px-0.5 text-inherit">{children}</mark>;
}

/** A paragraph that holds only an image renders the image alone; a figure can't sit in a `<p>`. */
function MdxParagraph(props: Props<"p">) {
	const only = Children.toArray(props.children);
	if (only.length === 1 && isValidElement(only[0]) && only[0].type === Image) return only[0];
	return <Text {...props} />;
}

const heading = (level: 2 | 3 | 4) =>
	function MdxHeading(props: Props<"h2">) {
		return <Heading level={level} {...props} />;
	};

/**
 * `<Changelog />` until `createSource({ changelog })` binds the releases to the page; without a
 * changelog it renders nothing.
 */
function ChangelogSlot() {
	return null;
}

export const typography = {
	Changelog: ChangelogSlot,
	AutoTypeTable,
	h1: Title,
	h2: heading(2),
	h3: heading(3),
	h4: heading(4),
	p: MdxParagraph,
	img: Image,
	a: TextLink,
	strong: Strong,
	code: Code,
	ul: (props: Props<"ul">) => <List {...props} />,
	ol: (props: Props<"ol">) => <List ordered {...props} />,
	li: ListItem,
	blockquote: Blockquote,
	hr: Separator,
	table: Table,
	thead: TableHeader,
	tbody: TableBody,
	tr: TableRow,
	th: MdxHeadCell,
	td: MdxCell,
	pre: CodeBlock,
	AgentPrompt,
	Badge,
	Callout,
	Card,
	Cards,
	CodeGroup,
	Details,
	Do,
	Dont,
	Image,
	Install,
	Kbd,
	Pair,
	Pairs,
	Preview,
	Prop,
	Props: PropList,
	PropsTable: PropList,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Steps,
	Tab: MdxTab,
	Tabs: MdxTabs,
};
