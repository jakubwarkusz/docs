"use client";

import { releaseUrl } from "../registry";
import { useSite } from "../site-context";

/** The site's registry page for one release, labelled with the registry, e.g. `npm`. */
export function RegistryLink({ version, className }: { version: string; className?: string }) {
	const { package: pkg } = useSite();
	const href = releaseUrl(pkg, version);
	if (!href) return null;
	return (
		<a href={href} target="_blank" rel="noreferrer noopener" className={className}>
			{pkg.registry.label}
		</a>
	);
}
