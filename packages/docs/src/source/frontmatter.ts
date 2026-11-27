import { parse } from "yaml";
import { ContentError } from "./errors";

export type PageStatus = "new" | "beta" | "deprecated";

export type Frontmatter = {
	title: string;
	description?: string;
	navTitle?: string;
	external?: string;
	status?: PageStatus;
	hidden?: boolean;
	draft?: boolean;
	toc?: boolean;
	keywords?: string[];
	updated?: Date;
};

type Field = {
	type: "string" | "boolean" | "strings" | "date" | "status" | "url";
	required?: boolean;
};

const FIELDS: Record<keyof Frontmatter, Field> = {
	title: { type: "string", required: true },
	description: { type: "string" },
	navTitle: { type: "string" },
	external: { type: "url" },
	status: { type: "status" },
	hidden: { type: "boolean" },
	draft: { type: "boolean" },
	toc: { type: "boolean" },
	keywords: { type: "strings" },
	updated: { type: "date" },
};

const STATUSES: readonly PageStatus[] = ["new", "beta", "deprecated"];

function distance(a: string, b: string): number {
	const row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let previous = row[0] ?? 0;
		row[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const current = row[j] ?? 0;
			row[j] = Math.min(
				current + 1,
				(row[j - 1] ?? 0) + 1,
				previous + (a[i - 1] === b[j - 1] ? 0 : 1),
			);
			previous = current;
		}
	}
	return row[b.length] ?? 0;
}

function suggest(key: string): string {
	const names = Object.keys(FIELDS);
	const best = names
		.map((name) => ({ name, score: distance(key.toLowerCase(), name.toLowerCase()) }))
		.toSorted((a, b) => a.score - b.score)[0];
	return best && best.score <= 2 ? ` Did you mean "${best.name}"?` : "";
}

function check(file: string, key: string, field: Field, value: unknown): unknown {
	const fail = (expected: string) =>
		new ContentError(file, `"${key}" should be ${expected}, got ${JSON.stringify(value)}.`);
	switch (field.type) {
		case "string":
			if (typeof value !== "string" || value.trim() === "") throw fail("a non-empty string");
			return value.trim();
		case "boolean":
			if (typeof value !== "boolean") throw fail("true or false");
			return value;
		case "strings":
			if (!Array.isArray(value) || value.some((item) => typeof item !== "string"))
				throw fail("a list of strings");
			return value;
		case "date": {
			const date = value instanceof Date ? value : new Date(String(value));
			if (Number.isNaN(date.getTime())) throw fail("a date like 2026-11-27");
			return date;
		}
		case "status":
			if (!STATUSES.includes(value as PageStatus))
				throw fail(`one of ${STATUSES.map((s) => `"${s}"`).join(", ")}`);
			return value;
		case "url":
			if (typeof value !== "string" || !/^https?:\/\//.test(value))
				throw fail("an absolute http(s) URL");
			return value;
	}
}

export function splitFrontmatter(source: string): { data: string; body: string } {
	const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
	if (!match) return { data: "", body: source };
	return { data: match[1] ?? "", body: source.slice(match[0].length) };
}

export function parseFrontmatter(
	file: string,
	source: string,
): { data: Frontmatter; body: string } {
	const { data, body } = splitFrontmatter(source);
	let raw: unknown;
	try {
		raw = data ? parse(data) : {};
	} catch (error) {
		throw new ContentError(file, `frontmatter is not valid YAML. ${(error as Error).message}`);
	}
	if (raw === null || typeof raw !== "object" || Array.isArray(raw))
		throw new ContentError(file, "frontmatter should be a set of key: value pairs.");

	const result: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(raw)) {
		const field = FIELDS[key as keyof Frontmatter];
		if (!field)
			throw new ContentError(file, `"${key}" is not a frontmatter field.${suggest(key)}`);
		if (value === null || value === undefined) continue;
		result[key] = check(file, key, field, value);
	}
	for (const [key, field] of Object.entries(FIELDS)) {
		if (field.required && result[key] === undefined)
			throw new ContentError(file, `"${key}" is required.`);
	}
	return { data: result as Frontmatter, body };
}
