import Link from "next/link";
import { WrkszMark } from "../components/wrksz-mark";
import { registryLabel, registryUrl } from "../registry";
import { githubUrl, type Site } from "../site";
import { Caption } from "../typography";

const YEAR = new Date().getFullYear();

const LINK =
	"w-fit rounded-sm text-fd-foreground outline-none transition-colors duration-200 ease-out hover:text-fd-muted-foreground focus-visible:ring-2 focus-visible:ring-fd-ring";

const MUTED_LINK =
	"rounded-sm outline-none transition-colors duration-200 ease-out hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring";

function external(href: string) {
	return href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

export function Footer({ site }: { site: Site }) {
	const COLUMNS = [
		{ label: "Guides", links: [{ label: "Getting started", href: "/docs" }] },
		...(site.footer ?? []),
		{
			label: "Project",
			links: [
				{ label: "GitHub", href: githubUrl(site) },
				{ label: registryLabel(site.package), href: registryUrl(site.package) },
			],
		},
	];

	return (
		<footer className="grid w-full max-w-4xl grid-cols-2 gap-x-6 gap-y-10 pt-12 pb-10 text-sm sm:flex sm:items-start sm:gap-16">
			<Link
				href="/"
				aria-label={`${site.name} home`}
				className="col-span-2 w-fit self-start rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-fd-ring sm:me-auto"
			>
				<WrkszMark className="mt-0.5 h-4 w-7 text-fd-foreground" />
			</Link>
			{COLUMNS.map((column) => (
				<nav key={column.label} aria-label={column.label}>
					<Caption className="mb-1">{column.label}</Caption>
					<ul className="flex flex-col gap-1">
						{column.links.map((link) => (
							<li key={link.href}>
								<Link href={link.href} {...external(link.href)} className={LINK}>
									{link.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>
			))}
			<div className="col-span-2 flex flex-col gap-1 sm:items-end sm:ps-8">
				<Caption>MIT License</Caption>
				<Caption>
					© {YEAR}{" "}
					<a
						href="https://wrksz.dev"
						{...external("https://wrksz.dev")}
						className={MUTED_LINK}
					>
						wrksz.dev
					</a>
				</Caption>
			</div>
		</footer>
	);
}
