/**
 * An AI agent a prompt can open in. `url` is a deep link with `{prompt}` where the encoded
 * prompt goes, so an agent stays plain data that can travel from server to client.
 */
export type Agent = {
	/** Stable id, used in `defineSite({ agents })` and `<AgentPrompt agents>`. */
	id: string;
	/** Name on the button, e.g. `Claude Code`. */
	label: string;
	/** Deep link or web URL, e.g. `cursor://anysphere.cursor-deeplink/prompt?text={prompt}`. */
	url: string;
	/** Brand mark from the built-in set; without one the button shows only the label. */
	logo?: "claude-code" | "claude" | "codex" | "chatgpt" | "cursor" | "grok";
};

export function defineAgent(agent: Agent): Agent {
	return agent;
}

/** Agents that ship with the engine, by id. */
export const BUILT_IN_AGENTS: Readonly<Record<string, Agent>> = {
	"claude-code": {
		id: "claude-code",
		label: "Claude Code",
		url: "claude-cli://open?q={prompt}",
		logo: "claude-code",
	},
	codex: { id: "codex", label: "Codex", url: "codex://new?prompt={prompt}", logo: "codex" },
	cursor: {
		id: "cursor",
		label: "Cursor",
		url: "cursor://anysphere.cursor-deeplink/prompt?text={prompt}",
		logo: "cursor",
	},
	claude: {
		id: "claude",
		label: "Claude",
		url: "https://claude.ai/new?q={prompt}",
		logo: "claude",
	},
	chatgpt: {
		id: "chatgpt",
		label: "ChatGPT",
		url: "https://chatgpt.com/?q={prompt}",
		logo: "chatgpt",
	},
	grok: { id: "grok", label: "Grok", url: "https://grok.com/?q={prompt}", logo: "grok" },
};

/** Agents shown when neither the site nor the prompt picks any. */
export const DEFAULT_AGENTS = ["claude-code", "codex", "cursor"] as const;

/** Resolves ids and agent objects against the built-in ones; unknown ids are skipped. */
export function resolveAgents(list: readonly (string | Agent)[] | undefined): Agent[] {
	return (list ?? DEFAULT_AGENTS).flatMap((item) => {
		if (typeof item !== "string") return [item];
		const agent = BUILT_IN_AGENTS[item];
		return agent ? [agent] : [];
	});
}

export function agentUrl(agent: Agent, prompt: string): string {
	return agent.url.replaceAll("{prompt}", encodeURIComponent(prompt));
}

/** The URLs a prompt can name, e.g. this page's Markdown or the site's `llms.txt`. */
export type PromptLinks = { origin: string; page: string };

/**
 * Fills `{origin}`, `{page}`, `{llms}` and `{llms-full}` in a prompt: the site, this page as
 * Markdown, and the two agent indexes. Prompts can then point an agent at the docs without
 * hard-coding a domain.
 */
export function fillPrompt(prompt: string, { origin, page }: PromptLinks): string {
	const base = origin.replace(/\/$/, "");
	return prompt
		.replaceAll("{origin}", base)
		.replaceAll("{page}", page)
		.replaceAll("{llms}", `${base}/llms.txt`)
		.replaceAll("{llms-full}", `${base}/llms-full.txt`)
		.trim();
}
