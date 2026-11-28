import { codeToTokens, isSupportedLanguage, pierreDark, pierreLight } from "@pierre/highlights";
import type { Element, ElementContent, Root } from "hast";
import { toString as textOf } from "hast-util-to-string";
import { visit } from "unist-util-visit";

type Mark = "highlighted" | "add" | "remove";

/** `// [!code ++]`, `# [!code --]`, `{/* [!code highlight] *\/}` and the like, at the end of a line. */
const NOTATION =
	/\s*(?:\/\/|#|--|\/\*|\{\/\*|<!--)\s*\[!code\s+(\+\+|--|highlight|hl)\]\s*(?:\*\/\}|\*\/|-->)?\s*$/;

const MARKS: Record<string, Mark> = {
	"++": "add",
	"--": "remove",
	highlight: "highlighted",
	hl: "highlighted",
};

/** `{1,3-5}` in the fence: line numbers to highlight, counted from 1. */
function metaLines(meta: string): Set<number> {
	const lines = new Set<number>();
	const range = /\{([\d\s,-]+)\}/.exec(meta)?.[1];
	if (!range) return lines;
	for (const part of range.split(",")) {
		const [from, to = from] = part.trim().split("-").map(Number);
		if (from === undefined || to === undefined || Number.isNaN(from) || Number.isNaN(to))
			continue;
		for (let line = from; line <= to; line++) lines.add(line);
	}
	return lines;
}

function metaTitle(meta: string): string | undefined {
	const match = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/.exec(meta);
	return match?.[1] ?? match?.[2];
}

function language(code: Element): string {
	const classes = code.properties.className;
	const name = Array.isArray(classes)
		? classes.map(String).find((name) => name.startsWith("language-"))
		: undefined;
	return name?.slice("language-".length) ?? "text";
}

function tokenize(source: string, lang: string): Element[][] {
	const { tokens } = codeToTokens(source, {
		lang: isSupportedLanguage(lang) ? lang : "text",
		themes: { light: pierreLight, dark: pierreDark },
		defaultColor: false,
		cssVariablePrefix: "--hl-",
	});
	return tokens.map((line) =>
		line.map((token) => ({
			type: "element",
			tagName: "span",
			properties: token.htmlStyle
				? {
						style: Object.entries(token.htmlStyle)
							.map(([name, value]) => `${name}:${value}`)
							.join(";"),
					}
				: {},
			children: [{ type: "text", value: token.content }],
		})),
	);
}

/**
 * Highlights fenced code with Pierre's highlighter, in both themes at once: each token
 * carries `--hl-light` and `--hl-dark`, and CSS picks one. Reads `title="…"` and `{1,3}`
 * from the fence and `[!code ++]`, `[!code --]` and `[!code highlight]` comments from
 * the lines, which it removes from the code.
 */
export function rehypeHighlight() {
	return (tree: Root) => {
		visit(tree, "element", (pre: Element) => {
			const code = pre.tagName === "pre" ? pre.children[0] : undefined;
			if (code?.type !== "element" || code.tagName !== "code") return;

			const meta = String((code.data as { meta?: string } | undefined)?.meta ?? "");
			const lang = language(code);
			const marks: (Mark | undefined)[] = [];
			const source = textOf(code)
				.replace(/\n$/, "")
				.split("\n")
				.map((line, index) => {
					const match = NOTATION.exec(line);
					if (!match?.[1]) return line;
					marks[index] = MARKS[match[1]];
					return line.slice(0, match.index);
				})
				.join("\n");
			const highlighted = metaLines(meta);

			const lines: ElementContent[] = [];
			tokenize(source, lang).forEach((tokens, index) => {
				const mark =
					marks[index] ?? (highlighted.has(index + 1) ? "highlighted" : undefined);
				if (index > 0) lines.push({ type: "text", value: "\n" });
				lines.push({
					type: "element",
					tagName: "span",
					properties: {
						className:
							mark === "highlighted"
								? ["line", "highlighted"]
								: mark
									? ["line", "diff", mark]
									: ["line"],
					},
					children: tokens,
				});
			});

			const title = metaTitle(meta);
			pre.properties = {
				...(title ? { dataTitle: title } : {}),
				dataLanguage: lang,
			};
			code.properties = {};
			code.children = lines;
		});
	};
}
