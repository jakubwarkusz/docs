import { describe, expect, it } from "vitest";
import {
	defaultManager,
	defineRegistry,
	downloadsUrl,
	latestUrl,
	pick,
	installCommands,
	npm,
	pypi,
	registryUrl,
} from "./registry";

describe("installCommands", () => {
	it("fills the package name into every manager's command", () => {
		expect(installCommands(npm, "@wrksz/docs")).toEqual([
			{ manager: "bun", command: "bun add @wrksz/docs" },
			{ manager: "npm", command: "npm install @wrksz/docs" },
			{ manager: "pnpm", command: "pnpm add @wrksz/docs" },
			{ manager: "yarn", command: "yarn add @wrksz/docs" },
		]);
	});

	it("uses dev commands and falls back to install where a manager has none", () => {
		const commands = installCommands(pypi, "ruff", { dev: true });
		expect(commands.find((item) => item.manager === "uv")?.command).toBe("uv add --dev ruff");
		expect(commands.find((item) => item.manager === "pip")?.command).toBe("pip install ruff");
	});
});

describe("custom registries", () => {
	const crates = defineRegistry({
		id: "crates",
		label: "crates.io",
		url: "https://crates.io/crates/{name}",
		managers: [{ name: "cargo", install: "cargo add {name}" }],
	});

	it("builds links and commands from templates", () => {
		expect(registryUrl({ name: "serde", registry: crates })).toBe(
			"https://crates.io/crates/serde",
		);
		expect(installCommands(crates, "serde")).toEqual([
			{ manager: "cargo", command: "cargo add serde" },
		]);
	});

	it("defaults to the first manager and has no downloads source", () => {
		expect(defaultManager(crates)).toBe("cargo");
		expect(downloadsUrl({ name: "serde", registry: crates })).toBeUndefined();
	});
});

describe("built-in registries", () => {
	it("keep their fallback managers and download endpoints", () => {
		expect(defaultManager(npm)).toBe("pnpm");
		expect(defaultManager(pypi)).toBe("uv");
		expect(downloadsUrl({ name: "ruff", registry: pypi })).toBe(
			"https://pypistats.org/api/packages/ruff/recent",
		);
	});
});

describe("latest version", () => {
	it("builds the registry's version URL and reads the version from its response", () => {
		expect(latestUrl({ name: "@wrksz/themes", registry: npm })).toBe(
			"https://registry.npmjs.org/@wrksz/themes/latest",
		);
		expect(latestUrl({ name: "ruff", registry: pypi })).toBe("https://pypi.org/pypi/ruff/json");
		expect(pick({ info: { version: "0.17.6" } }, "info.version")).toBe("0.17.6");
		expect(pick({ info: null }, "info.version")).toBeUndefined();
	});
});
