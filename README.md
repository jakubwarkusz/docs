# @wrksz/docs

A documentation engine for Next.js App Router. Turns a folder of `.mdx` and `.md` files into a full documentation site with a sidebar tree, table of contents, `Cmd+K` search, SEO metadata, and Markdown endpoints for AI agents.

## Features

- **MDX and content (`@wrksz/docs/source`)**: folder scanning, validated YAML frontmatter, `meta.json` ordering and section headings, automatic TOC, and syntax highlighting via `@pierre/highlights` with file titles, line highlights, and diffs.
- **Layouts and components (`@wrksz/docs/docs`, `@wrksz/docs/home`, `@wrksz/docs/typography`)**: `DocsLayout`, `DocsPage`, `PageHeader`, `PageFooter`, sticky TOC, landing primitives, and built-in MDX components (`Callout`, `Install`, `CodeGroup`, `Tabs`, `Steps`, `Props`, `Cards`, `Details`, `Do`/`Dont`, `Badge`, `Kbd`, `Preview`, `Image`, `AgentPrompt`).
- **Search and theming**: built-in `Cmd+K` command palette powered by `@wrksz/cue` and flash-free theming powered by `@wrksz/themes`.
- **SEO and AI agents (`@wrksz/docs/seo`, `@wrksz/docs/llms`)**: `siteMetadata`, `pageMetadata`, `createSitemap`, `createRobots`, JSON-LD, `/llms.txt`, `/llms-full.txt`, and per-page `/docs/*.md` responses.

## Requirements

- Next.js `>=16` (App Router)
- React `19`
- Tailwind CSS `v4`

## Quickstart

```sh
pnpm add @wrksz/docs
```

1. Wrap `next.config.ts` with `withDocs` and import `@wrksz/docs/styles.css` in your global stylesheet:

```ts
// next.config.ts
import { withDocs } from "@wrksz/docs/next";

export default withDocs({ reactStrictMode: true });
```

```css
/* src/app/global.css */
@import "tailwindcss";
@import "@wrksz/docs/styles.css";
```

2. Define your site and content source:

```ts
// src/site.ts
import { defineSite, npm } from "@wrksz/docs";

export const site = defineSite({
	name: "my-lib",
	package: { name: "my-lib", registry: npm },
	description: "Documentation for my-lib.",
	url: "https://my-lib.dev",
	repo: { owner: "acme", name: "my-lib" },
});
```

```ts
// src/source.ts
import { createSource } from "@wrksz/docs/source";

export const source = createSource({ dir: "content/docs" });
```

3. Wrap `src/app/layout.tsx` with `DocsRoot` and add `src/app/docs/layout.tsx` + `src/app/docs/[[...slug]]/page.tsx`:

```tsx
// src/app/layout.tsx
import { fontVariables } from "@wrksz/docs/fonts";
import { DocsRoot } from "@wrksz/docs/root";
import { siteMetadata } from "@wrksz/docs/seo";
import type { Metadata } from "next";
import "./global.css";
import { site } from "../site";
import { source } from "../source";

export const metadata: Metadata = siteMetadata(site);

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" className={fontVariables} suppressHydrationWarning>
			<body className="flex min-h-dvh flex-col antialiased">
				<DocsRoot
					site={site}
					pages={source
						.pages()
						.map((page) => ({ url: page.url, title: page.data.title }))}
				>
					{children}
				</DocsRoot>
			</body>
		</html>
	);
}
```

```tsx
// src/app/docs/layout.tsx
import { DocsLayout } from "@wrksz/docs/docs";
import { source } from "../../source";

export default function Layout({ children }: LayoutProps<"/docs">) {
	return <DocsLayout source={source}>{children}</DocsLayout>;
}
```

```tsx
// src/app/docs/[[...slug]]/page.tsx
import { DocsPage, PageFooter, PageHeader } from "@wrksz/docs/docs";
import { pageMetadata } from "@wrksz/docs/seo";
import { Prose, typography } from "@wrksz/docs/typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "../../../site";
import { source } from "../../../source";

export const dynamicParams = false;

export function generateStaticParams() {
	return source.params();
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
	const page = source.page((await props.params).slug);
	if (!page) notFound();
	return pageMetadata(site, source, page);
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
	const page = source.page((await props.params).slug);
	if (!page) notFound();
	const { Body, toc } = await source.render(page);

	return (
		<DocsPage toc={page.data.toc === false ? [] : toc}>
			<PageHeader source={source} page={page} />
			<Prose className="mt-10">
				<Body components={typography} />
			</Prose>
			<PageFooter source={source} page={page} />
		</DocsPage>
	);
}
```

4. Optionally add `src/app/llms.mdx/[[...path]]/route.ts` for `/llms.txt`, `/llms-full.txt`, and `/docs/*.md`:

```ts
import { createLlmsRoute } from "@wrksz/docs/llms";
import { site } from "../../../site";
import { source } from "../../../source";

export const { GET, generateStaticParams } = createLlmsRoute(site, source);
```

## Documentation

Full documentation is available at [docs.wrksz.dev](https://docs.wrksz.dev).

## License

MIT
