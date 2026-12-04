/**
 * Automatic wire routing with libavoid (DESIGN.md §3): orthogonal routes
 * around symbol bodies, with parallel wires nudged a grid unit apart.
 *
 * The libavoid module is passed in, so the browser, the server and tests
 * can each load the wasm their own way. Without it, routes fall back to a
 * simple one-bend route.
 */
import { BLOCK_INSET, applyStripLines, blockHalf, fitBlock } from "./blocks";
import { AREA_UNITS } from "./geometry";
import type { Avoid, ConnRef } from "libavoid-js";
import type { Rect, Vec } from "./geometry";
import type { Element, Page, Segment, TerminalRef } from "./model";
import { benchOf, isBar, linkEndTurn, localGeometry, type Prim } from "./symbols";
import { contactTableAt, contactTableRect, isMaster } from "./xref";
import { endDir, endPoint, findElement, refitManual, removeLoops, simpleRoute, simplifyRoute } from "./wires";

/** How far a wire runs straight out of a terminal before it may turn. */
const STUB_LEN = 1;

/**
 * The terminal block along a sheet's boundary as one obstacle (v0.4.x F6):
 * its whole length, out past its cells' ends to just short of the stub, so
 * no wire runs along its top or bottom edge, only the stubs into its cells.
 */
export function blockRect(page: Page): Rect | null {
  if (page.boundaryY === null) return null;
  const cells = page.elements.filter((e) => e.symbol === "terminal" && e.params.onBlock === true);
  if (!cells.length) return null;
  const half = blockHalf(page) + ROW_CLEAR;
  return { x: BLOCK_INSET, y: page.boundaryY - half, w: AREA_UNITS.w - 2 * BLOCK_INSET, h: 2 * half };
}

/** Gap kept between parallel wires, and between wires and symbol bodies. */
const NUDGE = 1;
const BUFFER = 0.25;
/** How far symbol outlines are pulled in, so terminals sit outside them. */
const INSET = 0.5;

/** Symbols wires may cross or run along: conductors themselves, or a cable screen drawn over the cores. */
const NOT_OBSTACLES = new Set(["junction", "busbar", "rail", "screen", "strip-line"]);

/** Rough outline of a symbol's text, so wires keep off tags, labels and ratings. */
function textRect(el: Element, p: Extract<Prim, { t: "text" }>): Rect | null {
  const s = p.text
    .replace("{tag}", el.tag || "K10-10")
    .replace("{label}", el.label ?? "")
    .replace("{xref}", "10-10");
  if (!s.trim()) return null;
  const len = s.length * p.size * 0.55;
  const h = p.size * 0.8;
  const start = p.anchor === "start" ? 0 : p.anchor === "middle" ? -len / 2 : -len;
  // Vertical text reads up the page: its length runs upwards from the anchor.
  const r = p.vertical
    ? { x: p.at[0] - h, y: p.at[1] - start - len, w: h, h: len }
    : { x: p.at[0] + start, y: p.at[1] - h, w: len, h };
  return { x: el.pos[0] + r.x, y: el.pos[1] + r.y, w: r.w, h: r.h };
}

/** How far past a terminal block's edge, or a view's pin row, wires are kept: just short of the stub (v0.4.x F6). */
const ROW_CLEAR = STUB_LEN - BUFFER - 0.05;

function obstacleRect(el: Element): Rect | null {
  // Annotations (text, boxes, tables, pictures) are drawn over; wires don't avoid them.
  if (NOT_OBSTACLES.has(el.symbol) || benchOf(el) === "annotate") return null;
  // A cell of the terminal block: the block is one obstacle (blockRect), not a row of cells with gaps.
  if (el.symbol === "terminal" && el.params.onBlock === true) return null;
  const g = localGeometry(el, "");
  if (el.symbol === "plant-view") {
    // A view's pin row is kept clear like the block (v0.4.x F6): pushed out past its pins,
    // so nothing runs along it but each wire's stub into its own pin.
    const b = g.body;
    let [x0, y0, x1, y1] = [b.x, b.y, b.x + b.w, b.y + b.h];
    const on = (v: number, edge: number) => Math.abs(v - edge) < 0.01;
    for (const t of g.terminals) {
      if (on(t.at[1], b.y)) y0 = Math.min(y0, b.y - ROW_CLEAR);
      if (on(t.at[1], b.y + b.h)) y1 = Math.max(y1, b.y + b.h + ROW_CLEAR);
      if (on(t.at[0], b.x)) x0 = Math.min(x0, b.x - ROW_CLEAR);
      if (on(t.at[0], b.x + b.w)) x1 = Math.max(x1, b.x + b.w + ROW_CLEAR);
    }
    return { x: el.pos[0] + x0, y: el.pos[1] + y0, w: x1 - x0, h: y1 - y0 };
  }
  // Outline of everything drawn (leads included), pulled in on the sides
  // that carry terminals so the terminals sit just outside it.
  const r = g.bbox;
  let [x0, y0, x1, y1] = [r.x, r.y, r.x + r.w, r.y + r.h];
  const on = (v: number, edge: number) => Math.abs(v - edge) < 0.01;
  const ts = g.terminals.map((t) => t.at);
  if (ts.some((t) => on(t[1], r.y))) y0 += INSET;
  if (ts.some((t) => on(t[1], r.y + r.h))) y1 -= INSET;
  if (ts.some((t) => on(t[0], r.x))) x0 += INSET;
  if (ts.some((t) => on(t[0], r.x + r.w))) x1 -= INSET;
  if (x1 - x0 < 0.2 || y1 - y0 < 0.2) return null;
  return { x: el.pos[0] + x0, y: el.pos[1] + y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * A coil's contact table on the sheet (v0.8 E74): an obstacle as its tag is, so a wire looping
 * round the coil keeps off it. Its rows are the coil's contacts, read from the coil alone.
 */
function tableRect(el: Element): Rect | null {
  if (!isMaster(el) || !el.links.length || benchOf(el) !== "draft") return null;
  const rows = el.links.length;
  const t = contactTableRect(rows, contactTableAt(el, localGeometry(el, "").body, rows));
  return { x: el.pos[0] + t.x, y: el.pos[1] + t.y, w: t.w, h: t.h };
}

/** The tags and notes beside a part, as the router keeps off them (tags allowed for before Renumber). */
function textRects(el: Element): Rect[] {
  if (NOT_OBSTACLES.has(el.symbol) || el.symbol === "plant-view" || benchOf(el) !== "draft" || el.params.onBlock === true) return [];
  const out: Rect[] = [];
  for (const p of localGeometry(el, el.tag || "K10-10").prims) {
    if (p.t !== "text" || (p.role !== "note" && p.role !== "tag")) continue;
    const t = textRect(el, p);
    if (t && t.w > 0.3) out.push(t);
  }
  return out;
}

/** All the text beside a part, its label and rating too: what a route put in place of a bad one keeps off (v0.8 E74). */
function allTextRects(el: Element): Rect[] {
  if (NOT_OBSTACLES.has(el.symbol) || el.symbol === "plant-view" || benchOf(el) !== "draft" || el.params.onBlock === true) return [];
  const out: Rect[] = [];
  for (const p of localGeometry(el, el.tag || "K10-10").prims) {
    if (p.t !== "text" || p.role === "term") continue;
    if (p.role !== "note" && p.role !== "tag" && p.role !== "label" && p.role !== "xref" && !p.rating) continue;
    const t = textRect(el, p);
    if (t && t.w > 0.3) out.push(t);
  }
  return out;
}

/** A bar's line on the sheet, its two ends. */
function barLine(el: Element): [Vec, Vec] {
  const len = typeof el.params.length === "number" ? el.params.length : 0;
  const v: Vec = el.rot === 90 ? [0, 1] : el.rot === 180 ? [-1, 0] : el.rot === 270 ? [0, -1] : [1, 0];
  return [el.pos, [el.pos[0] + v[0] * len, el.pos[1] + v[1] * len]];
}

/**
 * Does a route run along, or turn on, a rail or busbar its wire isn't wired to (v0.8 E74)? On a
 * printed sheet a wire along a rail can't be told from the rail.
 */
function onForeignBar(pts: Vec[], bars: { id: string; line: [Vec, Vec] }[], seg: Segment): boolean {
  const eps = 1e-6;
  for (const { id, line } of bars) {
    if (seg.from[0] === id || seg.to[0] === id) continue;
    const [a, b] = line;
    const horiz = Math.abs(a[1] - b[1]) < eps;
    const [i, j] = horiz ? [1, 0] : [0, 1];
    const lo = Math.min(a[j], b[j]);
    const hi = Math.max(a[j], b[j]);
    for (let k = 1; k < pts.length - 1; k++) {
      const p = pts[k]!;
      if (Math.abs(p[i] - a[i]) < eps && p[j] >= lo - eps && p[j] <= hi + eps) return true;
    }
    for (let k = 0; k < pts.length - 1; k++) {
      const p = pts[k]!;
      const q = pts[k + 1]!;
      if (Math.abs(p[i] - q[i]) > eps || Math.abs(p[i] - a[i]) > eps) continue;
      if (Math.min(Math.max(p[j], q[j]), hi) - Math.max(Math.min(p[j], q[j]), lo) > 0.01) return true;
    }
  }
  return false;
}

function dirFlags(avoid: Avoid, page: Page, ref: [string, string]): number {
  const F = avoid.ConnDirFlag;
  const el = findElement(page, ref[0]);
  if (el && isBar(el)) {
    // Busbars are tapped from above or below, never along their length.
    return el.rot % 180 === 0 ? F.ConnDirUp | F.ConnDirDown : F.ConnDirLeft | F.ConnDirRight;
  }
  switch (endDir(page, ref)) {
    case "up":
      return F.ConnDirUp;
    case "down":
      return F.ConnDirDown;
    case "left":
      return F.ConnDirLeft;
    case "right":
      return F.ConnDirRight;
    default:
      return F.ConnDirAll;
  }
}

// ---------------------------------------------------------------------------
// Checking the router's work

type Meet = "cross" | "touch" | null;

/** How two square runs meet: a clean crossing, a touch (a shared point or an overlap), or not at all. */
function meet(p1: Vec, p2: Vec, q1: Vec, q2: Vec): Meet {
  const eps = 1e-6;
  const pv = Math.abs(p1[0] - p2[0]) < eps;
  const qv = Math.abs(q1[0] - q2[0]) < eps;
  const inside = (v: number, a: number, b: number) => v > Math.min(a, b) + eps && v < Math.max(a, b) - eps;
  const within = (v: number, a: number, b: number) => v >= Math.min(a, b) - eps && v <= Math.max(a, b) + eps;
  if (pv === qv) {
    // Parallel: they only meet if on one line and their extents overlap or touch.
    const [i, j] = pv ? [0, 1] : [1, 0];
    if (Math.abs(p1[i] - q1[i]) > eps) return null;
    const lo = Math.max(Math.min(p1[j], p2[j]), Math.min(q1[j], q2[j]));
    const hi = Math.min(Math.max(p1[j], p2[j]), Math.max(q1[j], q2[j]));
    return lo <= hi + eps ? "touch" : null;
  }
  const [v1, v2, h1, h2] = pv ? [p1, p2, q1, q2] : [q1, q2, p1, p2];
  const x = v1[0];
  const y = h1[1];
  if (!within(x, h1[0], h2[0]) || !within(y, v1[1], v2[1])) return null;
  return inside(x, h1[0], h2[0]) && inside(y, v1[1], v2[1]) ? "cross" : "touch";
}

/** Does a run pass through a rectangle (not just along its edge)? */
function throughRect(p: Vec, q: Vec, r: Rect): boolean {
  const e = 0.05;
  const [x0, x1] = [Math.min(p[0], q[0]), Math.max(p[0], q[0])];
  const [y0, y1] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
  return x1 > r.x + e && x0 < r.x + r.w - e && y1 > r.y + e && y0 < r.y + r.h - e;
}

/** A route less its stubs: the clearance round a pin row or the terminal block is the stub's to cross (v0.4.x F6). */
function lessStubs(pts: Vec[]): Vec[] {
  const out = pts.map((p) => [p[0], p[1]] as Vec);
  const cut = (i: number, j: number) => {
    const a = out[i]!;
    const b = out[j]!;
    const len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    if (!len) return;
    const k = Math.min(1, (STUB_LEN - 0.01) / len);
    out[i] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  if (out.length >= 2) {
    cut(0, 1);
    cut(out.length - 1, out.length - 2);
  }
  return out;
}

/** What's wrong with a route: it meets itself, goes through a part, or touches a wire it isn't joined to. */
function judge(pts: Vec[], others: Vec[][], rects: Rect[], bars?: { list: { id: string; line: [Vec, Vec] }[]; seg: Segment }): { ok: boolean; crossings: number } {
  if (bars && onForeignBar(pts, bars.list, bars.seg)) return { ok: false, crossings: 0 };
  const inner = lessStubs(pts);
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = i + 2; j < pts.length - 1; j++) if (meet(pts[i]!, pts[i + 1]!, pts[j]!, pts[j + 1]!)) return { ok: false, crossings: 0 };
    for (const r of rects) if (throughRect(inner[i]!, inner[i + 1]!, r)) return { ok: false, crossings: 0 };
  }
  let crossings = 0;
  for (const o of others) {
    for (let i = 0; i < pts.length - 1; i++) {
      for (let j = 0; j < o.length - 1; j++) {
        const m = meet(pts[i]!, pts[i + 1]!, o[j]!, o[j + 1]!);
        if (m === "touch") return { ok: false, crossings: 0 };
        if (m === "cross") crossings++;
      }
    }
  }
  return { ok: true, crossings };
}

const STEP: Record<string, Vec> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Simple square routes from a to b with one or two corners, leaving and arriving the way the terminals face. */
function candidates(a: Vec, da: string, b: Vec, db: string): Vec[][] {
  const out: Vec[][] = [];
  const leaves = (d: string, from: Vec, to: Vec) => {
    const s = STEP[d];
    if (!s) return true;
    // The first run goes the way the terminal faces, at least a unit.
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    return s[0] !== 0 ? Math.sign(dx) === s[0] && Math.abs(dx) >= 1 && dy === 0 : Math.sign(dy) === s[1] && Math.abs(dy) >= 1 && dx === 0;
  };
  const vert = (d: string) => d === "up" || d === "down" || d === "any";
  const horiz = (d: string) => d === "left" || d === "right" || d === "any";
  const lo = (i: 0 | 1) => Math.floor(Math.min(a[i], b[i])) - 10;
  const hi = (i: 0 | 1) => Math.ceil(Math.max(a[i], b[i])) + 10;
  if (vert(da) && vert(db)) {
    for (let y = lo(1); y <= hi(1); y++) {
      const r: Vec[] = [a, [a[0], y], [b[0], y], b];
      if (leaves(da, a, r[1]!) && leaves(db, b, r[2]!)) out.push(r);
    }
  }
  if (horiz(da) && horiz(db)) {
    for (let x = lo(0); x <= hi(0); x++) {
      const r: Vec[] = [a, [x, a[1]], [x, b[1]], b];
      if (leaves(da, a, r[1]!) && leaves(db, b, r[2]!)) out.push(r);
    }
  }
  // Ends that can't meet with two corners (in line, or both facing the same way, a part between):
  // out of each a little way, across, and in, round whatever is between (v0.8 E74).
  // A tap on a rail (no way it must leave) goes towards the other end.
  const sa = STEP[da] ?? (da === "any" && b[1] !== a[1] ? ([0, Math.sign(b[1] - a[1])] as Vec) : undefined);
  const sb = STEP[db] ?? (db === "any" && a[1] !== b[1] ? ([0, Math.sign(a[1] - b[1])] as Vec) : undefined);
  if (sa && sb && sa[0] === 0 && sb[0] === 0) {
    for (let k = 1; k <= 3; k++)
      for (let m = 1; m <= 3; m++)
        for (let x = lo(0); x <= hi(0); x++) {
          const y1 = a[1] + sa[1] * k;
          const y2 = b[1] + sb[1] * m;
          if (x === a[0] || x === b[0]) continue;
          out.push([a, [a[0], y1], [x, y1], [x, y2], [b[0], y2], b]);
        }
  }
  for (const corner of [
    [a[0], b[1]],
    [b[0], a[1]],
  ] as Vec[]) {
    const r: Vec[] = [a, corner, b];
    if (leaves(da, a, corner) && leaves(db, b, corner)) out.push(r);
  }
  return out.map((r) => simplifyRoute(r));
}

const length = (pts: Vec[]) => pts.slice(1).reduce((n, p, i) => n + Math.abs(p[0] - pts[i]![0]) + Math.abs(p[1] - pts[i]![1]), 0);

/**
 * The router occasionally returns a route that loops back over itself or runs
 * along another wire (seen with two wires whose ends are swapped). Check every
 * route it gave; a bad one is replaced with the best simple route (fewest
 * crossings, then shortest) that clears every part and every other wire.
 */
function repairRoutes(page: Page, segs: Segment[], e74: boolean): void {
  const rects = [blockRect(page), ...page.elements.map(obstacleRect)].filter((r): r is Rect => !!r);
  // A route the router gave that runs along a rail its wire isn't wired to is replaced too (v0.8 E74),
  // and the routes put in its place keep off tags and contact tables as well as parts.
  const strict = e74 ? [...rects, ...page.elements.flatMap((el) => [...allTextRects(el), ...(tableRect(el) ? [tableRect(el)!] : [])])] : rects;
  const barList = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  for (const seg of segs) {
    const bars = e74 ? { list: barList, seg } : undefined;
    const others = page.segments.filter((o) => o.id !== seg.id && o.conductor !== seg.conductor && o.points.length >= 2).map((o) => o.points);
    const a = endPoint(page, seg.from);
    const b = endPoint(page, seg.to);
    if (!a || !b) continue;
    // Ends in line, facing each other, and nothing in the way but text: straight.
    // (Tags and labels are obstacles to steer wires that have room to move,
    // never a reason to bend one that could run straight.)
    if ((a[0] === b[0] || a[1] === b[1]) && seg.points.length > 2) {
      const straight: Vec[] = [a, b];
      const da = STEP[endDir(page, seg.from)];
      const db = STEP[endDir(page, seg.to)];
      const facing = (d: Vec | undefined, from: Vec, to: Vec) =>
        !d || (Math.sign(to[0] - from[0]) === d[0] && Math.sign(to[1] - from[1]) === d[1]);
      if (facing(da, a, b) && facing(db, b, a) && judge(straight, others, rects, bars).ok) {
        seg.points = straight;
        continue;
      }
    }
    const given = judge(seg.points, others, e74 ? strict : rects, bars);
    // Before E74, a route the router gave that's sound stands. A wire routed again for E74 takes a
    // simple route instead where that crosses fewer wires.
    if (given.ok && (!e74 || given.crossings === 0)) continue;
    let best: { pts: Vec[]; score: number; crossings: number; clear: boolean } | null = null;
    const options = candidates(a, endDir(page, seg.from), b, endDir(page, seg.to));
    // Clear of text and tables first; failing that, of parts, as before.
    for (const keepOff of [strict, rects]) {
      for (const c of options) {
        const j = judge(c, others, keepOff, bars);
        if (!j.ok) continue;
        const score = j.crossings * 20 + length(c) + (c.length - 2) * 3;
        if (!best || score < best.score) best = { pts: c, score, crossings: j.crossings, clear: keepOff === strict };
      }
      if (best) break;
    }
    if (given.ok) {
      if (best && best.clear && best.crossings < given.crossings) seg.points = best.pts;
      continue;
    }
    // Nothing simple fits: at least never leave a wire looping over itself.
    seg.points = best ? best.pts : removeLoops(seg.points);
  }
}

/** Round to the grid and tidy, keeping the ends exactly on the terminals. */
function cleanRoute(points: Vec[], a: Vec, b: Vec): Vec[] {
  const pts = points.map(([x, y]) => [Math.round(x), Math.round(y)] as Vec);
  pts[0] = a;
  pts[pts.length - 1] = b;
  const out = simplifyRoute(pts);
  for (let i = 1; i < out.length; i++) {
    const p = out[i - 1]!;
    const q = out[i]!;
    // Rounding can skew a leg by a unit; square it with an extra corner.
    if (p[0] !== q[0] && p[1] !== q[1]) {
      out.splice(i, 0, [q[0], p[1]]);
      i++;
    }
  }
  // A wire never crosses or doubles back over its own path.
  return removeLoops(simplifyRoute(out));
}

/** How far a wire runs straight out of a terminal before it may turn. */
const STUB = STUB_LEN;

/** The point a wire's route starts from: a little way out from a symbol's terminal. */
function stubPoint(page: Page, ref: TerminalRef, at: Vec): Vec {
  const el = findElement(page, ref[0]);
  if (!el || NOT_OBSTACLES.has(el.symbol)) return at;
  const d = endDir(page, ref);
  const v: Vec = d === "up" ? [0, -1] : d === "down" ? [0, 1] : d === "left" ? [-1, 0] : d === "right" ? [1, 0] : [0, 0];
  return [at[0] + v[0] * STUB, at[1] + v[1] * STUB];
}

export interface RouteOptions {
  /** Only these segments are re-routed; others keep their points. Default: all auto segments. */
  only?: Set<string>;
}

/**
 * Each link end points along the wire it ends (v0.6 E5): away from the far
 * end of its wire, so it stays right when the wire is moved or redrawn.
 */
export function turnLinkEnds(page: Page): void {
  // One turned by hand stays as it was turned (v0.7 E3).
  for (const el of page.elements) if (el.symbol === "link" && el.params.turned !== true) turnLinkEnd(page, el);
}

/** A link end pointed along its wire, from the wire's other end (v0.6 E5). */
export function turnLinkEnd(page: Page, el: Element): void {
  const seg = page.segments.find((s) => s.from[0] === el.id || s.to[0] === el.id);
  if (!seg) return;
  const other = endPoint(page, seg.from[0] === el.id ? seg.to : seg.from);
  if (!other || (other[0] === el.pos[0] && other[1] === el.pos[1])) return;
  el.rot = linkEndTurn(el.pos, other);
}

/**
 * Updates the points of every wire on a page: auto wires are routed,
 * manual wires are refitted to their terminals (and fall back to auto if
 * they can't be kept square).
 */
export function routePage(avoid: Avoid | null, page: Page, opts: RouteOptions = {}): void {
  turnLinkEnds(page);
  applyStripLines(page);
  fitBlock(page);
  slideRailTaps(page);
  const auto: { seg: Segment; a: Vec; b: Vec }[] = [];
  for (const seg of page.segments) {
    const a = endPoint(page, seg.from);
    const b = endPoint(page, seg.to);
    if (!a || !b) continue;
    if (seg.route === "manual") {
      const fitted = refitManual(seg.points, a, b);
      if (fitted) {
        seg.points = fitted;
        continue;
      }
      seg.route = "auto";
    }
    if (opts.only && !opts.only.has(seg.id) && seg.points.length >= 2) {
      // Not asked to re-route; just keep the ends attached.
      const first = seg.points[0]!;
      const last = seg.points[seg.points.length - 1]!;
      if (first[0] === a[0] && first[1] === a[1] && last[0] === b[0] && last[1] === b[1]) continue;
    }
    auto.push({ seg, a, b });
  }
  if (!auto.length) return;

  if (!avoid) {
    for (const { seg, a, b } of auto) seg.points = simpleRoute(a, b, endDir(page, seg.from));
    return;
  }

  // As it always has; then each wire that runs along or turns on a rail it isn't wired to is routed
  // again with E74's fix (v0.8 E74): contact tables as obstacles, its stub facing away from its other
  // end free to turn any way once out, and the repairs rejecting a run along a rail and keeping their
  // routes off tags and tables. A sheet with no such wire routes exactly as before.
  const barList = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  routeWith(avoid, page, auto, { tables: false, relax: new Set() });
  repairRoutes(page, auto.map((x) => x.seg), false);
  // A wire into a terminal facing away from its other end turns just past the stub: one that runs on
  // further before it turns (up to a rail's line, or round a loop) is routed again too.
  const farTurn = (x: { seg: Segment; a: Vec; b: Vec }) =>
    ([[x.seg.from, x.a, x.b, false], [x.seg.to, x.b, x.a, true]] as const).some(([ref, at, other, last]) => {
      const d = STEP[endDir(page, ref)];
      if (!d || d[0] * (other[0] - at[0]) + d[1] * (other[1] - at[1]) >= 0 || x.seg.points.length < 3) return false;
      const corner = last ? x.seg.points[x.seg.points.length - 2]! : x.seg.points[1]!;
      return Math.abs(corner[0] - at[0]) + Math.abs(corner[1] - at[1]) > STUB_LEN + 1;
    });
  const along = auto.filter((x) => onForeignBar(x.seg.points, barList, x.seg) || farTurn(x));
  if (!along.length) return;
  // Those wires alone, the rest kept as routed: nothing else on the sheet moves.
  routeWith(avoid, page, along, { tables: true, relax: new Set(along.map((x) => x.seg.id)) });
  repairRoutes(page, along.map((x) => x.seg), true);
}

/** One run of the router over a sheet's wires. `tables`: coils' contact tables are obstacles; `relax`: wires whose stubs facing away may turn any way. */
function routeWith(avoid: Avoid, page: Page, auto: { seg: Segment; a: Vec; b: Vec }[], opts: { tables: boolean; relax: Set<string> }): void {
  const router = new avoid.Router(avoid.RouterFlag.OrthogonalRouting);
  try {
    router.setRoutingParameter(avoid.RoutingParameter.shapeBufferDistance, BUFFER);
    router.setRoutingParameter(avoid.RoutingParameter.idealNudgingDistance, NUDGE);
    router.setRoutingParameter(avoid.RoutingParameter.segmentPenalty, 20);
    router.setRoutingOption(avoid.RoutingOption.nudgeOrthogonalSegmentsConnectedToShapes, true);
    router.setRoutingOption(avoid.RoutingOption.nudgeSharedPathsWithCommonEndPoint, true);
    const blk = blockRect(page);
    if (blk) router.addShape({ x: blk.x, y: blk.y, width: blk.w, height: blk.h });
    for (const el of page.elements) {
      const r = obstacleRect(el);
      if (r) router.addShape({ x: r.x, y: r.y, width: r.w, height: r.h });
      // Tags, ratings and colour codes beside a symbol get their own small obstacles,
      // so a wire doesn't run through them. (Tags and labels are often placed
      // across a rung on purpose; wires going round them would wander.)
      // Tags aren't known until Renumber: allow for a typical one.
      for (const t of textRects(el)) router.addShape({ x: t.x, y: t.y, width: t.w, height: t.h });
      // A coil's contact table too (v0.8 E74), so a loop round the coil keeps off it.
      const tbl = opts.tables ? tableRect(el) : null;
      if (tbl) router.addShape({ x: tbl.x, y: tbl.y, width: tbl.w, height: tbl.h });
    }
    const conns: { seg: Segment; a: Vec; b: Vec; conn: ConnRef; sa: Vec; sb: Vec }[] = [];
    const barLines = page.elements.filter(isBar).map(barLine);
    const onABar = (v: Vec) =>
      barLines.some(([p, q]) => (Math.abs(p[1] - q[1]) < 1e-6 ? Math.abs(v[1] - p[1]) < 1e-6 && v[0] >= Math.min(p[0], q[0]) && v[0] <= Math.max(p[0], q[0]) : Math.abs(v[0] - p[0]) < 1e-6 && v[1] >= Math.min(p[1], q[1]) && v[1] <= Math.max(p[1], q[1])));
    for (const item of auto) {
      // Every wire leaves a symbol's terminal straight for a short way before
      // it turns, clear of the terminal's own marking.
      let sa = stubPoint(page, item.seg.from, item.a);
      let sb = stubPoint(page, item.seg.to, item.b);
      const gap = Math.abs(item.a[0] - item.b[0]) + Math.abs(item.a[1] - item.b[1]);
      if (gap <= 2 * STUB) {
        sa = item.a;
        sb = item.b;
      }
      // A stub facing away from the other end may turn any way once it's out (v0.8 E74): a wire into a
      // coil's A1 from below turns just past the stub, rather than up to the first line above it (a rail).
      // Not where the stub ends on a rail's line: turning there would run along the rail.
      const away = (ref: TerminalRef, at: Vec, other: Vec, stub: Vec) => {
        const s = STEP[endDir(page, ref)];
        if (!opts.relax.has(item.seg.id) || !s || (stub[0] === at[0] && stub[1] === at[1]) || s[0] * (other[0] - at[0]) + s[1] * (other[1] - at[1]) >= 0) return false;
        return !onABar(stub);
      };
      const flags = (ref: TerminalRef, at: Vec, other: Vec, stub: Vec) => (away(ref, at, other, stub) ? avoid.ConnDirFlag.ConnDirAll : dirFlags(avoid, page, ref));
      const conn = router.addConnector(
        { x: sa[0], y: sa[1], directions: flags(item.seg.from, item.a, item.b, sa) },
        { x: sb[0], y: sb[1], directions: flags(item.seg.to, item.b, item.a, sb) },
      );
      conns.push({ ...item, conn, sa, sb });
    }
    router.processTransaction();
    for (const { seg, a, b, conn, sa, sb } of conns) {
      const route = conn.displayRoute().map((p) => [p.x, p.y] as Vec);
      seg.points = route.length >= 2 ? cleanRoute([a, sa, ...route, sb, b], a, b) : simpleRoute(a, b, endDir(page, seg.from));
    }
  } finally {
    router.delete();
  }
}

/**
 * Wires on rails and busbars tap straight above or below the other end:
 * when a symbol moves along a rung, its rail tap moves with it rather than
 * the wire running along the rail. Hand-routed wires keep their tap.
 */
export function slideRailTaps(page: Page): void {
  // Only when the other end faces the rail: a terminal pointing away (a lamp's
  // V- below it, wired back up) keeps the tap where it was put, or the wire
  // would have to double back past its own symbol.
  const faces = (dir: string, railBelow: boolean, horizontal: boolean) =>
    dir === "any" || (horizontal ? dir === (railBelow ? "down" : "up") : true);
  for (const seg of page.segments) {
    if (seg.route === "manual") continue;
    for (const [railEnd, otherEnd] of [
      [seg.from, seg.to],
      [seg.to, seg.from],
    ] as [TerminalRef, TerminalRef][]) {
      const rail = findElement(page, railEnd[0]);
      if (!rail || !isBar(rail)) continue;
      if (otherEnd[0] === rail.id) continue;
      const p = endPoint(page, otherEnd);
      if (!p) continue;
      const len = typeof rail.params.length === "number" ? rail.params.length : 0;
      const horizontal = rail.rot % 180 === 0;
      if (!faces(endDir(page, otherEnd), horizontal && rail.pos[1] > p[1], horizontal)) continue;
      const along =
        rail.rot === 0 ? p[0] - rail.pos[0] : rail.rot === 180 ? rail.pos[0] - p[0] : rail.rot === 90 ? p[1] - rail.pos[1] : rail.pos[1] - p[1];
      if (Number.isInteger(along) && along >= 0 && along <= len) railEnd[1] = String(along);
    }
  }
}
