export type Registry = "npm" | "pypi";

export type Package = { name: string; registry: Registry };

type Manager = { label: string; verb: string };

export const REGISTRIES: Record<
	Registry,
	{ label: string; managers: readonly Manager[]; fallback: string; url: (name: string) => string }
> = {
	npm: {
		label: "npm",
		managers: [
			{ label: "bun", verb: "add" },
			{ label: "npm", verb: "install" },
			{ label: "pnpm", verb: "add" },
			{ label: "yarn", verb: "add" },
		],
		fallback: "pnpm",
		url: (name) => `https://www.npmjs.com/package/${name}`,
	},
	pypi: {
		label: "PyPI",
		managers: [
			{ label: "uv", verb: "add" },
			{ label: "pip", verb: "install" },
			{ label: "poetry", verb: "add" },
			{ label: "pdm", verb: "add" },
		],
		fallback: "uv",
		url: (name) => `https://pypi.org/project/${name}/`,
	},
};

export function installCommands(pkg: Package) {
	return REGISTRIES[pkg.registry].managers.map((mgr) => ({
		label: mgr.label,
		command: `${mgr.label} ${mgr.verb} ${pkg.name}`,
	}));
}

export function registryUrl(pkg: Package): string {
	return REGISTRIES[pkg.registry].url(pkg.name);
}

export function registryLabel(pkg: Package): string {
	return REGISTRIES[pkg.registry].label;
}
