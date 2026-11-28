import { defineSite, npm } from "@wrksz/docs";

export const site = defineSite({
	name: "docs",
	package: { name: "@wrksz/docs", registry: npm },
	description:
		"A documentation engine for Next.js. MDX pages, a page tree, a table of contents, search on cue, and Markdown for agents.",
	url: "https://docs.wrksz.dev",
	repo: { owner: "jakubwarkusz", name: "docs" },
	ogImages: true,
	footer: [
		{
			label: "Libraries",
			links: [
				{ label: "@wrksz/cue", href: "https://github.com/jakubwarkusz/cue" },
				{ label: "@wrksz/themes", href: "https://themes.wrksz.dev" },
			],
		},
	],
});
