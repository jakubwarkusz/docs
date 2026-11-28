import { Feature, Features } from "@wrksz/docs/home";
import { Code } from "@wrksz/docs/typography";

/** Tiles drawn in Elyx (~/Projekty/elyx/WrkszDocs, `tools/export.sh`), one file per theme. */
function image(name: string) {
	return { src: `/features/${name}-light.png`, dark: `/features/${name}-dark.png` };
}

export function HomeFeatures() {
	return (
		<Features>
			<Feature image={image("toc")} title="A table of contents that reads along">
				The marker covers every section on screen and moves with the scroll. On a phone it
				folds into a bar with a progress ring.
			</Feature>
			<Feature image={image("search")} title="Search on cue">
				Fuzzy search over every page, built on @wrksz/cue. It opens from the header or the
				keyboard and docks as a sheet on phones.
			</Feature>
			<Feature image={image("code")} title="Highlighted at build time">
				Pierre highlights each block once for both themes. Titles, line ranges and{" "}
				<Code>[!code ++]</Code> diffs come from the fence.
			</Feature>
			<Feature image={image("install")} title="Install from any registry">
				<Code>{"<Install>"}</Code> writes the command for each package manager and keeps the
				reader's pick from the first paint. npm and PyPI are built in.
			</Feature>
			<Feature image={image("markdown")} title="Markdown for agents">
				Every page is also at its URL with <Code>.md</Code>, next to <Code>llms.txt</Code>.
				Components come out as plain Markdown.
			</Feature>
			<Feature image={image("agent")} title="Prompts for agents">
				<Code>{"<AgentPrompt>"}</Code> copies a ready prompt or opens it in Claude Code,
				Codex or Cursor, with links to the page filled in.
			</Feature>
		</Features>
	);
}
