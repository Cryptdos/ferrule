/**
 * Rectangles that fill a panel's front (v0.9 E90): its doors, and the compartments its backplates are in. One set of
 * rules for both, so a door and a backplate split, merge, resize and go the same way. Millimetres, from the top left.
 */

export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A line across a panel: upright at `at` across, or level at `at` down, from `from` to `to` along it. */
export interface Line {
  upright: boolean;
  at: number;
  from: number;
  to: number;
}

/** Two edges this near are one. */
const E = 0.5;
const near = (a: number, b: number) => Math.abs(a - b) < E;
/** The least a door or a compartment can be, either way. */
export const MIN_CELL = 20;

const edgesOf = (vs: number[]) => [...vs].sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1]! >= E);
export const overlaps = (a: Cell, b: Cell) => a.x < b.x + b.w - E && b.x < a.x + a.w - E && a.y < b.y + b.h - E && b.y < a.y + a.h - E;
export const holds = (c: Cell, x: number, y: number) => x >= c.x - 0.01 && x <= c.x + c.w + 0.01 && y >= c.y - 0.01 && y <= c.y + c.h + 0.01;
const plain = (c: Cell): Cell => ({ x: c.x, y: c.y, w: c.w, h: c.h });

/** The rectangle some cells make together, or null where they don't fill one: not next to each other, or stepped. */
export function unionOf(cells: Cell[]): Cell | null {
  if (!cells.length) return null;
  const x = Math.min(...cells.map((c) => c.x));
  const y = Math.min(...cells.map((c) => c.y));
  const w = Math.max(...cells.map((c) => c.x + c.w)) - x;
  const h = Math.max(...cells.map((c) => c.y + c.h)) - y;
  return Math.abs(w * h - cells.reduce((a, c) => a + c.w * c.h, 0)) < E * (w + h) ? { x, y, w, h } : null;
}

/** A cell in two: `across`, one above the other; `down`, side by side; at `at` mm from its own top or left. Null where a part would be too small. */
export function splitCell(c: Cell, dir: "across" | "down", at: number): [Cell, Cell] | null {
  const size = dir === "across" ? c.h : c.w;
  if (!(at >= MIN_CELL && size - at >= MIN_CELL)) return null;
  return dir === "across"
    ? [{ ...plain(c), h: at }, { ...plain(c), y: c.y + at, h: c.h - at }]
    : [{ ...plain(c), w: at }, { ...plain(c), x: c.x + at, w: c.w - at }];
}

/** The line two cells share, or null where they aren't next to each other. */
export function lineBetween(a: Cell, b: Cell): Line | null {
  for (const [p, q] of [[a, b], [b, a]] as const) {
    if (near(p.x + p.w, q.x)) {
      const from = Math.max(p.y, q.y);
      const to = Math.min(p.y + p.h, q.y + q.h);
      if (to - from > E) return { upright: true, at: q.x, from, to };
    }
    if (near(p.y + p.h, q.y)) {
      const from = Math.max(p.x, q.x);
      const to = Math.min(p.x + p.w, q.x + q.w);
      if (to - from > E) return { upright: false, at: q.y, from, to };
    }
  }
  return null;
}

/** Does a cell lie across a line, some of it each side? */
export function crosses(c: Cell, l: Line): boolean {
  return l.upright
    ? c.x < l.at - E && c.x + c.w > l.at + E && c.y < l.to - E && c.y + c.h > l.from + E
    : c.y < l.at - E && c.y + c.h > l.at + E && c.x < l.to - E && c.x + c.w > l.from + E;
}

/** A line carried on both ways as far as no cell lies across it, to the panel's edges. */
export function extendLine(cells: Cell[], l: Line, box: { w: number; h: number }): Line {
  const end = l.upright ? box.h : box.w;
  const stops = cells
    .filter((c) => crosses(c, { ...l, from: 0, to: end }))
    .map((c) => (l.upright ? [c.y, c.y + c.h] : [c.x, c.x + c.w]) as [number, number]);
  const from = Math.max(0, ...stops.filter(([, b]) => b <= l.from + E).map(([, b]) => b));
  const to = Math.min(end, ...stops.filter(([a]) => a >= l.to - E).map(([a]) => a));
  return { ...l, from, to };
}

/**
 * A cell's right or bottom edge put somewhere else (its left or top where that's the panel's edge): everything along
 * that line either side goes with it, so nothing overlaps and no gap opens. `size` is what the cell is to be, that way.
 * Returns the line moved, from and to; null where there's no such line, or something would be too small.
 */
export function resizeCell<T extends Cell>(cells: T[], i: number, way: "w" | "h", size: number, box: { w: number; h: number }): { cells: T[]; line: Line; to: number } | null {
  const up = way === "w";
  const c = cells[i]!;
  const [a, b] = up ? [c.x, c.x + c.w] : [c.y, c.y + c.h];
  const end = up ? box.w : box.h;
  const last = near(b, end);
  if (last && near(a, 0)) return null;
  const at = last ? a : b;
  const to = last ? b - size : a + size;
  const side = (q: Cell): -1 | 0 | 1 => (near(up ? q.x + q.w : q.y + q.h, at) ? -1 : near(up ? q.x : q.y, at) ? 1 : 0);
  const span = (q: Cell): [number, number] => (up ? [q.y, q.y + q.h] : [q.x, q.x + q.w]);
  // Everything touching the line that's tied to this cell, one to the next across it.
  const tied = new Set([i]);
  for (let grown = true; grown; ) {
    grown = false;
    cells.forEach((q, j) => {
      if (tied.has(j) || !side(q)) return;
      const [p0, p1] = span(q);
      if ([...tied].some((k) => { const [k0, k1] = span(cells[k]!); return side(cells[k]!) === -side(q) && p0 < k1 - E && k0 < p1 - E; })) (tied.add(j), (grown = true));
    });
  }
  const next = cells.map((q, j): T => {
    if (!tied.has(j)) return q;
    const d = to - at;
    return side(q) < 0 ? { ...q, ...(up ? { w: q.w + d } : { h: q.h + d }) } : { ...q, ...(up ? { x: q.x + d, w: q.w - d } : { y: q.y + d, h: q.h - d }) };
  });
  if (next.some((q) => q.w < MIN_CELL || q.h < MIN_CELL)) return null;
  const spans = [...tied].map((j) => span(cells[j]!));
  return { cells: next, line: { upright: up, at, from: Math.min(...spans.map((s) => s[0])), to: Math.max(...spans.map((s) => s[1])) }, to };
}

/** A cell taken out, its room taken by what's beside it: below it, above, at its right or its left, whichever lines up with it. Null where nothing does. */
export function closeOver<T extends Cell>(cells: T[], gone: number): T[] | null {
  const g = cells[gone]!;
  const rest = cells.filter((_, i) => i !== gone);
  const tries: [(c: Cell) => boolean, (c: T) => T][] = [
    [(c) => near(c.y, g.y + g.h) && c.x >= g.x - E && c.x + c.w <= g.x + g.w + E, (c) => ({ ...c, y: g.y, h: c.h + g.h })],
    [(c) => near(c.y + c.h, g.y) && c.x >= g.x - E && c.x + c.w <= g.x + g.w + E, (c) => ({ ...c, h: c.h + g.h })],
    [(c) => near(c.x + c.w, g.x) && c.y >= g.y - E && c.y + c.h <= g.y + g.h + E, (c) => ({ ...c, w: c.w + g.w })],
    [(c) => near(c.x, g.x + g.w) && c.y >= g.y - E && c.y + c.h <= g.y + g.h + E, (c) => ({ ...c, x: g.x, w: c.w + g.w })],
  ];
  for (const [fits, grown] of tries) {
    const side = rest.filter(fits);
    const along = tries.findIndex(([f]) => f === fits) < 2 ? side.reduce((a, c) => a + c.w, 0) - g.w : side.reduce((a, c) => a + c.h, 0) - g.h;
    if (side.length && Math.abs(along) < E) return rest.map((c) => (fits(c) ? grown(c) : c));
  }
  return null;
}

/**
 * Each cell's name by where it is (v0.9 E91): its column, *C2* (*C2+3* across two), and where what's in its columns is
 * split, its row, *C1:R2*. The columns and rows are the edges of the cells and of `others` (the doors, for backplates).
 */
export function gridNames(cells: Cell[], others: Cell[] = []): { name: string; cols: number[]; rows: number[] }[] {
  const all = [...others, ...cells];
  const xs = edgesOf(all.flatMap((r) => [r.x, r.x + r.w]));
  const span = (lines: number[], a: number, b: number) => lines.slice(0, -1).flatMap((v, i) => (v < b - E && lines[i + 1]! > a + E ? [i + 1] : []));
  return cells.map((c) => {
    const cols = span(xs, c.x, c.x + c.w);
    const ys = edgesOf(all.filter((r) => r.x < c.x + c.w - E && c.x < r.x + r.w - E).flatMap((r) => [r.y, r.y + r.h]));
    const rows = span(ys, c.y, c.y + c.h);
    return { name: `C${cols.join("+")}${rows.length < ys.length - 1 ? `:R${rows.join("+")}` : ""}`, cols, rows };
  });
}
