import { createRobots } from "@wrksz/docs/seo";
import type { MetadataRoute } from "next";
import { site } from "../site";

export default function robots(): MetadataRoute.Robots {
	return createRobots(site);
}
