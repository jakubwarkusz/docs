import { fontVariables } from "@wrksz/docs/fonts";
import { DocsRoot } from "@wrksz/docs/root";
import { siteMetadata } from "@wrksz/docs/seo";
import type { Metadata } from "next";
import "./global.css";
import { site } from "../site";
import { source } from "../source";

export const metadata: Metadata = siteMetadata(site);

export default async function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" className={fontVariables} suppressHydrationWarning>
			<body className="flex min-h-dvh flex-col antialiased">
				<DocsRoot site={site} pages={await source.search()}>
					{children}
				</DocsRoot>
			</body>
		</html>
	);
}
