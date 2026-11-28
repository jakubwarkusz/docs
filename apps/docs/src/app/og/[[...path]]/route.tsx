import { createOgRoute } from "@wrksz/docs/og";
import { site } from "../../../site";
import { source } from "../../../source";

export const dynamicParams = false;

export const { GET, generateStaticParams } = createOgRoute(site, source);
