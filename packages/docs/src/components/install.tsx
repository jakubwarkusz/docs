"use client";

import type { CSSProperties } from "react";
import { usePackageManager, usePmReady, writePm } from "../lib/package-manager";
import { findRegistry, installCommands, type Registry } from "../registry";
import { useSite } from "../site-context";
import { CodeBody } from "./code-body";
import { CodeTabs } from "./code-tabs";

/** Colours a token through the same variables the highlighter sets. */
function tone(color: string): CSSProperties {
	return { "--hl-light": color, "--hl-dark": color } as CSSProperties;
}

/**
 * The install command for each package manager of a registry, one per tab. The reader's
 * choice is saved and shared with every other `Install` and the home page.
 *
 * ```mdx
 * <Install package="@wrksz/themes" />
 * <Install package="vitest" dev />
 * <Install package="ruff" registry="pypi" />
 * ```
 */
export function Install({
	package: name,
	dev = false,
	registry,
}: {
	/** Package to install, e.g. `@wrksz/themes`. */
	package: string;
	/** Install it as a development dependency. */
	dev?: boolean;
	/**
	 * Registry to install from: an id (`npm`, `pypi` or the site's own registry) or a
	 * registry object. Defaults to the site's package registry.
	 */
	registry?: string | Registry;
}) {
	const site = useSite();
	const source =
		typeof registry === "string"
			? findRegistry(registry, site.package.registry)
			: (registry ?? site.package.registry);
	if (!source) throw new Error(`<Install>: unknown registry "${String(registry)}".`);
	const manager = usePackageManager(source);
	const ready = usePmReady();

	return (
		<CodeTabs
			label="Package manager"
			value={manager}
			onValueChange={(value) => writePm(source, value)}
			persist={{ registry: source.id, ready }}
			tabs={installCommands(source, name, { dev }).map(({ manager: pm, command }) => {
				const [binary = "", ...rest] = command.split(" ");
				return {
					value: pm,
					label: pm,
					content: (
						<CodeBody data-language="bash">
							<span className="line">
								<span style={tone("var(--code-command)")}>{binary}</span>
								<span style={tone("var(--code-arg)")}> {rest.join(" ")}</span>
							</span>
						</CodeBody>
					),
				};
			})}
		/>
	);
}
