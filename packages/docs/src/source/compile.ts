import { compile, run } from "@mdx-js/mdx";
import type { MDXContent } from "mdx/types";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { rehypeHighlight } from "./highlight";
import { remarkAgentPrompt } from "./prompt";
import { ContentError } from "./errors";
import { rehypeToc, type TocEntry } from "./toc";

export type Compiled = { Body: MDXContent; toc: TocEntry[] };

export async function compileMdx(
	file: string,
	body: string,
	format: "mdx" | "md",
): Promise<Compiled> {
	const toc: TocEntry[] = [];
	let code: string;
	try {
		code = String(
			await compile(body, {
				format,
				outputFormat: "function-body",
				development: false,
				remarkPlugins: [remarkGfm, remarkAgentPrompt],
				rehypePlugins: [[rehypeToc, { toc }], rehypeHighlight],
			}),
		);
	} catch (error) {
		const place = (error as { line?: number; column?: number }).line
			? ` (line ${(error as { line: number }).line})`
			: "";
		throw new ContentError(file, `MDX does not compile${place}. ${(error as Error).message}`);
	}
	const module = await run(code, { ...runtime, baseUrl: import.meta.url });
	return { Body: module.default, toc };
}
