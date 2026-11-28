import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ImageResponse } from "next/og";
import type { Site } from "./site";
import { OG_FILE } from "./seo/url";
import type { Source } from "./source";

/** Size of every generated image, the one Open Graph and X expect. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

const FILE = OG_FILE;

// The docs' own dark palette (`styles.css`), in hex because satori reads no oklch.
const INK = "#ededed";
const MUTED = "#a3a3a3";
const FAINT = "#5f5f5f";
const GROUND = "#111111";
const PANEL = "#191919";
const RING = "#2a2a2a";

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 500 }[]> | undefined;

/**
 * Inter in static TTF, since satori reads no WOFF2; loaded once per server. The paths are
 * spelled out so bundlers can see and copy both files.
 */
function loadFonts() {
	const files = [
		{ url: new URL("./fonts/og/Inter-Regular.ttf", import.meta.url), weight: 400 as const },
		{ url: new URL("./fonts/og/Inter-Medium.ttf", import.meta.url), weight: 500 as const },
	];
	fonts ??= Promise.all(
		files.map(async ({ url, weight }) => ({
			name: "Inter",
			data: await readFile(fileURLToPath(url)),
			weight,
		})),
	);
	return fonts;
}

function Mark() {
	return (
		<svg width="56" height="32" viewBox="0 0 1280 720" fill={INK}>
			<path d="m-0.15 15.82l599.08 698.44c92.49-57.45 101.23-222.34 100.38-325.3-0.23-10.56 12.93-15.56 19.8-7.54 163.32 223 403.42 67.44 402.85 50.95l-115.56-134.73c-5.76-6.71-0.96-17.06 7.88-17.06 314.51-0.13 262.52-280.48 262.52-280.48h-309.09v252.43l-216.52-252.43h-359.14l270.26 315.07-5.86 74.97-321.07-374.32z" />
		</svg>
	);
}

/**
 * One card, drawn like a docs page: the brand on top, then where the page sits, its title
 * and its description, all on a panel inside the dark ground.
 */
function Card({
	site,
	trail,
	title,
	description,
}: {
	site: Site;
	trail: string | undefined;
	title: string;
	description: string | undefined;
}) {
	return (
		<div
			style={{
				display: "flex",
				width: "100%",
				height: "100%",
				padding: 32,
				background: GROUND,
				fontFamily: "Inter",
			}}
		>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					width: "100%",
					height: "100%",
					padding: "56px 64px",
					borderRadius: 28,
					background: PANEL,
					border: `1px solid ${RING}`,
				}}
			>
				<div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30 }}>
					<Mark />
					<span style={{ color: FAINT }}>/</span>
					<span style={{ color: INK, fontWeight: 500 }}>{site.name}</span>
				</div>
				<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
					{trail ? <span style={{ fontSize: 28, color: MUTED }}>{trail}</span> : null}
					<span
						style={{
							fontSize: title.length > 32 ? 64 : 76,
							fontWeight: 500,
							lineHeight: 1.08,
							letterSpacing: "-0.02em",
							color: INK,
						}}
					>
						{title}
					</span>
					{description ? (
						<span
							style={{
								fontSize: 30,
								lineHeight: 1.4,
								color: MUTED,
								maxWidth: 900,
								lineClamp: 2,
								display: "block",
							}}
						>
							{description}
						</span>
					) : null}
				</div>
			</div>
		</div>
	);
}

/**
 * A route that draws an Open Graph image for the home page and every docs page at build
 * time. Mount it at `app/og/[[...path]]/route.tsx` and set `ogImages: true` in
 * `defineSite`, so `siteMetadata` and `pageMetadata` point at these files.
 *
 * ```ts
 * export const { GET, generateStaticParams } = createOgRoute(site, source);
 * ```
 */
export function createOgRoute(site: Site, source: Source) {
	function generateStaticParams(): { path: string[] }[] {
		return [
			{ path: [FILE] },
			...source.pages().map((page) => ({ path: ["docs", ...page.slugs, FILE] })),
		];
	}

	async function GET(
		_request: Request,
		{ params }: { params: Promise<{ path?: string[] }> },
	): Promise<Response> {
		const path = (await params).path ?? [];
		if (path.at(-1) !== FILE) return new Response("Not found", { status: 404 });
		const slugs = path.slice(0, -1);

		let card: Parameters<typeof Card>[0];
		if (!slugs.length) {
			card = {
				site,
				trail: undefined,
				title: site.package.name,
				description: site.description,
			};
		} else if (slugs[0] === "docs") {
			const page = source.page(slugs.slice(1));
			if (!page) return new Response("Not found", { status: 404 });
			const trail = source
				.breadcrumbs(page)
				.map((crumb) => crumb.title)
				.join(" / ");
			card = {
				site,
				trail: trail || undefined,
				title: page.data.title,
				description: page.data.description,
			};
		} else {
			return new Response("Not found", { status: 404 });
		}

		return new ImageResponse(<Card {...card} />, { ...OG_SIZE, fonts: await loadFonts() });
	}

	return { GET, generateStaticParams };
}
