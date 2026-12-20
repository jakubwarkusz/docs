import { describe, expect, it } from "vitest";
import { pypi } from "../registry";
import { mdxToMarkdown } from "./markdown";

const options = { origin: "https://docs.wrksz.dev", baseUrl: "/docs" };

describe("mdxToMarkdown", () => {
	it("starts with the title and description and drops imports and expressions", () => {
		const out = mdxToMarkdown('import { X } from "x";\n\nHello {1 + 1} world.', {
			title: "Intro",
			description: "What it is.",
		});
		expect(out).toBe("# Intro\n\n> What it is.\n\nHello  world.\n");
	});

	it("strips highlighter notation and keeps only the title in the fence", () => {
		const out = mdxToMarkdown(
			[
				'```ts title="proxy.ts" {2}',
				'import { a } from "x"; // [!code --]',
				'import { a, b } from "x"; // [!code ++]',
				"run(); // [!code highlight]",
				"```",
			].join("\n"),
		);
		expect(out).toBe('```ts title="proxy.ts"\nimport { a, b } from "x";\nrun();\n```\n');
	});

	it("points links on the site at Markdown pages and makes images absolute", () => {
		const out = mdxToMarkdown(
			"[Guides](/docs/guides#setup) and [home](/) ![Shot](/a.png)",
			options,
		);
		expect(out).toBe(
			"[Guides](https://docs.wrksz.dev/docs/guides.md#setup) and [home](https://docs.wrksz.dev/) ![Shot](https://docs.wrksz.dev/a.png)\n",
		);
	});

	it("turns a callout into a labelled quote", () => {
		const out = mdxToMarkdown(
			'<Callout type="warning" title="Server `only`">\nCall it on the server.\n</Callout>',
		);
		expect(out).toBe("> **Warning: Server `only`**\n>\n> Call it on the server.\n");
	});

	it("writes every package manager's command for Install", () => {
		expect(
			mdxToMarkdown('<Install package="ruff" registry="pypi" dev />', {
				registries: { pypi },
			}),
		).toBe(
			"```bash\nuv add --dev ruff\npip install ruff\npoetry add --group dev ruff\npdm add -dG dev ruff\n```\n",
		);
	});

	it("turns props into a table", () => {
		const out = mdxToMarkdown(
			[
				"<Props>",
				'<Prop name="themes" type="string[]" default=\'["light"]\'>',
				"Available themes.",
				"</Prop>",
				'<Prop name="nonce" type="string" required>',
				"CSP nonce.",
				"</Prop>",
				"</Props>",
			].join("\n"),
		);
		expect(out).toBe(
			[
				"| Name | Type | Default | Description |",
				"| - | - | - | - |",
				'| `themes` | `string[]` | `["light"]` | Available themes. |',
				"| `nonce` | `string` | | Required. CSP nonce. |",
				"",
			].join("\n"),
		);
	});

	it("numbers the steps", () => {
		expect(mdxToMarkdown("<Steps>\n\n### Install\n\nRun it.\n\n### Use\n\n</Steps>")).toBe(
			"### 1. Install\n\nRun it.\n\n### 2. Use\n",
		);
	});

	it("labels tabs and lists cards as links", () => {
		const tabs = mdxToMarkdown('<Tabs>\n<Tab title="App Router">\nIn `app/`.\n</Tab>\n</Tabs>');
		expect(tabs).toBe("**App Router**\n\nIn `app/`.\n");
		const cards = mdxToMarkdown(
			'<Cards>\n<Card href="/docs/intro" title="Intro">What it is.</Card>\n</Cards>',
			options,
		);
		expect(cards).toBe("- [Intro](https://docs.wrksz.dev/docs/intro.md): What it is.\n");
	});

	it("reads one-line children such as pairs", () => {
		const out = mdxToMarkdown(
			'<Pairs>\n<Pair label="Two `providers`">One provider.</Pair>\n</Pairs>',
		);
		expect(out).toBe(
			"| Avoid | Use instead |\n| - | - |\n| Two `providers` | One provider. |\n",
		);
	});

	it("reads one-line components with inline Markdown as a paragraph", () => {
		expect(mdxToMarkdown("<Callout>A note with **bold** and `code`.</Callout>")).toBe(
			"> **Note**\n>\n> A note with **bold** and `code`.\n",
		);
	});

	it("writes keys as text, with mod for both systems", () => {
		expect(mdxToMarkdown('Press <Kbd keys="mod+shift+k" /> or <Kbd keys="g d" />.')).toBe(
			"Press `Cmd/Ctrl+Shift+K` or `G then D`.\n",
		);
	});

	it("keeps only the code of a preview", () => {
		const out = mdxToMarkdown(
			[
				"<Preview>",
				"<Button>Copy</Button>",
				"",
				'```tsx title="a.tsx"',
				"<Button />",
				"```",
				"</Preview>",
			].join("\n"),
		);
		expect(out).toBe('```tsx title="a.tsx"\n<Button />\n```\n');
	});

	it("keeps the content of components it does not know and lets sites add their own", () => {
		expect(mdxToMarkdown("<Unknown>\nKept.\n</Unknown>")).toBe("Kept.\n");
		const out = mdxToMarkdown('<Demo name="toggle" />', {
			components: {
				Demo: (_, { attr }) => [
					{
						type: "paragraph",
						children: [{ type: "text", value: `Demo: ${attr("name")}` }],
					},
				],
			},
		});
		expect(out).toBe("Demo: toggle\n");
	});
});
