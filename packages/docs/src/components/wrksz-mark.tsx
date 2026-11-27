import type { ComponentProps } from "react";

export function WrkszMark(props: ComponentProps<"svg">) {
	return (
		<svg viewBox="0 0 1280 720" fill="currentColor" aria-hidden {...props}>
			<path d="m-0.15 15.82l599.08 698.44c92.49-57.45 101.23-222.34 100.38-325.3-0.23-10.56 12.93-15.56 19.8-7.54 163.32 223 403.42 67.44 402.85 50.95l-115.56-134.73c-5.76-6.71-0.96-17.06 7.88-17.06 314.51-0.13 262.52-280.48 262.52-280.48h-309.09v252.43l-216.52-252.43h-359.14l270.26 315.07-5.86 74.97-321.07-374.32z" />
		</svg>
	);
}
