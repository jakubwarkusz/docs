import { ThemeProvider } from "@wrksz/themes/next";
import type { ReactNode } from "react";
import "@wrksz/cue/styles.css";
import { Analytics } from "./components/deferred-analytics";
import { Toaster } from "./components/ui/toast";
import { packageManagerScript } from "./lib/package-manager-script";
import { appThemes, themeProviderDefaults } from "./lib/theme-config";
import { type SearchPage, SearchProvider } from "./search";
import type { Site } from "./site";
import { getVersion } from "./server";
import { SiteProvider } from "./site-context";

export async function DocsRoot({
	site,
	pages = [],
	children,
}: {
	site: Site;
	pages?: SearchPage[];
	children: ReactNode;
}) {
	const version = await getVersion(site);
	return (
		<>
			<script dangerouslySetInnerHTML={{ __html: packageManagerScript }} />
			<ThemeProvider {...themeProviderDefaults} themes={appThemes}>
				<SiteProvider site={{ ...site, version: version ?? false }}>
					<SearchProvider pages={pages}>{children}</SearchProvider>
				</SiteProvider>
			</ThemeProvider>
			<Toaster />
			<Analytics />
		</>
	);
}
