import { fontVariables } from "@wrksz/docs/fonts";
import { DocsRoot } from "@wrksz/docs/root";
import type { Metadata } from "next";
import "./global.css";
import { site } from "../site";

export const metadata: Metadata = {
	metadataBase: new URL(site.url),
	title: { default: site.package.name, template: `%s | ${site.package.name}` },
	description: site.description,
};

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" className={fontVariables} suppressHydrationWarning>
			<body className="flex min-h-dvh flex-col antialiased">
				<DocsRoot site={site}>{children}</DocsRoot>
			</body>
		</html>
	);
}
