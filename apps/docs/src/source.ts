import { createSource } from "@wrksz/docs/source";

export const source = createSource({
	dir: "content/docs",
	changelog: "../../CHANGELOG.md",
});
