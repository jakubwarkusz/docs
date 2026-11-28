import type { TypeTable } from "../types/model";
import { InlineText } from "./inline-text";
import { Prop, Props } from "./props";

/** Splits `"themes, storage"` into names; empty when left out. */
export const nameList = (value: string | undefined): string[] =>
	(value ?? "")
		.split(",")
		.map((it) => it.trim())
		.filter(Boolean);

/** The fields to show after `only` and `omit`, in the order the type declares them. */
export function visibleFields(table: TypeTable, only?: string, omit?: string) {
	const keep = nameList(only);
	const drop = nameList(omit);
	return table.fields.filter(
		(field) => (!keep.length || keep.includes(field.name)) && !drop.includes(field.name),
	);
}

/**
 * A props table read from the code instead of written by hand, so it cannot drift from the
 * types. Draws the same `<Props>` as a hand-written table. `source.render` fills in `table`
 * from `name` and `from` (or the source's `types.from`); a page compiled without it renders
 * nothing.
 *
 * ```mdx
 * <AutoTypeTable name="ThemeProviderProps" from="@wrksz/themes" omit="children" />
 * <AutoTypeTable name="Settings" from="api/python.json" />
 * ```
 */
export function AutoTypeTable({
	table,
	only,
	omit,
}: {
	/** Exported type, interface or component to read. */
	name?: string;
	/** Package, module path or `.json` file; defaults to the source's `types.from`. */
	from?: string;
	/** Comma-separated fields to show, e.g. `"themes, storage"`. */
	only?: string;
	/** Comma-separated fields to leave out, e.g. `"children"`. */
	omit?: string;
	/** The resolved type; filled in by `source.render`. */
	table?: TypeTable;
}) {
	if (!table) return null;
	return (
		<Props>
			{visibleFields(table, only, omit).map((field) => (
				<Prop
					key={field.name}
					name={field.name}
					type={field.type}
					required={field.required}
					{...(field.default ? { default: field.default } : {})}
					{...(field.deprecated ? { deprecated: true } : {})}
					{...(field.since ? { since: field.since } : {})}
				>
					{field.description ? <InlineText>{field.description}</InlineText> : null}
				</Prop>
			))}
		</Props>
	);
}
