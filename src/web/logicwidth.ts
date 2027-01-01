/**
 * How wide a block of the logic has to be for its words (v0.9 E863, ruled 31 Dec 2026, 19:13: "some details don't even read at all"): its
 * name, what's small beside it and its way to its sheet, in the letters the page has. Nothing's cut: where they come to more
 * than the window, it's scrolled.
 */
import type { Chip } from "../core/logicsaid";

let pen: CanvasRenderingContext2D | null | undefined;
const known = new Map<string, number>();
/** A few words in px, in the page's own letters. */
export function textWidth(s: string, font: string): number {
  const k = `${font} ${s}`;
  let w = known.get(k);
  if (w === undefined) {
    pen ??= document.createElement("canvas").getContext("2d");
    if (!pen) return s.length * 7;
    pen.font = `${font} ${getComputedStyle(document.body).fontFamily}`;
    known.set(k, (w = pen.measureText(s).width));
  }
  return w;
}
/** Its ↗ with the sheet it goes to: none for one that's here, whose ↗ is over its end under the pointer. */
export const gotoWidth = (g: { page: number; away: boolean } | undefined): number => (g?.away ? Math.ceil(textWidth(`↗${g.page}`, "11.5px")) + 8 : 0);
export function blockWidth(k: Pick<Chip, "main" | "state" | "has" | "not">, small: string, g: { page: number; away: boolean } | undefined): number {
  const not = k.not ? textWidth(k.has ? "no" : "not", "700 12px") + 8 : 0;
  const name = textWidth(k.main, "600 12px") + (k.state ? textWidth(` ${k.state}`, "600 12px") : 0) + not;
  // Its edges, 9 px before its name, 7 px between, a pixel over for the letters' own rounding.
  return Math.ceil(2 + 9 + name + (small ? 7 + textWidth(small, "11px") : 0) + gotoWidth(g) + 5 + 1);
}
