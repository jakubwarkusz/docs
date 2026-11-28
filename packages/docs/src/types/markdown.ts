import type { TypeField } from "./model";

const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll("\n", " ");
const code = (text: string) => `\`${cell(text)}\``;

/** The fields as the same four-column Markdown table `<Props>` exports to. */
export function typeTableMarkdown(fields: TypeField[]): string {
	const rows = fields.map((field) => {
		const flags = [
			field.required ? "Required." : "",
			field.deprecated ? "Deprecated." : "",
			field.since ? `Since ${field.since}.` : "",
		].filter(Boolean);
		const description = [...flags, field.description ?? ""].filter(Boolean).join(" ");
		return `| ${code(field.name)} | ${code(field.type)} | ${field.default ? code(field.default) : ""} | ${cell(description)} |`;
	});
	return ["| Name | Type | Default | Description |", "| - | - | - | - |", ...rows].join("\n");
}
