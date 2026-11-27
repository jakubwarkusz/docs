import type { ComponentType } from "react";
import { cn } from "../lib/cn";
import type { PageStatus } from "../source";
import { FlaskIcon, SparkIcon, WarningIcon } from "./icons";

const STATUS: Record<PageStatus, { label: string; Icon: ComponentType<{ className?: string }> }> = {
	new: { label: "New", Icon: SparkIcon },
	beta: { label: "Beta", Icon: FlaskIcon },
	deprecated: { label: "Deprecated", Icon: WarningIcon },
};

export function Status({
	status,
	iconOnly = false,
	className,
}: {
	status?: PageStatus;
	iconOnly?: boolean;
	className?: string;
}) {
	if (!status) return null;
	const { label, Icon } = STATUS[status];
	if (iconOnly) {
		return (
			<span
				title={label}
				className={cn(
					"inline-flex shrink-0 items-center text-fd-muted-foreground",
					className,
				)}
			>
				<Icon className="size-3.5 shrink-0" />
				<span className="sr-only">{label}</span>
			</span>
		);
	}
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center gap-1 text-xs text-fd-muted-foreground",
				className,
			)}
		>
			<Icon className="size-3.5 shrink-0" />
			{label}
		</span>
	);
}
