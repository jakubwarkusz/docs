/**
 * A package manager in a registry. Commands are templates: `{name}` becomes the package
 * name, so a registry stays plain data that can travel from server to client.
 */
export type PackageManager = {
	/** Name shown in the picker, e.g. `pnpm`. */
	name: string;
	/** Command that adds the package, e.g. `pnpm add {name}`. */
	install: string;
	/** Command that adds it as a development dependency. Falls back to `install`. */
	dev?: string;
};

/**
 * Where a package lives and how to install it. Built in: `npm` and `pypi`; anything else is
 * a `defineRegistry` call away.
 */
export type Registry = {
	/** Stable id; it also keys the reader's saved choice of package manager. */
	id: string;
	/** Name of the registry, e.g. `npm` or `PyPI`. */
	label: string;
	/** Package page, e.g. `https://www.npmjs.com/package/{name}`. */
	url: string;
	/** Page of one release, e.g. `https://www.npmjs.com/package/{name}/v/{version}`. */
	versionUrl?: string;
	/** Package managers in the order the picker lists them. */
	managers: readonly PackageManager[];
	/** Name of the manager used until the reader picks one. Defaults to the first. */
	fallback?: string;
	/** Brand mark from the built-in set, shown next to the registry link. */
	icon?: "npm" | "pypi";
	/**
	 * Weekly downloads for the home page: a JSON endpoint and the dotted path to the
	 * number in its response, e.g. `{ url: "…/{name}", path: "data.last_week" }`.
	 */
	downloads?: { url: string; path: string };
	/**
	 * The latest published version, shown next to the site's name: a JSON endpoint and the
	 * dotted path to the version string, e.g. `{ url: "…/{name}/latest", path: "version" }`.
	 */
	latest?: { url: string; path: string };
};

export type Package = { name: string; registry: Registry };

export function defineRegistry(registry: Registry): Registry {
	return registry;
}

export const npm = defineRegistry({
	id: "npm",
	label: "npm",
	url: "https://www.npmjs.com/package/{name}",
	versionUrl: "https://www.npmjs.com/package/{name}/v/{version}",
	icon: "npm",
	fallback: "pnpm",
	managers: [
		{ name: "bun", install: "bun add {name}", dev: "bun add -d {name}" },
		{ name: "npm", install: "npm install {name}", dev: "npm install -D {name}" },
		{ name: "pnpm", install: "pnpm add {name}", dev: "pnpm add -D {name}" },
		{ name: "yarn", install: "yarn add {name}", dev: "yarn add -D {name}" },
	],
	downloads: { url: "https://api.npmjs.org/downloads/point/last-week/{name}", path: "downloads" },
	latest: { url: "https://registry.npmjs.org/{name}/latest", path: "version" },
});

export const pypi = defineRegistry({
	id: "pypi",
	label: "PyPI",
	url: "https://pypi.org/project/{name}/",
	versionUrl: "https://pypi.org/project/{name}/{version}/",
	icon: "pypi",
	fallback: "uv",
	managers: [
		{ name: "uv", install: "uv add {name}", dev: "uv add --dev {name}" },
		{ name: "pip", install: "pip install {name}" },
		{ name: "poetry", install: "poetry add {name}", dev: "poetry add --group dev {name}" },
		{ name: "pdm", install: "pdm add {name}", dev: "pdm add -dG dev {name}" },
	],
	downloads: { url: "https://pypistats.org/api/packages/{name}/recent", path: "data.last_week" },
	latest: { url: "https://pypi.org/pypi/{name}/json", path: "info.version" },
});

/** Registries `<Install registry="…">` can name in MDX, besides the site's own. */
export const BUILT_IN_REGISTRIES: Readonly<Record<string, Registry>> = { npm, pypi };

/** Resolves a registry id against the site's registry and the built-in ones. */
export function findRegistry(id: string, site: Registry): Registry | undefined {
	return site.id === id ? site : BUILT_IN_REGISTRIES[id];
}

function fill(template: string, name: string): string {
	return template.replaceAll("{name}", name);
}

/** The command each manager runs to add `name`, as a development dependency with `dev`. */
export function installCommands(
	registry: Registry,
	name: string,
	{ dev = false }: { dev?: boolean } = {},
): { manager: string; command: string }[] {
	return registry.managers.map((manager) => ({
		manager: manager.name,
		command: fill(dev ? (manager.dev ?? manager.install) : manager.install, name),
	}));
}

export function defaultManager(registry: Registry): string {
	return registry.fallback ?? registry.managers[0]?.name ?? "";
}

export function registryUrl(pkg: Package): string {
	return fill(pkg.registry.url, pkg.name);
}

/** The registry's page for one version of the package, when the registry has one. */
export function releaseUrl(pkg: Package, version: string): string | undefined {
	return pkg.registry.versionUrl
		? fill(pkg.registry.versionUrl, pkg.name).replaceAll(
				"{version}",
				encodeURIComponent(version),
			)
		: undefined;
}

export function downloadsUrl(pkg: Package): string | undefined {
	return pkg.registry.downloads ? fill(pkg.registry.downloads.url, pkg.name) : undefined;
}

export function latestUrl(pkg: Package): string | undefined {
	return pkg.registry.latest ? fill(pkg.registry.latest.url, pkg.name) : undefined;
}

/** Reads a dotted path such as `data.last_week` out of a JSON response. */
export function pick(data: unknown, path: string): unknown {
	return path
		.split(".")
		.reduce<unknown>(
			(node, key) =>
				node && typeof node === "object"
					? (node as Record<string, unknown>)[key]
					: undefined,
			data,
		);
}
