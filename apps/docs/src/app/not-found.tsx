import { HomeLayout, NotFound } from "@wrksz/docs/home";
import type { Metadata } from "next";
import { site } from "../site";
import { source } from "../source";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
	return (
		<HomeLayout site={site}>
			<NotFound
				pages={source.pages().map((page) => ({ url: page.url, title: page.data.title }))}
			/>
		</HomeLayout>
	);
}
