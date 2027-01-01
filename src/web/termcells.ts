/** What the Terminals window's table says of a terminal (v0.9 E917): its kind, and what's on each side of it. */
import type { TerminalDoes } from "../core/schedules";
import { inkOn } from "../core/termdraw";
import type { TableRow } from "../core/termtable";
import type { GCell } from "./gridtypes";

type Thing = NonNullable<GCell["several"]>[number];

/** A cell of several things: its text them on one line; the one it holds, where it's a supply's, as a chip of its own. */
export const listed = (things: Thing[]): GCell => {
  const one = things.length === 1 ? things[0]! : "";
  return { text: things.map((x) => (typeof x === "string" ? x : x.text)).join(", "), several: things, ...(typeof one === "string" ? {} : { chip: one }) };
};

/** A block's or a level's kind, with its connections where it takes more than one wire a side: *Feed-through, 3 connections*. */
export const kindCell = (r: Pick<TableRow, "what" | "conns">): GCell => ({ ...listed([r.what, ...(r.conns ? [`${r.conns} connections`] : [])]), editValue: r.what });

/**
 * A terminal's two sides, in the *Terminals* schedule's words (E916): the parts its wires end at, and on its panel side the
 * supply it's on last, as a chip in its colour.
 */
export function sideCells(d: TerminalDoes | undefined, colourOf: (code: string | undefined) => string): { field: GCell; panel: GCell } {
  const fill = colourOf(d?.supply?.colour);
  return { field: listed(d?.field ?? []), panel: listed([...(d?.panel ?? []), ...(d?.supply ? [{ text: d.supply.name, fill, ink: inkOn(fill) }] : [])]) };
}
