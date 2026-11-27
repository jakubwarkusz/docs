import { DocsLayout } from "@wrksz/docs/docs";
import { source } from "../../source";

export default function Layout({ children }: LayoutProps<"/docs">) {
	return <DocsLayout source={source}>{children}</DocsLayout>;
}
