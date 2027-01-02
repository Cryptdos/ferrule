/**
 * Wire geometry (DESIGN.md §3, milestone 2). Routes are orthogonal
 * polylines in grid units whose first and last points sit on terminals.
 * These helpers are pure so the UI, the router and tests share them.
 */
import { projectMemo } from "./elementindex";
import { feedSideColours } from "./feed";
import { colourRuns } from "./legcolours";
import { BLOCK_INSET } from "./blocks";
import { blockSlot } from "./cores";
import { rotate, textUnits, type Rect, type Vec } from "./geometry";
import { cleanSize, sizeText, DRAWN_ONLY, EARTH_DIST, supplyMark, type Element, type Page, type PinRole, type PlantItem, type Project, type Segment, type TerminalRef } from "./model";
import { getSymbol, isBar, terminalDir, terminalPoint, viewTerminalKey } from "./symbols";
import { CAP_HEIGHT, textWidth } from "./textwidth";
import { barColour, colourCode, colourText } from "./wirecolours";
import { supplyOf } from "./conductors";
import { sizeOfLeg, wireSizes, type WireSized } from "./wiresizes";

const eq = (a: Vec, b: Vec) => a[0] === b[0] && a[1] === b[1];

/** Drop repeated points and points in the middle of a straight run. */
export function simplifyRoute(points: Vec[]): Vec[] {
  const out: Vec[] = [];
  for (const p of points) {
    if (out.length && eq(out[out.length - 1]!, p)) continue;
    out.push([p[0], p[1]]);
    while (out.length >= 3) {
      const [a, b, c] = out.slice(-3) as [Vec, Vec, Vec];
      const collinear = (a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1]);
      if (!collinear) break;
      out.splice(out.length - 2, 1);
    }
  }
  return out;
}

export function isOrthogonal(points: Vec[]): boolean {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (a[0] !== b[0] && a[1] !== b[1]) return false;
  }
  return true;
}

/**
 * A simple fallback route: straight if aligned, otherwise one bend placed
 * to leave each terminal in its own direction where possible.
 */
export function simpleRoute(a: Vec, b: Vec, startDir: string = "any"): Vec[] {
  if (a[0] === b[0] || a[1] === b[1]) return [a, b];
  const vertical = startDir === "up" || startDir === "down" || startDir === "any";
  return vertical ? [a, [a[0], b[1]], b] : [a, [b[0], a[1]], b];
}

/**
 * Drag one leg of a route sideways by `delta` (only the component across
 * the leg counts). Dragging the first or last leg adds a short jog so the
 * wire stays on its terminal.
 */
export function dragLeg(points: Vec[], index: number, delta: Vec): Vec[] {
  if (index < 0 || index >= points.length - 1) return points;
  let pts = points.map((p) => [p[0], p[1]] as Vec);
  let i = index;
  if (i === 0) {
    pts = [pts[0]!, [pts[0]![0], pts[0]![1]], ...pts.slice(1)];
    i = 1;
  }
  if (i === pts.length - 2) {
    const last = pts[pts.length - 1]!;
    pts = [...pts.slice(0, -1), [last[0], last[1]], last];
  }
  const a = pts[i]!;
  const b = pts[i + 1]!;
  const vertical = a[0] === b[0];
  if (vertical) {
    a[0] += delta[0];
    b[0] += delta[0];
  } else {
    a[1] += delta[1];
    b[1] += delta[1];
  }
  return pts;
}

/**
 * The leg that lands on a rail, dragged along it (E750): its landing goes with it, and it jogs by its other end where
 * that's all there is of the wire. `last`, whether it's the route's last leg (else its first).
 */
export function dragTapLeg(points: Vec[], last: boolean, delta: Vec): Vec[] {
  const pts = (last ? points : [...points].reverse()).map((p) => [p[0], p[1]] as Vec);
  const n = pts.length;
  const [q, p] = [pts[n - 2]!, pts[n - 1]!];
  const k = q[0] === p[0] ? 0 : 1;
  const d = delta[k]!;
  if (d) {
    if (n === 2) {
      const o = 1 - k;
      const long = p[o]! - q[o]!;
      const jog = q[o]! + Math.sign(long) * Math.min(2, Math.max(1, Math.floor(Math.abs(long) / 2)));
      const a: Vec = [q[0], q[1]];
      const b: Vec = [q[0], q[1]];
      a[o] = b[o] = jog;
      b[k]! += d;
      pts.splice(1, 0, a, b);
    } else q[k]! += d;
    p[k]! += d;
  }
  return last ? pts : pts.reverse();
}

/**
 * Keep a manual route attached when its terminals move: the end points
 * move and the legs next to them slide to stay square. Returns null when
 * the route can't be kept (too short or no longer orthogonal), meaning it
 * should go back to automatic routing.
 */
export function refitManual(points: Vec[], start: Vec, end: Vec): Vec[] | null {
  // A straight wire laid by hand (v0.9 E352) is kept straight while its ends stay in line; out of line, the router has it.
  if (points.length === 2) return start[0] === end[0] || start[1] === end[1] ? [[start[0], start[1]], [end[0], end[1]]] : null;
  if (points.length < 3) return null;
  const pts = points.map((p) => [p[0], p[1]] as Vec);
  const move = (endIdx: number, nextIdx: number, to: Vec) => {
    const p = pts[endIdx]!;
    const n = pts[nextIdx]!;
    if (p[0] === n[0]) n[0] = to[0];
    else n[1] = to[1];
    pts[endIdx] = [to[0], to[1]];
  };
  move(0, 1, start);
  move(pts.length - 1, pts.length - 2, end);
  return isOrthogonal(pts) ? simplifyRoute(pts) : null;
}

/** Distance from a point to a polyline. */
export function distanceToRoute(p: Vec, points: Vec[]): { dist: number; leg: number } {
  let best = { dist: Infinity, leg: -1 };
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    if (d < best.dist) best = { dist: d, leg: i };
  }
  return best;
}

/** The nearest grid point on a route to `p`. */
export function nearestPointOnRoute(p: Vec, points: Vec[]): Vec | null {
  const { leg } = distanceToRoute(p, points);
  if (leg < 0) return null;
  const a = points[leg]!;
  const b = points[leg + 1]!;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(Math.min(lo, hi), v));
  return a[0] === b[0]
    ? [a[0], Math.round(clamp(p[1], a[1], b[1]))]
    : [Math.round(clamp(p[0], a[0], b[0])), a[1]];
}

export function findElement(page: Page, id: string): Element | undefined {
  return page.elements.find((e) => e.id === id);
}

export function endPoint(page: Page, ref: TerminalRef): Vec | null {
  const el = findElement(page, ref[0]);
  return el ? terminalPoint(el, ref[1]) : null;
}

export function endDir(page: Page, ref: TerminalRef): string {
  const el = findElement(page, ref[0]);
  return el ? terminalDir(el, ref[1]) : "any";
}

/** Points to draw for a segment, falling back to a simple route if none are stored. */
export function routeOf(page: Page, seg: Segment): Vec[] {
  if (seg.points.length >= 2) return seg.points;
  const a = endPoint(page, seg.from);
  const b = endPoint(page, seg.to);
  return a && b ? simpleRoute(a, b, endDir(page, seg.from)) : [];
}

/**
 * Connection dots: where a wire taps a rail or busbar part-way along, and
 * where three or more wires meet at one terminal. Junction elements draw
 * their own dot.
 */
export function connectionDots(page: Page): Vec[] {
  const count = new Map<string, { n: number; at: Vec; tap: boolean }>();
  for (const seg of page.segments) {
    for (const ref of [seg.from, seg.to]) {
      const el = findElement(page, ref[0]);
      if (!el || el.symbol === "junction") continue;
      const at = terminalPoint(el, ref[1]);
      if (!at) continue;
      const key = `${ref[0]}:${ref[1]}`;
      const bar = isBar(el);
      const len = typeof el.params.length === "number" ? el.params.length : 0;
      const tap = bar && ref[1] !== "0" && ref[1] !== String(len);
      const cur = count.get(key) ?? { n: 0, at, tap };
      cur.n += 1;
      count.set(key, cur);
    }
  }
  return [...count.values()].filter((c) => c.tap || c.n >= 3).map((c) => c.at);
}

/**
 * How many wires land on a distribution block (v0.5 A23, design-wire-numbering
 * §3): each needs a way of its own, so it's the fewest ways the block can have.
 * Counted from the drawing, on the block's own sheet: a block doesn't span sheets.
 */
export function blockWays(project: Project, el: Element): number {
  const page = project.pages.find((p) => p.elements.some((e) => e.id === el.id));
  let n = 0;
  for (const seg of page?.segments ?? []) for (const ref of [seg.from, seg.to]) if (ref[0] === el.id) n++;
  return n;
}
/**
 * The fewest ways a distribution block can have (v0.9 E957): the wires drawn on it and, where it's the only block on its line,
 * those on the line's rails too, on every sheet. A rail's how the line's drawn (DR-49); its places are wired from its block, a
 * way each. With two blocks on a line, which of them a rail's are wired from isn't drawn, so each has its own alone.
 */
export function waysNeeded(project: Project, el: Element): number {
  const line = el.params.dist;
  const own = blockWays(project, el);
  if (!line || line === EARTH_DIST) return own;
  const bars = new Map(project.pages.flatMap((p) => p.elements.filter((e) => isBar(e) && e.params.dist === line).map((e) => [e.id, e] as const)));
  if ([...bars.values()].some((e) => e.symbol === "busbar" && e.id !== el.id)) return own;
  const rails = project.pages.flatMap((p) => p.segments).filter((s) => s.from[0] !== el.id && s.to[0] !== el.id && bars.has(s.from[0]) !== bars.has(s.to[0]));
  return own + rails.length;
}

/**
 * Is a wire's end out in the field: on a part outside the panel boundary, or on the field side
 * of a terminal in the boundary's block, the connection below it (v0.8 E65)? An Incoming
 * supply's arrow isn't (v0.8 E82, E68's arrow reverted): its legs are field wires only when
 * set so by hand (*Kind*).
 */
export function fieldEnd(el: Element | undefined, terminal: string): boolean {
  if (!el) return false;
  if (el.zone === "external") return true;
  // An incoming supply's arrow (v0.8 E261): the incoming cable, which goes into an isolator, is a field core.
  if (el.symbol === "supply") return true;
  // A plant view whose plant isn't *In the panel* (v0.8 E353): its wires are a field cable's cores, wherever it's drawn.
  if (el.symbol === "plant-view" && el.params.pfield === true) return true;
  if (el.symbol === "terminal" && el.params.onBlock === true) {
    const at = terminalPoint(el, terminal);
    return !!at && at[1] > el.pos[1];
  }
  return false;
}

/**
 * A wire with an end on an incoming supply (v0.8 E261): the incoming cable, a field core with no choice. Its supply's
 * number starts where a rail or block assigned to it does; nothing is checked about the isolator it goes into (R39).
 */
export function fromIncomer(page: Page, seg: Segment): boolean {
  return [seg.from, seg.to].some(([id]) => page.elements.find((e) => e.id === id)?.symbol === "supply");
}

/** Is this a field wire (out to plant)? Set by hand (*Kind*), or by an end in the field (`fieldEnd`); one off an incoming supply always is (v0.8 E261). */
export function isFieldWire(page: Page, seg: Segment): boolean {
  if (fromIncomer(page, seg)) return true;
  if (seg.field !== undefined) return seg.field;
  const end = ([id, t]: TerminalRef) => fieldEnd(page.elements.find((e) => e.id === id), t);
  return end(seg.from) || end(seg.to);
}

/**
 * A data cable (v0.8 E147): a wire with an end on a port, a plant's or module's terminal shown as an Ethernet or
 * USB port (v0.6 E48). Drawn dotted, so it isn't taken for a field wire, which is dashed. A comms cable's cores
 * (RS485 on ordinary terminals) aren't data cables: they stay dashed, as field wires are.
 */
export function isDataCable(project: Pick<Project, "plant">, page: Page, seg: Segment): boolean {
  return [seg.from, seg.to].some(([id, t]) => {
    const el = page.elements.find((e) => e.id === id);
    // The site's uplink, and a LAN's own block (E772): sockets too.
    if (el?.symbol === "sitelan" || (el?.symbol === "run" && t.endsWith("E"))) return true;
    if (el?.symbol !== "plant-view") return false;
    const item = project.plant.find((p) => p.id === el.params.plant);
    return !!item?.pins?.[t]?.shownAs;
  });
}

/** A sheet's data cables: a cable, not a wire, so none prints its number unless it's ticked (E768, 30 Dec 2026, 16:17). */
function dataCables(project: Project, page: Page): ReadonlySet<string> {
  return projectMemo(project, page, "dataCables", () => new Set(page.segments.filter((s) => isDataCable(project, page, s)).map((s) => s.id)));
}
const NONE: ReadonlySet<string> = new Set();

/** Is this part an earth: the earth symbol, or a terminal of the Earth type (9, 24)? */
export function isEarthPart(el: Element | undefined): boolean {
  return !!el && (el.symbol === "earth" || (el.symbol === "terminal" && el.params.function === "earth"));
}

/** A block or rail on the panel's Earth (v0.8 E149): an earth rail. */
export function isEarthBar(el: Element | undefined): boolean {
  return !!el && isBar(el) && el.params.dist === EARTH_DIST;
}

/**
 * What's on the panel's Earth (v0.8 E149) by being what it is: an earth symbol, but a clean earth (FE), which is a
 * job's own conductor; a terminal of the Earth type; an earth block.
 */
export function isOnEarth(el: Element | undefined): boolean {
  if (!el) return false;
  if (el.symbol === "earth") return el.params.type !== "functional";
  return (el.symbol === "terminal" && el.params.function === "earth") || el.symbol === "connector-block";
}

/**
 * Is a wire's end an earth (v0.9 E609, ruled 28 Dec 2026, 08:25): an earth symbol (any of its types, a functional one
 * too), a terminal of the Earth type, an earth block, or a block or rail on the panel's Earth; and a plant's or module's
 * terminal whose point gives it *Earth* or *FE* (v0.9 E611), so PE looped device to device is E to E. That counts as an
 * end only: such a terminal is never joined to the Earth by name (`netJoins`, v0.8 E149), as that would be a join
 * nobody drew and would tie a clean earth to the protective one.
 */
export function isEarthEnd(el: Element | undefined, terminal?: string, project?: Pick<Project, "plant">): boolean {
  // A cable screen's drain point is an earth end (E681).
  if (isEarthPart(el) || isEarthBar(el) || el?.symbol === "connector-block" || (el?.symbol === "screen" && (terminal === "E" || terminal === "E2")) || isBlockScreen(el, terminal)) return true;
  if (el?.symbol !== "plant-view" || terminal === undefined || !project) return false;
  return earthPin(project.plant.find((x) => x.id === el.params.plant), terminal);
}
/** A plant's or a module's terminal that its point gives *Earth* or *FE* (E611). */
export const earthPin = (item: Pick<PlantItem, "points"> | undefined, terminal: string): boolean => !!item?.points?.some((q) => q.pins.includes(terminal) && DRAWN_ONLY.has(q.roles?.[terminal] as PinRole));

/**
 * An earth wire (v0.9 E609, ruled 28 Dec 2026, 08:25; E605 folded into it, 29 Dec 2026, 01:06): one drawn leg with an
 * earth at either of its own ends, one with an earth at both included (E to E is an extension of X to E, 13:05).
 * Judged by the wire, not its conductor: it prints no number and has no marker, and its *Auto* colour is green-yellow
 * by itself; the rest of its conductor keeps its number and its colour, so a 0 V bonded to the Earth prints *4* on its
 * own legs and nothing on the bond. What's whole-conductor (Simulate, continuity, the Earth's joins) is `earthConductors`.
 */
export function isEarthWire(project: Pick<Project, "plant">, page: Page, seg: Segment): boolean {
  const end = ([id, t]: TerminalRef) => isEarthEnd(page.elements.find((e) => e.id === id), t, project);
  return end(seg.from) || end(seg.to);
}

/** A wire of its own where it meets another (E680, E687): an earth wire, or a field core. */
export function ownKind(project: Pick<Project, "plant">, page: Page, seg: Segment): "earth" | "field" | undefined {
  return isEarthWire(project, page, seg) ? "earth" : isFieldWire(page, seg) && !isDataCable(project, page, seg) ? "field" : undefined;
}
/** The legs of the one physical wire a leg of its own is of: its kind's, joined through dots. */
export function ownLegs(project: Pick<Project, "plant">, page: Page, seg: Segment): Segment[] {
  const kind = ownKind(project, page, seg);
  const out = [seg];
  const dot = (id: string) => page.elements.find((e) => e.id === id)?.symbol === "junction";
  for (const s of out)
    for (const id of [s.from[0], s.to[0]].filter(dot))
      for (const x of page.segments) if (!out.includes(x) && x.conductor === seg.conductor && (x.from[0] === id || x.to[0] === id) && ownKind(project, page, x) === kind) out.push(x);
  return out;
}

/** The wires a *Cable* mark is across, in order, each with where along it (E687). */
export function cableCrossings(page: Page, el: Element): { seg: Segment; x: number }[] {
  const span = typeof el.params.span === "number" ? el.params.span : 3;
  const u = rotate([1, 0], el.rot);
  const out: { seg: Segment; x: number }[] = [];
  for (const seg of page.segments) {
    if (seg.from[0] === el.id || seg.to[0] === el.id) continue;
    const pts = routeOf(page, seg);
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1]!, pts[i]!].map((v) => [v[0] - el.pos[0], v[1] - el.pos[1]] as Vec) as [Vec, Vec];
      const [xp, xq] = [p[0] * u[0] + p[1] * u[1], q[0] * u[0] + q[1] * u[1]];
      const [yp, yq] = [p[1] * u[0] - p[0] * u[1], q[1] * u[0] - q[0] * u[1]];
      if (Math.abs(xp - xq) < 1e-6 && xp > -1 && xp < span + 1 && Math.min(yp, yq) <= 0 && Math.max(yp, yq) >= 0) {
        out.push({ seg, x: xp });
        break;
      }
    }
  }
  return out.sort((a, b) => a.x - b.x);
}
/** Is a leg an earth joined to a cable's screen: the screen itself, not a core (E687). */
export function isDrain(project: Pick<Project, "plant">, page: Page, seg: Segment): boolean {
  const scr = (id: string) => page.elements.find((e) => e.id === id)?.symbol === "screen";
  return isEarthWire(project, page, seg) && ownLegs(project, page, seg).some((s) => scr(s.from[0]) || scr(s.to[0]));
}
/** The cores a mark is across, in order along it, and how many. */
export const cableCoresOf = (project: Pick<Project, "plant">, page: Page, el: Element): Segment[] => cableCrossings(page, el).filter(({ seg }) => !isDrain(project, page, seg)).map((c) => c.seg);
export const cableCores = (project: Pick<Project, "plant">, page: Page, el: Element): number => cableCoresOf(project, page, el).length;
/** The *Cable* mark a leg goes through, if any. */
export function markOf(project: Project, page: Page, seg: Segment): Element | undefined {
  const marks = projectMemo(project, page, "cableMarks", () => {
    const m = new Map<string, Element>();
    for (const el of page.elements) if (el.symbol === "screen") for (const c of cableCrossings(page, el)) m.set(c.seg.id, el);
    return m;
  });
  return marks.get(seg.id) ?? ownLegs(project, page, seg).map((s) => marks.get(s.id)).find(Boolean);
}
/**
 * A leg's cable and size as its physical wire's (E680, E687): `printed`, the size its label adds. A panel wire's size is
 * what feeds it gives (v0.9 E921), and prints where it was set by hand to something else.
 */
export function legWire(project: Project, page: Page, seg: Segment): { own: boolean; cable: string; size: string; printed: string; mark?: Element } {
  const c = project.conductors.find((x) => x.id === seg.conductor);
  if (!c) return { own: false, cable: "", size: "", printed: "" };
  if (!ownKind(project, page, seg)) {
    const w = sizeOfLeg(project, seg);
    return { own: false, cable: c.cable ?? "", size: w.size, printed: printedSize(w) };
  }
  // All of its conductor an earth or a field core: the cable set on the conductor is its own.
  const alone = c.cable && !project.pages.some((pg) => pg.segments.some((s) => s.conductor === c.id && !ownKind(project, pg, s)));
  const mark = markOf(project, page, seg);
  const own = seg.ownSize ?? "";
  const marks = typeof mark?.params.size === "string" ? cleanSize(mark.params.size) : "";
  return { own: true, cable: seg.ownCable ?? (alone ? c.cable : undefined) ?? "", size: own || marks, printed: own && own !== marks ? sizeText(own) : "", ...(mark ? { mark } : {}) };
}
/** What a panel wire's label adds: a size set on it that isn't what it would have had, with its unit (ruled 30 Nov 2026: 1.5 alone isn't clear on a wire). */
const printedSize = (w: WireSized): string => (w.own && w.size !== w.instead ? sizeText(w.size) : "");
/** What a leg onto a rail or block leaves the rail to say (E683). */
export function railSays(project: Project, page: Page, seg: Segment): { number: boolean; colour: boolean } {
  const bar = page.elements.find((e) => (e.id === seg.from[0] || e.id === seg.to[0]) && isBar(e));
  if (!bar) return { number: false, colour: false };
  const n = project.conductors.find((c) => c.id === seg.conductor)?.number;
  return { number: !!n && n === railNumber(project, bar), colour: !(seg.colourSet && colourCode(seg.colour ?? "") !== barColour(project, bar)) };
}

/** The earth wires (v0.9 E609), by leg id: kept for a settled project, or while an index is in force. */
export function earthWires(project: Project): Set<string> {
  return projectMemo(project, project, "earthWires", () => {
    const out = new Set<string>();
    for (const pg of project.pages) for (const seg of pg.segments) if (isEarthWire(project, pg, seg)) out.add(seg.id);
    return out;
  });
}

/** Earth conductors: those that reach an earth symbol, an earth terminal or an earth rail anywhere in the project (24, v0.8 E149). */
export function earthConductors(project: Project): Set<string> {
  return projectMemo(project, project, "earth", () => earthConductorsOf(project));
}
function earthConductorsOf(project: Project): Set<string> {
  const els = new Map<string, Element>();
  for (const pg of project.pages) for (const el of pg.elements) els.set(el.id, el);
  const out = new Set<string>();
  for (const c of project.conductors) if (c.terminals.some((t) => isEarthPart(els.get(t[0])) || isEarthBar(els.get(t[0])))) out.add(c.id);
  return out;
}

/** A wire from a cable screen's drain, drawn dashed like the screen (26). */
export function isScreenWire(page: Page, seg: Segment): boolean {
  const scr = ([id, t]: TerminalRef) => {
    const el = page.elements.find((e) => e.id === id);
    return el?.symbol === "screen" || isBlockScreen(el, t);
  };
  return scr(seg.from) || scr(seg.to);
}
/** A bus block's *SCN* (E771), wherever along it it's wired (E805): its cable's screen, which goes to an earth and not to the controller. */
function isBlockScreen(el: Element | undefined, terminal: string | undefined): boolean {
  return el?.symbol === "run" && !!terminal && el.params.lan !== true && blockSlot(el.params, terminal) === 3;
}

/**
 * Whether a wire prints its number unless told otherwise: not on field wires (out to plant), earth wires (24) or data
 * cables (E768: `data`, those of the sheet).
 * `earth` is the earth wires by leg (v0.9 E609): judged by the wire's own ends, not its conductor.
 */
export function numberByDefault(page: Page, seg: Segment, earth: Set<string>, data: ReadonlySet<string> = NONE): boolean {
  return !isFieldWire(page, seg) && !earth.has(seg.id) && !data.has(seg.id);
}

/**
 * Whether a wire prints its colour unless told otherwise (v0.7 E11): not on a
 * field wire, whose cores aren't the panel builder's to choose. The colour is
 * still held, shown in Colour check and passed on; only the label holds it back.
 */
function colourByDefault(page: Page, seg: Segment): boolean {
  // A field wire prints a colour set on it by hand (v0.8 E90); by itself it has none.
  return !isFieldWire(page, seg) || !!seg.colourSet;
}

/**
 * The wires on a sheet that print their conductor's number: once per
 * conductor, on its longest run, not on every branch at a junction (15).
 * A wire set to show its number always does; one set not to never does.
 */
/** A route's longest straight run. */
function longestLeg(pts: Vec[]): number {
  let m = 0;
  for (let i = 0; i < pts.length - 1; i++) m = Math.max(m, Math.abs(pts[i]![0] - pts[i + 1]![0]) + Math.abs(pts[i]![1] - pts[i + 1]![1]));
  return m;
}

export function numberedSegments(page: Page, earth: Set<string>, route: (seg: Segment) => Vec[], data: ReadonlySet<string> = NONE): Set<string> {
  const out = new Set<string>();
  const best = new Map<string, { id: string; len: number; drop: boolean }>();
  // A drop onto a rail or block prints no number of its own (v0.8 E152), so a wire's other legs are preferred for its
  // number, the longest of them: a wire marked UL from its rail through a terminal reads UL past it (v0.8 E232).
  const bars = new Set(page.elements.filter((e) => isBar(e)).map((e) => e.id));
  for (const seg of page.segments) {
    // An earth wire carries no number at all (v0.9 E609, DR-14): *Show number* is greyed on it, and a tick left from
    // before prints nothing.
    if (earth.has(seg.id)) continue;
    if (seg.showNumber === true) out.add(seg.id);
    if (seg.showNumber !== undefined || !numberByDefault(page, seg, earth, data)) continue;
    const len = longestLeg(route(seg));
    const drop = bars.has(seg.from[0]) || bars.has(seg.to[0]);
    const b = best.get(seg.conductor);
    if (!b || (b.drop && !drop) || (b.drop === drop && len > b.len)) best.set(seg.conductor, { id: seg.id, len, drop });
  }
  // A conductor already numbered by hand on this sheet doesn't get a second one.
  const byHand = new Set(page.segments.filter((s) => s.showNumber === true && !earth.has(s.id)).map((s) => s.conductor));
  for (const [cond, b] of best) if (!byHand.has(cond)) out.add(b.id);
  return out;
}

/** What a wire's label prints, in its order: number, colour, size (v0.7 E33), cable (v0.6 E48). */
interface WireLabel {
  number?: string;
  /** The number is its supply's (v0.5 A23), printed at the tag size, not a sheet-column number (v0.8 E220). */
  supplyNumber?: boolean;
  colour?: string;
  size?: string;
  cable?: string;
}

export interface WireText {
  text: string;
  at: Vec;
  /** Reads up the page: a size or cable beside a vertical leg. A number and colour are upright since v0.8 E153. */
  vertical: boolean;
  anchor: "start" | "middle" | "end";
  role: "number" | "colour" | "size" | "cable";
  /**
   * A sheet-column number at the wire size (2.0 mm, v0.8 E220), a supply's number at the tag size (2.3 mm, v0.8 E153);
   * the colour, size and cable at the detail size.
   */
  size: "tag" | "wire" | "detail";
}

const WIRE_TEXT = { tag: textUnits("tag"), wire: textUnits("wire"), detail: textUnits("detail") };
type Part = { text: string; role: WireText["role"]; size: WireText["size"] };
const sizeOf = (role: WireText["role"], supply?: boolean): WireText["size"] => (role === "number" ? (supply ? "tag" : "wire") : "detail");
const textLen = (s: string, size: WireText["size"]) => textWidth(s, WIRE_TEXT[size]);
/** Gap between a wire's number and its colour. */
const TEXT_GAP = 0.8;
/** How far the label sits off its wire, so the wire underlines it. */
const OFF_WIRE = 0.35;
/** How far upright text sits beside a vertical leg (v0.8 E153). */
const BESIDE = 0.45;

/**
 * Is a box clear (v0.8 E153): nothing else of the sheet, another wire or a part, under it. Given by the sheet for a
 * wire's text beside a vertical leg (`sheetRoom`); without one, everywhere is clear.
 */
export type Room = (r: Rect) => boolean;

/** Where a wire's text is drawn, as a box: its baseline at `at`, upright (v0.8 E153) or read up the wire. */
export function wireTextBox(t: WireText): Rect {
  const h = WIRE_TEXT[t.size] * CAP_HEIGHT;
  const w = textLen(t.text, t.size);
  if (t.vertical) return { x: t.at[0] - h, y: t.at[1] - w / 2, w: h, h: w };
  const x = t.anchor === "end" ? t.at[0] - w : t.anchor === "middle" ? t.at[0] - w / 2 : t.at[0];
  return { x, y: t.at[1] - h, w, h };
}

/**
 * A wire's label (v0.5 A26, design-wire-labels-and-links §2): its number then
 * its colour, as one piece, reading left to right on a horizontal run and
 * bottom up on a vertical one, just above or left of the wire so it underlines
 * them. Either can be missing: a wire that shows only one prints that one.
 * - Its place: centred on the longest leg, whichever end the wire was drawn
 *   from. Too long for a wire that lands on a block or rail, it runs away from
 *   the block instead of across it.
 * - Dragged along its wire by hand (`labelAt`, 0–1 of its length), it's centred there.
 * The wire's function doesn't print: it's how the wire takes its colour.
 */
export function wireTexts(
  points: Vec[],
  info: {
    number?: string;
    colour?: string;
    /** Its own size where it differs from its supply's (v0.7 E33), after the number. */
    size?: string;
    /** The cable it's in (v0.6 E48), after the number and size. */
    cable?: string;
    /** Ends on a busbar: text too long for a short wire runs away from the bar instead of across it. */
    railFrom?: boolean;
    railTo?: boolean;
    /** Slid along the wire by hand: 0–1 of its length. */
    labelAt?: number;
    /** Its colour slid on its own (v0.8 E276): 0–1 of its length. Unset: beside the number. */
    colourAt?: number;
    /** What's clear on the sheet (v0.8 E153), for text beside a vertical leg. */
    room?: Room;
    /** The number is its supply's: the tag size, not the wire size (v0.8 E220). */
    supplyNumber?: boolean;
    /** How its number reads beside an upright run (v0.8 E238): unset, *Auto*. */
    way?: "across" | "along";
  },
): WireText[] {
  if (points.length < 2) return [];
  const all = labelParts(info);
  if (!all.length) return [];
  // The number's side says what the wire is on the schematic; the other side what the physical wire is (E272, E684):
  // its cable, size and colour, stacked beside an upright run, in a line under a level one.
  const parts = all.filter((p) => p.role === "number");
  const side = all.filter((p) => p.role !== "number");
  const room = info.room;
  const legLen = (a: Vec, b: Vec) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  let i = 0;
  for (let k = 0; k < points.length - 1; k++) if (legLen(points[k]!, points[k + 1]!) > legLen(points[i]!, points[i + 1]!)) i = k;
  const runs = points
    .slice(1)
    .map((q, k) => k)
    .filter((k) => legLen(points[k]!, points[k + 1]!) > 0)
    .sort((x, y) => (x === i ? -1 : y === i ? 1 : legLen(points[y]!, points[y + 1]!) - legLen(points[x]!, points[x + 1]!)));

  /** The side's texts beside a point, `turn` of them (the cable, then the size) read up the wire for want of room. */
  const sideAt = (c: Vec, upright: boolean, turn = 0): WireText[] => {
    const cap = WIRE_TEXT.detail * CAP_HEIGHT;
    if (!upright) {
      let x = c[0] - labelLength(side) / 2;
      return side.map((p) => {
        const w = textLen(p.text, p.size);
        const t: WireText = { text: p.text, at: [x + w / 2, c[1] + OFF_WIRE + cap], vertical: false, anchor: "middle", role: p.role, size: p.size };
        x += w + TEXT_GAP;
        return t;
      });
    }
    const turned = side.filter((p) => (p.role === "cable" && turn > 0) || (p.role === "size" && turn > 1));
    const across = side.filter((p) => !turned.includes(p));
    const line = WIRE_TEXT.detail * 1.25;
    const base = c[1] + cap / 2;
    const out: WireText[] = across.map((p, k) => ({ text: p.text, at: [c[0] + BESIDE, base - (across.length - 1 - k) * line], vertical: false, anchor: "start", role: p.role, size: p.size }));
    let y = across.length ? base - (across.length - 1) * line - cap - 0.5 : c[1] + labelLength(turned) / 2;
    for (const p of turned) {
      const w = textLen(p.text, p.size);
      out.push({ text: p.text, at: [c[0] + OFF_WIRE + cap, y - w / 2], vertical: true, anchor: "middle", role: p.role, size: p.size });
      y -= w + TEXT_GAP;
    }
    return out;
  };
  const turns = side.some((p) => p.role === "size") ? [0, 1, 2] : side.some((p) => p.role === "cable") ? [0, 1] : [0];
  /** Whether a size is turned goes by the room there is, never by its digits: it's tried as wide as *99mm²*. */
  const sideClear = (texts: WireText[]) =>
    !room ||
    texts.every((t) => {
      const b = wireTextBox(t);
      return room(t.role === "size" && !t.vertical && t.anchor === "start" ? { ...b, w: Math.max(b.w, textLen("99mm²", t.size)) } : b);
    });
  /** The side at a point, turned as far as its room asks. */
  const sideHere = (c: Vec, upright: boolean): WireText[] => {
    if (!upright) return sideAt(c, false);
    for (const k of turns) {
      const t = sideAt(c, true, k);
      if (sideClear(t)) return t;
    }
    return sideAt(c, true, turns[turns.length - 1]);
  };
  /** The side where it's clear: beside `c`, else moved along the wire as a number is; nowhere, at `c`. */
  const placeColour = (c: Vec, upright: boolean): WireText[] => {
    const at = sideHere(c, upright);
    if (sideClear(at)) return at;
    const w = labelLength(side);
    for (const k of runs) {
      const p = points[k]!;
      const q = points[k + 1]!;
      const up = p[0] === q[0];
      const l = legLen(p, q);
      const m0 = l / 2;
      for (let n = 0; n * 0.5 < l; n++)
        for (const m of n ? [m0 + n * 0.5, m0 - n * 0.5] : [m0]) {
          if (m < 0 || m > l) continue;
          if (!up && (m - w / 2 < 0 || m + w / 2 > l)) continue;
          const moved = sideHere(along(p, q, m), up);
          if (up && moved.some((t) => { const b = wireTextBox(t); return b.y < Math.min(p[1], q[1]) - 0.01 || b.y + b.h > Math.max(p[1], q[1]) + 0.01; })) continue;
          if (sideClear(moved)) return moved;
        }
    }
    return at;
  };

  /** The side where it was slid to on its own (v0.8 E276): there, as set, with no search. */
  const colourSlid = (f: number): WireText[] => {
    const { at, leg } = pointAlong(points, f);
    const a = points[leg]!;
    const b = points[leg + 1] ?? a;
    return sideHere(at, a[0] === b[0] && a[1] !== b[1]);
  };

  if (!parts.length) {
    // A colour and no number printed (v0.8 E270): the colour alone, on its side.
    if (info.colourAt !== undefined) return colourSlid(info.colourAt);
    if (info.labelAt !== undefined) {
      const { at, leg } = pointAlong(points, info.labelAt);
      const a = points[leg]!;
      const b = points[leg + 1] ?? a;
      return sideHere(at, a[0] === b[0] && a[1] !== b[1]);
    }
    const a = points[i]!;
    const b = points[i + 1]!;
    if (legLen(a, b) === 0) return [];
    return placeColour(along(a, b, legLen(a, b) / 2), a[0] === b[0]);
  }
  const withColour = (placed: { texts: WireText[]; c: Vec; upright: boolean }): WireText[] => {
    if (!side.length) return placed.texts;
    const texts = [...placed.texts];
    // Slid on its own (v0.8 E276), where it was put; else beside the same point as the number (the number slid by hand,
    // the colour goes with it until it's slid itself): first after the number, as it read.
    const colour =
      info.colourAt !== undefined ? colourSlid(info.colourAt) : info.labelAt !== undefined ? sideHere(placed.c, placed.upright) : placeColour(placed.c, placed.upright);
    texts.splice(Math.min(1, texts.length), 0, ...colour);
    return texts;
  };

  if (info.labelAt !== undefined) {
    // Slid by hand (E87): where it was put, on the left of a vertical leg, never the right (v0.8 E238); along it where
    // it's set *Along*, or on *Auto* where the left has no room for it.
    const { at, leg } = pointAlong(points, info.labelAt);
    const a = points[leg]!;
    const b = points[leg + 1] ?? a;
    const upright = a[0] === b[0] && a[1] !== b[1];
    const across = labelAround(at, upright, parts, upright && info.way === "along");
    if (!upright || info.way || !room || allClear(across, room)) return withColour({ texts: across, c: at, upright });
    const up = labelAround(at, true, parts, true);
    return withColour({ texts: allClear(up, room) ? up : across, c: at, upright });
  }
  const a = points[i]!;
  const b = points[i + 1]!;
  const len = legLen(a, b);
  if (len === 0) return [];
  const need = labelLength(parts);
  // Where its middle goes, as a distance from a along the leg.
  let mid = len / 2;
  if (need > len) {
    const railA = i === 0 && !!info.railFrom;
    const railB = i === points.length - 2 && !!info.railTo;
    if (railA && !railB) mid = 0.3 + need / 2;
    else if (railB && !railA) mid = len - 0.3 - need / 2;
  }
  const vertical = a[0] === b[0];
  // Set *Along* (v0.8 E238): up its upright run, as a size or cable reads; it stays so wherever it sits (CK-85 says so).
  const way = info.way;
  const firstC = along(a, b, mid);
  const first = { texts: labelAround(firstC, vertical, parts, vertical && way === "along"), c: firstC, upright: vertical };
  // Upright (v0.8 E153), placed where it has room: beside a vertical run on its left, never its right (v0.8 E238);
  // moved along the wire, half a unit at a time either way from the middle of its longest run, then along its other
  // runs, longest first, each kept on its run. Where all of it is clear comes first. On *Auto*, where the left has no
  // room anywhere, it's written along its wire where that's clear (E238); then upright where its number is clear, then
  // along where its number is; nowhere, where it was (Check says so). Set by hand, it keeps its way.
  if (!room || allClear(first.texts, room)) return withColour(first);
  // On a horizontal run the label needs its length; on a vertical one each upright text needs only its own line, so it
  // fits wherever its texts' lines all lie beside the run.
  const fits = (p: Vec, q: Vec, m: number, texts: WireText[]) => {
    const l = legLen(p, q);
    if (p[1] === q[1]) return m - need / 2 >= 0 && m + need / 2 <= l;
    const [y0, y1] = [Math.min(p[1], q[1]), Math.max(p[1], q[1])];
    return texts.every((t) => {
      const bx = wireTextBox(t);
      return bx.y >= y0 - 0.01 && bx.y + bx.h <= y1 + 0.01;
    });
  };
  type Placed = { texts: WireText[]; c: Vec; upright: boolean };
  /** Search every run for a place: upright beside it (or along it, `up`), all clear; else the first with its number clear. */
  const search = (up: boolean): { clear: Placed | null; number: Placed | null } => {
    let number: Placed | null = null;
    for (const k of runs) {
      const p = points[k]!;
      const q = points[k + 1]!;
      const upright = p[0] === q[0];
      if (up && !upright) continue;
      const l = legLen(p, q);
      const m0 = k === i ? mid : l / 2;
      for (let n = 0; n * 0.5 < l; n++)
        for (const m of n ? [m0 + n * 0.5, m0 - n * 0.5] : [m0]) {
          if (m < 0 || m > l) continue;
          if (up && (m - need / 2 < 0 || m + need / 2 > l)) continue;
          const c = along(p, q, m);
          const texts = labelAround(c, upright, parts, up && upright);
          if (!up && !fits(p, q, m, texts)) continue;
          if (allClear(texts, room)) return { clear: { texts, c, upright }, number };
          if (!number && numberClear(texts, room)) number = { texts, c, upright };
        }
    }
    return { clear: null, number };
  };
  if (way === "along") {
    const s = search(true);
    return withColour(s.clear ?? s.number ?? first);
  }
  const beside = search(false);
  if (beside.clear) return withColour(beside.clear);
  if (way === "across") return withColour(beside.number ?? first);
  const up = search(true);
  return withColour(up.clear ?? beside.number ?? up.number ?? first);
}

/** A label's pieces, in order: number, colour, size, cable. */
function labelParts(label: WireLabel): Part[] {
  const parts: Part[] = [];
  if (label.number) parts.push({ text: label.number, role: "number", size: sizeOf("number", label.supplyNumber) });
  // E684: in the order a cable's chosen.
  if (label.cable) parts.push({ text: label.cable, role: "cable", size: "detail" });
  if (label.size) parts.push({ text: label.size, role: "size", size: "detail" });
  if (label.colour) parts.push({ text: label.colour, role: "colour", size: "detail" });
  return parts;
}

/** The point a distance along a straight run from a to b. */
function along(a: Vec, b: Vec, m: number): Vec {
  const len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  return len ? [a[0] + ((b[0] - a[0]) / len) * m, a[1] + ((b[1] - a[1]) / len) * m] : a;
}

/** Is a label's number (or, with none, its first text) clear where it's put? */
function numberClear(texts: WireText[], room: Room): boolean {
  const t = texts.find((x) => x.role === "number") ?? texts[0];
  return !t || room(wireTextBox(t));
}

/** Is all of a label clear where it's put? */
const allClear = (texts: WireText[], room: Room): boolean => texts.every((t) => room(wireTextBox(t)));

const labelLength = (parts: Part[]) => parts.reduce((s, p) => s + textLen(p.text, p.size), 0) + TEXT_GAP * (parts.length - 1);

/** Does a label fit its wire: no longer than the wire's longest run? */
function labelFits(points: Vec[], label: WireLabel): boolean {
  const parts = labelParts(label);
  if (!parts.length) return true;
  let longest = 0;
  for (let i = 0; i < points.length - 1; i++) longest = Math.max(longest, Math.abs(points[i]![0] - points[i + 1]![0]) + Math.abs(points[i]![1] - points[i + 1]![1]));
  return labelLength(parts) <= longest;
}

/**
 * What each wire on a sheet prints by the usual rules (A26, v0.6 E4): its
 * colour on every leg that has one, unless hidden; its number once per sheet,
 * on the leg its label sits on (DR-25). A leg whose colour differs from that
 * leg's prints its own label, number and colour, so a green-yellow tee off a
 * white 0 V says what it is.
 */
/**
 * The legs on a sheet that print their wire's number by the rules (DR-25),
 * whether or not it's numbered yet: the leg its label sits on, and a leg of
 * another colour, but a field or earth leg only when *Show number* is ticked.
 */
function legsShowingNumber(project: Project, page: Page, route: (seg: Segment) => Vec[] = (s) => routeOf(page, s)): Set<string> {
  const earth = earthWires(project);
  const data = dataCables(project, page);
  const numbered = numberedSegments(page, earth, route, data);
  const labelColour = new Map<string, string>();
  for (const s of page.segments) if (numbered.has(s.id)) labelColour.set(s.conductor, s.colour ?? "");
  // A wire on a terminal of a strip or the boundary that says its number, on this sheet (v0.8 E270): the terminal says
  // it, so it prints none of its own unless *Show number* is ticked on a leg.
  const implied = impliedByTerminal(project, page);
  const out = new Set([...numbered].filter((id) => {
    const s = page.segments.find((x) => x.id === id)!;
    return s.showNumber === true || !implied.has(s.conductor);
  }));
  for (const s of page.segments) {
    if (numbered.has(s.id) || s.showNumber === false || !numberByDefault(page, s, earth, data) || implied.has(s.conductor)) continue;
    if (labelColour.has(s.conductor) && (s.colour ?? "") !== labelColour.get(s.conductor)) out.add(s.id);
  }
  return out;
}

/**
 * The wires on a sheet whose number a terminal they land on there says (v0.8 E270): a terminal of a strip or the
 * boundary block (the terminal part) whose tag is the wire's number. A plant's or another part's terminal isn't one.
 */
export function impliedByTerminal(project: Project, page: Page): Set<string> {
  const number = new Map(project.conductors.map((c) => [c.id, c.number]));
  const terms = new Map(page.elements.filter((e) => e.symbol === "terminal" && e.tag).map((e) => [e.id, e.tag]));
  const out = new Set<string>();
  for (const s of page.segments) {
    const n = number.get(s.conductor);
    if (!n) continue;
    if (terms.get(s.from[0]) === n || terms.get(s.to[0]) === n) out.add(s.conductor);
  }
  return out;
}

/**
 * Does a leg print its colour with *Show colour* left to the rules (v0.8 E268)? A panel wire's colour prints where it
 * starts: where it differs from what feeds it, the wire or rail on its supply side, or where that can't be told. One
 * the same as its feed's says nothing new and doesn't print. A field core prints one set by hand (E90).
 */
export function showsColourByDefault(project: Project, page: Page, seg: Segment, fedColours?: Map<string, string>): boolean {
  return colourLegs(project, page, fedColours).has(seg.id);
}

/**
 * The legs on a sheet that print their colour by default (v0.8 E360): **one a run a sheet**, a run being the legs of
 * one colour joined through poles, terminals, tees and link ends (`colourRuns`), and none where a block, rail or
 * arrow of that colour is on the run (it says it). Of a run's legs whose colour starts there (it differs from its
 * feed's, or that can't be told, E268), the one its number prints on, else the first.
 */
function colourLegs(project: Project, page: Page, fedColours?: Map<string, string>): Set<string> {
  const work = () => {
    const fed = fedColours ?? feedColoursOf(project);
    const runs = colourRunsOf(project);
    const starts = (seg: Segment) => {
      if (!colourByDefault(page, seg) || !seg.colour) return false;
      const f = fed.get(seg.conductor);
      return !f || colourCode(f) !== colourCode(seg.colour);
    };
    const numbered = legsShowingNumber(project, page, (s) => routeOf(page, s));
    const best = new Map<string, Segment>();
    const out = new Set<string>();
    for (const seg of page.segments) {
      if (!starts(seg)) continue;
      const r = runs.get(seg.id);
      // A field leg's own colour, set by hand, isn't in a run: it prints where it's set (E90).
      if (!r) {
        out.add(seg.id);
        continue;
      }
      if (r.given) continue;
      const b = best.get(r.run);
      if (!b || (numbered.has(seg.id) && !numbered.has(b.id))) best.set(r.run, seg);
    }
    for (const seg of best.values()) out.add(seg.id);
    return out;
  };
  return fedColours ? work() : projectMemo(project, page, "colourLegs", work);
}
/** Each leg's run of one colour (E360): kept for a settled project, or while an index is in force. */
function colourRunsOf(project: Project): ReturnType<typeof colourRuns> {
  return projectMemo(project, project, "colourRuns", () => colourRuns(project));
}

/** Each conductor's supply-side colour (E268): kept for a settled project, or while an index is in force. */
function feedColoursOf(project: Project): Map<string, string> {
  return projectMemo(project, project, "feedColours", () => feedSideColours(project));
}

/** Does a leg print its number with *Show number* left to the rules? What its tick shows. */
export function showsNumberByDefault(project: Project, page: Page, segId: string): boolean {
  const bare = { ...page, segments: page.segments.map((s) => (s.id === segId ? { ...s, showNumber: undefined } : s)) };
  return legsShowingNumber(project, bare, (s) => routeOf(page, s)).has(segId);
}

/** What each wire on a sheet prints, worked out once a redraw where the routes are the sheet's own (v0.8 E234). */
export function legLabels(project: Project, page: Page, route?: (seg: Segment) => Vec[]): Map<string, WireLabel> {
  if (route) return legLabelsOf(project, page, route);
  return projectMemo(project, page, "legLabels", () => legLabelsOf(project, page, (s) => routeOf(page, s)));
}
function legLabelsOf(project: Project, page: Page, route: (seg: Segment) => Vec[]): Map<string, WireLabel> {
  const earth = earthWires(project);
  const numbered = numberedSegments(page, earth, route, dataCables(project, page));
  const shows = legsShowingNumber(project, page, route);
  const number = new Map(project.conductors.map((c) => [c.id, c.number]));
  // A wire's cable (v0.6 E48) prints once a sheet, beside its label: on the leg its number is on, else its longest.
  // E680, E687: held by the physical wire, an earth wire and a field core each its own. A panel wire's size is a length's
  // (v0.9 E928), from a termination to the next. Only one set by hand prints, so what feeds a wire is asked for those alone.
  const cables = new Map(project.conductors.map((c) => [c.id, c.cable ?? ""]));
  let sizes: Map<string, WireSized> | undefined;
  const sized = (s: Segment) => (s.ownSize ? (sizes ??= wireSizes(project)).get(s.id) : undefined);
  const wires = new Map(page.segments.map((s) => [s.id, ownKind(project, page, s) ? legWire(project, page, s) : { own: false, cable: cables.get(s.conductor) ?? "", printed: printedSize(sized(s) ?? { size: "" }) }]));
  const wireId = new Map<string, string>();
  for (const s of page.segments) if (!wireId.has(s.id)) for (const x of wires.get(s.id)!.own ? ownLegs(project, page, s) : [s]) wireId.set(x.id, wires.get(s.id)!.own ? s.id : s.conductor);
  /** The leg of each that says it, by what it's one of. */
  const leads = (has: (s: Segment) => boolean, of: (s: Segment) => string): Set<string> => {
    const best = new Map<string, { id: string; len: number }>();
    for (const s of page.segments) {
      if (!has(s)) continue;
      const len = numbered.has(s.id) ? Infinity : longestLeg(route(s));
      const b = best.get(of(s));
      if (!b || len > b.len) best.set(of(s), { id: s.id, len });
    }
    return new Set([...best.values()].map((b) => b.id));
  };
  const saysCable = leads((s) => !!wires.get(s.id)!.cable, (s) => wireId.get(s.id)!);
  const saysSize = leads((s) => !!wires.get(s.id)!.printed, (s) => (wires.get(s.id)!.own ? wireId.get(s.id)! : (sized(s)?.hand ?? s.id)));
  const out = new Map<string, WireLabel>();
  const bars = new Map(page.elements.filter((e) => isBar(e)).map((e) => [e.id, e]));
  // Which legs print their colour by default: one a run a sheet (v0.8 E360).
  const byDefault = colourLegs(project, page);
  // A wire whose number is its supply's (v0.5 A23) prints it at the tag size (v0.8 E220).
  const supplied = new Set<string>();
  for (const c of project.conductors) {
    if (!page.segments.some((x) => x.conductor === c.id)) continue;
    const d = supplyOf(project, c);
    if (d && c.number === supplyMark(d)) supplied.add(c.id);
  }
  for (const s of page.segments) {
    const n = number.get(s.conductor) ?? "";
    // A drop onto a rail or block (v0.8 E152, E130's rule on every drawing): its number is the rail's, at the rail's
    // end, so it prints none; nor its colour, unless set by hand to differ from the rail's. The wire list has both.
    // A rail with no number (one on no supply's tag) leaves a wire its own number: that's said, as it can't be the rail's.
    const bar = bars.get(s.from[0]) ?? bars.get(s.to[0]);
    const drop = !!bar;
    const railsNumber = !!bar && !!n && n === railNumber(project, bar);
    const colourHidden = drop && !(s.colourSet && colourCode(s.colour ?? "") !== barColour(project, bar));
    // Written as it prints: a stripe after a slash (Bu/Wh, v0.6 E47).
    // A field wire prints only a colour set on it by hand (v0.8 E90): its *Auto* is none, and one left from before it was a field wire isn't used.
    // Where its colour starts only, unless *Show colour* says otherwise (v0.8 E268).
    const colour = !colourHidden && (s.showColour ?? byDefault.has(s.id)) && (!isFieldWire(page, s) || s.colourSet) ? colourText(s.colour) || undefined : undefined;
    const cab = saysCable.has(s.id) ? wires.get(s.id)!.cable : undefined;
    const size = (s.showSize ?? saysSize.has(s.id)) ? wires.get(s.id)!.printed : undefined;
    out.set(s.id, { ...(!railsNumber && shows.has(s.id) && n ? { number: n, ...(supplied.has(s.conductor) ? { supplyNumber: true } : {}) } : {}), ...(colour ? { colour } : {}), ...(size ? { size } : {}), ...(cab ? { cable: cab } : {}) });
  }
  return out;
}

/** The number a rail or block prints at its end: its supply's tag (v0.8 E36), or its name where it marks with it (E232). */
function railNumber(project: Project, bar: Element): string {
  const d = typeof bar.params.dist === "string" && bar.params.dist ? project.distributions.find((x) => x.id === bar.params.dist) : undefined;
  return d ? supplyMark(d) : "";
}

/** The label a wire prints by the usual rules: see `legLabels`. */
export function wireLabelOf(project: Project, page: Page, seg: Segment): WireLabel {
  if (!project.conductors.some((x) => x.id === seg.conductor)) return {};
  return legLabels(project, page).get(seg.id) ?? {};
}

/**
 * A wire that ends in a link end and is too short for its label prints none of
 * its own: the link end prints it (A27, design-wire-labels-and-links §6, 3).
 * Not once the label has been dragged along the wire by hand.
 */
export function labelOnLinkEnd(page: Page, seg: Segment, points: Vec[], label: WireLabel): boolean {
  if (seg.labelAt !== undefined || seg.colourAt !== undefined) return false;
  const atLink = [seg.from, seg.to].some((r) => findElement(page, r[0])?.symbol === "link");
  return atLink && !labelFits(points, label);
}

/**
 * The label's pieces in reading order, centred on a point of the wire: left to right, or bottom up. `up`: on a vertical
 * leg, every piece read up the wire, left of it, as before E153 (v0.8 E220's third place).
 */
function labelAround(c: Vec, vertical: boolean, parts: Part[], up = false): WireText[] {
  const need = labelLength(parts);
  let d = -need / 2;
  return parts.map((p) => {
    const w = textLen(p.text, p.size);
    const along = d + w / 2;
    d += w + TEXT_GAP;
    const size = p.size;
    if (!vertical) return { text: p.text, at: [c[0] + along, c[1] - OFF_WIRE] as Vec, vertical: false, anchor: "middle" as const, role: p.role, size };
    // A size or a cable, which can run long, still reads up the wire, left of it: only the number is ruled upright
    // (v0.8 E153). Written along the wire, it reads up it (v0.8 E238).
    if (up || p.role === "size" || p.role === "cable") return { text: p.text, at: [c[0] - OFF_WIRE, c[1] - along] as Vec, vertical: true, anchor: "middle" as const, role: p.role, size };
    // Beside a vertical leg (v0.8 E153): upright, on its left, never its right (v0.8 E238), centred where it's put.
    return { text: p.text, at: [c[0] - BESIDE, c[1] - along + (WIRE_TEXT[size] * CAP_HEIGHT) / 2], vertical: false, anchor: "end", role: p.role, size };
  });
}

/** A point a fraction of the way along a route, and its leg (v0.4.x T13). */
export function pointAlong(points: Vec[], f: number): { at: Vec; leg: number } {
  const lens = points.slice(1).map((p, i) => Math.abs(p[0] - points[i]![0]) + Math.abs(p[1] - points[i]![1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, f)) * total;
  for (let i = 0; i < lens.length; i++) {
    const l = lens[i]!;
    if (d <= l || i === lens.length - 1) {
      const a = points[i]!;
      const b = points[i + 1]!;
      const k = l ? Math.min(1, d / l) : 0;
      return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], leg: i };
    }
    d -= l;
  }
  return { at: points[0]!, leg: 0 };
}

/** The fraction along a route nearest a point (for dragging a wire's text along it). */
export function fractionAlong(points: Vec[], p: Vec): number {
  const lens = points.slice(1).map((q, i) => Math.abs(q[0] - points[i]![0]) + Math.abs(q[1] - points[i]![1]));
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  let best = { d: Infinity, f: 0 };
  let run = 0;
  for (let i = 0; i < lens.length; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const l = lens[i]!;
    const k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l))) : 0;
    const q: Vec = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < best.d) best = { d, f: (run + l * k) / total };
    run += l;
  }
  return best.f;
}

export { BLOCK_INSET } from "./blocks";

/**
 * The strip names along a boundary's terminal block: one at the left end and
 * one wherever the strip changes, just before its first terminal.
 */
export function blockLabels(page: Page): { x: number; text: string; anchor: "start" | "end" }[] {
  if (page.boundaryY === null) return [];
  const terms = page.elements
    .filter((e) => e.symbol === "terminal" && e.params.onBlock === true)
    .sort((a, b) => a.pos[0] - b.pos[0]);
  const out: { x: number; text: string; anchor: "start" | "end" }[] = [];
  let last = "";
  for (const t of terms) {
    const strip = String(t.params.strip ?? "X1").trim() || "X1";
    if (strip === last) continue;
    out.push(out.length === 0 ? { x: BLOCK_INSET + 0.6, text: strip, anchor: "start" } : { x: t.pos[0] - 1.3, text: strip, anchor: "end" });
    last = strip;
  }
  return out;
}

/** Some wire's stored route no longer meets its ends (a part changed shape since), or has none. */
export function routesStale(page: Page): boolean {
  return page.segments.some((s) => {
    if (s.points.length < 2) return true;
    const a = endPoint(page, s.from);
    const b = endPoint(page, s.to);
    if (!a || !b) return false;
    const f = s.points[0]!;
    const l = s.points[s.points.length - 1]!;
    return f[0] !== a[0] || f[1] !== a[1] || l[0] !== b[0] || l[1] !== b[1];
  });
}

/**
 * Cut out any loop in a square route: wherever a run meets an earlier run
 * (crossing it, or doubling back along it), the route goes straight on from
 * that point instead of going round. The ends stay where they are.
 */
export function removeLoops(points: Vec[]): Vec[] {
  let pts = points.map((p) => [p[0], p[1]] as Vec);
  const between = (v: number, a: number, b: number) => v >= Math.min(a, b) - 1e-9 && v <= Math.max(a, b) + 1e-9;
  // Where runs p1-p2 and q1-q2 meet (null if they don't), choosing the meeting point that keeps the route shortest.
  const meet = (p1: Vec, p2: Vec, q1: Vec, q2: Vec): Vec | null => {
    const pv = p1[0] === p2[0];
    const qv = q1[0] === q2[0];
    if (pv && qv) {
      if (p1[0] !== q1[0]) return null;
      const lo = Math.max(Math.min(p1[1], p2[1]), Math.min(q1[1], q2[1]));
      const hi = Math.min(Math.max(p1[1], p2[1]), Math.max(q1[1], q2[1]));
      if (lo > hi + 1e-9) return null;
      const best = Math.min(Math.max(q2[1], lo), hi);
      return [p1[0], best];
    }
    if (!pv && !qv) {
      if (p1[1] !== q1[1]) return null;
      const lo = Math.max(Math.min(p1[0], p2[0]), Math.min(q1[0], q2[0]));
      const hi = Math.min(Math.max(p1[0], p2[0]), Math.max(q1[0], q2[0]));
      if (lo > hi + 1e-9) return null;
      const best = Math.min(Math.max(q2[0], lo), hi);
      return [best, p1[1]];
    }
    const [v1, v2, h1, h2] = pv ? [p1, p2, q1, q2] : [q1, q2, p1, p2];
    const x = v1[0];
    const y = h1[1];
    return between(x, h1[0], h2[0]) && between(y, v1[1], v2[1]) ? [x, y] : null;
  };
  for (let guard = 0; guard < 50; guard++) {
    let cut = false;
    outer: for (let i = 0; i < pts.length - 1; i++) {
      for (let j = pts.length - 2; j >= i + 2; j--) {
        const x = meet(pts[i]!, pts[i + 1]!, pts[j]!, pts[j + 1]!);
        if (!x) continue;
        pts = [...pts.slice(0, i + 1), x, ...pts.slice(j + 1)];
        cut = true;
        break outer;
      }
    }
    if (!cut) break;
  }
  return simplifyRoute(pts);
}


/** A wire end drawn fanned in (v0.6 E46): its last run as routed, and how far across it's drawn. */
interface FanEnd {
  run: [Vec, Vec];
  d: Vec;
}
/** A wire as drawn when it shares a terminal: its points, and the runs moved. */
interface Fanned {
  points: Vec[];
  moved: FanEnd[];
}

/** How far across each of n wires sharing a terminal is drawn: 1 unit apart, centred; four or more share the space three take. */
export function fanOffsets(n: number): number[] {
  return Array.from({ length: n }, (_, k) => (n <= 3 ? k - (n - 1) / 2 : -1 + (2 * k) / (n - 1)));
}

/**
 * Wires that share a terminal fan in (v0.6 E46). Where two or more land on
 * one terminal from the same side, the last run of each is drawn 1 unit
 * apart, centred on the terminal, and turns in to meet it over the last unit;
 * three: one either side and one straight in. Only the shared end moves: the
 * run before it stretches to meet it, or a wire with no turn there turns out
 * a unit from it. It's how they're drawn, not what they are: the routes kept
 * are as they were. Junctions, rails and busbars are tees, and a link end has
 * one wire: none of them fan.
 */
export function fanIn(page: Page, route: (seg: Segment) => Vec[]): Map<string, Fanned> {
  const order = new Map(page.segments.map((s, i) => [s, i] as const));
  type End = { seg: Segment; last: boolean; u: Vec; v: Vec; key: number };
  const groups = new Map<string, End[]>();
  const routes = new Map<string, Vec[]>();
  for (const seg of page.segments) {
    const pts = route(seg);
    if (pts.length < 2) continue;
    routes.set(seg.id, pts);
    for (const last of [false, true]) {
      const ref = last ? seg.to : seg.from;
      const el = findElement(page, ref[0]);
      if (!el || el.symbol === "junction" || el.symbol === "link" || isBar(el)) continue;
      const o = last ? [...pts].reverse() : pts;
      const [T, P] = [o[0]!, o[1]!];
      const dx = P[0] - T[0];
      const dy = P[1] - T[1];
      // Only a straight last run has a side.
      if ((dx && dy) || (!dx && !dy)) continue;
      const u: Vec = [Math.sign(dx), Math.sign(dy)];
      const v: Vec = [Math.abs(u[1]), Math.abs(u[0])];
      // Where it comes from, across the run: so the wires don't cross as they fan.
      const Q = o[2] ?? P;
      const key = (Q[0] - T[0]) * v[0] + (Q[1] - T[1]) * v[1];
      const k = `${ref[0]}\u0000${ref[1]}\u0000${u[0]},${u[1]}`;
      const g = groups.get(k) ?? [];
      g.push({ seg, last, u, v, key });
      groups.set(k, g);
    }
  }
  const out = new Map<string, Fanned>();
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    // An exact tie is broken by the wires' order on the page (v0.9 E357), never their ids, which an example makes afresh
    // each build: a drawing's routes come out the same every time, and a copy fans as its original does.
    g.sort((a, b) => a.key - b.key || order.get(a.seg)! - order.get(b.seg)! || Number(a.last) - Number(b.last));
    fanOffsets(g.length).forEach((off, i) => {
      if (!off) return;
      const e = g[i]!;
      const cur = out.get(e.seg.id) ?? { points: routes.get(e.seg.id)!, moved: [] };
      const pts = e.last ? cur.points : [...cur.points].reverse();
      const d: Vec = [e.v[0] * off, e.v[1] * off];
      const drawn = fanEnd(pts, d, e.u);
      if (!drawn) return;
      const n = pts.length;
      cur.moved.push({ run: [pts[n - 2]!, pts[n - 1]!], d });
      cur.points = e.last ? drawn : drawn.reverse();
      out.set(e.seg.id, cur);
    });
  }
  return out;
}

/** One wire's end fanned across by d, the end last; u points from the end back along its last run. Null if it's too short to. */
function fanEnd(pts: Vec[], d: Vec, u: Vec): Vec[] | null {
  const n = pts.length;
  const T = pts[n - 1]!;
  const P = pts[n - 2]!;
  const L = Math.abs(P[0] - T[0]) + Math.abs(P[1] - T[1]);
  const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k];
  const near = add(add(T, u), d);
  const Q = pts[n - 3];
  // The run before turns into this one: it stretches (or shortens) to meet it, if it's long enough to.
  if (Q) {
    const across = (Q[0] - P[0]) * u[0] + (Q[1] - P[1]) * u[1] === 0;
    const back = (Q[0] - P[0]) * d[0] + (Q[1] - P[1]) * d[1];
    const qLen = Math.abs(Q[0] - P[0]) + Math.abs(Q[1] - P[1]);
    if (across && (back <= 0 || qLen > Math.abs(d[0] + d[1]))) {
      return L <= 1 ? [...pts.slice(0, n - 2), add(P, d), T] : [...pts.slice(0, n - 2), add(P, d), near, T];
    }
  }
  // Otherwise it turns out a unit from where the run starts.
  if (L <= 2) return null;
  return [...pts.slice(0, n - 1), add(add(P, u, -1), d), near, T];
}

/** Where a wire's text goes when its wire is fanned in: moved with the run it sits on, else where it was. */
export function fannedTextAt(at: Vec, f: Fanned | undefined): Vec {
  for (const m of f?.moved ?? []) {
    const [a, b] = m.run;
    const x0 = Math.min(a[0], b[0]) - 0.6;
    const x1 = Math.max(a[0], b[0]) + 0.6;
    const y0 = Math.min(a[1], b[1]) - 0.6;
    const y1 = Math.max(a[1], b[1]) + 0.6;
    if (at[0] >= x0 && at[0] <= x1 && at[1] >= y0 && at[1] <= y1) return [at[0] + m.d[0], at[1] + m.d[1]];
  }
  return at;
}

/**
 * The wires on a part's terminals it no longer has (v0.8 E76): after a change
 * that takes a terminal off (poles, a contact's kind, a lamp's test terminal),
 * or in a file saved before they were taken with it. A plant or module view's
 * terminals are its ticked ones, read from its params.
 */
export function wiresOffPart(page: Page, el: Element, on = page.segments.filter((s) => s.from[0] === el.id || s.to[0] === el.id)): Segment[] {
  const sym = getSymbol(el.symbol);
  if (sym === undefined) return [];
  if (!on.length) return [];
  // The part's drawn once for all its wires (v0.9 E836): once a wire was most of the time a project took to open.
  const has = new Set(sym.draw(el).terminals.map((t) => t.name));
  return on.filter((s) => [s.from, s.to].some((r) => r[0] === el.id && !has.has(viewTerminalKey(el, r[1]))));
}
