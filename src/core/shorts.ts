/**
 * A supply shorted to its return through contacts (v0.9 E293): any path that joins a supply's line to its return through
 * switching parts alone (contacts, push buttons, selectors, isolators, a plant's volt-free contacts), with no load
 * between, whether it's closed at rest or only once something makes. Worked out on Simulate's circuit (`compile()`): its
 * links are the joins and the switches, its loads the coils, lamps and plant, so a path over links alone has no load in
 * it. A path over plain joins, fuses and breakers alone is CK-53's (*… is joined to …*), not this.
 *
 * Each switch is judged by what works it (its coil, its timer, its button, its selector's positions, its plant's
 * output): where it's closed at rest, and where only once it's made. A path is a short only where every switch on it can
 * be closed at once: a relay's normally open and normally closed contacts in one path never are, nor a selector's
 * contacts of two positions.
 */
import { type Circuit, type Link, type SimState, compile, initialState, isOpenableTerminal } from "./sim";
import { conductorsOnWires } from "./supplies";
import { displayTag } from "./tags";
import { isProtective } from "./symbols";
import type { Element, Project } from "./model";

export interface ContactShort {
  /** What the line and the return are called: their distributions' names (CCT, 0V), or the supply's. */
  line: string;
  ret: string;
  /** What has to make for the short: empty where it's there at rest. */
  makes: { el: string; said: string }[];
  /** The switching parts on the path, and the sheets they're on. */
  through: string[];
  sheets: number[];
}

/** What works a switch, and the settings it can be in: a selector's positions, else at rest or made. */
type Works = { src: string; values: (string | number)[]; rest: string | number };

/** How far a search may go before it gives up on one supply: a short is a few switches long, not a maze. */
const MAX_STEPS = 20000;

export function contactShorts(project: Project, c: Circuit = compile(project)): ContactShort[] {
  const s0 = initialState(c);
  const byId = new Map<string, Element>(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const sheetOf = new Map<string, number>(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, pg.number] as const)));
  const inputs = new Map(c.inputs.map((i) => [i.el, i] as const));
  // Every load on in a probe, so a plant output that needs its own power is judged as it'd be once powered.
  const allOn = Object.fromEntries(c.loads.map((l) => [l.el, true]));

  /** A link that's a join, not a switch: a plain join, a fuse, a breaker, an openable terminal (CK-53's). */
  const isJoin = (l: Link) => {
    if (l.fixed) return true;
    const el = byId.get(l.el);
    return !!el && (el.symbol === "fuse" || isProtective(el) || isOpenableTerminal(el));
  };
  /** What works a link, and the settings it's closed in. */
  const worksOf = new Map<string, Works>();
  const closedIn = (l: Link): { w: Works; ok: Set<string | number> } => {
    let w = worksOf.get(l.src);
    const inp = inputs.get(l.src);
    if (!w) {
      w = inp
        ? { src: l.src, values: inp.positions ? inp.positions.map((_, i) => i) : [0, 1], rest: inp.initial }
        : { src: l.src, values: ["rest", "made"], rest: "rest" };
      worksOf.set(l.src, w);
    }
    const ok = new Set<string | number>();
    for (const v of w.values) {
      const s: SimState = inp
        ? { ...s0, energised: { ...allOn, ...s0.energised }, inputs: { ...s0.inputs, [l.src]: v as number } }
        : v === "made"
          ? { ...s0, energised: { ...allOn, [l.src]: true }, timed: { ...s0.timed, [l.src]: true, [`${l.src}:f`]: true }, flags: { ...s0.flags, [l.src]: "now" }, inputs: { ...s0.inputs, [l.src]: 1 } }
          : { ...s0, energised: { ...allOn, [l.src]: false }, timed: { ...s0.timed, [l.src]: false, [`${l.src}:f`]: false }, flags: { ...s0.flags }, inputs: { ...s0.inputs } };
      if (v === "rest" && !inp) delete s.flags[l.src];
      try {
        if (l.closed(s)) ok.add(v);
      } catch {
        // A link that can't be judged this way is taken as closed whenever it's at rest.
        if (v === w.rest) ok.add(v);
      }
    }
    return { w, ok };
  };

  // The graph: each node's links, each with what it needs to be closed.
  type Edge = { to: string; l: Link; need?: { src: string; ok: Set<string | number> } };
  const adj = new Map<string, Edge[]>();
  const add = (a: string, e: Edge) => adj.set(a, [...(adj.get(a) ?? []), e]);
  for (const l of c.links) {
    if (l.a === l.b) continue;
    let need: Edge["need"];
    if (!l.fixed) {
      const { w, ok } = closedIn(l);
      if (!ok.size) continue;
      if (ok.size < w.values.length) need = { src: w.src, ok };
    }
    add(l.a, { to: l.b, l, need });
    add(l.b, { to: l.a, l, need });
  }

  const names = distNames(project);
  const out: ContactShort[] = [];
  const said = new Set<string>();
  for (const sup of c.supplies) {
    const rets = new Set(sup.ret);
    if (!rets.size) continue;
    const supName = byId.get(sup.el) ? displayTag(byId.get(sup.el)!, project) || "a supply" : "a supply";
    for (const ph of sup.phases) {
      const found = search(ph, rets, adj, isJoin);
      if (!found) continue;
      // Named by the first distribution met along the path from each end: the rail it's on, not the source's own terminal.
      const named = (nodes: string[], fallback: string) => {
        for (const n of nodes) {
          const d = names.get(n.replace(/~\d+$/, ""))?.[0];
          if (d) return d;
        }
        return fallback;
      };
      const line = named(found.nodes, `${supName}'s line`);
      const ret = named([...found.nodes].reverse(), `${supName}'s return`);
      const key = `${line}\u0000${ret}`;
      if (said.has(key)) continue;
      said.add(key);
      const parts = [...new Set(found.links.filter((l) => !isJoin(l)).map((l) => l.src))];
      const makes = parts.flatMap((src) => {
        const w = worksOf.get(src);
        const ok = found.allowed.get(src);
        // Its worker at rest where the path allows it: only what has to move is said.
        if (!w || !ok || ok.has(w.rest)) return [];
        return [{ el: src, said: makesSaid(project, byId.get(src), src, [...ok][0]!, inputs.get(src)) }];
      });
      const through = parts.map((src) => byId.get(src)).filter((e): e is Element => !!e).map((e) => e.id);
      const sheets = [...new Set(found.links.filter((l) => !isJoin(l)).map((l) => sheetOf.get(l.el)).filter((n): n is number => n !== undefined))].sort((a, b) => a - b);
      out.push({ line, ret, makes, through: [...new Set([...through, ...found.links.filter((l) => !isJoin(l)).map((l) => l.el)])], sheets });
    }
  }
  return out;
}

/** The finding's words: *CCT is shorted to 0V when R1-36 makes (sheet 1)*. */
export function shortSaid(s: ContactShort): string {
  const where = s.sheets.length ? ` (sheet${s.sheets.length > 1 ? "s" : ""} ${s.sheets.join(" and ")})` : "";
  if (!s.makes.length) return `${s.line} is shorted to ${s.ret} at rest, through closed contacts${where}`;
  return `${s.line} is shorted to ${s.ret} when ${s.makes.map((m) => m.said).join(" and ")}${where}`;
}

/** *R1-36 makes*, *B4-8 is pressed*, *S1-61 is at II*; a plant's contact by its point, *U1-51 Alarm makes*. */
function makesSaid(project: Project, el: Element | undefined, src: string, v: string | number, input?: { kind: string; positions?: string[]; label: string }): string {
  const plant = !el && src.includes(":") ? project.plant.find((p) => p.id === src.split(":")[0]) : undefined;
  const tag = el ? displayTag(el, project) || el.symbol : plant ? `${plant.tag || plant.prefix || "?"} ${src.split(":").slice(1).join(":")}` : src;
  if (input?.positions) return `${tag} is at ${input.positions[v as number] ?? v}`;
  if (input?.kind === "press") return `${tag} is pressed`;
  if (el && input?.kind === "toggle" && el.symbol !== "contact") return `${tag} is switched ${v === 1 ? "on" : "off"}`;
  return `${tag} makes`;
}

/** Each conductor's distributions' names (CCT, 0V). */
function distNames(project: Project): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const [cond, ons] of conductorsOnWires(project)) out.set(cond, ons.map((o) => o.dist.name).filter(Boolean));
  return out;
}

/**
 * A path from `from` to one of `to` over links whose switches can all be closed at once, with at least one switch on it
 * (a path of joins alone is CK-53's). Depth first, nodes not revisited on a path, given up after MAX_STEPS.
 */
function search(
  from: string,
  to: Set<string>,
  adj: Map<string, { to: string; l: Link; need?: { src: string; ok: Set<string | number> } }[]>,
  isJoin: (l: Link) => boolean,
): { end: string; links: Link[]; nodes: string[]; allowed: Map<string, Set<string | number>> } | undefined {
  let steps = 0;
  const onPath = new Set<string>([from]);
  const links: Link[] = [];
  const nodes: string[] = [from];
  /** Each switch's worker narrowed to what every switch on the path allows. */
  const allowed = new Map<string, Set<string | number>>();
  const go = (at: string, switched: boolean): { end: string } | undefined => {
    if (++steps > MAX_STEPS) return undefined;
    for (const e of adj.get(at) ?? []) {
      if (onPath.has(e.to)) continue;
      let undo: Set<string | number> | undefined;
      let had = false;
      if (e.need) {
        const now = allowed.get(e.need.src);
        had = !!now;
        const next = new Set([...(now ?? e.need.ok)].filter((v) => e.need!.ok.has(v)));
        if (!next.size) continue;
        undo = now;
        allowed.set(e.need.src, next);
      }
      const sw = switched || !isJoin(e.l);
      links.push(e.l);
      nodes.push(e.to);
      if (to.has(e.to)) {
        if (sw) return { end: e.to };
      } else {
        onPath.add(e.to);
        const r = go(e.to, sw);
        if (r) return r;
        onPath.delete(e.to);
      }
      links.pop();
      nodes.pop();
      if (e.need) {
        if (had) allowed.set(e.need.src, undo!);
        else allowed.delete(e.need.src);
      }
    }
    return undefined;
  };
  const r = go(from, false);
  return r ? { end: r.end, links, nodes, allowed } : undefined;
}
