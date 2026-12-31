/**
 * Where a spreadsheet's lines land as they're pasted on a grid's rows (E705's, shared since E792): one cell or a block fills
 * what's picked, over and over where that's bigger; rows picked here and there take it each; what runs past the last row is
 * more rows.
 */
import type { GGroup, GPick, GRow } from "./gridtypes";

export interface PasteAt {
  row?: GRow;
  group: GGroup;
  col: string;
  picked?: GPick;
  shown?: GRow[];
  whole?: GRow[];
  cut?: { row: GRow; col: string; value: string }[];
  own?: true;
}
export interface Landing<C extends string> {
  sets: { row: GRow; col: C; value: string }[];
  past: string[][];
  keys: C[];
}
export function landing<C extends string>(lines: string[][], at: PasteAt, columns: readonly C[]): Landing<C> {
  const pr = at.picked?.rows.map((x) => x.row) ?? [];
  const pc = (at.picked?.cols ?? []) as C[];
  const shown = at.shown ?? [];
  const [h, w] = [lines.length, Math.max(...lines.map((l) => l.length))];
  const r0 = shown.indexOf(pr[0] ?? at.row!);
  const keys = columns.slice(Math.max(0, columns.indexOf(pc[0] ?? (at.col as C))));
  const tall = pr.length > h && pr.length % h === 0 ? pr.length : h;
  const wide = pc.length > w && pc.length % w === 0 ? pc.length : w;
  // Rows picked here and there with Ctrl take it each; else down from the first.
  const apart = pr.length > 1 && pr.length === tall && pr.some((r, k) => r !== shown[r0 + k]);
  const sets: Landing<C>["sets"] = [];
  for (let i = 0; i < tall; i++) {
    const row = apart ? pr[i] : shown[r0 + i];
    const line = lines[i % h]!;
    if (row) for (let k = 0; k < wide; k++) if (keys[k] && line[k % w] !== undefined) sets.push({ row, col: keys[k]!, value: line[k % w]!.trim() });
  }
  return { sets, past: tall === h && !apart ? lines.slice(Math.max(0, shown.length - r0)) : [], keys };
}
/** Lines whose first is the columns' names, as a spreadsheet's own table has: each column goes by its name. */
export function headed<C extends string>(lines: string[][], cols: readonly { key: C; label: string }[]): { keys: C[]; rest: string[][] } | undefined {
  const names = lines[0]!.map((t) => cols.find((c) => c.label.toLowerCase() === t.trim().toLowerCase())?.key);
  if (lines.length < 2 || names.filter(Boolean).length < 2) return undefined;
  const keep = names.map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
  return { keys: keep.map((i) => names[i]!), rest: lines.slice(1).map((l) => keep.map((i) => l[i] ?? "")) };
}
