import { defineConfig } from "tsdown";

/** One entry per public subpath in `package.json` `exports`. */
const ENTRIES = [
	"src/index.ts",
	"src/docs/index.ts",
	"src/fonts.ts",
	"src/home/index.ts",
	"src/llms.ts",
	"src/next.ts",
	"src/og.tsx",
	"src/root.tsx",
	"src/seo/index.ts",
	"src/source/index.ts",
	"src/typography.tsx",
];

export default defineConfig({
	entry: ENTRIES,
	format: "esm",
	platform: "node",
	root: "src",
	fixedExtension: false,
	// One output file per source file, so each keeps its own "use client".
	unbundle: true,
	dts: true,
	// Unbundled output keeps every "use client" in place, so the bundler's warning about it is noise.
	inputOptions: {
		onLog(level, log, handler) {
			if (log.code === "MODULE_LEVEL_DIRECTIVE") return;
			handler(level, log);
		},
	},
	copy: [
		{ from: "src/styles.css", to: "dist" },
		{ from: "src/fonts", to: "dist" },
	],
});
