/**
 * The box in *Characters and fields* that words are built in (v0.9 E840, ruled 31 Dec 2026, 14:27): a character or a field's
 * code clicked goes in where the cursor is, what's between is typed, and what's in it is what's copied. Pasted somewhere, it's
 * been used: the next click starts afresh, and what was there stays under the box to be had again.
 */
export interface CharBox {
  text: string;
  /** Where the cursor is, or what's picked: what's put in goes there. */
  from: number;
  to: number;
  /** It's been pasted, or gone to paste, somewhere else. */
  used: boolean;
  /** The last few built, the newest first. */
  past: readonly string[];
}
/** How many of the last built stay under it. */
export const KEPT = 5;
export const newBox = (): CharBox => ({ text: "", from: 0, to: 0, used: false, past: [] });

const signs = (s: string) => [...s].length;
/** What was built kept under the box: not a character alone, which is in the list, nor one kept already, which goes first again. */
const kept = (b: CharBox): readonly string[] => (signs(b.text.trim()) > 1 ? [b.text, ...b.past.filter((p) => p !== b.text)].slice(0, KEPT) : b.past);

/** A character or a field's code put in where the cursor is; into an empty box where the last was used. */
export function putIn(b: CharBox, what: string): CharBox {
  if (b.used) return { text: what, from: what.length, to: what.length, used: false, past: kept(b) };
  const at = b.from + what.length;
  return { ...b, text: b.text.slice(0, b.from) + what + b.text.slice(b.to), from: at, to: at };
}
/** Typed in, or the cursor put somewhere in it: carried on with. */
export const typedIn = (b: CharBox, text: string, from: number, to: number): CharBox => ({ ...b, text, from, to, used: false });
/** One of the last built had again, in place of what's there. */
export const backTo = (b: CharBox, text: string): CharBox => ({ text, from: text.length, to: text.length, used: false, past: [text, ...kept(b).filter((p) => p !== text)].slice(0, KEPT) });
/** Emptied by hand. */
export const cleared = (b: CharBox): CharBox => ({ ...newBox(), past: kept(b) });
export const usedNow = (b: CharBox): CharBox => (b.text && !b.used ? { ...b, used: true } : b);
