import { describe, expect, it } from "vitest";
import { changelogMarkdown, changelogRepo, isLegacy, isMajor, parseChangelog } from "./parse";

const LOG = `# Changelog

Intro text.

## [Unreleased]

## [1.0.0] - 2026-11-28

### Breaking Changes

- *(themes)* [**breaking**] Drop the \`storage\` option ([aaaaaaa](https://github.com/acme/lib/commit/aaaaaaa1))

### Added

- *(docs)* Add a changelog page by [@sam](https://github.com/sam) ([bbbbbbb](https://github.com/acme/lib/commit/bbbbbbb1))
- Support a long line that
  wraps onto the next ([ccccccc](https://github.com/acme/lib/commit/ccccccc1))

## [0.9.0] - 2026-10-01

### Fixed

- *(core)* Fix #12 by [@sam](https://github.com/sam) ([ddddddd](https://github.com/acme/lib/commit/ddddddd1))

[1.0.0]: https://github.com/acme/lib/compare/v0.9.0..v1.0.0
[0.9.0]: https://github.com/acme/lib/tree/v0.9.0
`;

describe("parseChangelog", () => {
	const releases = parseChangelog(LOG);

	it("reads releases newest first and leaves out empty ones", () => {
		expect(releases.map((release) => [release.id, release.version, release.date])).toEqual([
			["v1-0-0", "1.0.0", "2026-11-28"],
			["v0-9-0", "0.9.0", "2026-10-01"],
		]);
		expect(releases[0]?.url).toBe("https://github.com/acme/lib/compare/v0.9.0..v1.0.0");
	});

	it("splits scope, breaking, text, author and commit, joining wrapped lines", () => {
		const [breaking, added] = releases[0]?.groups ?? [];
		expect(breaking?.items[0]).toEqual({
			scope: "themes",
			breaking: true,
			text: "Drop the `storage` option",
			commit: { hash: "aaaaaaa", url: "https://github.com/acme/lib/commit/aaaaaaa1" },
		});
		expect(added?.items[1]?.text).toBe("Support a long line that wraps onto the next");
	});

	it("marks only the first change each person made as their first contribution", () => {
		const later = releases[0]?.groups[1]?.items[0]?.author;
		const earlier = releases[1]?.groups[0]?.items[0]?.author;
		expect(earlier).toEqual({ login: "sam", url: "https://github.com/sam", first: true });
		expect(later?.first).toBe(false);
	});

	it("finds the repository and tells major and legacy releases apart", () => {
		expect(changelogRepo(releases)).toEqual({ owner: "acme", repo: "lib" });
		expect(releases.map((release) => [isMajor(release), isLegacy(release)])).toEqual([
			[true, false],
			[false, true],
		]);
	});

	it("writes the releases back as Markdown for agents", () => {
		expect(changelogMarkdown(releases.slice(1))).toBe(
			[
				"## 0.9.0",
				"",
				"2026-10-01 · [Compare](https://github.com/acme/lib/tree/v0.9.0)",
				"",
				"### Fixed",
				"",
				"- **core:** Fix #12 by [@sam](https://github.com/sam) (first contribution) ([ddddddd](https://github.com/acme/lib/commit/ddddddd1))",
			].join("\n"),
		);
	});
});
