/**
 * The one way a drawing is copied (v0.9 E230): Ctrl+C and Ctrl+V, Ctrl+D, a sheet duplicated and a template all come
 * through here. A copy keeps what it is (its device, its strip, its supply, its settings) and never what it was joined
 * to outside the copy: a coil, a button or a link end's partner that wasn't copied with it goes; copied with it, it's
 * joined to the copy's. The wires between what's copied come too.
 */
import { fitBlock, spreadBlock } from "./blocks";
import { refreshConductors } from "./conductors";
import type { Vec } from "./geometry";
import { AREA_UNITS, columnOf } from "./geometry";
import { remapFields } from "./fields";
import { syncButtonLamps } from "./ga";
import { fillColours } from "./legcolours";
import { clone, newId, plantLabel, type Element, type Page, type PlantItem, type Project, type Segment, type TerminalRef } from "./model";
import { freeSections, inPieces, moduleRuns, nextRun, plantDrawnOnce, pointsLeft, powerTerminals, runOf, sectionTerminals, viewPoints, type PlantSection } from "./modules";
import { benchOf, linkEndTurn, requireSymbol, terminalPoint } from "./symbols";
import { routeOf } from "./wires";
import { takePoles } from "./xref";
import { dropOrphanJunctions, fitToSheet, forgetShown, OpError, syncPlantViews, updateZones } from "./ops";

/** Parts taken as they stand, with the wires between them: what's copied, whatever becomes of it since. */
export interface Clip {
  elements: Element[];
  segments: Segment[];
  /** The cable a wire has of its own, by a leg of it. A size set by hand is on its legs (v0.9 E928), and goes with them. */
  cables?: Record<string, string>;
}

/** What's picked as a clip. A tee comes with the wires between what's picked; a wire to anything else is left out. */
export function clipOf(project: Project, page: Page, ids: Iterable<string>): Clip {
  const want = new Set(ids);
  const has = new Set(page.elements.filter((e) => want.has(e.id) && e.symbol !== "junction").map((e) => e.id));
  const picked = has.size;
  for (const e of page.elements) if (e.symbol === "junction") has.add(e.id);
  const between = () => page.segments.filter((s) => has.has(s.from[0]) && has.has(s.to[0]));
  // A tee left with one wire, or none, is the end of a wire to something that isn't copied: it goes, and that wire.
  for (let more = picked > 0; more; ) {
    more = false;
    const on = new Map<string, number>();
    for (const s of between()) for (const id of [s.from[0], s.to[0]]) on.set(id, (on.get(id) ?? 0) + 1);
    for (const e of page.elements) if (e.symbol === "junction" && has.has(e.id) && (on.get(e.id) ?? 0) < 2) more = has.delete(e.id);
  }
  // Tees wired only to each other, round a loop, aren't on anything picked.
  const on = new Set([...has].filter((id) => want.has(id)));
  for (let more = true; more; ) {
    more = false;
    for (const x of between()) if (on.has(x.from[0]) !== on.has(x.to[0])) more = !!on.add(x.from[0]).add(x.to[0]);
  }
  for (const id of [...has]) if (!on.has(id)) has.delete(id);
  const segments = picked ? between() : [];
  return {
    elements: clone(page.elements.filter((e) => has.has(e.id) && (picked > 0 || e.symbol !== "junction"))),
    segments: clone(segments),
    ...cablesOf(project, segments),
  };
}

/** The cables that go with wires copied. */
export function cablesOf(project: Project, segments: readonly Segment[]): Pick<Clip, "cables"> {
  const of = new Map(project.conductors.map((c) => [c.id, c.cable]));
  const cables = Object.fromEntries(segments.flatMap((s) => { const c = of.get(s.conductor); return c ? [[s.id, c]] : []; }));
  return Object.keys(cables).length ? { cables } : {};
}

interface PlaceOptions {
  /** How far from where it stood. */
  by?: Vec;
  /** Moved less where that would put some of it off the sheet, all of it by the same amount. */
  onSheet?: boolean;
  /** A template's own rule (v0.4.x T6): a contact whose coil isn't copied with it stays on that coil, where it's in the project. */
  coil?: (id: string) => Element | undefined;
}

interface Placed {
  /** The copies on the sheet, tees apart, in the order they were copied. */
  ids: string[];
  /** Each copy by the part it's of. */
  of: Map<string, string>;
  /** Plant and modules drawn already, left out with their wires: plant is drawn once (v0.8 E88). */
  left: PlantItem[];
}

/** A view of plant or a module as it's copied: what it can still draw of it, or nothing where it's all drawn. */
function viewOfCopy(project: Project, item: PlantItem, src: Element, copy: Element): "as it was" | "what's left" | null {
  forgetShown(copy);
  if (item.module) {
    const n = item.points?.length ?? 0;
    const was = runOf(src);
    const taken = new Set(moduleRuns(project, item).flatMap(({ run }) => (run ? Array.from({ length: run.count }, (_, i) => run.first + i) : [])));
    // Its own channels, where they're free again (the one copied since deleted); else the next that aren't drawn (E227).
    if (was && was.first + was.count <= n && !Array.from({ length: was.count }, (_, i) => was.first + i).some((i) => taken.has(i))) return "as it was";
    if (!n) return project.pages.some((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.plant === item.id)) ? null : "as it was";
    const next = nextRun(project, item);
    if (!next) return null;
    Object.assign(copy.params, next);
    return "what's left";
  }
  // In pieces (E743): the points it showed, or those still to draw.
  const names = viewPoints(src);
  if (names || inPieces(project, item)) {
    const some = pointsLeft(project, item).map((q) => q.name);
    if (names?.every((n) => some.includes(n))) return "as it was";
    if (!some.length) return null;
    copy.params.shows = JSON.stringify(some);
    return "what's left";
  }
  // A section at a time (v0.8 E112): the one it showed, or the one that's still to draw.
  const free = freeSections(project, item);
  const want: PlantSection[] = powerTerminals(item) ? (src.params.shows === "power" || src.params.shows === "controls" ? [src.params.shows] : (["power", "controls"] as const).filter((s) => sectionTerminals(item, [s]).length)) : [];
  if (want.every((s) => free.includes(s)) && free.length) return "as it was";
  if (free.length !== 1) return null;
  copy.params.shows = free[0]!;
  return "what's left";
}

/** Put a clip on a sheet: new parts with no tags yet, and new wires with no numbers. */
export function placeClip(project: Project, page: Page, clip: Clip, opts: PlaceOptions = {}): Placed {
  const by = opts.onSheet ? inArea(clip.elements, opts.by ?? [0, 0]) : (opts.by ?? [0, 0]);
  const shift = (v: Vec): Vec => [v[0] + by[0], v[1] + by[1]];
  const of = new Map<string, string>();
  const left: PlantItem[] = [];
  const copies: { src: Element; el: Element }[] = [];
  for (const src of clip.elements) {
    const el = clone(src);
    el.id = newId("e");
    el.tag = "";
    el.links = [];
    el.pos = shift(src.pos);
    // A tag fixed by hand is that part's: the copy's is Renumber's to give, and a contact's pole.
    for (const k of ["locked", "pole", "poleByHand"]) delete el.params[k];
    if (el.device && !project.devices?.some((d) => d.id === el.device)) delete el.device;
    const item = el.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined;
    const view = item ? viewOfCopy(project, item, src, el) : "as it was";
    if (!view) {
      if (!left.includes(item!)) left.push(item!);
      continue;
    }
    of.set(src.id, el.id);
    copies.push({ src, el });
    page.elements.push(el);
    if (item && view === "what's left" && item.module) {
      syncPlantViews(project);
      fitToSheet(project, item, el);
    }
  }
  // Words of a part copied with them are of its copy (v0.9 E954); of one that isn't, they stay of it.
  for (const { el } of copies) if (el.label) el.label = remapFields(el.label, { part: of });
  for (const { src, el } of copies) {
    for (const l of src.links) {
      const mine = of.get(l);
      const out = mine ? undefined : opts.coil?.(l);
      if (mine) el.links.push(mine);
      else if (out) {
        el.links.push(l);
        out.links.push(el.id);
      }
    }
  }
  // Each contact with its coil, or on the one it's still driven by, on that's next free pole (v0.9 E880).
  takePoles(project, copies.map(({ el }) => el).filter((el) => el.symbol === "contact").sort((a, b) => columnOf(a.pos[0]) - columnOf(b.pos[0]) || a.pos[1] - b.pos[1]));
  const legs = new Map<string, Segment>();
  for (const s of clip.segments) {
    const from = of.get(s.from[0]);
    const to = of.get(s.to[0]);
    if (!from || !to) continue;
    const leg: Segment = { ...clone(s), id: newId("w"), conductor: "", from: [from, s.from[1]], to: [to, s.to[1]], points: s.points.map(shift) };
    // A colour it took from something is taken again from what the copy's joined to (v0.8 E92).
    if (!leg.colourSet) delete leg.colour;
    legs.set(s.id, leg);
    page.segments.push(leg);
  }
  // A lamp without its button has none of the button's device.
  syncButtonLamps(project);
  updateZones(page);
  spreadBlock(page);
  fitBlock(page);
  if (copies.some(({ el }) => el.symbol === "plant-view")) syncPlantViews(project);
  // A tee whose third wire wasn't copied is the wire it's on.
  dropOrphanJunctions(page);
  refreshConductors(project);
  const now = new Map(project.conductors.map((c) => [c.id, c]));
  for (const [was, cable] of Object.entries(clip.cables ?? {})) {
    const c = now.get(legs.get(was)?.conductor ?? "");
    if (c && !c.cable) c.cable = cable;
  }
  const drawn = new Set(page.segments.map((s) => s.id));
  fillColours(project, { legs: [...legs.values()].flatMap((s) => (drawn.has(s.id) ? [s.id] : [])) });
  return { ids: copies.filter(({ el }) => el.symbol !== "junction").map(({ el }) => el.id), of, left };
}

/** A clip pasted on a sheet (Ctrl+V), `by` from where it stood: refused on a sheet that doesn't take what's in it. */
export function pasteClip(project: Project, pageId: string, clip: Clip, by: Vec): Placed {
  const page = project.pages.find((p) => p.id === pageId);
  if (!page) throw new OpError(`No page "${pageId}"`);
  if (page.surface) throw new OpError("What was copied goes on a sheet: open Draft to paste it");
  if (page.ga && clip.elements.some((e) => benchOf(e) !== "annotate")) throw new OpError("A layout sheet takes annotations, not parts: go to a schematic sheet to paste them");
  return placeClip(project, page, clip, { by, onSheet: true });
}

/** A move that keeps every part on the sheet, all by the same amount so what's between them stays as it was. */
function inArea(elements: readonly Element[], by: Vec): Vec {
  if (!elements.length) return by;
  const one = (i: 0 | 1, size: number) => {
    const at = elements.map((e) => e.pos[i]);
    const most = size - Math.max(...at);
    const least = -Math.min(...at);
    return Math.round(Math.max(Math.min(0, least), Math.min(Math.max(0, most), by[i])));
  };
  return [one(0, AREA_UNITS.w), one(1, AREA_UNITS.h)];
}

/** What a copy left out, as it's said: *A16-7 and 8 plant are drawn already: left out of the copy*. Empty for none. */
export function leftOutText(project: Project, left: readonly PlantItem[], whole: boolean): string {
  if (!left.length) return "";
  // All that was copied: where it's drawn, and what frees some of it.
  if (!whole && left.length === 1) return plantDrawnOnce(project, left[0]!);
  const modules = left.filter((x) => x.module).map(plantLabel);
  const plant = left.filter((x) => !x.module);
  const names = [...modules, ...(plant.length > 2 ? [`${plant.length} plant`] : plant.map(plantLabel))];
  const said = names.length < 2 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${said} ${names.length === 1 && plant.length < 3 ? "is" : "are"} drawn already: left out of the copy`;
}

/** Copy parts where they are (Ctrl+D): the copies, `delta` away. `left` is given what was drawn already. */
export function duplicateElements(project: Project, pageId: string, ids: string[], delta: Vec, left: PlantItem[] = []): string[] {
  const page = project.pages.find((p) => p.id === pageId);
  if (!page) throw new OpError(`No page "${pageId}"`);
  const r = placeClip(project, page, clipOf(project, page, ids), { by: delta, onSheet: true });
  left.push(...r.left);
  return r.ids;
}

/** What moving some parts to another sheet did: the parts, now there, and what was drawn so nothing it's wired to changed. */
export interface Moved {
  ids: string[];
  /** Rails, and earths, drawn on both sheets now, for wires that went to one from each. */
  rails: number;
  earths: number;
  /** Pairs of linked ends, for wires between what went and any other part left behind. */
  links: number;
}
const isLine = (e: Element): boolean => e.symbol === "earth" || (e.symbol === "rail" && typeof e.params.dist === "string" && !!e.params.dist);
/** A link end's own settings, as one placed has them. */
const linkParams = (): Element["params"] => Object.fromEntries(requireSymbol("link").params.flatMap((p) => (p.default === undefined ? [] : [[p.key, p.default]])));

/**
 * Parts cut from one sheet and pasted on another (E756, ruled 30 Dec 2026, 15:04): the same parts, with everything they are
 * and are joined to, where they stood. **What's drawn where changes, never what's wired to what:** a wire between two of
 * them goes with them; one to a rail, or an earth, that others are still on lands on the same one, drawn on both sheets;
 * one to any other part is a wire on each sheet, their ends linked. A link end, or an earth, that only they're wired to
 * goes with them, and on to an empty sheet the panel's boundary, where any of them was on it or below it.
 */
export function moveParts(project: Project, fromId: string, toId: string, ids: readonly string[]): Moved {
  const src = project.pages.find((p) => p.id === fromId);
  const to = project.pages.find((p) => p.id === toId);
  if (!src || !to) throw new OpError("That sheet is gone");
  if (src === to) throw new OpError("It's on this sheet already: open the sheet it's to go to, then paste");
  if (to.surface) throw new OpError("What was cut goes on a sheet: open Draft to paste it");
  const clip = clipOf(project, src, ids);
  if (!clip.elements.length) throw new OpError("What was cut is gone: pick it again");
  if (to.ga && clip.elements.some((e) => benchOf(e) !== "annotate")) throw new OpError("A layout sheet takes annotations, not parts: go to a schematic sheet to paste them");
  const going = new Set(clip.elements.map((e) => e.id));
  const wires = (id: string) => src.segments.filter((s) => s.from[0] === id || s.to[0] === id);
  const far = (s: Segment, id: string) => (s.from[0] === id ? s.to[0] : s.from[0]);
  // A link end or an earth on nothing but what's going goes too.
  for (const e of src.elements) {
    if (going.has(e.id) || (e.symbol !== "link" && e.symbol !== "earth")) continue;
    const on = wires(e.id);
    if (on.length && on.every((s) => going.has(far(s, e.id)))) going.add(e.id);
  }
  // A rail or an earth picked, others still on it: it's drawn on both.
  const both = src.elements.filter((e) => going.has(e.id) && isLine(e) && wires(e.id).some((s) => !going.has(far(s, e.id))));
  for (const e of both) going.delete(e.id);

  const had = new Map(src.elements.map((e) => [e.id, e]));
  const moved = src.elements.filter((e) => going.has(e.id));
  /** Its wires as they're drawn, in their order: the router takes them in it, so each runs as it did. */
  const legs = src.segments.map((s) => ({ s, ends: Number(going.has(s.from[0])) + Number(going.has(s.to[0])), pts: routeOf(src, s) }));
  if (src.boundaryY !== null && to.boundaryY === null && !to.elements.length && moved.some((e) => e.zone === "external" || e.params.onBlock === true)) to.boundaryY = src.boundaryY;
  src.elements = src.elements.filter((e) => !going.has(e.id));
  src.segments = [];
  to.elements.push(...moved);
  const out: Moved = { ids: moved.filter((e) => e.symbol !== "junction").map((e) => e.id), rails: 0, earths: 0, links: 0 };

  /**
   * Where a wire on a rail, or an earth, lands on the new sheet: on that supply's rail where one's there over it already
   * (its own place first), else on one drawn in its place.
   */
  const drawn = new Map<string, Element>();
  const drawnThere = (o: Element): Element => {
    const el: Element = { ...clone(o), id: newId("e"), tag: "", links: [] };
    to.elements.push(el);
    drawn.set(o.id, el);
    out[o.symbol === "earth" ? "earths" : "rails"]++;
    return el;
  };
  const like = (o: Element) => to.elements.filter((e) => !going.has(e.id) && e.symbol === o.symbol && e.params.dist === o.params.dist && e.params.type === o.params.type).sort((a, b) => Math.abs(a.pos[1] - o.pos[1]) - Math.abs(b.pos[1] - o.pos[1]));
  const there = (o: Element, tap: string): { ref: TerminalRef; as: boolean } => {
    const made = drawn.get(o.id);
    if (made) return { ref: [made.id, tap], as: true };
    const at = terminalPoint(o, tap);
    for (const e of at ? like(o) : []) {
      // A rail's taps are named by how far along it they are.
      const t = e.symbol === "rail" ? String(at![0] - e.pos[0]) : tap;
      const p = terminalPoint(e, t);
      if (p && p[0] === at![0] && (e.symbol === "rail" || p[1] === at![1])) return { ref: [e.id, t], as: p[1] === at![1] };
    }
    return { ref: [drawnThere(o).id, tap], as: true };
  };
  for (const { s, ends, pts } of legs) {
    if (ends !== 1) {
      (ends ? to : src).segments.push(s);
      continue;
    }
    const mineFirst = going.has(s.from[0]);
    const other = mineFirst ? s.to : s.from;
    const o = had.get(other[0])!;
    if (isLine(o)) {
      const { ref, as } = there(o, other[1]);
      to.segments.push({ ...s, ...(as ? {} : { route: "auto" as const, points: [] }), ...(mineFirst ? { to: ref } : { from: ref }) });
      continue;
    }
    const route = mineFirst ? pts : [...pts].reverse();
    const [a, b] = [route[0]!, route[route.length - 1]!];
    const end = (at: Vec, next: Vec, source: boolean): Element => ({ id: newId("e"), symbol: "link", tag: "", label: "", pos: [...at] as Vec, rot: linkEndTurn(at, next), zone: "internal", params: { ...linkParams(), source }, links: [] });
    // Where it stood, an arrow its wire leaves by; on the new sheet, where what it went to stood, the arrow it comes in at.
    const here = end(a, route[1] ?? b, true);
    const over = end(b, route[route.length - 2] ?? a, false);
    here.links.push(over.id);
    over.links.push(here.id);
    src.elements.push(here);
    to.elements.push(over);
    src.segments.push({ ...s, ...(mineFirst ? { from: [here.id, "1"] as TerminalRef } : { to: [here.id, "1"] as TerminalRef }) });
    to.segments.push({ ...clone(s), id: newId("w"), conductor: "", ...(mineFirst ? { to: [over.id, "1"] as TerminalRef } : { from: [over.id, "1"] as TerminalRef }) });
    out.links++;
  }
  // One picked itself goes on the sheet even with nothing cut on it.
  for (const o of both) if (!drawn.has(o.id) && !like(o).some((e) => e.pos[0] === o.pos[0] && e.pos[1] === o.pos[1] && e.params.length === o.params.length)) drawnThere(o);
  for (const page of [src, to]) {
    dropOrphanJunctions(page);
    updateZones(page);
    spreadBlock(page);
    fitBlock(page);
  }
  // A supply's wires on each sheet are a wire of their own, numbered alike: both still what the one was.
  const was = new Map(project.conductors.flatMap((c) => c.terminals.map((r) => [r.join("|"), c] as const)));
  if (moved.some((e) => e.symbol === "plant-view")) syncPlantViews(project);
  refreshConductors(project);
  const old = new Set([...was.values()].map((c) => c.id));
  for (const c of project.conductors) {
    if (old.has(c.id)) continue;
    const o = c.terminals.map((r) => was.get(r.join("|"))).find((x) => x);
    if (o) Object.assign(c, { number: o.number }, ...(["locked", "released", "cable"] as const).map((k) => (o[k] === undefined ? {} : { [k]: o[k] })));
  }
  return out;
}

/** What moving parts did, in words: *12 parts moved here from sheet 4, 1 rail drawn on both and 2 wires linked back to it*. */
export function movedText(m: Moved, from: Page): string {
  const n = m.ids.length;
  const some = (k: number, one: string, many: string) => (k ? [`${k} ${k === 1 ? one : many}`] : []);
  const more = [...some(m.rails, "rail drawn on both", "rails drawn on both"), ...some(m.earths, "earth drawn on both", "earths drawn on both"), ...some(m.links, "wire linked back to it", "wires linked back to it")];
  return `${n} part${n === 1 ? "" : "s"} moved here from sheet ${from.number}${more.length ? `, ${more.length > 1 ? `${more.slice(0, -1).join(", ")} and ${more.at(-1)}` : more[0]}` : ""}`;
}
