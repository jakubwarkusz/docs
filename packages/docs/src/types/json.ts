import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { TypeTable } from "./model";

const cache = new Map<string, TypeTable[]>();

/**
 * Reads one table from a JSON file of `TypeTable`s, either an array or an object keyed by
 * name. This is the way in for languages without a built-in adapter: print the API with the
 * language's own tool and map it to this shape in a small script.
 */
export function readJson(file: string, name: string, cwd = process.cwd()): TypeTable {
	const path = resolve(cwd, file);
	let tables = cache.get(path);
	if (!tables) {
		const data = JSON.parse(readFileSync(path, "utf8")) as
			| TypeTable[]
			| Record<string, TypeTable>;
		tables = Array.isArray(data)
			? data
			: Object.entries(data).map(([key, table]) => ({ ...table, name: table.name ?? key }));
		cache.set(path, tables);
	}
	const table = tables.find((it) => it.name === name);
	if (!table) throw new Error(`${file} has no type named ${name}.`);
	return table;
}
