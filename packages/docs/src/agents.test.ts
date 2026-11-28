import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { agentUrl, BUILT_IN_AGENTS, defineAgent, fillPrompt, resolveAgents } from "./agents";
import { compileMdx } from "./source/compile";
import { mdxToMarkdown } from "./source/markdown";

describe("agents", () => {
	it("defaults to Claude Code, Codex and Cursor and resolves ids and custom agents", () => {
		expect(resolveAgents(undefined).map((agent) => agent.id)).toEqual([
			"claude-code",
			"codex",
			"cursor",
		]);
		const zed = defineAgent({ id: "zed", label: "Zed", url: "zed://agent?prompt={prompt}" });
		expect(resolveAgents(["chatgpt", zed, "unknown"]).map((agent) => agent.label)).toEqual([
			"ChatGPT",
			"Zed",
		]);
	});

	it("encodes the prompt into the deep link", () => {
		expect(agentUrl(BUILT_IN_AGENTS.codex as never, "Fix it & ship")).toBe(
			"codex://new?prompt=Fix%20it%20%26%20ship",
		);
	});

	it("fills the site's agent URLs into a prompt", () => {
		expect(
			fillPrompt(" Read {page}, {llms} and {llms-full} on {origin}. ", {
				origin: "https://docs.wrksz.dev/",
				page: "https://docs.wrksz.dev/docs/agents.md",
			}),
		).toBe(
			"Read https://docs.wrksz.dev/docs/agents.md, https://docs.wrksz.dev/llms.txt and https://docs.wrksz.dev/llms-full.txt on https://docs.wrksz.dev.",
		);
	});
});

describe("AgentPrompt content", () => {
	const mdx =
		'<AgentPrompt title="Set up">\nPaste it in.\n\n```text\nFollow {page}.\n```\n</AgentPrompt>';

	it("compiles with the fenced prompt as its prompt", async () => {
		const { Body } = await compileMdx("page.mdx", mdx, "mdx");
		const seen: { prompt?: string }[] = [];
		const AgentPrompt = (props: { prompt?: string }) => (seen.push(props), null);
		renderToStaticMarkup(createElement(Body, { components: { AgentPrompt } }));
		expect(seen[0]?.prompt).toBe("Follow {page}.");
	});

	it("exports as a quote with the prompt filled in", () => {
		expect(
			mdxToMarkdown(mdx, { origin: "https://docs.wrksz.dev", pageUrl: "/docs/setup" }),
		).toBe(
			"> **Prompt for an AI agent: Set up**\n>\n> Paste it in.\n>\n> ```text\n> Follow https://docs.wrksz.dev/docs/setup.md.\n> ```\n",
		);
	});
});
