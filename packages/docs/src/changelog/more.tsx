"use client";

import { Children, cloneElement, isValidElement, type ReactNode, useState } from "react";

/**
 * A list that shows its first `limit` items and a button for the rest, so one long release
 * does not bury the next. The hidden items stay in the HTML for search and agents.
 */
export function More({
	limit,
	className,
	buttonClassName,
	children,
}: {
	limit: number;
	className?: string;
	buttonClassName?: string;
	children: ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const items = Children.toArray(children);
	const hidden = items.length - limit;

	return (
		<>
			<ul className={className}>
				{items.map((item, index) =>
					open ||
					index < limit ||
					hidden <= 1 ||
					!isValidElement<{ hidden?: boolean }>(item)
						? item
						: cloneElement(item, { hidden: true }),
				)}
			</ul>
			{hidden > 1 && !open ? (
				<button type="button" onClick={() => setOpen(true)} className={buttonClassName}>
					Show {hidden} more
				</button>
			) : null}
		</>
	);
}
