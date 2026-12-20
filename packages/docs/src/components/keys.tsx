import { Shortcut } from "./ui/kbd";

/**
 * A keyboard shortcut inside a sentence, drawn as keys for the reader's system: `mod` is
 * Command on a Mac and Control elsewhere. Steps of a sequence are separated by spaces.
 *
 * ```mdx
 * Press <Kbd keys="mod+k" /> to search, or <Kbd keys="g d" /> to open the docs.
 * ```
 */
export function Kbd({ keys }: { keys: string }) {
	return <Shortcut keys={keys} size="sm" className="relative -top-px mx-0.5 align-middle" />;
}
