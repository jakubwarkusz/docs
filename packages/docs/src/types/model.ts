/**
 * The language-neutral shape every type adapter returns and `<AutoTypeTable>` draws: one
 * table per type, one row per field. A JSON file in this shape works for any language whose
 * tools can print their API (`rustdoc --output-format json`, `griffe dump`, `go doc`).
 */
export type TypeField = {
	name: string;
	/** The type written out as text, e.g. `"light" | "dark"`. */
	type: string;
	/** Value used when the field is left out, written as code, e.g. `"system"`. */
	default?: string;
	required: boolean;
	deprecated?: boolean;
	/** Version that added the field, e.g. `v2.1`. */
	since?: string;
	/** What it does; inline Markdown such as `code` is kept. */
	description?: string;
};

export type TypeTable = {
	name: string;
	description?: string;
	fields: TypeField[];
};

/** Where `<AutoTypeTable>` reads a type from. */
export type TypeSource = {
	/**
	 * A package or module path for TypeScript (`@wrksz/themes`, `./src/types.ts`), or a
	 * `.json` file of `TypeTable`s for any other language.
	 */
	from: string;
	/** Directory paths and packages resolve from; defaults to the working directory. */
	cwd?: string;
};
