import { createLlmsRoute } from "@wrksz/docs/llms";
import { site } from "../../../site";
import { source } from "../../../source";

export const { GET, generateStaticParams } = createLlmsRoute(site, source);
