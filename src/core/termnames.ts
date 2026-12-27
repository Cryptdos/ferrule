/**
 * A terminal block as a builder picks it (v0.9 E478, ruled 25 Dec 2026, 17:52: "the builder knows exactly what terminal
 * and in what order"): everything that sets one block apart from another, in words, worked out from its setup and never
 * typed. The pack's strip steps name every block by it, on its line and in its pick list, by its words alone since
 * v0.9 E491 (ruled 26 Dec 2026, 12:07: the code beside them was redundant), as the Terminals window's hover and page do.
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
 * A block in words (v0.9 E478), in the order it's picked in (v0.9 E491, ruled 26 Dec 2026, 12:07: "what are we picking?
 * Well, we're picking from the push-in terminal family"): its family; what it is, its levels' functions, upper first as
 * the window and the code say them, its levels said by them, an earth foot after them; its connections where a level
 * takes three (which side has two) or four; linked levels; then its size; then its colour. *Push-in, fused /
 * feed-through, 2.5 mm², black*; *Push-in, feed-through, 3 connections, two on the field side, 2.5 mm², beige*; *Screw
 * disconnect / feed-through with PE foot, 4 mm², beige*.
 */
export function blockWords(b: NamedBlock, s: NamedSetup): string {
  const foot = footOf(b, s);
  const levels = b.levels.filter((_, i) => i !== foot);
  const many = levels.find((l) => l.conns === 3 || l.conns === 4);
  const conns = !many ? "" : many.conns === 4 ? "4 connections" : `3 connections, two on the ${many.twoOn === "panel" ? "panel" : "field"} side`;
  return [
    // A comma after its family since v0.9 E573: *Push-in, feed-through*.
    `${s.connection === "screw" ? "Screw" : "Push-in"}, ${levels.map((l) => FN_WORDS[l.fn].toLowerCase()).join(" / ")}${foot >= 0 ? " with PE foot" : ""}`,
    conns,
    b.linked ? "levels linked" : "",
    `${sizeKey(termSize(s.size))} mm²`,
    terminalColourName(s.colour).toLowerCase(),
  ]
    .filter(Boolean)
    .join(", ");
}

export { blockCode };
