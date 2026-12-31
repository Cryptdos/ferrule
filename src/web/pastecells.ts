/**
 * A paste, read the same way for every grid (E815; E705's landing, shared since E792): its lines, whose cells they are, and
 * whether they're rows of their own. Then where they land: one cell or a block fills what's picked, over and over where
 * that's bigger; rows picked here and there take it each; what runs past the last row, or is pasted on the empty one, is
 * more rows.
 */
import { cellLines } from "../core/plantgrid";
import type { GGroup, GPick, GRow } from "./gridtypes";
import type { Copied } from "./heldcopy";

export interface Reading<C extends string = string> {
  /** Its lines, their headings gone. */
  lines: string[][];
  /** What each cell of a line is, by its place. */
  keys: C[];
  /** Whole rows, copied so in a grid of this kind, in any window of Ferrule's: more rows wherever they're pasted, never cells. */
  rows: boolean;
  /** Its columns are its own wherever it's pasted: named at its head, or a copy of a grid of this kind as more rows. */
  placed: boolean;
  /** Named at its head, as a spreadsheet's own table is. */
  named: boolean;
}
export interface PasteAt {
  row?: GRow;
  group: GGroup;
  col: string;
  picked?: GPick;
  /** Its rows and columns as they're seen, sorted and filtered as they are: where a paste goes down and across. */
  shown: GRow[];
  columns: string[];
  /** Rows of this grid copied whole: these. */
  whole?: GRow[];
  cut?: { row: GRow; col: string; value: string }[];
  /** Copied from this grid. */
  own?: true;
  read: Reading;
}
export interface Landing<C extends string> {
  sets: { row: GRow; col: C; value: string }[];
  /** How many say it already: left alone, so what a cell only shows (a figure to start with, words inferred) isn't made its own. */
  same: number;
  past: string[][];
  keys: C[];
}

/** A column by its name, and the others it goes by. */
export interface Named<C extends string = string> {
  key: C;
  label: string;
  also?: string[];
}

/**
 * Lines whose first is the columns' names: each column goes by its name, or another it answers to (`also`, E852), in any
 * order. Two names or more, as one could be a cell's own words; or one alone, over the column it's pasted at.
 */
export function headed<C extends string>(lines: string[][], cols: readonly Named<C>[], at?: string): { keys: C[]; rest: string[][] } | undefined {
  if (lines.length < 2) return undefined;
  const named = (t: string) => (t ? (cols.find((c) => c.label.toLowerCase() === t) ?? cols.find((c) => c.also?.some((x) => x.toLowerCase() === t)))?.key : undefined);
  const names = lines[0]!.map((t) => named(t.trim().toLowerCase()));
  const n = names.filter(Boolean).length;
  if (n < 2 && !(n === 1 && lines[0]!.length === 1 && names[0] === at)) return undefined;
  const keep = names.map((k, i) => (k ? i : -1)).filter((i) => i >= 0);
  return { keys: keep.map((i) => names[i]!), rest: lines.slice(1).map((l) => keep.map((i) => l[i] ?? "")) };
}

/**
 * A paste read for the grid it's pasted in: `cols` every column it has, `shown` those it shows, from left to right. `at`: the
 * column it's pasted at, whether that's on the empty row, and whether the grid's one that takes more rows at all.
 */
export function readPaste<C extends string>(text: string, grid: string, cols: readonly Named<C>[], shown: readonly C[], at: { col: string; empty: boolean; grows: boolean }, copied: Copied | undefined): Reading<C> {
  const all = cellLines(text, !!copied);
  const mine = copied?.grid === grid;
  const lines = copied?.heads ? all.slice(1) : all;
  const has = (k: string): k is C => cols.some((c) => c.key === k);
  // A copy of this grid's kind: whole rows are rows. On the empty row its cells are what they were.
  if (mine && at.grows && (copied!.whole || at.empty)) {
    const keep = copied!.cols.flatMap((k, i) => (has(k) ? [i] : []));
    return { lines: lines.map((l) => keep.map((i) => l[i] ?? "")), keys: keep.map((i) => copied!.cols[i] as C), rows: !!copied!.whole, placed: true, named: false };
  }
  // Another's, or a spreadsheet's. Cells copied here, headings and all, land where they're pasted.
  const h = !mine ? headed(all, cols, at.col) : undefined;
  if (h) return { lines: h.rest, keys: h.keys, rows: false, placed: true, named: true };
  // On the empty row, lines too wide for what's left from there are from the first column.
  const from = shown.slice(Math.max(0, shown.indexOf(at.col as C)));
  const wide = Math.max(0, ...lines.map((l) => l.length));
  return { lines, keys: at.empty && wide > from.length ? [...shown] : from, rows: false, placed: false, named: false };
}

/** Each line as its cells by column, those with anything in them. */
export const linesOf = <C extends string>(lines: string[][], keys: readonly C[]): Partial<Record<C, string>>[] =>
  lines.map((l) => Object.fromEntries(keys.map((k, i) => [k, (l[i] ?? "").trim()])) as Partial<Record<C, string>>).filter((l) => Object.values(l).some(Boolean));

/** Where what's pasted lands: the cells it sets, by the rows as they're seen, and the lines that are more rows. */
export function landing<C extends string>(at: PasteAt): Landing<C> {
  const { lines, placed } = at.read;
  if (at.read.rows) return { sets: [], same: 0, past: lines, keys: at.read.keys as C[] };
  const columns = at.columns as C[];
  const pr = at.picked?.rows.map((x) => x.row) ?? [];
  // Its columns its own, they're those, whatever's picked.
  const pc = placed ? [] : ((at.picked?.cols ?? []) as C[]);
  const keys = placed ? (at.read.keys as C[]) : columns.slice(Math.max(0, columns.indexOf(pc[0] ?? (at.col as C))));
  const { shown } = at;
  const [h, w] = [lines.length, Math.max(0, ...lines.map((l) => l.length))];
  // The empty row is past the last: nothing pasted on it lands on what's there.
  const from = pr[0] ?? at.row;
  const r0 = from && shown.includes(from) ? shown.indexOf(from) : shown.length;
  const tall = pr.length > h && pr.length % h === 0 ? pr.length : h;
  const wide = pc.length > w && pc.length % w === 0 ? pc.length : w;
  // Rows picked here and there with Ctrl take it each; else down from the first.
  const apart = pr.length > 1 && pr.length === tall && pr.some((r, k) => r !== shown[r0 + k]);
  const sets: Landing<C>["sets"] = [];
  let same = 0;
  const cut = new Set(at.cut?.map((x) => `${x.row.id} ${x.col}`));
  for (let i = 0; i < tall; i++) {
    const row = apart ? pr[i] : shown[r0 + i];
    const line = lines[i % h]!;
    if (row)
      for (let k = 0; k < wide; k++) {
        const [col, value] = [keys[k], line[k % w]?.trim()];
        if (!col || value === undefined) continue;
        if (value === row.cells[col]?.text.trim() && !cut.has(`${row.id} ${col}`)) same++;
        else sets.push({ row, col, value });
      }
  }
  return { sets, same, past: tall === h && !apart ? lines.slice(shown.length - r0) : [], keys };
}
