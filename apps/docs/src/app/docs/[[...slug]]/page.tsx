import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { source } from "../../../source";

export const dynamicParams = false;

export function generateStaticParams() {
	return source.params();
}

export async function generateMetadata(props: PageProps<"/docs/[[...slug]]">): Promise<Metadata> {
	const page = source.page((await props.params).slug);
	if (!page) notFound();
	return { title: page.data.title, description: page.data.description };
}

export default async function Page(props: PageProps<"/docs/[[...slug]]">) {
	const page = source.page((await props.params).slug);
	if (!page) notFound();
	const { Body, toc } = await source.render(page);
	const { previous, next } = source.neighbours(page);

	return (
		<main className="mx-auto w-full max-w-3xl px-4 py-16">
			<h1 className="text-2xl font-medium">{page.data.title}</h1>
			{page.data.description ? (
				<p className="mt-1 text-fd-muted-foreground">{page.data.description}</p>
			) : null}
			<pre className="mt-6 text-xs text-fd-muted-foreground">
				{JSON.stringify({ toc, previous, next, tree: source.tree() }, null, 2)}
			</pre>
			<div className="mt-8 [&_h2]:mt-8 [&_h2]:font-medium [&_p]:mt-3 [&_table]:mt-3">
				<Body />
			</div>
		</main>
	);
}
