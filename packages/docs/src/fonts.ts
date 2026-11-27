import localFont from "next/font/local";

const inter = localFont({
	src: [
		{ path: "./fonts/Inter.woff2", weight: "100 900", style: "normal" },
		{ path: "./fonts/Inter-Italic.woff2", weight: "100 900", style: "italic" },
	],
	variable: "--font-inter",
	display: "swap",
});

const ioskeleyMono = localFont({
	src: [
		{ path: "./fonts/IoskeleyMono-Regular.woff2", weight: "400", style: "normal" },
		{ path: "./fonts/IoskeleyMono-Bold.woff2", weight: "700", style: "normal" },
		{ path: "./fonts/IoskeleyMono-Italic.woff2", weight: "400", style: "italic" },
	],
	variable: "--font-ioskeley-mono",
	display: "swap",
});

export const fontVariables: string = `${inter.variable} ${ioskeleyMono.variable}`;
