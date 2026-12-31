/**
 * Field cables as they're marked (v0.9 E687, ruled 30 Dec 2026, 07:35 to 07:41): the cores a *Cable* is drawn across are
 * one cable, whichever plant they're of. A core is one physical wire, followed through dots, and through link ends on to
 * another sheet, so a mark on either sheet is its mark. Cores with no mark are only assumed to share one, by their band;
 * for those of a plant on a sheet a mark is offered, never placed by itself.
 */
import type { Vec } from "./geometry";
import type { Element, Page, PlantItem, Project, Segment } from "./model";
import { controllerOfModule } from "./modules";
import { conductorBand } from "./supplies";
import { cableCoresOf, cableCrossings, isEarthWire, isDrain, markOf, ownKind, ownLegs, routeOf } from "./wires";
import { partnerOf } from "./xref";

const elementOn = (page: Page, id: string): Element | undefined => page.elements.find((e) => e.id === id);

/** One drawn leg of a core, on its sheet. */
export interface CoreLeg {
  page: Page;
  seg: Segment;
}
/** The legs of the core a leg is of. */
export function coreLegs(project: Project, page: Page, seg: Segment): CoreLeg[] {
  const out: CoreLeg[] = [];
  const todo: CoreLeg[] = [{ page, seg }];
  for (let next = todo.pop(); next; next = todo.pop())
    for (const s of ownLegs(project, next.page, next.seg)) {
      if (out.some((x) => x.seg === s)) continue;
      out.push({ page: next.page, seg: s });
      for (const [id] of [s.from, s.to]) {
        const el = elementOn(next.page, id);
        const far = el?.symbol === "link" ? partnerOf(project, el) : null;
        const on = far?.page.segments.find((x) => x.from[0] === far.el.id || x.to[0] === far.el.id);
        if (far && on && ownKind(project, far.page, on) && !out.some((x) => x.seg === on)) todo.push({ page: far.page, seg: on });
      }
    }
  return out;
}
/** The mark a core goes through, if any, on whichever sheet. */
export const coreMark = (project: Project, legs: readonly CoreLeg[]): Element | undefined => legs.map((l) => markOf(project, l.page, l.seg)).find(Boolean);

/** A real end of a core: not a dot or a link end, which it goes on from. */
export interface CoreEnd {
  page: Page;
  el: Element;
  t: string;
}
export function coreEnds(legs: readonly CoreLeg[]): CoreEnd[] {
  const out: CoreEnd[] = [];
  for (const { page, seg } of legs)
    for (const [id, t] of [seg.from, seg.to]) {
      const el = elementOn(page, id);
      if (el && el.symbol !== "junction" && el.symbol !== "link" && !out.some((x) => x.el === el && x.t === t)) out.push({ page, el, t });
    }
  return out;
}
/** Is a plant out in the field: not in the panel, nor a controller's module. */
export const isFieldPlant = (project: Project, p: PlantItem | undefined): p is PlantItem => !!p && !p.module && !p.inPanel && !controllerOfModule(project, p);
/** The field plant a core's end is on. */
export function plantAt(project: Project, end: CoreEnd): PlantItem | undefined {
  const p = end.el.symbol === "plant-view" ? project.plant.find((x) => x.id === end.el.params.plant) : undefined;
  return isFieldPlant(project, p) ? p : undefined;
}

/** A mark's cable: its cores in the order it crosses them, each its legs. */
export interface MarkedCable {
  page: Page;
  el: Element;
  cores: { seg: Segment; legs: CoreLeg[] }[];
}
/** Every mark across a field plant's cores, in the order of the sheets. One across panel wires alone is a lead of its own. */
export function markedCables(project: Project): MarkedCable[] {
  const out: MarkedCable[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      if (el.symbol !== "screen") continue;
      const cores = cableCoresOf(project, page, el).map((seg) => ({ seg, legs: coreLegs(project, page, seg) }));
      if (cores.some((c) => coreEnds(c.legs).some((e) => plantAt(project, e)))) out.push({ page, el, cores });
    }
  }
  return out;
}

/** Has a field plant any low-voltage core drawn, marked or not: its earth is theirs then, never the extra-low ones'. */
export const hasLvCore = (project: Project, plant: PlantItem): boolean => {
  const band = conductorBand(project);
  return project.pages.some((page) => {
    const views = new Set(page.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === plant.id).map((e) => e.id));
    return views.size > 0 && page.segments.some((s) => (views.has(s.from[0]) || views.has(s.to[0])) && band(s.conductor) === "lv" && !isEarthWire(project, page, s));
  });
};

/** A group of a plant's cores on a sheet with no mark, and where one would go. */
export interface MarkOffer {
  key: "lv" | "elv";
  /** What they are: *low-voltage cores*, *extra-low-voltage cores*; *cores* where it has the one kind there, *earth* for one left alone. */
  what: string;
  cores: number;
  /** The pieces of it they're on. */
  views: string[];
  /** Where it'd go across them all and nothing else; none where they can't be crossed in one line. */
  at?: { pos: Vec; rot: 0 | 90; span: number };
}

/** Its straight runs one way: along x where it's level, along y where it's upright. */
function runs(pts: readonly Vec[], upright: boolean): { at: number; lo: number; hi: number }[] {
  const out: { at: number; lo: number; hi: number }[] = [];
  const [a, b] = upright ? [0, 1] : [1, 0];
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1]!, pts[i]!];
    if (Math.abs(p[a]! - q[a]!) > 1e-6 || Math.abs(p[b]! - q[b]!) < 1e-6) continue;
    const [lo, hi] = [Math.min(p[b]!, q[b]!), Math.max(p[b]!, q[b]!)];
    const last = out[out.length - 1];
    // One run in several pieces is one.
    if (last && Math.abs(last.at - p[a]!) < 1e-6 && (Math.abs(last.hi - lo) < 1e-6 || Math.abs(last.lo - hi) < 1e-6)) (last.lo = Math.min(last.lo, lo)), (last.hi = Math.max(last.hi, hi));
    else out.push({ at: p[a]!, lo, hi });
  }
  return out;
}

/** Where one straight mark crosses these legs and no others: on the grid, as far as it can be from their ends and any mark there. */
function crossing(project: Project, page: Page, segs: readonly Segment[]): MarkOffer["at"] {
  const mine = new Set(segs.map((s) => s.id));
  for (const upright of [true, false]) {
    const legs = segs.map((s) => runs(routeOf(page, s), upright));
    if (legs.some((r) => !r.length)) continue;
    const [from, to] = [Math.ceil(Math.max(...legs.map((r) => Math.min(...r.map((x) => x.lo))))), Math.floor(Math.min(...legs.map((r) => Math.max(...r.map((x) => x.hi)))))];
    let best: { room: number; at: NonNullable<MarkOffer["at"]> } | undefined;
    for (let v = from; v <= to; v++) {
      const on = legs.map((r) => r.find((x) => x.lo + 1 <= v && x.hi - 1 >= v));
      if (on.some((r) => !r)) continue;
      const xs = on.map((r) => r!.at);
      const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
      const at = { pos: (upright ? [lo, v] : [v, lo]) as Vec, rot: (upright ? 0 : 90) as 0 | 90, span: Math.max(1, Math.ceil(hi - lo)) };
      if (at.span > 60) continue;
      const hit = cableCrossings(page, { symbol: "screen", pos: at.pos, rot: at.rot, params: { span: at.span } } as unknown as Element);
      if (hit.length !== segs.length || hit.some((h) => !mine.has(h.seg.id))) continue;
      const others = page.elements.filter((e) => e.symbol === "screen").map((e) => Math.abs((upright ? e.pos[1] : e.pos[0]) - v));
      if (others.some((d) => d < 2)) continue;
      const room = Math.min(...on.map((r) => Math.min(v - r!.lo, r!.hi - v)), ...others);
      if (!best || room > best.room + 1e-6) best = { room, at };
    }
    if (best) return best.at;
  }
  return undefined;
}

/**
 * The marks offered for a plant drawn on a sheet (v0.9 E687): its cores there with none, grouped as the schedule assumes
 * them: low-voltage and extra-low apart, earth with the low-voltage ones, or with the only ones it has.
 */
export function markOffers(project: Project, page: Page, plant: PlantItem): MarkOffer[] {
  if (!isFieldPlant(project, plant)) return [];
  const views = new Set(page.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === plant.id).map((e) => e.id));
  const band = conductorBand(project);
  const kind = (s: Segment) => (isEarthWire(project, page, s) ? "earth" : band(s.conductor) === "lv" ? "lv" : "elv");
  const all = page.segments.filter((s) => (views.has(s.from[0]) || views.has(s.to[0])) && ownKind(project, page, s) && !isDrain(project, page, s));
  const loose = all.filter((s) => !coreMark(project, coreLegs(project, page, s)));
  const of = (k: ReturnType<typeof kind>, list = loose) => list.filter((s) => kind(s) === k);
  const [lv, elv, earths] = [of("lv"), of("elv"), of("earth")];
  const both = of("lv", all).length > 0 && of("elv", all).length > 0;
  const alone = !lv.length && (!elv.length || hasLvCore(project, plant));
  const offer = (key: MarkOffer["key"], what: string, segs: Segment[]): MarkOffer[] => {
    if (!segs.length) return [];
    const at = crossing(project, page, segs);
    return [{ key, what, cores: segs.length, views: [...views].filter((id) => segs.some((s) => s.from[0] === id || s.to[0] === id)), ...(at ? { at } : {}) }];
  };
  return [
    ...offer("lv", !lv.length ? "earth" : both ? "low-voltage cores" : "cores", lv.length || alone ? [...lv, ...earths] : []),
    ...offer("elv", both ? "extra-low-voltage cores" : "cores", lv.length || alone ? elv : [...elv, ...earths]),
  ];
}
