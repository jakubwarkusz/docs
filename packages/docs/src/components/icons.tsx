import { type ComponentProps, type ReactNode, useId } from "react";

type IconProps = ComponentProps<"svg">;

const hole = { fill: "black", stroke: "none" } as const;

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
			<path
				stroke="none"
				transform="translate(2.25 2.25) scale(0.479)"
				d="M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095m9.656 4.364v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088"
			/>
		</Solid>
	);
}

export function ArrowUpRightIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="M3.75 12.25 11.75 4.25M5.75 3.75h6.5v6.5" />
		</Solid>
	);
}

export function SparkIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path d="M6.75 2.5c.4 2.9 1.35 3.85 4.25 4.25-2.9.4-3.85 1.35-4.25 4.25-.4-2.9-1.35-3.85-4.25-4.25 2.9-.4 3.85-1.35 4.25-4.25Z" />
			<path fill="none" d="M12.25 10.5v3M10.75 12h3" />
		</Solid>
	);
}

export function FlaskIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path
				fill="none"
				d="M5.5 2.25h5M6.5 2.25v3.5l-3.75 6a1.25 1.25 0 0 0 1.07 1.75h8.36a1.25 1.25 0 0 0 1.07-1.75l-3.75-6v-3.5"
			/>
			<path d="M4.3 9.25h7.4l1.55 2.5a1.25 1.25 0 0 1-1.07 1.75H3.82a1.25 1.25 0 0 1-1.07-1.75Z" />
		</Solid>
	);
}

export function WarningIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path
				stroke="none"
				d="M6.7 2.25a1.5 1.5 0 0 1 2.6 0l5.45 9.5A1.5 1.5 0 0 1 13.45 14H2.55a1.5 1.5 0 0 1-1.3-2.25Z"
			/>
			<rect x="7.25" y="5.4" width="1.5" height="3.4" rx="0.75" {...hole} />
			<circle cx="8" cy="11" r="0.9" {...hole} />
		</Solid>
	);
}

export function InfoIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="8" cy="8" r="6.5" stroke="none" />
			<circle cx="8" cy="5.35" r="0.9" {...hole} />
			<rect x="7.25" y="7.25" width="1.5" height="4.25" rx="0.75" {...hole} />
		</Solid>
	);
}

export function SuccessIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="8" cy="8" r="6.5" stroke="none" />
			<path fill="none" stroke="black" d="m5.25 8.25 1.85 1.85 3.65-4.35" />
		</Solid>
	);
}

export function DangerIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="8" cy="8" r="6.5" stroke="none" />
			<rect x="7.25" y="4.25" width="1.5" height="4.5" rx="0.75" {...hole} />
			<circle cx="8" cy="10.85" r="0.9" {...hole} />
		</Solid>
	);
}

export function SpinnerIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" />
		</Solid>
	);
}

export function RetryIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path
				fill="none"
				d="M13.25 8.1a5.25 5.25 0 1 1-5.25-5.25c1.47 0 2.88.58 3.93 1.6l1.32 1.65M13.25 2.6v3.5h-3.5"
			/>
		</Solid>
	);
}

export function CloseIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path fill="none" d="m3.75 3.75 8.5 8.5m0-8.5-8.5 8.5" />
		</Solid>
	);
}

/** A page of text: a filled sheet with three lines cut out of it. */
export function PageIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<rect x="3" y="1.5" width="10" height="13" rx="2.25" stroke="none" />
			<path fill="none" stroke="black" d="M5.75 5.5h4.5M5.75 8h4.5M5.75 10.5h2.5" />
		</Solid>
	);
}

export function HashIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<path
				fill="none"
				d="M6.75 3.25 5.5 12.75M10.5 3.25l-1.25 9.5M3.5 6.25h9.25M3.25 9.75h9.25"
			/>
		</Solid>
	);
}

export function ZoomInIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="7.25" cy="7.25" r="4.5" fill="none" />
			<path fill="none" d="m10.5 10.5 3 3M5.5 7.25h3.5M7.25 5.5v3.5" />
		</Solid>
	);
}

export function ZoomOutIcon(props: IconProps) {
	return (
		<Solid {...props}>
			<circle cx="7.25" cy="7.25" r="4.5" fill="none" />
			<path fill="none" d="m10.5 10.5 3 3M5.5 7.25h3.5" />
		</Solid>
	);
}
