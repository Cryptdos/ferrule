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
import { benchOf, contactPole, isBar, linkEndTurn, localGeometry, spareChannels, textBounds, type Prim } from "./symbols";
import { contactTableAt, contactTableRect, contactTableW, gridPast, isMaster, tableRowsOf } from "./xref";
import { endDir as faceOf, endPoint, findElement, refitManual, removeLoops, simpleRoute, simplifyRoute } from "./wires";

/** How far a wire runs straight out of a terminal before it may turn. */
const STUB_LEN = 1;

/**
 * The terminal block along a sheet's boundary as one obstacle (v0.4.x F6):
 * its whole length, out past its cells' ends to just short of the stub, so
 * no wire runs along its top or bottom edge, only the stubs into its cells.
 */
function blockRect(page: Page): Rect | null {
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

/**
 * A part's tag as it prints, near enough for keeping wires off it (tags allowed for before Renumber): a contact
 * on a coil says its pole after a slash (v0.8 E151). Whether it's timed only moves an unnumbered NC's pole.
 */
function routeTag(el: Element): string {
  const tag = el.tag || "K10-10";
  return el.symbol === "contact" && el.links.length ? `${tag}/${contactPole(el, false)}` : tag;
}

/** Rough outline of a symbol's text, so wires keep off tags, labels and ratings. */
function textRect(el: Element, p: Extract<Prim, { t: "text" }>): Rect | null {
  const s = p.text
    .replace("{tag}", routeTag(el))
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

function obstacleRect(el: Element, past = false): Rect | null {
  // Annotations (text, boxes, tables, pictures) are drawn over; wires don't avoid them.
  if (NOT_OBSTACLES.has(el.symbol) || benchOf(el) === "annotate") return null;
  const g = localGeometry(el, "");
  // A cell of the terminal block: the block is one obstacle (blockRect), not a row of cells with gaps. A fused one's fuse
  // stands out of it, on the wire, and is one of its own (v0.9 E896).
  if (el.symbol === "terminal" && el.params.onBlock === true) {
    const out = g.body.y - g.bbox.y;
    return out > 1 ? { x: el.pos[0] - 0.5, y: el.pos[1] + g.bbox.y + INSET, w: 1, h: out - INSET } : null;
  }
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
  // A lamp's test dot (v0.9 E352) stands just outside it too, its little circle past the end of its stub, so a wire can
  // come down into it from above or up from below.
  const lt = el.symbol === "lamp" ? g.terminals.find((t) => t.name === "LT") : undefined;
  if (lt) x1 = Math.min(x1, lt.at[0] - INSET);
  // Out past the line two of its terminals are on, for wires being taken round it (v0.9 E902): a contact's blade is all to
  // one side of that line, so its box stops at it, and the router's wire beside the box rounds onto the line.
  if (past)
    for (const [i, t] of ts.entries())
      for (const o of ts.slice(i + 1)) {
        if (o[0] === t[0]) [x0, x1] = [Math.min(x0, t[0] - INSET), Math.max(x1, t[0] + INSET)];
        if (o[1] === t[1]) [y0, y1] = [Math.min(y0, t[1] - INSET), Math.max(y1, t[1] + INSET)];
      }
  if (x1 - x0 < 0.2 || y1 - y0 < 0.2) return null;
  return { x: el.pos[0] + x0, y: el.pos[1] + y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * A coil's contact table on the sheet (v0.8 E74): an obstacle as its tag is, so a wire looping
 * round the coil keeps off it. Its rows are the coil's contacts, read from the coil alone. Where it starts, `over` or not:
 * whether it's over past a wire (v0.9 E902) is the router's own doing, and never what it routes by.
 */
function tableRect(el: Element, over = false): Rect | null {
  if (!isMaster(el) || !tableRowsOf(el) || benchOf(el) !== "draft") return null;
  const rows = tableRowsOf(el);
  const at = { ...el, params: { ...el.params, xrefOver: over } };
  const t = contactTableRect(rows, contactTableAt(at, localGeometry(el, "").body, rows), contactTableW(el));
  return { x: el.pos[0] + t.x, y: el.pos[1] + t.y, w: t.w, h: t.h };
}

/**
 * A module view's channels' names, and *SPARE* under those with none, written along their wires outside its box (v0.9
 * E250): kept clear of as any text is.
 * Each stops short of the wire it's beside, which is its own, and has a little clear on its other side.
 */
function channelNames(page: Page, el: Element): Rect[] {
  if (el.symbol !== "plant-view" || !el.params.pmod) return [];
  const wired = new Set(page.segments.flatMap((s) => [s.from, s.to].filter((r) => r[0] === el.id).map((r) => r[1])));
  const g = localGeometry(el, { tag: "", spare: spareChannels(el, wired) });
  const out: Rect[] = [];
  for (const p of g.prims) {
    if (p.t !== "text" || !p.text.trim()) continue;
    const t = textBounds(p);
    if (overlaps(t, g.body)) continue;
    // One with no wire of its own is kept clear of to that terminal's line, which reads as its wire.
    const at = g.terminals.find((q) => Math.abs(q.at[0] - t.x - t.w) < 0.7 && p.vertical);
    out.push({ x: el.pos[0] + t.x - 0.3, y: el.pos[1] + t.y, w: t.w + (at && !wired.has(at.name) ? 1 : 0.15), h: t.h });
  }
  return out;
}

/** The tags and notes beside a part, as the router keeps off them (tags allowed for before Renumber). */
function textRects(el: Element): Rect[] {
  if (NOT_OBSTACLES.has(el.symbol) || el.symbol === "plant-view" || benchOf(el) !== "draft" || el.params.onBlock === true) return [];
  const out: Rect[] = [];
  for (const p of localGeometry(el, routeTag(el)).prims) {
    if (p.t !== "text" || (p.role !== "note" && p.role !== "tag")) continue;
    const t = textRect(el, p);
    if (t && t.w > 0.3) out.push(t);
  }
  return out;
}

/**
 * Every piece of text by a part, terminal numbers too, a little grown: what a route E74 puts in place
 * of another is judged against (v0.8.x4), so a wire that brushes a number or a rating counts.
 */
function judgedTextRects(page: Page, el: Element): Rect[] {
  if (el.symbol === "plant-view") return channelNames(page, el);
  if (NOT_OBSTACLES.has(el.symbol) || benchOf(el) !== "draft" || el.params.onBlock === true) return [];
  const out: Rect[] = [];
  // What a link end says with nothing typed on it is read off its other end (v0.9 E860), which isn't here: a typical one's room.
  const g = localGeometry(el, el.symbol === "link" && el.links.length && !el.label.trim() ? { tag: "", label: "RSR-VLV-02 FEEDBACK", xref: "(30-28)" } : routeTag(el));
  // Its head and a little round it: a wire run just past the tip reads as meeting it.
  if (el.symbol === "link") out.push({ x: el.pos[0] + g.bbox.x - 0.5, y: el.pos[1] + g.bbox.y - 0.5, w: g.bbox.w + 1, h: g.bbox.h + 1 });
  for (const p of g.prims) {
    if (p.t !== "text") continue;
    // Measured as it prints (textBounds), not the router's rough outline.
    // A field the router can't fill (a plant's tag in a label) counts as a typical tag, so the measure
    // doesn't hang on the field's own spelling.
    const s = p.text
      .replace("{tag}", routeTag(el))
      .replace("{label}", el.label ?? "")
      .replace("{xref}", "10-10")
      .replace(/\{[^}]*\}/g, "XX-00-00");
    if (!s.trim()) continue;
    const t = textBounds({ ...p, text: s });
    out.push({ x: el.pos[0] + t.x - 0.15, y: el.pos[1] + t.y - 0.15, w: t.w + 0.3, h: t.h + 0.3 });
  }
  return out;
}

/** A bar's line on the sheet, its two ends. */
function barLine(el: Element): [Vec, Vec] {
  // A feed is a point, not a line (v0.8 E143).
  const len = typeof el.params.length === "number" && el.params.drawsAs !== "feed" ? el.params.length : 0;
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
  // A lamp's test dot from above, below or its right, never through the lamp (v0.9 E352).
  if (isDot(page, ref)) {
    const d = faceOf(page, ref);
    return d === "right" || d === "left" ? (d === "right" ? F.ConnDirRight : F.ConnDirLeft) | F.ConnDirUp | F.ConnDirDown : F.ConnDirAll;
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
export function lessStubs(pts: Vec[]): Vec[] {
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

/**
 * A lamp's test terminal (v0.9 E352): a dot at the end of a stub out of its right side, which a wire may come into from
 * above or below as well as from the right, as a strip's terminal is, when nothing's in the way. The router reads it as
 * facing any way; `dirFlags` keeps it off the lamp's side.
 */
const isDot = (page: Page, ref: TerminalRef): boolean => ref[1] === "LT" && findElement(page, ref[0])?.symbol === "lamp";
/** Which way a wire leaves a terminal, for routing: as it faces, a lamp's test dot any way (v0.9 E352). */
function endDir(page: Page, ref: TerminalRef): string {
  return isDot(page, ref) ? "any" : faceOf(page, ref);
}

const STEP: Record<string, Vec> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Simple square routes from a to b with one or two corners, leaving and arriving the way the terminals face. */
function candidates(a: Vec, da: string, b: Vec, db: string, e74 = false, past = 0): Vec[][] {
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
  // Only for a wire routed again for E74: a sheet with no such wire repairs exactly as before.
  if (e74 && sa && sb && sa[0] === 0 && sb[0] === 0) {
    // Out of a module's channel it may have to run on past the names before it turns (v0.9 E250).
    const outs = [1, 2, 3, ...(past > 2 ? [past + 1, past + 2, past + 3] : [])];
    for (const k of outs)
      for (const m of outs)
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
function repairRoutes(page: Page, segs: Segment[], e74: boolean, anew = false, near?: { past: number }): void {
  const rects = [blockRect(page), ...page.elements.map((el) => obstacleRect(el))].filter((r): r is Rect => !!r);
  // A route the router gave that runs along a rail its wire isn't wired to is replaced too (v0.8 E74),
  // and the routes put in its place keep off tags and contact tables as well as parts.
  const strict = e74 ? [...rects, ...page.elements.flatMap((el) => [...judgedTextRects(page, el), ...(tableRect(el) ? [tableRect(el)!] : [])])] : rects;
  const barList = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  for (const seg of segs) {
    const bars = e74 ? { list: barList, seg } : undefined;
    const others = page.segments.filter((o) => o.id !== seg.id && o.conductor !== seg.conductor && o.points.length >= 2).map((o) => o.points);
    const own = near ? page.segments.filter((o) => o.id !== seg.id && o.conductor === seg.conductor && o.points.length >= 2).map((o) => o.points) : [];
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
    // Routed anew (E74): the route it has is what it's judged against afterwards, not a candidate.
    const given = anew ? { ok: false, crossings: 0 } : judge(seg.points, others, e74 ? strict : rects, bars);
    // Before E74, a route the router gave that's sound stands. A wire routed again for E74 takes a
    // simple route instead where that crosses fewer wires.
    if (given.ok && (!e74 || given.crossings === 0)) continue;
    let best: { pts: Vec[]; score: number; crossings: number; clear: boolean; off: number } | null = null;
    // Of routes as good as each other, the one that turns nearest where the router turned (v0.9 E250): a rail a wire
    // only crosses doesn't move its turn to the first place there's room, close under a module.
    const turned = near && seg.points.length > 2 ? seg.points[1]! : undefined;
    const offOf = (c: Vec[]) => (turned && c.length > 2 ? Math.abs(c[1]![0] - turned[0]) + Math.abs(c[1]![1] - turned[1]) : 0);
    const options = candidates(a, endDir(page, seg.from), b, endDir(page, seg.to), e74, near?.past);
    // Clear of text and tables first; failing that, of parts, as before.
    for (const keepOff of [strict, rects]) {
      for (const c of options) {
        const j = judge(c, others, keepOff, bars);
        if (!j.ok) continue;
        // Nor along another wire of its own number, but for the stub they share: where they part says nothing (v0.9 E250).
        // Nor close beside a rail, which the rest is judged by afterwards (v0.9 E895).
        const score = j.crossings * 20 + length(c) + (c.length - 2) * 3 + (near ? Math.max(0, along(c, own) - STUB_LEN) * 5 + hugs(c, barList.map((x) => x.line), rects) * 20 : 0);
        const off = offOf(c);
        if (!best || score < best.score || (score === best.score && off < best.off)) best = { pts: c, score, crossings: j.crossings, clear: keepOff === strict, off };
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

/**
 * A wire put beside straight on a rail (E750) turns by its terminal and comes down onto the rail where it lands: the
 * router ran it down to the rail's line and along on top of it. The turn's as near its terminal as leaves it clear, of
 * the names there first, and crosses the fewest wires.
 */
function jogOntoRails(page: Page, segs: Segment[]): void {
  for (const seg of segs) {
    const t = seg.tapBy ? railTap(page, seg) : undefined;
    const [a, b] = [endPoint(page, seg.from), endPoint(page, seg.to)];
    if (!t || !a || !b || seg.points.length < 2) continue;
    const [far, near] = t.end === "to" ? [a, b] : [b, a];
    const last = t.end === "to" ? seg.points[seg.points.length - 2]! : seg.points[1]!;
    // Across the rail's line: `k` along it, `o` out from it.
    const [k, o] = t.rail.rot % 180 === 0 ? [0, 1] : [1, 0];
    if (last[k] === near[k]) continue;
    const rects = page.elements.filter((e) => e.id !== t.rail.id).map((e) => obstacleRect(e)).filter((r): r is Rect => !!r);
    const strict = [...rects, ...page.elements.flatMap((el) => [...judgedTextRects(page, el), ...(tableRect(el) ? [tableRect(el)!] : [])])];
    const others = page.segments.filter((x) => x.id !== seg.id && x.conductor !== seg.conductor && x.points.length >= 2).map((x) => x.points);
    const own = page.segments.filter((x) => x.id !== seg.id && x.conductor === seg.conductor && x.points.length >= 2).map((x) => x.points);
    const way = Math.sign(near[o]! - far[o]!);
    const long = Math.abs(near[o]! - far[o]!);
    let best: { pts: Vec[]; score: number } | undefined;
    for (const keepOff of [strict, rects]) {
      for (let d = 1; d <= Math.max(1, Math.floor(long) - 1) && !(best && d > 12); d++) {
        const turn = far[o]! + way * d;
        const c1: Vec = [far[0], far[1]];
        const c2: Vec = [near[0], near[1]];
        c1[o] = c2[o] = turn;
        const pts = t.end === "to" ? [a, c1, c2, b] : [a, c2, c1, b];
        const j = judge(pts, others, keepOff);
        if (!j.ok) continue;
        const score = j.crossings * 20 + Math.max(0, along(pts, own)) * 5 + (d < 2 ? 2 : d - 2) * 0.5;
        if (!best || score < best.score) best = { pts, score };
      }
      if (best) break;
    }
    if (best) seg.points = best.pts;
  }
}

/** Two ends that face each other, one somewhere on past the other: which way it is between them, and how far; or none. */
function facing(page: Page, seg: Segment, a: Vec, b: Vec): { k: 0 | 1; s: number; far: number } | undefined {
  const [d, e] = [STEP[endDir(page, seg.from)], STEP[endDir(page, seg.to)]];
  if (!d || !e || d[0] !== -e[0] || d[1] !== -e[1]) return undefined;
  const k = d[0] ? 0 : 1;
  const far = (b[k] - a[k]) * d[k];
  return far > 2 * STUB_LEN ? { k, s: d[k], far } : undefined;
}

/**
 * Once across (v0.9 E895), for a wire that doubled back between two ends that face each other: out of its terminal, over,
 * and on to its other end. It turns just past the names under its module, or halfway where there's none, or as near there
 * as leaves it clear of parts, words, rails and other wires, and of where their numbers print, and crosses the fewest.
 */
function acrossOnce(page: Page, seg: Segment, past?: number): void {
  const [a, b] = [endPoint(page, seg.from), endPoint(page, seg.to)];
  const way = a && b && facing(page, seg, a, b);
  if (!a || !b || !way) return;
  const atFrom = !!findElement(page, seg.from[0])?.params.pmod;
  const wanted = past === undefined ? way.far / 2 : atFrom ? past + 1 : way.far - past - 1;
  const rects = [blockRect(page), ...page.elements.map((el) => obstacleRect(el))].filter((r): r is Rect => !!r);
  const strict = [...rects, ...page.elements.flatMap((el) => [...judgedTextRects(page, el), ...(tableRect(el) ? [tableRect(el)!] : [])])];
  const list = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  const others = page.segments.filter((o) => o.id !== seg.id && o.conductor !== seg.conductor && o.points.length >= 2).map((o) => o.points);
  const own = page.segments.filter((o) => o.id !== seg.id && o.conductor === seg.conductor && o.points.length >= 2).map((o) => o.points);
  const numbers = labelZones([...others, ...own]);
  let best: { pts: Vec[]; score: number } | undefined;
  for (const keepOff of [strict, rects]) {
    for (let t = 1; t < way.far; t++) {
      const [c1, c2]: Vec[] = [[a[0], a[1]], [b[0], b[1]]];
      c1![way.k] = c2![way.k] = a[way.k] + way.s * t;
      const pts = simplifyRoute([a, c1!, c2!, b]);
      const j = judge(pts, others, keepOff, { list, seg });
      if (!j.ok) continue;
      const score = j.crossings * 20 + hugs(pts, list.map((x) => x.line), rects) * 20 + textHits(pts, numbers) * 10 + Math.max(0, along(pts, own) - STUB_LEN) * 5 + Math.abs(t - wanted) * 0.5;
      if (!best || score < best.score) best = { pts, score };
    }
    if (best) break;
  }
  if (best) seg.points = best.pts;
}

/** How much of a route lies along others, units. */
function along(pts: Vec[], others: Vec[][]): number {
  let n = 0;
  for (let i = 1; i < pts.length; i++)
    for (const o of others)
      for (let j = 1; j < o.length; j++) {
        const [p, q, r, s] = [pts[i - 1]!, pts[i]!, o[j - 1]!, o[j]!];
        for (const [k, m] of [[0, 1], [1, 0]] as const)
          if (p[k] === q[k] && r[k] === s[k] && p[k] === r[k]) n += Math.max(0, Math.min(Math.max(p[m], q[m]), Math.max(r[m], s[m])) - Math.max(Math.min(p[m], q[m]), Math.min(r[m], s[m])));
      }
  return n;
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

interface RouteOptions {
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
 * The parts a wire is wired to that it goes straight through, in at one of their terminals and out at another (v0.9 E902):
 * on paper it shorts them. Not a terminal's or a plant's, whose row of terminals is kept clear of as one.
 */
function throughOwn(page: Page, seg: Segment): string[] {
  return [...new Set([seg.from[0], seg.to[0]])].filter((id) => {
    const el = findElement(page, id);
    if (!el || NOT_OBSTACLES.has(el.symbol) || benchOf(el) !== "draft" || el.symbol === "terminal" || el.symbol === "plant-view") return false;
    const ts = localGeometry(el, "").terminals.map((t) => [el.pos[0] + t.at[0], el.pos[1] + t.at[1]] as Vec);
    return seg.points.some((q, i) => {
      const p = seg.points[i - 1];
      if (!p) return false;
      const [k, o] = p[0] === q[0] ? [0, 1] : [1, 0];
      return ts.filter((t) => Math.abs(t[k]! - p[k]!) < 0.01 && t[o]! >= Math.min(p[o]!, q[o]!) - 0.01 && t[o]! <= Math.max(p[o]!, q[o]!) + 0.01).length > 1;
    });
  });
}

/**
 * A wire that goes straight through a part it's wired to is routed again round it, by itself (v0.9 E902, ruled 1 Jan 2027,
 * 06:49); where it has no way by itself, with what else is wired to that part, as that was routed round it. No other wire
 * moves, and with no way round for them either, they stay as they were.
 */
function roundItsPart(avoid: Avoid, page: Page, auto: { seg: Segment; a: Vec; b: Vec }[]): void {
  for (const x of auto) {
    if (!throughOwn(page, x.seg).length) continue;
    repairRoutes(page, [x.seg], true, true);
    const parts = throughOwn(page, x.seg);
    if (!parts.length) continue;
    const group = auto.filter((o) => parts.includes(o.seg.from[0]) || parts.includes(o.seg.to[0]));
    const was = group.map((g) => g.seg.points);
    routeWith(avoid, page, group, true);
    repairRoutes(page, group.map((g) => g.seg), false);
    jogOntoRails(page, group.map((g) => g.seg));
    // Out of the way now, so by itself as it would have been.
    repairRoutes(page, [x.seg], true, true);
    if (group.some((g) => throughOwn(page, g.seg).length)) group.forEach((g, i) => (g.seg.points = was[i]!));
  }
}

/**
 * A wire straight up or down just inside a coil's box, wide since its tag went in it (v0.8 E136), is over on the first grid
 * line clear of it, still straight (v0.9 E902, ruled 1 Jan 2027, 06:52: "it just adds minimal padding to the wire coming
 * back up … without interfering with the relay's box"), and the coil's contact table over past it. No new route: only a
 * run between two corners, and only where there's room, for the run and for the table; else it stays as it was routed.
 */
function besideCoils(page: Page, segs: Segment[]): void {
  const coils = page.elements.filter((el) => el.symbol === "coil");
  if (!coils.length) return;
  const bars = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  const rects = [blockRect(page), ...page.elements.map((el) => obstacleRect(el))].filter((r): r is Rect => !!r);
  const words = page.elements.flatMap((el) => judgedTextRects(page, el));
  const over = new Set<string>();
  for (const el of coils) {
    const b = localGeometry(el, "").body;
    const [top, foot] = [el.pos[1] + b.y, el.pos[1] + b.y + b.h];
    for (const s of [-1, 1] as const) {
      const edge = s < 0 ? -b.x : b.x + b.w;
      const clear = el.pos[0] + s * (edge + gridPast(edge));
      for (const seg of segs) {
        const i = seg.points.findIndex((p, k) => k > 0 && k < seg.points.length - 2 && p[0] === clear - s && seg.points[k + 1]![0] === clear - s && Math.min(p[1], seg.points[k + 1]![1]) < foot && Math.max(p[1], seg.points[k + 1]![1]) > top);
        if (i < 0) continue;
        const was = seg.points;
        const now = simplifyRoute(was.map((p, k) => (k === i || k === i + 1 ? [clear, p[1]] : p) as Vec));
        const others = page.segments.filter((o) => o.id !== seg.id && o.conductor !== seg.conductor && o.points.length >= 2).map((o) => o.points);
        const own = page.segments.filter((o) => o.id !== seg.id && o.conductor === seg.conductor && o.points.length >= 2).map((o) => o.points);
        // Its table, where the run would go through it, goes over past it, if nothing's there.
        const before = s > 0 && typeof el.params.xrefDx !== "number" ? tableRect(el) : null;
        const after = before && textHits(now, [before]) > textHits(was, [before]) ? tableRect(el, true) : null;
        const tables = page.elements.flatMap((t) => (t.id === el.id && after ? [after] : (tableRect(t, over.has(t.id) || (t.params.xrefOver === true && stillPast(page, t, segs))) ?? [])));
        const cost = (pts: Vec[]) => [textHits(pts, rects), textHits(pts, [...words, ...tables]), touches(pts, others), wireCrossings(pts, others), railCrossings(pts, bars, seg), onForeignBar(pts, bars, seg) ? 1 : 0, hugs(pts, bars.map((x) => x.line), rects), along(pts, own)];
        const [o, n] = [cost(was), cost(now)];
        if (n.some((x, k) => x > o[k]! + 1e-6)) continue;
        if (after && before) {
          const taken = (r: Rect) => [...rects, ...words, ...tables.filter((t) => t !== after)].filter((x) => overlaps(r, x)).length + textHits(now, [r]) + [...others, ...own].reduce((m, x) => m + textHits(x, [r]), 0);
          if (taken(after) > taken(before) - textHits(now, [before])) continue;
          over.add(el.id);
        }
        seg.points = now;
      }
    }
  }
  for (const el of coils) {
    if (over.has(el.id)) el.params.xrefOver = true;
    else if (el.params.xrefOver !== undefined && !stillPast(page, el, segs)) delete el.params.xrefOver;
  }
}

/** How many times a route touches a wire it isn't joined to: a shared corner, or along it. */
function touches(pts: Vec[], others: Vec[][]): number {
  let n = 0;
  for (const o of others) for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < o.length - 1; j++) if (meet(pts[i]!, pts[i + 1]!, o[j]!, o[j + 1]!) === "touch") n++;
  return n;
}

/** Is a coil's table still over for a wire that isn't being routed now, straight down between the two? */
function stillPast(page: Page, el: Element, routed: Segment[]): boolean {
  const t = tableRect(el);
  return !!t && page.segments.some((s) => !routed.includes(s) && textHits(s.points, [t]) > 0);
}

/**
 * Updates the points of every wire on a page: auto wires are routed,
 * manual wires are refitted to their terminals (and fall back to auto if
 * they can't be kept square).
 */
export function routePage(avoid: Avoid | null, page: Page, opts: RouteOptions = {}): void {
  const auto = routeWires(avoid, page, opts);
  if (avoid && auto.length) besideCoils(page, auto);
}

/** The wires of a page routed, all but what's tidied by a coil: those it routed. */
function routeWires(avoid: Avoid | null, page: Page, opts: RouteOptions): Segment[] {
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
  const routed = auto.map((x) => x.seg);
  if (!auto.length) return routed;

  if (!avoid) {
    for (const { seg, a, b } of auto) seg.points = simpleRoute(a, b, endDir(page, seg.from));
    jogOntoRails(page, routed);
    return routed;
  }

  // As it always has; then each wire that runs along or turns on a rail it isn't wired to is routed
  // again (v0.8 E74, reworked in v0.8.x4): by a simple route out of each end and across, clear of parts,
  // text and contact tables and never along a rail, kept only where it's no worse than the route it
  // replaces. A sheet with no such wire routes exactly as before.
  const barList = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  routeWith(avoid, page, auto);
  repairRoutes(page, routed, false);
  jogOntoRails(page, routed);
  roundItsPart(avoid, page, auto);
  // A wire into a terminal facing away from its other end turns just past the stub: one that runs on
  // further before it turns (up to a rail's line, or round a loop) is routed again too.
  const farTurn = (x: { seg: Segment; a: Vec; b: Vec }) =>
    ([[x.seg.from, x.a, x.b, false], [x.seg.to, x.b, x.a, true]] as const).some(([ref, at, other, last]) => {
      const d = STEP[endDir(page, ref)];
      if (!d || d[0] * (other[0] - at[0]) + d[1] * (other[1] - at[1]) >= 0 || x.seg.points.length < 3) return false;
      const corner = last ? x.seg.points[x.seg.points.length - 2]! : x.seg.points[1]!;
      return Math.abs(corner[0] - at[0]) + Math.abs(corner[1] - at[1]) > STUB_LEN + 1;
    });
  // One that doubles back between ends that face each other (v0.9 E895): down to the terminals, back up under the module it
  // came from and down again, where the router had nothing between the two to turn by.
  const doubles = (x: { seg: Segment; a: Vec; b: Vec }) => {
    const way = facing(page, x.seg, x.a, x.b);
    return !!way && x.seg.points.some((p, i) => i > 0 && (p[way.k] - x.seg.points[i - 1]![way.k]) * way.s < -1e-6);
  };
  // One through a channel's name under a module (v0.9 E250) is routed again as well, round it; so is one that turns and
  // goes through what an arrow says, or close past its tip (E895).
  const channels = page.elements.flatMap((el) => channelNames(page, el));
  const arrows = page.elements.flatMap((el) => (el.symbol === "link" ? judgedTextRects(page, el) : []));
  const names = [...channels, ...arrows];
  const throughArrow = (x: { seg: Segment }) => x.seg.points.length > 2 && textHits(x.seg.points, arrows) > 0;
  /** For a wire at a module: how far past its terminal the names by it run, whole units. */
  const atModule = (seg: Segment): { past: number } | undefined => {
    const past = [seg.from, seg.to].flatMap((ref) => {
      const el = findElement(page, ref[0]);
      const at = endPoint(page, ref);
      return el?.params.pmod && at ? [Math.max(0, ...channelNames(page, el).map((r) => Math.ceil(Math.max(r.y + r.h - at[1], at[1] - r.y))))] : [];
    });
    return past.length ? { past: Math.max(...past) } : undefined;
  };
  // In an order of their own, by where they run, not by the order they were drawn in.
  const wrong = auto
    .map((x) => {
      const bar = onForeignBar(x.seg.points, barList, x.seg);
      const name = !!channels.length && textHits(x.seg.points, channels) > 0;
      const over = doubles(x) || throughArrow(x);
      return { ...x, over, again: bar || name || over || farTurn(x), near: bar || name || over ? atModule(x.seg) : undefined };
    })
    .filter((x) => x.again)
    .sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1] || p.b[0] - q.b[0] || p.b[1] - q.b[1]);
  if (!wrong.length) return routed;
  // E74's rework (v0.8.x4): a route put in place of the router's first is kept only where it's no
  // worse. One that runs along a rail where the old didn't, or through more of the parts' text (the
  // wire's own parts' too), or crosses more rails or wires, or runs much longer, is dropped and the old
  // route kept.
  const text = page.elements.flatMap((el) => [...judgedTextRects(page, el), ...(tableRect(el) ? [tableRect(el)!] : [])]);
  const lines = page.elements.filter(isBar).map((el) => ({ id: el.id, line: barLine(el) }));
  // Parts' outlines; the terminal block's edge is the stubs' to cross, so it isn't counted.
  const rects = page.elements.map((el) => obstacleRect(el)).filter((r): r is Rect => !!r);
  const again = (wires: typeof wrong, once = false) => {
    // Those wires alone, the rest kept as routed: nothing else on the sheet moves.
    const old = new Map(wires.map((x) => [x.seg.id, x.seg.points]));
    // One at a time, each against the sheet as it stands, by the repairs' own simple routes (out of each
    // end a little way, across, and in): the same routes every time. (The router itself, given a stub free
    // to turn any way, breaks ties differently from run to run.)
    for (const x of wires) once ? acrossOnce(page, x.seg, x.near?.past) : repairRoutes(page, [x.seg], true, true, x.near);
    for (const x of wires) {
      const was = old.get(x.seg.id)!;
      const now = x.seg.points;
      if (now === was) continue;
      const others = page.segments.filter((o) => o.id !== x.seg.id && o.conductor !== x.seg.conductor && o.points.length >= 2).map((o) => o.points);
      const labels = labelZones(page.segments.filter((o) => o.id !== x.seg.id && o.points.length >= 2).map((o) => o.points));
      const cost = (pts: Vec[]) => ({
        names: names.length ? textHits(pts, names) : 0,
        words: textHits(pts, text),
        // Where the others' numbers would print is a rough place: a wire once across keeps off them as it can, and a row of
        // such runs a unit apart is right, so they aren't what decides (v0.9 E895).
        text: textHits(pts, text) + (once ? 0 : textHits(pts, labels)),
        hug: hugs(pts, lines.map((l) => l.line), rects),
        // Its own number and colour, where they'd print on this route: over a tag, a table or a part reads badly.
        label: labelZones([pts]).reduce((n, z) => n + [...text, ...rects].filter((r) => overlaps(z, r)).length, 0),
        along: onForeignBar(pts, lines, x.seg) ? 1 : 0,
        rails: railCrossings(pts, lines, x.seg),
        wires: wireCrossings(pts, others),
        length: length(pts),
      });
      const [o, n] = [cost(was), cost(now)];
      // Off a rail it ran along, its own number's place is judged no more: the rule's measure of it is
      // rough (up to 7 units), and the run along the rail is the fault (v0.8.x8 step 4a, E151).
      // Out of a channel's name it ran through (v0.9 E250), nor are the rough places of other wires' numbers, or a wire
      // or two more crossed: those read, and a wire through a name doesn't. Nor off a rail it ran along (E895).
      const freed = n.names < o.names;
      // One that turned on a rail, at a module, crosses that rail once it's off it.
      const offRail = !!x.near && n.along < o.along;
      if (n.along > o.along || n.hug > o.hug || (n.label > o.label && n.along === o.along && !freed) || (!freed && (offRail ? n.words > o.words : n.text > o.text || n.wires > o.wires)) || n.rails > o.rails + (offRail ? 1 : 0) || n.length > o.length * 1.5 + 4) x.seg.points = was;
    }
  };
  // Those that double back, or go through an arrow's words, first, each once across, the ones nearest where they're going
  // before the rest, so a row of them nests; any that has no clear way is routed again with the others.
  const nearest = (x: (typeof wrong)[number]) => (x.b[0] > x.a[0] ? -x.a[0] : x.a[0]);
  again(wrong.filter((x) => x.over).sort((p, q) => nearest(p) - nearest(q)), true);
  again(wrong.filter((x) => !x.over || doubles(x) || throughArrow(x)));
  // Those still through a channel's name have another go, the rest out of their way by then; and last, once across (v0.9
  // E895), anywhere between the two that's clear.
  const through = () => wrong.filter((x) => textHits(x.seg.points, names) > 0).map((x) => ({ ...x, near: atModule(x.seg) }));
  if (names.length) again(through());
  if (names.length) again(through(), true);
  return routed;
}

/**
 * Where other wires' numbers and colours print, near enough: beside the middle of each one's longest
 * run, above a horizontal one up to 7 units long, and upright left of a vertical one (DR-24, v0.8 E153).
 */
function labelZones(routes: Vec[][]): Rect[] {
  const out: Rect[] = [];
  for (const pts of routes) {
    let best = -1;
    let len = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.abs(pts[i]![0] - pts[i + 1]![0]) + Math.abs(pts[i]![1] - pts[i + 1]![1]);
      if (l > len) [best, len] = [i, l];
    }
    if (best < 0 || len < 3) continue;
    const [p, q] = [pts[best]!, pts[best + 1]!];
    const half = Math.min(len, 7) / 2;
    const mid: Vec = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    // Beside a vertical run its text is upright (v0.8 E153): a number's width left of it, a line high.
    out.push(p[0] === q[0] ? { x: mid[0] - 0.45 - 3.6, y: mid[1] - 0.65, w: 3.6, h: 1.3 } : { x: mid[0] - half, y: mid[1] - 1.45, w: 2 * half, h: 1.1 });
  }
  return out;
}

/** Do two boxes overlap (more than touch)? */
function overlaps(a: Rect, b: Rect): boolean {
  const e = 0.05;
  return a.x + a.w > b.x + e && b.x + b.w > a.x + e && a.y + a.h > b.y + e && b.y + b.h > a.y + e;
}

/**
 * How much of a route hugs what it should stand clear of: a run within a unit of a rail and along
 * it, or along a part's outline. On paper either reads as one line.
 */
function hugs(pts: Vec[], bars: [Vec, Vec][], rects: Rect[]): number {
  const inner = lessStubs(pts);
  let n = 0;
  for (let i = 0; i < inner.length - 1; i++) {
    const [p, q] = [inner[i]!, inner[i + 1]!];
    const horiz = Math.abs(p[1] - q[1]) < 1e-6;
    const [lo, hi] = horiz ? [Math.min(p[0], q[0]), Math.max(p[0], q[0])] : [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
    if (hi - lo < 1) continue;
    const overlap = (a: number, b: number) => Math.min(hi, Math.max(a, b)) - Math.max(lo, Math.min(a, b)) > 2;
    for (const [a, b] of bars) {
      const barHoriz = Math.abs(a[1] - b[1]) < 1e-6;
      if (barHoriz !== horiz) continue;
      const off = horiz ? Math.abs(p[1] - a[1]) : Math.abs(p[0] - a[0]);
      if (off > 1e-6 && off <= 1 + 1e-6 && (horiz ? overlap(a[0], b[0]) : overlap(a[1], b[1]))) n++;
    }
    for (const r of rects) {
      const edges = horiz ? [r.y, r.y + r.h] : [r.x, r.x + r.w];
      const at = horiz ? p[1] : p[0];
      if (edges.some((e) => Math.abs(e - at) < 0.3) && (horiz ? overlap(r.x, r.x + r.w) : overlap(r.y, r.y + r.h))) n++;
    }
  }
  return n;
}

/** How many of a route's runs (its stubs left out) pass through text or a contact table. */
function textHits(pts: Vec[], rects: Rect[]): number {
  const inner = lessStubs(pts);
  let n = 0;
  for (let i = 0; i < inner.length - 1; i++) for (const r of rects) if (throughRect(inner[i]!, inner[i + 1]!, r)) n++;
  return n;
}

/** How many times a route crosses a rail or busbar its wire isn't wired to. */
function railCrossings(pts: Vec[], bars: { id: string; line: [Vec, Vec] }[], seg: Segment): number {
  let n = 0;
  for (const { id, line } of bars) {
    if (seg.from[0] === id || seg.to[0] === id) continue;
    for (let i = 0; i < pts.length - 1; i++) if (meet(pts[i]!, pts[i + 1]!, line[0], line[1]) === "cross") n++;
  }
  return n;
}

/** How many times a route crosses other wires. */
function wireCrossings(pts: Vec[], others: Vec[][]): number {
  let n = 0;
  for (const o of others) for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < o.length - 1; j++) if (meet(pts[i]!, pts[i + 1]!, o[j]!, o[j + 1]!) === "cross") n++;
  return n;
}

/** One run of the router over a sheet's wires; `round`, each part's box out past the line its terminals are on (v0.9 E902). */
function routeWith(avoid: Avoid, page: Page, auto: { seg: Segment; a: Vec; b: Vec }[], round = false): void {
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
      const r = obstacleRect(el, round);
      if (r) router.addShape({ x: r.x, y: r.y, width: r.w, height: r.h });
      // Tags, ratings and colour codes beside a symbol get their own small obstacles,
      // so a wire doesn't run through them. (Tags and labels are often placed
      // across a rung on purpose; wires going round them would wander.)
      // Tags aren't known until Renumber: allow for a typical one.
      for (const t of textRects(el)) router.addShape({ x: t.x, y: t.y, width: t.w, height: t.h });
    }
    const conns: { seg: Segment; a: Vec; b: Vec; conn: ConnRef; sa: Vec; sb: Vec }[] = [];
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
      const conn = router.addConnector(
        { x: sa[0], y: sa[1], directions: dirFlags(avoid, page, item.seg.from) },
        { x: sb[0], y: sb[1], directions: dirFlags(avoid, page, item.seg.to) },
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
 * A wire's end on a rail or busbar (v0.9 E352's, one place): which end it is, where straight above or below its other end
 * would be along it, and the rail's length. None where neither end is on one, or its other end faces away from it: a
 * terminal pointing away (a lamp's V- below it, wired back up) keeps its tap where it was put, or the wire would have to
 * double back past its own symbol.
 */
export function railTap(page: Page, seg: Segment, which?: "from" | "to"): { end: "from" | "to"; straight: number; at: number; len: number; rail: Element } | undefined {
  const faces = (dir: string, railBelow: boolean, horizontal: boolean) => dir === "any" || (horizontal ? dir === (railBelow ? "down" : "up") : true);
  for (const end of which ? [which] : (["from", "to"] as const)) {
    const [railEnd, otherEnd] = end === "from" ? [seg.from, seg.to] : [seg.to, seg.from];
    const rail = findElement(page, railEnd[0]);
    if (!rail || !isBar(rail) || otherEnd[0] === rail.id) continue;
    const p = endPoint(page, otherEnd);
    // A feed is one point (v0.8 E143): nothing to slide along.
    if (!p || rail.params.drawsAs === "feed") continue;
    const len = typeof rail.params.length === "number" ? rail.params.length : 0;
    const horizontal = rail.rot % 180 === 0;
    if (!faces(endDir(page, otherEnd), horizontal && rail.pos[1] > p[1], horizontal)) continue;
    const straight = rail.rot === 0 ? p[0] - rail.pos[0] : rail.rot === 180 ? rail.pos[0] - p[0] : rail.rot === 90 ? p[1] - rail.pos[1] : rail.pos[1] - p[1];
    if (Number.isInteger(straight)) return { end, straight, at: Number(railEnd[1]), len, rail };
  }
  return undefined;
}
/**
 * A wire drawn, or its end dropped, on a rail beside straight under its other end stays where it was put (E750, ruled 30
 * Dec 2026, 14:11): two wires can land side by side, not one on the other. Within a unit of straight, it's straight.
 */
export function keepTap(page: Page, seg: Segment): void {
  const t = railTap(page, seg);
  const by = t ? t.at - t.straight : 0;
  if (Math.abs(by) > 1) seg.tapBy = by;
  else delete seg.tapBy;
}

/**
 * Wires on rails and busbars tap straight above or below the other end:
 * when a symbol moves along a rung, its rail tap moves with it rather than
 * the wire running along the rail, as far along as it was put by hand (E750). Hand-routed wires keep their tap.
 */
export function slideRailTaps(page: Page): void {
  for (const seg of page.segments) {
    if (seg.route === "manual") continue;
    for (const end of ["from", "to"] as const) {
      const t = railTap(page, seg, end);
      if (!t) continue;
      const along = t.straight + (seg.tapBy ?? 0);
      if (along >= 0 && along <= t.len) seg[end][1] = String(along);
      else if (t.straight >= 0 && t.straight <= t.len) seg[end][1] = String(t.straight);
    }
  }
}
