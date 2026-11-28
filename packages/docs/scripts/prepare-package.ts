import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

type Manifest = Record<string, unknown> & { exports?: Record<string, string> };

/** `./src/docs/index.ts` → `./dist/docs/index`, the built file without its extension. */
function built(path: string): string {
	return path.replace(/^\.\/src\//, "./dist/").replace(/\.tsx?$/, "");
}

/**
 * The manifest that goes to npm. In the repository `exports` point at `src`, so the docs
 * site runs on the source; the published package points them at `dist`, with types next
 * to each file. Scripts and dev dependencies stay behind.
 */
export function createPublishManifest(manifest: Manifest): Manifest {
	const { scripts: _scripts, devDependencies: _devDependencies, ...published } = manifest;
	const exports: Record<string, unknown> = {};
	for (const [key, path] of Object.entries(manifest.exports ?? {})) {
		exports[key] = /\.tsx?$/.test(path)
			? { types: `${built(path)}.d.ts`, default: `${built(path)}.js` }
			: path.replace(/^\.\/src\//, "./dist/");
	}
	return { ...published, files: ["dist"], exports };
}

export async function preparePackage(root: string): Promise<string> {
	const manifest = JSON.parse(await readFile(resolve(root, "package.json"), "utf8")) as Manifest;
	const output = resolve(root, ".publish");
	await rm(output, { recursive: true, force: true });
	await mkdir(output, { recursive: true });
	await cp(resolve(root, "dist"), resolve(output, "dist"), { recursive: true });
	for (const file of ["README.md", "LICENSE"]) {
		await cp(resolve(root, "../..", file), resolve(output, file));
	}
	await writeFile(
		resolve(output, "package.json"),
		`${JSON.stringify(createPublishManifest(manifest), null, 2)}\n`,
	);
	return output;
}

if (import.meta.main) await preparePackage(resolve(import.meta.dirname, ".."));
