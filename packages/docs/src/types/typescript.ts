import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import type { TypeField, TypeTable } from "./model";

import type * as Sync from "typescript/unstable/sync";
import type { Checker, Symbol } from "typescript/unstable/sync";

type Api = typeof Sync;
type JsDocTag = { name: string; text?: string | { text: string }[] };

let api: Api | undefined;

/**
 * TypeScript 7's language service API. It is still marked unstable, so it loads lazily and
 * only on the server, and only sites that use `<AutoTypeTable>` need `typescript` 7.
 */
function load(): Api {
	if (api) return api;
	try {
		api = createRequire(join(process.cwd(), "package.json"))("typescript/unstable/sync") as Api;
	} catch {
		throw new Error(
			"<AutoTypeTable> reads TypeScript types with typescript 7 or later. Add it to the site's dependencies.",
		);
	}
	return api;
}

const tagText = (tag: JsDocTag) =>
	(typeof tag.text === "string" ? tag.text : (tag.text ?? []).map((part) => part.text).join(""))
		.trim()
		.replace(/^`(.*)`$/s, "$1");

/** Drops parentheses around a whole type: `(() => void)` becomes `() => void`. */
function unwrap(text: string): string {
	if (!text.startsWith("(") || !text.endsWith(")")) return text;
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if (text[i] === "(") depth++;
		else if (text[i] === ")") depth--;
		// The first parenthesis closes before the end, so it doesn't wrap the whole type.
		if (depth === 0 && i < text.length - 1) return text;
	}
	return text.slice(1, -1).trim();
}

/**
 * A field's type as the author wrote it, so unions keep their order (`"light" | "dark"`), or
 * as the checker prints it when the field has no written type. An optional field drops the
 * `| undefined` it carries, with the parentheses a function type needed beside it.
 */
function typeText(checker: Checker, symbol: Symbol, optional: boolean): string {
	const node = symbol.valueDeclaration?.resolve() as
		| { type?: { pos: number; end: number }; getSourceFile(): { text: string } }
		| undefined;
	const written = node?.type
		? node.getSourceFile().text.slice(node.type.pos, node.type.end).trim().replace(/\s+/g, " ")
		: undefined;
	const type = written ? undefined : checker.getTypeOfSymbol(symbol);
	const text = written ?? (type ? checker.typeToString(type) : "unknown");
	return optional ? unwrap(text.replace(/ \| undefined$/, "")) : text;
}

function field(api: Api, checker: Checker, symbol: Symbol): TypeField {
	const optional = (symbol.flags & api.SymbolFlags.Optional) !== 0;
	const tags = checker.getJsDocTagsOfSymbol(symbol) as readonly JsDocTag[];
	const tag = (...names: string[]) => tags.find((it) => names.includes(it.name));
	const fallback = tag("default", "defaultValue");
	const since = tag("since");
	const description = checker.getDocumentationCommentOfSymbol(symbol).trim();
	return {
		name: symbol.name,
		type: typeText(checker, symbol, optional),
		required: !optional,
		...(fallback ? { default: tagText(fallback) } : {}),
		...(tag("deprecated") ? { deprecated: true } : {}),
		...(since ? { since: tagText(since) } : {}),
		...(description ? { description } : {}),
	};
}

/**
 * The object type a name stands for: an interface or type alias itself, or the props of a
 * function component (its first parameter).
 */
function shapeOf(api: Api, checker: Checker, symbol: Symbol) {
	if (symbol.flags & (api.SymbolFlags.Function | api.SymbolFlags.Variable)) {
		const type = checker.getTypeOfSymbol(symbol);
		const signature = type
			? checker.getSignaturesOfType(type, api.SignatureKind.Call)[0]
			: undefined;
		return signature ? checker.getParameterType(signature, 0) : undefined;
	}
	return checker.getDeclaredTypeOfSymbol(symbol);
}

const cache = new Map<string, TypeTable>();

/**
 * Reads one exported type, interface or component from a TypeScript module or package: its
 * fields with their types, `@default`, `@deprecated`, `@since` and doc comments. Runs the
 * TypeScript 7 checker over a one-line entry file, so it sees exactly what a user imports.
 */
export function readTypeScript(from: string, name: string, cwd = process.cwd()): TypeTable {
	const key = `${cwd}\0${from}\0${name}`;
	const hit = cache.get(key);
	if (hit) return hit;

	const ts = load();
	const dir = join(
		cwd,
		"node_modules/.cache/wrksz-docs/types",
		createHash("sha1").update(from).digest("hex").slice(0, 12),
	);
	mkdirSync(dir, { recursive: true });
	// A local path is resolved from `cwd`; the entry sits deeper, so the result starts with `../`.
	const specifier = from.startsWith(".") ? relative(dir, resolve(cwd, from)) : from;
	writeFileSync(join(dir, "entry.ts"), `export * from ${JSON.stringify(specifier)};\n`);
	writeFileSync(
		join(dir, "tsconfig.json"),
		JSON.stringify({
			compilerOptions: {
				strict: true,
				target: "esnext",
				module: "esnext",
				moduleResolution: "bundler",
				jsx: "react-jsx",
				skipLibCheck: true,
				noEmit: true,
			},
			files: ["entry.ts"],
		}),
	);

	const client = new ts.API({ cwd: dir });
	try {
		const config = join(dir, "tsconfig.json");
		const project = client.updateSnapshot({ openProjects: [config] }).getProject(config);
		const file = project?.program.getSourceFile(join(dir, "entry.ts"));
		const checker = project?.checker;
		const module = file && checker?.getSymbolAtLocation(file);
		if (!checker || !module) throw new Error(`Could not load ${from} for <AutoTypeTable>.`);

		const exported = checker.getExportsOfModule(module).find((it) => it.name === name);
		if (!exported) throw new Error(`${from} has no export named ${name}.`);
		const symbol =
			exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
		const shape = shapeOf(ts, checker, symbol);
		if (!shape) throw new Error(`${name} in ${from} is not an object type or a component.`);

		const description = checker.getDocumentationCommentOfSymbol(symbol).trim();
		const table: TypeTable = {
			name,
			...(description ? { description } : {}),
			fields: checker.getPropertiesOfType(shape).map((it) => field(ts, checker, it)),
		};
		cache.set(key, table);
		return table;
	} finally {
		client.close();
	}
}
