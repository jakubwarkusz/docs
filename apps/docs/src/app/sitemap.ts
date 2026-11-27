import { createSitemap } from "@wrksz/docs/seo";
import type { MetadataRoute } from "next";
import { site } from "../site";
import { source } from "../source";

export default function sitemap(): MetadataRoute.Sitemap {
	return createSitemap(site, source);
}
