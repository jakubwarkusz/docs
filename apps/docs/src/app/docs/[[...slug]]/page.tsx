import { pageMetadata } from "@wrksz/docs/seo";
import { Lead, Prose, Title, typography } from "@wrksz/docs/typography";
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
	const { Body } = await source.render(page);

	return (
		<article className="mx-auto w-full max-w-3xl">
			<header className="flex flex-col gap-2">
				<Title>{page.data.title}</Title>
				{page.data.description ? <Lead>{page.data.description}</Lead> : null}
			</header>
			<Prose className="mt-10">
				<Body components={typography} />
			</Prose>
		</article>
	);
}
