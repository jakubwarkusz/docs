import { type ComponentProps, type ReactNode, useId } from "react";

type IconProps = ComponentProps<"svg">;

function Solid({ children, ...props }: IconProps & { children: ReactNode }) {
	const mask = `solid-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
	return (
		<svg viewBox="0 0 16 16" fill="none" aria-hidden {...props}>
			<mask id={mask}>
				<g
					fill="white"
					stroke="white"
					strokeWidth="1.5"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					{children}
				</g>
			</mask>
			<rect width="16" height="16" fill="currentColor" mask={`url(#${mask})`} />
		</svg>
	);
}

const arrowPath = "M3.25 8h9.5M8.75 4 12.75 8l-4 4";

export function ArrowRightIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d={arrowPath} />
		</Solid>
	);
}

export function CopyIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<rect x="5.5" y="2.25" width="8.25" height="8.25" rx="2" />
			<rect
				x="2.25"
				y="5.5"
				width="8.25"
				height="8.25"
				rx="2"
				fill="black"
				stroke="black"
				strokeWidth="4.5"
			/>
			<rect x="2.25" y="5.5" width="8.25" height="8.25" rx="2" />
		</Solid>
	);
}

export function CheckIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="m3.25 8.5 3.25 3.25 6.25-7.5" />
		</Solid>
	);
}

export function ChevronDownIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="m4 6 4 4 4-4" />
		</Solid>
	);
}

export function DownloadIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="M8 2.75v7.5M5 7.5l3 3 3-3M3 13.25h10" />
		</Solid>
	);
}

export function StarIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path d="m8 2.25 1.7 3.6 3.95.5-2.9 2.72.75 3.93L8 11.07 4.5 13l.75-3.93-2.9-2.72 3.95-.5Z" />
		</Solid>
	);
}

export function SearchIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="7.25" cy="7.25" r="4.5" fill="none" />
			<path fill="none" d="m10.5 10.5 3 3" />
		</Solid>
	);
}

export function GitHubIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path
				stroke="none"
				transform="translate(1 1) scale(0.875)"
				d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
			/>
		</Solid>
	);
}

export function NpmIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<rect x="2.25" y="2.25" width="11.5" height="11.5" rx="2" />
			<path
				fill="black"
				stroke="black"
				strokeWidth="0.6"
				d="M3.96 3.96h8.06v8.06h-1.59V5.54H7.65v6.48H3.96Z"
			/>
		</Solid>
	);
}

export function SunIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="8" cy="8" r="2.75" />
			<path
				fill="none"
				d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.58 3.58l1.06 1.06M11.36 11.36l1.06 1.06M3.58 12.42l1.06-1.06M11.36 4.64l1.06-1.06"
			/>
		</Solid>
	);
}

export function MoonIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path d="M13.25 9.75A5.5 5.5 0 0 1 6.25 2.75a5.5 5.5 0 1 0 7 7Z" />
		</Solid>
	);
}

export function PyPIIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path d="M8 2.25 13.25 5.1v5.8L8 13.75 2.75 10.9V5.1Z" />
			<path
				fill="none"
				stroke="black"
				strokeWidth="1.25"
				d="M2.75 5.1 8 8l5.25-2.9M8 8v5.75"
			/>
		</Solid>
	);
}
