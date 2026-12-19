/**
 * The one way a drawing is copied (v0.9 E230): Ctrl+C and Ctrl+V, Ctrl+D, a sheet duplicated and a template all come
 * through here. A copy keeps what it is (its device, its strip, its supply, its settings) and never what it was joined
 * to outside the copy: a coil, a button or a link end's partner that wasn't copied with it goes; copied with it, it's
 * joined to the copy's. The wires and jumpers between what's copied come too.
 */
import { fitBlock, spreadBlock } from "./blocks";
import { refreshConductors } from "./conductors";
import type { Vec } from "./geometry";
import { AREA_UNITS } from "./geometry";
import { syncButtonLamps } from "./ga";
import { fillColours } from "./legcolours";
import { clone, newId, plantLabel, type Element, type Jumper, type Page, type PlantItem, type Project, type Segment } from "./model";
import { freeSections, moduleRuns, nextRun, plantDrawnOnce, powerTerminals, runOf, sectionTerminals, type PlantSection } from "./modules";
import { benchOf } from "./symbols";
import { dropOrphanJunctions, fitToSheet, forgetShown, OpError, syncPlantViews, updateZones } from "./ops";

/** Parts taken as they stand, with the wires and jumpers between them: what's copied, whatever becomes of it since. */
export interface Clip {
  elements: Element[];
  segments: Segment[];
  /** The size and the cable a wire has of its own, by a leg of it. */
  sizes?: Record<string, { size?: string; cable?: string }>;
  jumpers?: Omit<Jumper, "id">[];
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
  const segments = picked ? between() : [];
  return {
    elements: clone(page.elements.filter((e) => has.has(e.id) && (picked > 0 || e.symbol !== "junction"))),
    segments: clone(segments),
    ...wiringOf(project, segments, has),
  };
}

/** The sizes, cables and jumpers that go with wires and terminals copied. */
export function wiringOf(project: Project, segments: readonly Segment[], has: ReadonlySet<string>): Pick<Clip, "sizes" | "jumpers"> {
  const of = new Map(project.conductors.map((c) => [c.id, c]));
  const sizes: NonNullable<Clip["sizes"]> = {};
  for (const s of segments) {
    const c = of.get(s.conductor);
    if (c?.size || c?.cable) sizes[s.id] = { ...(c.size ? { size: c.size } : {}), ...(c.cable ? { cable: c.cable } : {}) };
  }
  const jumpers = (project.jumpers ?? []).flatMap(({ id: _id, ...j }) => {
    const terminals = j.terminals.filter((t) => has.has(t));
    return terminals.length > 1 ? [{ ...j, terminals }] : [];
  });
  return { ...(Object.keys(sizes).length ? { sizes } : {}), ...(jumpers.length ? { jumpers } : {}) };
}

export interface PlaceOptions {
  /** How far from where it stood. */
  by?: Vec;
  /** Moved less where that would put some of it off the sheet, all of it by the same amount. */
  onSheet?: boolean;
  /** A template's own rule (v0.4.x T6): a contact whose coil isn't copied with it stays on that coil, where it's in the project. */
  coil?: (id: string) => Element | undefined;
}

export interface Placed {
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
  for (const j of clip.jumpers ?? []) {
    const terminals = j.terminals.flatMap((t) => of.get(t) ?? []);
    if (terminals.length > 1) (project.jumpers ??= []).push({ ...clone(j), id: newId("j"), terminals });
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
  for (const [was, own] of Object.entries(clip.sizes ?? {})) {
    const c = now.get(legs.get(was)?.conductor ?? "");
    if (c) Object.assign(c, { ...(own.size && !c.size ? { size: own.size } : {}), ...(own.cable && !c.cable ? { cable: own.cable } : {}) });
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
