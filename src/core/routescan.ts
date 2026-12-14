/**
 * The route scan (v0.8 E74): a measure of how wires are routed on a sheet,
 * counting three faults so a change to the router can be judged across the
 * examples: a wire that runs along, or turns on, a rail or busbar it isn't
 * wired to; a wire through a part's tag, label, rating or contact table; and
 * two wires of different conductors crossing. Read only; nothing is changed.
 */
import type { Rect, Vec } from "./geometry";
import type { Element, Page, Project, Segment } from "./model";
import { isBar, localGeometry, textBounds } from "./symbols";
import { elementTexts } from "./tags";
import { contactTableAt, contactTableRect, contactTableW, isMaster, tableRowsOf } from "./xref";
import { benchOf } from "./symbols";

export interface RouteFaults {
  /** Wires running along, or turning on, a rail or busbar they aren't wired to. */
  rail: number;
  /** Wires through a part's tag, label, rating or contact table, the wire's own parts' included. */
  text: number;
  /** Crossings of two wires on different conductors. */
  crossings: number;
  /** Each fault found, for reading: `rail`, `text` or `cross`, and the wires. */
  found: { kind: "rail" | "text" | "cross"; wires: string[]; what?: string }[];
}

const EPS = 1e-6;
const runs = (pts: Vec[]): [Vec, Vec][] => pts.slice(1).map((p, i) => [pts[i]!, p]);

/** A run less a unit at each end of the route: a wire's stub into its terminal is its own. */
function inner(pts: Vec[]): Vec[] {
  const out = pts.map((p) => [p[0], p[1]] as Vec);
  const cut = (i: number, j: number) => {
    const a = out[i]!;
    const b = out[j]!;
    const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    if (!len) return;
    const k = Math.min(1, 0.99 / len);
    out[i] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  if (out.length >= 2) {
    cut(0, 1);
    cut(out.length - 1, out.length - 2);
  }
  return out;
}

function through(p: Vec, q: Vec, r: Rect): boolean {
  const e = 0.05;
  const [x0, x1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])];
  const [y0, y1] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  return x1 > r.x + e && x0 < r.x + r.w - e && y1 > r.y + e && y0 < r.y + r.h - e;
}

function crosses(p1: Vec, p2: Vec, q1: Vec, q2: Vec): boolean {
  const pv = Math.abs(p1[0] - p2[0]) < EPS;
  const qv = Math.abs(q1[0] - q2[0]) < EPS;
  if (pv === qv) return false;
  const [v1, v2, h1, h2] = pv ? [p1, p2, q1, q2] : [q1, q2, p1, p2];
  const inside = (v: number, a: number, b: number) => v > Math.min(a, b) + EPS && v < Math.max(a, b) - EPS;
  return inside(v1[0], h1[0], h2[0]) && inside(h1[1], v1[1], v2[1]);
}

/** A bar's line on the sheet: horizontal or vertical, its two ends. */
function barLine(el: Element): [Vec, Vec] {
  // A feed is a point, not a line (v0.8 E143).
  const len = typeof el.params.length === "number" && el.params.drawsAs !== "feed" ? el.params.length : 0;
  const v: Vec = el.rot === 90 ? [0, 1] : el.rot === 180 ? [-1, 0] : el.rot === 270 ? [0, -1] : [1, 0];
  return [el.pos, [el.pos[0] + v[0] * len, el.pos[1] + v[1] * len]];
}

/** The texts and contact table a part prints, on the sheet. `own`: its tag, label and rating; `table`: its contact table. */
function partTexts(project: Project, el: Element): { own: Rect[]; table: Rect | null } {
  const g = localGeometry(el, elementTexts(el, project));
  const own: Rect[] = [];
  for (const p of g.prims) {
    if (p.t !== "text" || p.role === "term" || !p.text.trim()) continue;
    if (p.role !== "tag" && p.role !== "label" && p.role !== "note" && p.role !== "xref" && !p.rating) continue;
    const b = textBounds(p);
    own.push({ x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h });
  }
  let table: Rect | null = null;
  if (isMaster(el) && tableRowsOf(el)) {
    const rows = tableRowsOf(el);
    const t = contactTableRect(rows, contactTableAt(el, g.body, rows), contactTableW(el));
    table = { x: el.pos[0] + t.x, y: el.pos[1] + t.y, w: t.w, h: t.h };
  }
  return { own, table };
}

/** The route scan of one sheet. */
export function routeFaults(project: Project, page: Page): RouteFaults {
  const out: RouteFaults = { rail: 0, text: 0, crossings: 0, found: [] };
  const segs = page.segments.filter((s) => s.points.length >= 2);
  // 1. Along or turning on a bar the wire isn't wired to.
  const bars = page.elements.filter(isBar);
  for (const s of segs) {
    for (const bar of bars) {
      if (s.from[0] === bar.id || s.to[0] === bar.id) continue;
      const [a, b] = barLine(bar);
      const horiz = Math.abs(a[1] - b[1]) < EPS;
      const onLine = (p: Vec) => (horiz ? Math.abs(p[1] - a[1]) < EPS && p[0] >= Math.min(a[0], b[0]) - EPS && p[0] <= Math.max(a[0], b[0]) + EPS : Math.abs(p[0] - a[0]) < EPS && p[1] >= Math.min(a[1], b[1]) - EPS && p[1] <= Math.max(a[1], b[1]) + EPS);
      const along = runs(s.points).some(([p, q]) => {
        if (horiz ? Math.abs(p[1] - q[1]) > EPS || Math.abs(p[1] - a[1]) > EPS : Math.abs(p[0] - q[0]) > EPS || Math.abs(p[0] - a[0]) > EPS) return false;
        const [lo, hi] = horiz ? [Math.max(Math.min(p[0], q[0]), Math.min(a[0], b[0])), Math.min(Math.max(p[0], q[0]), Math.max(a[0], b[0]))] : [Math.max(Math.min(p[1], q[1]), Math.min(a[1], b[1])), Math.min(Math.max(p[1], q[1]), Math.max(a[1], b[1]))];
        return hi - lo > 0.01;
      });
      const turns = s.points.slice(1, -1).some(onLine);
      if (along || turns) {
        out.rail++;
        out.found.push({ kind: "rail", wires: [s.id], what: bar.id });
        break;
      }
    }
  }
  // 2. Through a part's text, or any contact table.
  const parts = page.elements.filter((e) => benchOf(e) === "draft" && !isBar(e) && e.symbol !== "junction" && e.symbol !== "link" && !(e.symbol === "terminal" && e.params.onBlock === true));
  const texts = parts.map((e) => ({ e, ...partTexts(project, e) }));
  for (const s of segs) {
    const pts = inner(s.points);
    const hit = texts.find(({ e, own, table }) => {
      // Its own parts' text too (v0.8.x4, E74's rework): a wire through its own coil's tag reads as badly.
      const rects = [...own, ...(table ? [table] : [])];
      return runs(pts).some(([p, q]) => rects.some((r) => through(p, q, r)));
    });
    if (hit) {
      out.text++;
      out.found.push({ kind: "text", wires: [s.id], what: hit.e.id });
    }
  }
  // 3. Crossings of wires on different conductors.
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const a: Segment = segs[i]!;
      const b: Segment = segs[j]!;
      if (a.conductor === b.conductor) continue;
      for (const [p, q] of runs(a.points)) for (const [r, t] of runs(b.points)) if (crosses(p, q, r, t)) {
        out.crossings++;
        out.found.push({ kind: "cross", wires: [a.id, b.id] });
      }
    }
  }
  return out;
}

/** The scan over a whole project, by sheet number, and its totals. */
export function routeScan(project: Project): { sheets: Map<number, RouteFaults>; total: { rail: number; text: number; crossings: number } } {
  const sheets = new Map<number, RouteFaults>();
  const total = { rail: 0, text: 0, crossings: 0 };
  for (const pg of project.pages) {
    if (pg.ga) continue;
    const f = routeFaults(project, pg);
    sheets.set(pg.number, f);
    total.rail += f.rail;
    total.text += f.text;
    total.crossings += f.crossings;
  }
  return { sheets, total };
}
