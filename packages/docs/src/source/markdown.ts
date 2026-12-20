import type {
	BlockContent,
	Code,
	Heading,
	Link,
	ListItem,
	Paragraph,
	Parent,
	PhrasingContent,
	Root,
	RootContent,
	Table,
	TableCell,
	TableRow,
} from "mdast";
import type { MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { fillPrompt } from "../agents";
import { installCommands, npm, type Registry } from "../registry";
import { promptOf } from "./prompt";

export type JsxElement = MdxJsxFlowElement | MdxJsxTextElement;

/** What a lowering gets besides the element: its attributes, its children and helpers. */
export type LowerContext = {
	/** An attribute as written: a string, `true` for a bare one, `undefined` when missing. */
	attr: (name: string) => string | true | undefined;
	/** The element's children, already lowered. */
	children: RootContent[];
	/** Inline Markdown in a plain string, e.g. an attribute with `code` in backticks. */
	inline: (text: string) => PhrasingContent[];
	/** Flattens lowered children into phrasing content, e.g. for a table cell. */
	phrasing: (nodes: RootContent[]) => PhrasingContent[];
	/** Turns a link on the site into an absolute URL to its Markdown version. */
	href: (href: string) => string;
	options: MarkdownOptions;
};

/**
 * Turns one MDX component into plain Markdown nodes. Return `undefined` to keep the
 * element's children as they are, or an empty array to drop it.
 */
export type Lowering = (element: JsxElement, context: LowerContext) => RootContent[] | undefined;

export type MarkdownOptions = {
	/** Site origin, e.g. `https://docs.wrksz.dev`; makes links and images absolute. */
	origin?: string;
	/** Path the docs live under, e.g. `/docs`; links below it point to `.md` pages. */
	baseUrl?: string;
	/** Registry `<Install>` uses when it names none. */
	registry?: Registry;
	/** Registries `<Install registry="…">` can name. */
	registries?: Record<string, Registry>;
	/** Path of the page being exported, e.g. `/docs/guides`; fills `{page}` in prompts. */
	pageUrl?: string;
	/** Lowerings for the site's own components; they replace built-ins of the same name. */
	components?: Record<string, Lowering>;
};

// Node builders, kept small so lowerings read as the Markdown they produce.
const text = (value: string): PhrasingContent => ({ type: "text", value });
const strong = (...children: PhrasingContent[]): PhrasingContent => ({
	type: "strong",
	children,
});
const paragraph = (...children: PhrasingContent[]): Paragraph => ({
	type: "paragraph",
	children,
});
const cell = (children: PhrasingContent[]): TableCell => ({ type: "tableCell", children });
const row = (cells: PhrasingContent[][]): TableRow => ({
	type: "tableRow",
	children: cells.map(cell),
});

function table(header: string[], rows: PhrasingContent[][][]): Table {
	return {
		type: "table",
		align: header.map(() => null),
		children: [row(header.map((label) => [text(label)])), ...rows.map(row)],
	};
}

function isJsx(node: unknown): node is JsxElement {
	const type = (node as { type?: string }).type;
	return type === "mdxJsxFlowElement" || type === "mdxJsxTextElement";
}

function attribute(element: JsxElement, name: string): string | true | undefined {
	for (const item of element.attributes) {
		if (item.type !== "mdxJsxAttribute" || item.name !== name) continue;
		if (item.value === null || item.value === undefined) return true;
		if (typeof item.value === "string") return item.value;
		// `{…}` expressions: keep simple literals, drop anything that needs evaluating.
		const raw = item.value.value.trim();
		if (raw === "true") return true;
		if (/^(["'`]).*\1$/.test(raw)) return raw.slice(1, -1);
		if (/^-?\d+(\.\d+)?$/.test(raw)) return raw;
		return undefined;
	}
	return undefined;
}

const string = (value: string | true | undefined) => (typeof value === "string" ? value : "");

/**
 * Elements named `name` inside `element`. A child written on one line, like
 * `<Card …>text</Card>`, sits inside a paragraph, so plain Markdown nodes are searched too;
 * other components are not, so nested lists stay separate.
 */
function children(element: JsxElement | Parent, name: string): JsxElement[] {
	return (element.children as unknown[]).flatMap((child): JsxElement[] => {
		if (isJsx(child)) return child.name === name ? [child] : [];
		return "children" in (child as object) ? children(child as Parent, name) : [];
	});
}

const CALLOUTS: Record<string, string> = {
	note: "Note",
	info: "Info",
	tip: "Tip",
	warning: "Warning",
	danger: "Danger",
};

const KEY_NAMES: Record<string, string> = {
	mod: "Cmd/Ctrl",
	cmd: "Cmd",
	command: "Cmd",
	meta: "Cmd",
	ctrl: "Ctrl",
	control: "Ctrl",
	alt: "Alt",
	option: "Alt",
	shift: "Shift",
	enter: "Enter",
	return: "Enter",
	esc: "Esc",
	escape: "Esc",
	backspace: "Backspace",
	delete: "Backspace",
	up: "Up",
	down: "Down",
	left: "Left",
	right: "Right",
};

/** `"mod+shift+k g"` as text an agent reads: `Cmd/Ctrl+Shift+K then G`. */
export function keysText(keys: string): string {
	return keys
		.trim()
		.split(/\s+/)
		.map((step) =>
			step
				.split("+")
				.filter(Boolean)
				.map((key) => {
					const name = key.replace(/^"|"$/g, "");
					const known = KEY_NAMES[name.toLowerCase()];
					if (known) return known;
					return name.length === 1 ? name.toUpperCase() : name;
				})
				.join("+"),
		)
		.join(" then ");
}

/** How each built-in component reads as plain Markdown. */
export const builtInLowerings: Record<string, Lowering> = {
	Callout(element, { attr, children, inline }) {
		const label = CALLOUTS[string(attr("type"))] ?? "Note";
		const title = string(attr("title"));
		const heading = strong(text(title ? `${label}: ` : label), ...(title ? inline(title) : []));
		return [
			{ type: "blockquote", children: [paragraph(heading), ...(children as BlockContent[])] },
		];
	},

	AgentPrompt(element, { attr, children: nodes, inline, options }) {
		const { prompt, code } = promptOf(element as MdxJsxFlowElement);
		const origin = (options.origin ?? "").replace(/\/$/, "");
		const filled = fillPrompt(prompt, {
			origin,
			page: `${origin}${(options.pageUrl ?? "").replace(/\/$/, "")}.md`,
		});
		// The fence is the prompt itself; it is printed once, filled in, at the end.
		const rest = code
			? nodes.filter((node) => !(node.type === "code" && node.value === code.value))
			: nodes;
		return [
			{
				type: "blockquote",
				children: [
					paragraph(
						strong(text("Prompt for an AI agent: "), ...inline(string(attr("title")))),
					),
					...(rest as BlockContent[]),
					{ type: "code", lang: "text", value: filled },
				],
			},
		];
	},

	Badge: () => undefined,
	CodeGroup: () => undefined,

	Kbd(_element, { attr }) {
		return [{ type: "inlineCode", value: keysText(string(attr("keys"))) }];
	},

	// The example is for the eye; agents get its code.
	Preview(_element, { children: nodes }) {
		return nodes.filter((node) => node.type === "code");
	},

	Install(element, { attr, options }) {
		const id = string(attr("registry"));
		const registry =
			(id
				? (options.registries?.[id] ??
					(options.registry?.id === id ? options.registry : undefined))
				: options.registry) ?? npm;
		const commands = installCommands(registry, string(attr("package")), {
			dev: attr("dev") === true || attr("dev") === "true",
		});
		return [
			{ type: "code", lang: "bash", value: commands.map((item) => item.command).join("\n") },
		];
	},

	Tabs(element, context) {
		return children(element, "Tab").flatMap((tab) => [
			paragraph(strong(...context.inline(string(attribute(tab, "title"))))),
			...lowerChildren(tab, context.options),
		]);
	},

	Steps(_element, { children: nodes }) {
		let step = 0;
		return nodes.map((node) => {
			if (node.type !== "heading" || node.depth !== 3) return node;
			step += 1;
			return { ...node, children: [text(`${step}. `), ...node.children] } satisfies Heading;
		});
	},

	Props(element, context) {
		const rows = [...children(element, "Prop")].map((prop) => {
			const flags = [
				attribute(prop, "required") ? "Required." : "",
				attribute(prop, "deprecated") ? "Deprecated." : "",
				attribute(prop, "since") ? `Since ${string(attribute(prop, "since"))}.` : "",
			].filter(Boolean);
			const description = context.phrasing(lowerChildren(prop, context.options));
			const fallback = string(attribute(prop, "default"));
			return [
				[{ type: "inlineCode", value: string(attribute(prop, "name")) }],
				string(attribute(prop, "type"))
					? [{ type: "inlineCode", value: string(attribute(prop, "type")) }]
					: [],
				fallback ? [{ type: "inlineCode", value: fallback }] : [],
				[...(flags.length ? [text(`${flags.join(" ")} `)] : []), ...description],
			] satisfies PhrasingContent[][];
		});
		return [table(["Name", "Type", "Default", "Description"], rows)];
	},

	Do: (element, context) => practice("Do", element, context),
	Dont: (element, context) => practice("Don't", element, context),

	Pairs(element, context) {
		const rows = children(element, "Pair").map((pair) => [
			context.inline(string(attribute(pair, "label"))),
			context.phrasing(lowerChildren(pair, context.options)),
		]);
		return [
			table(
				[
					string(context.attr("left")) || "Avoid",
					string(context.attr("right")) || "Use instead",
				],
				rows,
			),
		];
	},

	Details(_element, { attr, children: nodes, inline }) {
		return [paragraph(strong(...inline(string(attr("title"))))), ...nodes];
	},

	Cards(element, context) {
		const items = children(element, "Card").map((card): ListItem => {
			const description = context.phrasing(lowerChildren(card, context.options));
			const link: Link = {
				type: "link",
				url: context.href(string(attribute(card, "href"))),
				children: context.inline(string(attribute(card, "title"))),
			};
			return {
				type: "listItem",
				spread: false,
				children: [
					{
						type: "paragraph",
						children: [
							link,
							...(description.length ? [text(": "), ...description] : []),
						],
					},
				],
			};
		});
		return [{ type: "list", ordered: false, spread: false, children: items }];
	},

	Image(_element, { attr, inline, options }) {
		const src = absolute(string(attr("src")), options);
		const caption = string(attr("caption"));
		return [
			paragraph({ type: "image", url: src, alt: string(attr("alt")) }),
			...(caption ? [paragraph({ type: "emphasis", children: inline(caption) })] : []),
		];
	},

	Table(element, context) {
		const rows: PhrasingContent[][][] = [];
		const collect = (node: JsxElement) => {
			for (const child of node.children as unknown[]) {
				if (!isJsx(child)) continue;
				if (child.name === "TableRow") {
					rows.push(
						(child.children as unknown[])
							.filter(isJsx)
							.map((item) => context.phrasing(lowerChildren(item, context.options))),
					);
				} else collect(child);
			}
		};
		collect(element);
		const [head, ...body] = rows;
		if (!head) return [];
		return [{ type: "table", align: head.map(() => null), children: [head, ...body].map(row) }];
	},
};

builtInLowerings.PropsTable = builtInLowerings.Props as Lowering;

function practice(label: string, element: JsxElement, context: LowerContext): RootContent[] {
	const caption = string(attribute(element, "caption"));
	return [
		paragraph(
			strong(text(`${label}:`)),
			...(caption ? [text(" "), ...context.inline(caption)] : []),
		),
		...context.children,
	];
}

function absolute(url: string, options: MarkdownOptions): string {
	if (!url.startsWith("/") || url.startsWith("//") || !options.origin) return url;
	return `${options.origin.replace(/\/$/, "")}${url}`;
}

/** `/docs/guides` becomes `https://…/docs/guides.md`; anchors and other paths stay. */
function markdownHref(href: string, options: MarkdownOptions): string {
	const base = options.baseUrl ?? "/docs";
	const [path = "", hash] = href.split("#");
	if (!path.startsWith("/")) return href;
	const inDocs = path === base || path.startsWith(`${base}/`);
	const target = inDocs ? `${path.replace(/\/$/, "")}.md` : path;
	return absolute(target, options) + (hash ? `#${hash}` : "");
}

const inlineParser = unified().use(remarkParse).use(remarkGfm);

function parseInline(value: string): PhrasingContent[] {
	if (!value) return [];
	const tree = inlineParser.parse(value);
	const first = tree.children[0];
	return first?.type === "paragraph" ? first.children : [text(value)];
}

const PHRASING = new Set([
	"text",
	"inlineCode",
	"strong",
	"emphasis",
	"delete",
	"link",
	"linkReference",
	"image",
	"imageReference",
	"break",
	"html",
	"footnoteReference",
]);

const isPhrasing = (node: RootContent): node is PhrasingContent => PHRASING.has(node.type);

/**
 * Wraps runs of inline nodes in paragraphs and drops runs that are only whitespace, so the
 * children of a one-line component, like `<Callout>Text **bold**</Callout>`, read as blocks.
 */
function toBlocks(nodes: RootContent[]): RootContent[] {
	const out: RootContent[] = [];
	let run: PhrasingContent[] = [];
	const flush = () => {
		if (run.some((node) => node.type !== "text" || node.value.trim()))
			out.push(paragraph(...run));
		run = [];
	};
	for (const node of nodes) {
		if (isPhrasing(node)) run.push(node);
		else {
			flush();
			out.push(node);
		}
	}
	flush();
	return out;
}

function toPhrasing(nodes: RootContent[]): PhrasingContent[] {
	const out: PhrasingContent[] = [];
	for (const node of nodes) {
		if (isPhrasing(node)) {
			out.push(node);
			continue;
		}
		if (out.length) out.push(text(" "));
		if (node.type === "paragraph") out.push(...node.children);
		else if (node.type === "code") out.push({ type: "inlineCode", value: node.value });
		else if ("children" in node) out.push(...toPhrasing(node.children as RootContent[]));
		else if ("value" in node && typeof node.value === "string") out.push(text(node.value));
	}
	return out;
}

/** Notation the highlighter reads; agents get the code as it ends up, without it. */
const NOTATION =
	/\s*(?:\/\/|#|--|\/\*|\{\/\*|<!--)\s*\[!code\s+(\+\+|--|highlight|hl)\]\s*(?:\*\/\}|\*\/|-->)?\s*$/;

function cleanCode(node: Code): Code {
	const lines = node.value.split("\n").flatMap((line) => {
		const match = NOTATION.exec(line);
		if (!match) return [line];
		return match[1] === "--" ? [] : [line.slice(0, match.index)];
	});
	const title = /(?:^|\s)title=(?:"[^"]*"|'[^']*')/.exec(node.meta ?? "")?.[0]?.trim();
	return { ...node, value: lines.join("\n"), meta: title ?? null };
}

function lowerNodes(nodes: unknown[], options: MarkdownOptions): RootContent[] {
	const lowerings = { ...builtInLowerings, ...options.components };
	const out: RootContent[] = [];
	for (const node of nodes as RootContent[]) {
		const type = (node as { type: string }).type;
		if (type === "mdxjsEsm" || type === "mdxFlowExpression" || type === "mdxTextExpression")
			continue;
		if (isJsx(node)) {
			const lowering = node.name ? lowerings[node.name] : undefined;
			const lowered = lowerChildren(node, options);
			const result = lowering?.(node, context(node, lowered, options));
			out.push(...(result ?? lowered));
			continue;
		}
		if (node.type === "code") {
			out.push(cleanCode(node));
			continue;
		}
		if (node.type === "link") {
			out.push({
				...node,
				url: markdownHref(node.url, options),
				children: lowerNodes(node.children, options) as PhrasingContent[],
			});
			continue;
		}
		if (node.type === "image") {
			out.push({ ...node, url: absolute(node.url, options) });
			continue;
		}
		if (node.type === "paragraph") {
			// A component that lowers to blocks can't stay inside a paragraph; split around it.
			out.push(...toBlocks(lowerNodes(node.children, options)));
			continue;
		}
		if ("children" in node) {
			out.push({
				...node,
				children: lowerNodes((node as Parent).children, options),
			} as RootContent);
			continue;
		}
		out.push(node);
	}
	return out;
}

function lowerChildren(element: JsxElement, options: MarkdownOptions): RootContent[] {
	return lowerNodes(element.children as unknown[], options);
}

function context(
	element: JsxElement,
	lowered: RootContent[],
	options: MarkdownOptions,
): LowerContext {
	return {
		attr: (name) => attribute(element, name),
		children: toBlocks(lowered),
		inline: parseInline,
		phrasing: toPhrasing,
		href: (href) => markdownHref(href, options),
		options,
	};
}

const parser = unified().use(remarkParse).use(remarkMdx).use(remarkGfm);
// Tables stay compact: aligning pipes pads every cell to the widest one, which is only
// whitespace to an agent and makes long rows far longer.
const printer = unified()
	.use(remarkStringify, { bullet: "-", fences: true, rule: "-" })
	.use(remarkGfm, { tablePipeAlign: false });

/**
 * Turns the MDX body of a page into plain Markdown for agents and `.md` exports: components
 * become the Markdown they stand for, imports and expressions go, highlighter notation is
 * stripped from code, and links on the site point at Markdown pages.
 */
export function mdxToMarkdown(
	body: string,
	{
		title,
		description,
		...options
	}: MarkdownOptions & { title?: string; description?: string } = {},
): string {
	const tree = parser.parse(body);
	const lowered: Root = { type: "root", children: lowerNodes(tree.children, options) };
	const content = String(printer.stringify(lowered)).trim();
	const head = [title ? `# ${title}` : "", description ? `> ${description}` : ""].filter(Boolean);
	return `${[...head, content].filter(Boolean).join("\n\n")}\n`;
}
