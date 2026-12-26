/**
 * A terminal block as a builder picks it (v0.9 E478, ruled 25 Dec 2026, 17:52: "the builder knows exactly what terminal
 * and in what order"): everything that sets one block apart from another, in words, worked out from its setup and never
 * typed. The pack's strip steps name every block by it, on its line and in its pick list.
 */
import type { TermConnection, TermFn } from "./model";
import { terminalColourName } from "./devices";
import { FN_WORDS, blockCode, sizeKey, stackOf, termSize } from "./termrules";

/** What a block's words are read from: its levels, upper first, and whether its levels are linked. */
export interface NamedBlock {
  levels: readonly { fn: TermFn; conns?: 3 | 4; twoOn?: "panel" }[];
  linked?: true;
}
/** What a block's setup says (`blockSetup`): its connection, size and colour code. */
export interface NamedSetup {
  connection: TermConnection;
  size: number;
  colour: string;
}

/** The level that's an earth foot rather than a level of its own (the review's §5.6), or -1. */
const footOf = (b: NamedBlock, s: NamedSetup): number => (stackOf(b.levels.map((l) => l.fn), s.connection, s.size)?.foot ? b.levels.length - 1 : -1);

/**
 * A block in words (v0.9 E478): its levels, upper first as the window and the bill say them, an earth foot after them;
 * its connection; its size; its connections where a level takes three (which side has two) or four; linked levels; its
 * colour. *Fused / Feed-through, push-in, 2.5 mm², black*; *Feed-through, push-in, 2.5 mm², 3 connections, two on the
 * field side, beige*; *Disconnect / Feed-through with PE foot, screw, 4 mm², beige*.
 */
export function blockWords(b: NamedBlock, s: NamedSetup): string {
  const foot = footOf(b, s);
  const levels = b.levels.filter((_, i) => i !== foot);
  const many = levels.find((l) => l.conns === 3 || l.conns === 4);
  const conns = !many ? "" : many.conns === 4 ? "4 connections" : `3 connections, two on the ${many.twoOn === "panel" ? "panel" : "field"} side`;
  return [
    `${levels.map((l) => FN_WORDS[l.fn]).join(" / ")}${foot >= 0 ? " with PE foot" : ""}`,
    s.connection === "screw" ? "screw" : "push-in",
    `${sizeKey(termSize(s.size))} mm²`,
    conns,
    b.linked ? "levels linked" : "",
    terminalColourName(s.colour).toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
}

export { blockCode };

/** A block as it's named wherever it's listed (v0.9 E490): its code, then its words. */
export const blockTitle = (b: NamedBlock, s: NamedSetup): string => `${blockCode(b, s)} · ${blockWords(b, s)}`;
