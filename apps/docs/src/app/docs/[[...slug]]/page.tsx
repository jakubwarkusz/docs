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
