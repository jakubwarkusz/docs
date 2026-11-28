import { ThemeProvider } from "@wrksz/themes/next";
import type { ReactNode } from "react";
import "@wrksz/cue/styles.css";
import { Analytics } from "./components/deferred-analytics";
import { Toaster } from "./components/ui/toast";
import { bannerScript } from "./lib/banner-script";
import { packageManagerScript } from "./lib/package-manager-script";
import { appThemes, themeProviderDefaults } from "./lib/theme-config";
import { type SearchEntry, SearchProvider } from "./search";
import type { Site } from "./site";
import { getVersion } from "./server";
import { SiteProvider } from "./site-context";

export async function DocsRoot({
	site,
	pages = [],
	children,
}: {
	site: Site;
	pages?: SearchEntry[];
	children: ReactNode;
}) {
	const version = await getVersion(site);
	return (
		<>
			{/* One script that is always there, so React never has to add one on the client. */}
			<script
				dangerouslySetInnerHTML={{
					__html:
						packageManagerScript + (site.banner ? bannerScript(site.banner.id) : ""),
				}}
			/>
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
export type { SearchEntry } from "./search";
