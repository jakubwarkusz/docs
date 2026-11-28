"use client";

import { Menu } from "@base-ui/react/menu";
import { type ReactNode, useRef } from "react";
import { useCopied } from "../lib/use-copied";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "../components/icons";
import { toast } from "../components/ui/toast";
import { usePackageManager, usePmReady, writePm } from "../lib/package-manager";
import { installCommands } from "../registry";
import { useSite } from "../site-context";

const CHEVRON = "ms-0.5 size-3.5";

function Parts({ pm, command, trigger }: { pm: string; command: string; trigger?: ReactNode }) {
	const rest = command.slice(pm.length).trimStart();
	return (
		<>
			<span aria-hidden className="me-[1ch] select-none text-(--code-muted)">
				$
			</span>
			{trigger ?? (
				<span className="flex items-center gap-0.5 text-(--code-command)">
					{pm}
					<ChevronDownIcon className={`${CHEVRON} text-fd-muted-foreground`} />
				</span>
			)}
			<code className="ms-[1ch] whitespace-pre text-(--code-arg)">{rest}</code>
		</>
	);
}

/** Switches the package manager and copies its command, so picking one is all it takes. */
async function pickAndCopy(
	registry: Parameters<typeof writePm>[0],
	manager: string,
	command: string,
) {
	writePm(registry, manager);
	try {
		await navigator.clipboard.writeText(command);
		toast.success("Copied to clipboard", {
			description: <code className="font-mono text-[0.8125rem]">{command}</code>,
		});
	} catch {
		toast.error("Could not copy", { description: "Select the command and copy it instead." });
	}
}

export function HeroInstall() {
	const field = useRef<HTMLDivElement>(null);
	const { package: pkg } = useSite();
	const pm = usePackageManager(pkg.registry);
	const ready = usePmReady();
	const commands = installCommands(pkg.registry, pkg.name);
	const longest = commands.reduce((a, b) => (b.command.length > a.command.length ? b : a));
	const command = commands.find((item) => item.manager === pm)?.command ?? "";
	const [copied, copy] = useCopied(() => navigator.clipboard.writeText(command));

	return (
		<div
			ref={field}
			data-pm-registry={pkg.registry.id}
			data-pm-ready={ready ? "" : undefined}
			className="panel-raised flex h-9 max-w-full min-w-0 items-center gap-2 rounded-[10px] ps-3.5 pe-1"
		>
			<span className="grid font-mono text-[13px]">
				<span aria-hidden className="invisible col-start-1 row-start-1 flex items-center">
					<Parts pm={longest.manager} command={longest.command} />
				</span>
				{/* The other managers, hidden, so a saved choice can show before hydration. */}
				{commands
					.filter((item) => item.manager !== pm)
					.map((item) => (
						<span
							key={item.manager}
							aria-hidden
							data-pm-text
							data-pm={item.manager}
							className="invisible col-start-1 row-start-1 flex items-center"
						>
							<Parts pm={item.manager} command={item.command} />
						</span>
					))}
				<span
					data-pm-text
					data-pm={pm}
					className="col-start-1 row-start-1 flex items-center"
				>
					<Parts
						pm={pm}
						command={command}
						trigger={
							<Menu.Root>
								<Menu.Trigger
									aria-label={`Package manager: ${pm}`}
									className="group flex items-center gap-0.5 rounded-sm text-(--code-command) outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
								>
									{pm}
									<ChevronDownIcon
										className={`${CHEVRON} text-fd-muted-foreground transition-[color,rotate] duration-150 ease-out group-hover:text-fd-foreground group-data-popup-open:rotate-180 group-data-popup-open:text-fd-foreground`}
									/>
								</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner
										anchor={field}
										side="bottom"
										align="start"
										sideOffset={6}
										className="z-50"
									>
										<Menu.Popup className="install-menu flex min-w-(--anchor-width) flex-col rounded-[14px] p-1.5 outline-none">
											<Menu.RadioGroup
												value={pm}
												onValueChange={(value: string) =>
													pickAndCopy(
														pkg.registry,
														value,
														commands.find(
															(item) => item.manager === value,
														)?.command ?? "",
													)
												}
											>
												{commands.map((item) => (
													<Menu.RadioItem
														key={item.manager}
														value={item.manager}
														closeOnClick
														className="install-menu-item"
													>
														<span className="flex-1">
															{item.command}
														</span>
														<Menu.RadioItemIndicator className="flex">
															<CheckIcon className="size-3.5" />
														</Menu.RadioItemIndicator>
													</Menu.RadioItem>
												))}
											</Menu.RadioGroup>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						}
					/>
				</span>
			</span>
			<button
				type="button"
				onClick={copy}
				aria-label={copied ? "Copied" : "Copy command"}
				className="flex size-7 shrink-0 items-center justify-center rounded-md text-fd-muted-foreground outline-none transition-colors duration-150 hover:bg-fd-accent hover:text-fd-foreground focus-visible:ring-2 focus-visible:ring-fd-ring active:scale-96"
			>
				<span className="swap size-4">
					<CopyIcon data-active={copied ? undefined : ""} className="size-4" />
					<CheckIcon data-active={copied ? "" : undefined} className="size-4" />
				</span>
			</button>
		</div>
	);
}
