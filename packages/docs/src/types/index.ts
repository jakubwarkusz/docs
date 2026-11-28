import { readJson } from "./json";
import type { TypeSource, TypeTable } from "./model";
import { readTypeScript } from "./typescript";

export type { TypeField, TypeSource, TypeTable } from "./model";
export { readJson } from "./json";
export { readTypeScript } from "./typescript";

/** Reads a type through the adapter its source calls for: JSON for `.json`, TypeScript otherwise. */
export function readType(source: TypeSource, name: string): TypeTable {
	return source.from.endsWith(".json")
		? readJson(source.from, name, source.cwd)
		: readTypeScript(source.from, name, source.cwd);
}
