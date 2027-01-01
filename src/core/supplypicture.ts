/**
 * A supply as it's set up, for drawing over its settings (v0.9 E868, on the user's words of 31 Dec 2026, 13:14: "displaying the
 * information in a more digestible way while keeping the grid"): what it's made at and what feeds that, its conductors in their
 * order with what each is fed or switched through, and the supplies made from it. Read from the drawing, as *Fed through* is.
 */
import { lineSize } from "./wiresizes";
import { elementById, plantById, projectMemo } from "./elementindex";
import { throughs } from "./feeds";
import { resolveFields } from "./fields";
import type { Distribution, Project, Supply } from "./model";
import { parsePointRef } from "./points";
import { circuitOf, type Circuit } from "./sim";
import { fedThrough, sheetsOn, supplyRows } from "./supplygrid";
import { shortestWay, switchings } from "./supplies";
import { getSymbol, isBar } from "./symbols";
import { displayTag } from "./tags";

/** A part in the picture: what it's gone to by, its tag and what it's for. */
export interface PicPart {
  ref: string;
  tag: string;
  what: string;
}
export interface PicLine {
  id: string;
  name: string;
  number: string;
  /** Its wires are marked with its name, not its number. */
  marked: boolean;
  colour: string;
  size: string;
  /** How far under its supply's own line it is, a switched one. */
  depth: number;
  /** The conductor it's switched from. */
  from?: string;
  /** What it's fed through, or switched by, in the order the current passes them. */
  parts: PicPart[];
  /** What's missing between it and what it comes from, as its row's dot says. */
  warn?: string;
  sheets: number[];
}
export interface SupplyPic {
  supply: Supply;
  /** What it's made at: an incoming supply, a transformer, a power supply; the supply that feeds that, and through what. */
  source?: { part: PicPart; of?: { id: string; name: string; volts: number }; parts: PicPart[] };
  lines: PicLine[];
  /** The supplies made from it, each with what it's made at. */
  feeds: { id: string; name: string; by: PicPart }[];
}

function partOf(project: Project, ref: string): PicPart {
  const at = parsePointRef(ref);
  if (at) {
    const p = plantById(project, at.plant);
    return { ref, tag: p?.tag || p?.description || "Plant", what: p?.tag ? p.description : at.point };
  }
  const el = elementById(project, ref);
  if (!el) return { ref, tag: "", what: "" };
  const tag = displayTag(el, project);
  const label = resolveFields(el.label, project).replace(/\s+/g, " ").trim();
  return { ref, tag: tag || (el.symbol === "supply" ? "Incoming supply" : label || (getSymbol(el.symbol)?.name ?? "")), what: tag ? label : "" };
}

/** Each supply's source, and what feeds that. */
function sources(project: Project, c: Circuit, through: ReturnType<typeof throughs>): Map<string, NonNullable<SupplyPic["source"]>> {
  const out = new Map<string, NonNullable<SupplyPic["source"]>>();
  const dist = new Map(project.distributions.map((d) => [d.id, d]));
  /** Which conductor each piece of wire is, by the blocks and rails on it. */
  const wire = new Map<string, Distribution>();
  for (const k of project.conductors)
    for (const [id, t] of k.terminals) {
      const e = elementById(project, id);
      const d = e && isBar(e) && typeof e.params.dist === "string" ? dist.get(e.params.dist) : undefined;
      if (d?.supply) wire.set(c.nodes.get(`${id}:${t}`) ?? k.id, d);
    }
  for (const s of project.supplies) {
    const from = project.distributions.filter((d) => d.supply === s.id && !d.from).map((d) => through.get(d.id)?.from).find(Boolean);
    if (!from) continue;
    // What takes power there: a transformer's own primary, a power supply's power inputs.
    const plant = parsePointRef(from)?.plant;
    const inputs = c.loads.filter((l) => (plant === undefined ? l.el === from && l.kind === "transformer" : parsePointRef(l.el)?.plant === plant && c.points.get(l.el)?.form === "supply-in"));
    const others = new Set([...wire].filter(([, d]) => d.supply !== s.id).map(([n]) => n));
    // Back from each of its terminals to the first wire that's another supply's, the longest said: a neutral's comes straight.
    const ways = inputs.flatMap((l) => [l.a, l.b]).flatMap((n) => {
      const way = shortestWay(c, [n], others);
      let at = n;
      for (const l of way ?? []) at = l.a === at ? l.b : l.a;
      const d = way && wire.get(at);
      return d ? [{ d, parts: [...new Set(way.filter((l) => !l.fixed).map((l) => l.el))].reverse() }] : [];
    });
    const way = ways.sort((a, b) => b.parts.length - a.parts.length)[0];
    const of = way && project.supplies.find((x) => x.id === way.d.supply);
    out.set(s.id, { part: partOf(project, from), parts: (way?.parts ?? []).map((id) => partOf(project, id)), ...(of ? { of: { id: of.id, name: of.name, volts: of.voltage } } : {}) });
  }
  return out;
}

/** Every supply drawn, by its id, in the grid's order. */
export const supplyPictures = (project: Project): Map<string, SupplyPic> =>
  projectMemo(project, project, "supplyPictures", () => {
    const c = circuitOf(project);
    const through = throughs(project, c);
    const switching = switchings(project, c);
    const from = sources(project, c, through);
    const fed = fedThrough(project);
    const rows = supplyRows(project);
    return new Map(
      project.supplies.map((supply) => {
        const lines = rows
          .filter((r) => r.supply.id === supply.id)
          .map(({ d, depth }): PicLine => {
            const parts = (d.from ? switching.get(d.id)?.switches : through.get(d.id)?.parts) ?? [];
            const warn = fed.get(d.id)?.warn;
            return {
              id: d.id,
              name: d.name,
              number: d.tag === undefined ? "" : String(d.tag),
              marked: !!d.markWithName,
              colour: d.colour ?? "",
              size: lineSize(project, d).size,
              depth,
              ...(d.from ? { from: d.from } : {}),
              parts: parts.map((id) => partOf(project, id)),
              ...(warn ? { warn } : {}),
              sheets: sheetsOn(project, d.id),
            };
          });
        const feeds = project.supplies.flatMap((s) => {
          const x = from.get(s.id);
          return x?.of?.id === supply.id ? [{ id: s.id, name: s.name, by: x.part }] : [];
        });
        const source = from.get(supply.id);
        return [supply.id, { supply, ...(source ? { source } : {}), lines, feeds }];
      }),
    );
  });

/** The whole panel's, from the incomer down: each supply under the one it's made from. One made from nothing that's drawn comes first, at the left. */
export function supplyMap(pics: ReadonlyMap<string, SupplyPic>): { pic: SupplyPic; depth: number }[] {
  const out: { pic: SupplyPic; depth: number }[] = [];
  const seen = new Set<string>();
  const go = (pic: SupplyPic, depth: number) => {
    if (seen.has(pic.supply.id)) return;
    seen.add(pic.supply.id);
    out.push({ pic, depth });
    for (const f of pic.feeds) go(pics.get(f.id)!, depth + 1);
  };
  for (const p of pics.values()) if (!p.source?.of) go(p, 0);
  // Two made from each other have no first: each is still there once.
  for (const p of pics.values()) go(p, 0);
  return out;
}
