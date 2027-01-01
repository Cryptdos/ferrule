import { projectMemo } from "./elementindex";
/**
 * Room for a wire's text (v0.8 E153): what on a sheet its number and colour mustn't sit on, other wires and the
 * parts, so text beside a vertical leg is placed where it's clear: left of the leg, else right, else moved along it.
 * One piece of code for the drawing and for Check, which says where one still sits on something (CK-85).
 */
import { blockHalf } from "./blocks";
import { AREA_UNITS, type Rect, type Vec } from "./geometry";
import type { Page, Project, Segment } from "./model";
import { benchOf, isBar, isFeed, labelBlockRect, localGeometry, ratingBlockRect, textBounds } from "./symbols";
import { elementTexts } from "./tags";
import { BLOCK_INSET, labelOnLinkEnd, legLabels, routeOf, wireTextBox, wireTexts, type Room, type WireText } from "./wires";

/** Parts a wire's text may sit on without harm: none of them is drawn where text would hide it. */
const NOT_IN_THE_WAY = new Set(["junction", "text", "box", "arrow", "highlight", "callout", "polygon", "image", "plate-shown", "strip-line", "screen"]);

/** What a wire's text has met, as Check names it. */
interface Hit {
  /** A wire's id, or a part's. */
  id: string;
  kind: "wire" | "part";
}

/** Do two boxes overlap, by more than a hair? */
const over = (a: Rect, b: Rect, e = 0.08) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > e && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > e;

/**
 * How far a wire's text keeps clear of a vertical wire beside it, in units: about 0.15 mm (v0.8 E271; 0.4 mm at E220's
 * 2.0 mm), so a four-character number at 2.3 mm (4.5 mm) still reads across between poles 3 units apart.
 */
const WIRE_CLEAR = 0.08;

/** A run of wire as a thin box. */
const legBox = (a: Vec, b: Vec): Rect => ({ x: Math.min(a[0], b[0]) - 0.05, y: Math.min(a[1], b[1]) - 0.05, w: Math.abs(a[0] - b[0]) + 0.1, h: Math.abs(a[1] - b[1]) + 0.1 });

/** The things on a sheet a wire's text mustn't sit on, each with what it is. */
function obstacles(project: Project, page: Page, route?: (s: Segment) => Vec[]): { r: Rect; hit: Hit }[] {
  if (!route) return projectMemo(project, page, "obstacles", () => obstacles(project, page, (s) => routeOf(page, s)));
  const out: { r: Rect; hit: Hit }[] = [];
  for (const s of page.segments) {
    const pts = route(s);
    for (let i = 1; i < pts.length; i++) out.push({ r: legBox(pts[i - 1]!, pts[i]!), hit: { id: s.id, kind: "wire" } });
  }
  for (const el of page.elements) {
    if (el.symbol === "screen") {
      // A cable's words are in the way (E687); its line isn't.
      for (const p of localGeometry(el, elementTexts(el, project)).prims) if (p.t === "text" && p.text) { const b = textBounds(p); out.push({ r: { x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h }, hit: { id: el.id, kind: "part" } }); }
      continue;
    }
    if (benchOf(el) !== "draft" || NOT_IN_THE_WAY.has(el.symbol)) continue;
    const g = localGeometry(el, elementTexts(el, project));
    if (el.symbol === "rail") {
      // A rail is a line, as a wire is; a feed (v0.8 E143) is its name.
      const len = isFeed(el) ? 0 : Number(el.params.length) || 0;
      if (len) out.push({ r: legBox(el.pos, [el.pos[0] + len, el.pos[1]]), hit: { id: el.id, kind: "part" } });
    } else {
      const b = g.body;
      out.push({ r: { x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h }, hit: { id: el.id, kind: "part" } });
      // Its lines past its body too (v0.8.x10, with E238): a contact's leads, a switch's blade, so a wire's text isn't
      // put across them.
      for (const q of g.prims) {
        if (q.t !== "line") continue;
        for (let k = 1; k < q.pts.length; k++) {
          const a0: Vec = [el.pos[0] + q.pts[k - 1]![0], el.pos[1] + q.pts[k - 1]![1]];
          const a1: Vec = [el.pos[0] + q.pts[k]![0], el.pos[1] + q.pts[k]![1]];
          out.push({ r: legBox(a0, a1), hit: { id: el.id, kind: "part" } });
        }
      }
    }
    // A rating put under its label (v0.9 E244) keeps the white under it that a line of its block has.
    const rated = ratingBlockRect(el, g);
    if (rated && g.rateShift) rated.h += 0.4;
    for (const r of [labelBlockRect(el, g), rated]) if (r) out.push({ r, hit: { id: el.id, kind: "part" } });
    // Every other text of it too: a module's channel names under its terminals, a contact table, a rail's name.
    for (const p of g.prims) {
      if (p.t !== "text" || !p.text) continue;
      const b = textBounds(p);
      out.push({ r: { x: el.pos[0] + b.x, y: el.pos[1] + b.y, w: b.w, h: b.h }, hit: { id: el.id, kind: "part" } });
    }
  }
  // The panel boundary's terminal block, across the sheet.
  if (page.boundaryY !== null) {
    const h = blockHalf(page);
    out.push({ r: { x: BLOCK_INSET, y: page.boundaryY - h, w: AREA_UNITS.w - BLOCK_INSET * 2, h: 2 * h }, hit: { id: "", kind: "part" } });
  }
  return out;
}

/**
 * Every wire's text on a sheet as it's drawn (DR-24, v0.8 E153): each label by the rules, placed where it has room,
 * in the sheet's order, each kept clear of the wires, the parts and the text already placed. None where a link end
 * carries it (A27). `at` says where a wire's text is slid to by hand, if it is (while it's dragged, too).
 */
export function sheetWireTexts(
  project: Project,
  page: Page,
  route?: (s: Segment) => Vec[],
  at?: (s: Segment) => number | undefined,
  colourAt?: (s: Segment) => number | undefined,
): Map<string, WireText[]> {
  // Worked out once a redraw where the routes and the text are the sheet's own (v0.8 E234); a drag works it out afresh.
  if (!route && !at && !colourAt) return projectMemo(project, page, "wireTexts", () => sheetWireTextsOf(project, page, undefined, (s) => s.labelAt, (s) => s.colourAt));
  return sheetWireTextsOf(project, page, route, at ?? ((s) => s.labelAt), colourAt ?? ((s) => s.colourAt));
}
function sheetWireTextsOf(
  project: Project,
  page: Page,
  routeGiven: ((s: Segment) => Vec[]) | undefined,
  at: (s: Segment) => number | undefined,
  colourAt: (s: Segment) => number | undefined,
): Map<string, WireText[]> {
  const route = routeGiven ?? ((s: Segment) => routeOf(page, s));
  const all = obstacles(project, page, routeGiven);
  // Text keeps a little clear of a vertical wire beside it (v0.8 E220, E271): poles 3 units apart take four characters
  // at 2.3 mm with room between, and a fifth is written along its wire rather than touching the next.
  const near = all.map((o) => (o.hit.kind === "wire" && o.r.h > o.r.w ? { ...o, r: { ...o.r, x: o.r.x - WIRE_CLEAR, w: o.r.w + 2 * WIRE_CLEAR } } : o));
  const placed: { r: Rect; seg: string }[] = [];
  const labels = legLabels(project, page, routeGiven);
  const onBar = (ref: [string, string]) => isBar(page.elements.find((e) => e.id === ref[0]));
  const out = new Map<string, WireText[]>();
  for (const seg of page.segments) {
    if (!project.conductors.some((c) => c.id === seg.conductor)) continue;
    const pts = route(seg);
    const label = labels.get(seg.id) ?? {};
    const a = at(seg);
    const ca = colourAt(seg);
    if (a === undefined && ca === undefined && labelOnLinkEnd(page, seg, pts, label)) continue;
    // Its own wire's other runs are in the way too (v0.8.x10, with E238): the text is never put across a run of its own
    // wire. The run it's beside never meets it: it sits clear of that run by more than the run's box.
    // Another wire's text is cleared by a line of it above and below (v0.8 E356), where the label is placed by itself:
    // stepped down beside another's, it sits a clear line under it, not hard against it. Where nowhere has that, the
    // nearest place clear of it, as before.
    const gapped = (q: Rect): Rect => ({ x: q.x, y: q.y - q.h, w: q.w, h: q.h * 3 });
    const roomOf = (gap: boolean): Room => (r) => !near.some((o) => (o.hit.id !== seg.id || o.hit.kind === "wire") && over(r, o.r)) && !placed.some((q) => q.seg !== seg.id && over(r, gap ? gapped(q.r) : q.r));
    const opts = { ...label, railFrom: onBar(seg.from), railTo: onBar(seg.to), ...(a !== undefined ? { labelAt: a } : {}), ...(ca !== undefined ? { colourAt: ca } : {}), ...(seg.numberWay ? { way: seg.numberWay } : {}) };
    const byItself = a === undefined && ca === undefined;
    let texts = wireTexts(pts, { ...opts, room: roomOf(byItself) });
    if (byItself && !texts.every((t) => roomOf(true)(wireTextBox(t)))) texts = wireTexts(pts, { ...opts, room: roomOf(false) });
    for (const t of texts) placed.push({ r: wireTextBox(t), seg: seg.id });
    out.set(seg.id, texts);
  }
  return out;
}

/**
 * Where a wire's printed text still sits on another wire or a part (v0.8 E153, CK-85), once placed where it has room:
 * each text with what it sits on.
 */
export function wireTextHits(project: Project, page: Page): { seg: Segment; text: WireText; hits: Hit[] }[] {
  const all = obstacles(project, page);
  const texts = sheetWireTexts(project, page);
  const out: { seg: Segment; text: WireText; hits: Hit[] }[] = [];
  for (const seg of page.segments)
    for (const t of texts.get(seg.id) ?? []) {
      const box = wireTextBox(t);
      const hits = all.filter((o) => o.hit.id !== seg.id && over(box, o.r)).map((o) => o.hit);
      const seen = new Set<string>();
      const once = hits.filter((h) => !seen.has(h.id) && seen.add(h.id));
      if (once.length) out.push({ seg, text: t, hits: once });
    }
  return out;
}
