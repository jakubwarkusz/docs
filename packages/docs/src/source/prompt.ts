import type { Code, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import { visit } from "unist-util-visit";

/**
 * The prompt of an `<AgentPrompt>`: its `prompt` attribute, or else the first fenced code
 * block inside it. A fence keeps the text raw, so `{page}` and `{llms}` stay placeholders
 * instead of turning into MDX expressions.
 */
export function promptOf(element: MdxJsxFlowElement): { prompt: string; code?: Code } {
	const attribute = element.attributes.find(
		(item) => item.type === "mdxJsxAttribute" && item.name === "prompt",
	);
	if (attribute && typeof attribute.value === "string") return { prompt: attribute.value };
	const code = element.children.find((child): child is Code => child.type === "code");
	return code ? { prompt: code.value, code } : { prompt: "" };
}

/** Moves the fenced prompt of every `<AgentPrompt>` into its `prompt` attribute. */
export function remarkAgentPrompt() {
	return (tree: Root) => {
		visit(tree, "mdxJsxFlowElement", (node: MdxJsxFlowElement) => {
			if (node.name !== "AgentPrompt") return;
			const { prompt, code } = promptOf(node);
			if (!code) return;
			node.children = node.children.filter((child) => child !== code);
			node.attributes.push({ type: "mdxJsxAttribute", name: "prompt", value: prompt });
		});
	};
}
