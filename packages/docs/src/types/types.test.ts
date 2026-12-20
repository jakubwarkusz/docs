import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createSource } from "../source";
import { readJson, readType } from "./index";
import { typeTableMarkdown } from "./markdown";

const dir = mkdtempSync(join(tmpdir(), "wrksz-docs-types-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

writeFileSync(
	join(dir, "api.ts"),
	`/** Options for the provider. */
export interface ProviderProps {
	/** Themes to offer, e.g. \`["light", "dark"]\`. */
	themes: readonly string[];
	/**
	 * Where the choice is kept.
	 * @default "localStorage"
	 * @since v2.1
	 */
	storage?: "localStorage" | "cookie";
	/** @deprecated Use \`storage\`. */
	legacy?: boolean;
}

export interface Callbacks {
	onOpen?: ((open: boolean) => void) | undefined;
	render?: ((value: string) => string) | null | undefined;
	pick?: (() => void) | (() => string) | undefined;
	plain?: () => void;
}

export function Provider(props: { open: boolean; label?: string }) {
	return props.open;
}
`,
);
writeFileSync(
	join(dir, "api.json"),
	JSON.stringify({
		Settings: {
			fields: [{ name: "line-length", type: "int", default: "88", required: false }],
		},
	}),
);

describe("type adapters", () => {
	it("reads an interface's fields, defaults, tags and docs from TypeScript", () => {
		const table = readType({ from: "./api.ts", cwd: dir }, "ProviderProps");
		expect(table).toEqual({
			name: "ProviderProps",
			description: "Options for the provider.",
			fields: [
				{
					name: "themes",
					type: "readonly string[]",
					required: true,
					description: 'Themes to offer, e.g. `["light", "dark"]`.',
				},
				{
					name: "storage",
					type: '"localStorage" | "cookie"',
					required: false,
					default: '"localStorage"',
					since: "v2.1",
					description: "Where the choice is kept.",
				},
				{ name: "legacy", type: "boolean", required: false, deprecated: true },
			],
		});
	});

	it("reads a component's props from its first parameter", () => {
		const table = readType({ from: "./api.ts", cwd: dir }, "Provider");
		expect(table.fields.map((field) => [field.name, field.type, field.required])).toEqual([
			["open", "boolean", true],
			["label", "string", false],
		]);
	});

	it("drops the parentheses left around an optional function type", () => {
		const table = readType({ from: "./api.ts", cwd: dir }, "Callbacks");
		expect(table.fields.map((field) => field.type)).toEqual([
			"(open: boolean) => void",
			"((value: string) => string) | null",
			"(() => void) | (() => string)",
			"() => void",
		]);
	});

	it("reads JSON tables for other languages and fails on unknown names", () => {
		expect(readJson("api.json", "Settings", dir).fields[0]).toMatchObject({
			name: "line-length",
			default: "88",
		});
		expect(() => readType({ from: "./api.ts", cwd: dir }, "Nope")).toThrow(
			"no export named Nope",
		);
	});

	it("exports a page's tables to Markdown through the source", () => {
		writeFileSync(
			join(dir, "page.mdx"),
			'---\ntitle: API\n---\n<AutoTypeTable name="Provider" />\n',
		);
		const source = createSource({ dir, types: { from: "./api.ts", cwd: dir } });
		expect(source.markdown(source.page(["page"])!)).toContain(
			"| `open` | `boolean` | | Required. |",
		);
	});

	it("writes the fields as the Props Markdown table, escaping pipes", () => {
		const table = readType({ from: "./api.ts", cwd: dir }, "ProviderProps");
		expect(typeTableMarkdown(table.fields.slice(1, 2))).toBe(
			[
				"| Name | Type | Default | Description |",
				"| - | - | - | - |",
				'| `storage` | `"localStorage" \\| "cookie"` | `"localStorage"` | Since v2.1. Where the choice is kept. |',
			].join("\n"),
		);
	});
});
