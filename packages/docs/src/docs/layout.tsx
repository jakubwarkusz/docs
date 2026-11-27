import type { ReactNode } from "react";
import type { Source } from "../source";
import { DocsShell } from "./shell";

export function DocsLayout({ source, children }: { source: Source; children: ReactNode }) {
	return <DocsShell tree={source.tree()}>{children}</DocsShell>;
}
