/**
 * Every panel wire's size, from the one place it's set (v0.9 E921 and E928, ruled 1 Jan 2027, 09:47 to 10:24).
 *
 * **A length of wire** runs from one termination to the next: its legs, joined at dots and across linked link ends. A size
 * set by hand is a length's, on all its legs (`ownSize`), so it can change at a terminal as it can at a breaker.
 *
 * **A length takes the size of what feeds it,** the nearest its supply, through terminals, breakers, fuses, isolators and
 * contacts. On a supply's rail, block or arrow it's that supply's line's; a line given none has the one's it's switched from.
 * **One set by hand carries on** with everything past it, on its breaker's other poles, and **the neutral follows the
 * live**: the way back from what it feeds, up to its rail, where nothing else comes back on it; of several, the biggest.
 *
 * **A rail is a loop, not a bar, and isn't one size all round** (his words, 10:08 and 10:11): what's drawn as a drop is a
 * place on it, looped in and out. At a breaker's top that's the rail's size; at the neutral of something on a circuit taken
 * down to 1.0 it's 1.0, as two of those go in a 2.5 mm² terminal and two 2.5s don't.
 *
 * **Two kinds of wire are no supply's** (*Supplies*' built-in rows, `Project.wireRows`). **A signal:** one on a
 * controller's input or analogue output, whatever feeds it through a contact, and one on any other IO point that no supply
 * feeds. **An external voltage** (14:52): someone else's, which the panel only switches: no supply feeds it, and it's on a
 * volt-free input of plant outside the panel, or an output of such plant that gives a voltage. Each with what it goes on
 * through; one that reaches a controller's input is a signal. Their row empty, each is as it would be without it.
 *
 * **An external voltage is extra-low or low,** a row each (v0.9 E952, ruled 2 Jan 2027, 07:12): low where anything it
 * reaches says so, a point's *Signal* (*Relay, 230 V AC*) or a power output's voltage, else extra-low.
 */
import { isFieldPlant } from "./cables";
import { projectMemo } from "./elementindex";
import { lowVoltageOf } from "./iotype";
import { roleFeeds, WIRE_ROWS, type Distribution, type Element, type Page, type PlantItem, type PointForm, type Project, type Segment, type WireRow } from "./model";
import { panLines, pansOf } from "./pan";
import { parsePointRef } from "./points";
import { circuitOf } from "./sim";
import { jumperSpan } from "./strips";
import { isBar, mainPoles, poleMates, requireSymbol } from "./symbols";
import { isMains, pointVoltage } from "./voltage";
import { arrowConductor } from "./wirecolours";
import { earthPin, fieldEnd, isEarthEnd, isOnEarth } from "./wires";

/** What a length's size is, and where it's from: a supply's line, the wire it was set on by hand (a leg of it), or a built-in row. */
export interface WireSized {
  size: string;
  line?: string;
  hand?: string;
  kind?: WireRow;
  /** Set on it by hand, and what it would have had from its feed, which says whether it's printed. */
  own?: true;
  instead?: string;
}

/** One length of wire, from a termination to the next. */
export interface Length {
  legs: { page: Page; seg: Segment }[];
  /** Field cores: a cable's, which pass a size on and have none of these themselves. */
  field: boolean;
  conductor: string;
  /** Set by hand; where its legs differ, the biggest. */
  own: string;
  /** The joints it ends on. */
  joints: number[];
}
/** Where lengths meet: a terminal, a block's sides, a rail on no supply. `across`, the joints over a part that opens. */
interface Joint {
  el: string;
  lengths: number[];
  across: { to: number; el: string; pole: boolean }[];
}
interface Up {
  from: number;
  /** The part that opens it was reached through; none at a terminal. */
  via?: string;
  /** Through one of its main poles, not an auxiliary. */
  pole?: boolean;
}
interface Feeds {
  lengths: Length[];
  /** Each leg's length, by its id. */
  at: Map<string, number>;
  joints: Joint[];
  /** What feeds each: null on a supply's own, none where nothing does. */
  up: (Up | null | undefined)[];
  /** Those fed, the nearest their supply first. */
  order: number[];
  /** The line each is on, for those on a supply's own. */
  line: (string | undefined)[];
  kind: (WireRow | undefined)[];
  /** What lands on each part that isn't passed: its lengths by terminal. */
  on: Map<string, Map<string, number[]>>;
  els: Map<string, Element>;
}

const IO: ReadonlySet<PointForm> = new Set<PointForm>(["contact", "powered-out", "dry-in", "powered-in", "analogue-out", "analogue-in"]);
const big = (a: string, b: string): string => ((parseFloat(b) || 0) > (parseFloat(a) || 0) ? b : a);

/** The legs of each length, by a leg's place in the list: joined at dots and link ends. */
function lengthsOf(project: Project): { lengths: Length[]; at: Map<string, number>; meets: number[][]; on: Map<string, { page: Page; el: Element; terms: Map<string, number[]> }> } {
  const legs: { page: Page; seg: Segment; field: boolean }[] = [];
  const parent: number[] = [];
  const find = (i: number): number => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const plants = new Map<string, PlantItem>(project.plant.map((p) => [p.id, p]));
  // A dot, or a pair of link ends: its panel legs are one length and its field ones another.
  const points = new Map<string, number>();
  const pair = new Map<string, string>();
  for (const page of project.pages) for (const el of page.elements) if (el.symbol === "link") for (const o of el.links) pair.set(el.id < o ? o : el.id, el.id < o ? el.id : o);
  const point = (el: Element) => (el.symbol === "link" ? (pair.get(el.id) ?? el.id) : el.id);
  const on = new Map<string, { page: Page; el: Element; terms: Map<string, number[]> }>();
  for (const page of project.pages) {
    if (!page.segments.length) continue;
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    for (const seg of page.segments) {
      const ends = [seg.from, seg.to].map(([id, t]) => ({ el: byId.get(id), t }));
      // An earth wire passes nothing on, and has its own.
      if (ends.some(({ el, t }) => isEarthEnd(el, t) || (el?.symbol === "plant-view" && earthPin(plants.get(el.params.plant as string), t)))) continue;
      const field = ends.some(({ el }) => el?.symbol === "supply") || (seg.field ?? ends.some(({ el, t }) => fieldEnd(el, t)));
      const i = legs.push({ page, seg, field }) - 1;
      parent.push(i);
      for (const { el, t } of ends) {
        if (!el) continue;
        if (el.symbol === "junction" || el.symbol === "link") {
          const k = `${point(el)}${field ? "~" : ""}`;
          const other = points.get(k);
          if (other === undefined) points.set(k, i);
          else parent[find(i)] = find(other);
          continue;
        }
        let its = on.get(el.id);
        if (!its) on.set(el.id, (its = { page, el, terms: new Map() }));
        its.terms.set(t, [...(its.terms.get(t) ?? []), i]);
      }
    }
  }
  const lengths: Length[] = [];
  const at = new Map<string, number>();
  const of: number[] = [];
  const index = new Map<number, number>();
  legs.forEach(({ page, seg, field }, i) => {
    const r = find(i);
    let n = index.get(r);
    if (n === undefined) index.set(r, (n = lengths.push({ legs: [], field, conductor: seg.conductor, own: "", joints: [] }) - 1));
    const l = lengths[n]!;
    l.legs.push({ page, seg });
    if (!field && seg.ownSize) l.own = big(l.own, seg.ownSize);
    at.set(seg.id, n);
    of.push(n);
  });
  // Where a panel length meets a field one at a dot, each goes on to the other.
  const meets = [...points].flatMap(([k, i]) => { const f = k.endsWith("~") ? undefined : points.get(`${k}~`); return f === undefined ? [] : [[of[i]!, of[f]!]]; });
  for (const x of on.values()) for (const [t, ls] of x.terms) x.terms.set(t, [...new Set(ls.map((i) => of[i]!))]);
  return { lengths, at, meets, on };
}

/** What feeds each length, and which built-in row it's on: once for a settled project. */
const feedsOf = (project: Project): Feeds => projectMemo(project, project, "wireFeeds", () => workedFeeds(project));
function workedFeeds(project: Project): Feeds {
  const { lengths, at, meets, on: ends } = lengthsOf(project);
  const plants = new Map<string, PlantItem>(project.plant.map((p) => [p.id, p]));
  const lines = new Map<string, Distribution>(project.distributions.map((d) => [d.id, d]));
  const joints: Joint[] = [];
  const line: (string | undefined)[] = lengths.map(() => undefined);
  const on: Feeds["on"] = new Map();
  const els = new Map<string, Element>();
  const joint = (el: string, its: number[]): number => {
    const n = joints.push({ el, lengths: [...new Set(its)], across: [] }) - 1;
    for (const l of joints[n]!.lengths) lengths[l]!.joints.push(n);
    return n;
  };
  for (const m of meets) joint("", m);
  /** On a controller's input or its analogue output, by conductor; on any IO point, and on an external voltage's, by length. */
  const input = new Set<string>();
  const io = new Set<number>();
  const outside = new Set<number>();
  const low = new Set<number>();
  for (const [id, { page, el, terms }] of ends) {
    els.set(id, el);
    if (isBar(el)) {
      if (isOnEarth(el)) continue;
      const d = typeof el.params.dist === "string" ? lines.get(el.params.dist) : undefined;
      // On a supply's, each is that line's; a local one joins what's on it, as a terminal does.
      if (d && d.tag !== undefined) for (const ls of terms.values()) for (const l of ls) line[l] ??= d.id;
      else joint(id, [...terms.values()].flat());
      continue;
    }
    if (el.symbol === "supply") {
      for (const [t, ls] of terms) {
        const d = arrowConductor(project, el, t);
        if (d) for (const l of ls) line[l] ??= d.id;
      }
      continue;
    }
    const item = el.symbol === "plant-view" ? plants.get(el.params.plant as string) : undefined;
    // What a part's terminals do is read from its own plant alone.
    const one = el.symbol === "plant-view" ? ({ ...project, plant: item ? [item] : [] } as Project) : project;
    const group = new Map<string, number>();
    for (const g of requireSymbol(el.symbol).bridged?.(el, one) ?? []) {
      const here = g.filter((t) => terms.has(t) && !group.has(t));
      if (here.length < 2) continue;
      const j = joint(id, here.flatMap((t) => terms.get(t)!));
      for (const t of here) group.set(t, j);
    }
    for (const [t, ls] of terms) if (!group.has(t)) group.set(t, joint(id, ls));
    const main = el.symbol === "isolator" ? new Set(mainPoles(el).flatMap((p) => [p.a, p.b])) : undefined;
    for (const t of terms.keys())
      for (const m of poleMates(el, t, one)) {
        const [a, b] = [group.get(t)!, group.get(m)];
        if (b !== undefined && a !== b) joints[a]!.across.push({ to: b, el: id, pole: el.symbol === "fuse" || !!main?.has(t) });
      }
    on.set(id, terms);
    for (const q of item?.points ?? []) {
      const gives = q.form === "supply-out" || q.form === "supply-io";
      if (!gives && !IO.has(q.form)) continue;
      // A module's own points are named by what it does: what it takes in, and what it puts out as a voltage.
      const takes = !!item!.module && (q.form.endsWith("-in") || q.form === "analogue-out");
      const others = (gives || q.form === "dry-in" || q.form === "powered-out") && isFieldPlant(project, item);
      const mains = others && isMains(gives ? pointVoltage(project, item!, q)?.text : lowVoltageOf(q));
      for (const t of q.pins)
        for (const l of terms.get(t) ?? []) {
          if (!gives) io.add(l);
          if (takes) for (const { seg } of lengths[l]!.legs) input.add(seg.conductor);
          if (others) outside.add(l);
          if (mains) low.add(l);
        }
    }
    void page;
  }
  // Out from the supplies, the nearest first: by how many parts that open are between, a terminal being none.
  const up: Feeds["up"] = lengths.map(() => undefined);
  const order: number[] = [];
  let level = lengths.flatMap((_, i) => (line[i] === undefined ? [] : [i]));
  for (const i of level) up[i] = null;
  while (level.length) {
    const next: [number, Up][] = [];
    for (let k = 0; k < level.length; k++) {
      const i = level[k]!;
      order.push(i);
      for (const j of lengths[i]!.joints) {
        for (const m of joints[j]!.lengths) if (up[m] === undefined) (up[m] = { from: i }, level.push(m));
        for (const a of joints[j]!.across) for (const m of joints[a.to]!.lengths) if (up[m] === undefined) next.push([m, { from: i, via: a.el, pole: a.pole }]);
      }
    }
    level = [];
    for (const [m, u] of next) if (up[m] === undefined) (up[m] = u, level.push(m));
  }
  // Which row each is on. Fed: a signal from the controller's input it's wired to, or past one.
  const kind: Feeds["kind"] = lengths.map(() => undefined);
  for (const i of order) {
    const u = up[i];
    if (!u) continue;
    const [me, feed] = [lengths[i]!.conductor, lengths[u.from]!.conductor];
    kind[i] = me !== feed && input.has(me) ? "signals" : kind[u.from];
  }
  // Fed by nothing: by what it reaches, all of it together.
  const seen = new Set<number>();
  lengths.forEach((_, s) => {
    if (up[s] !== undefined || seen.has(s)) return;
    const its = [s];
    seen.add(s);
    for (const i of its)
      for (const j of lengths[i]!.joints)
        for (const m of [...joints[j]!.lengths, ...joints[j]!.across.flatMap((a) => joints[a.to]!.lengths)]) if (up[m] === undefined && !seen.has(m)) (seen.add(m), its.push(m));
    const k: WireRow | undefined = its.some((i) => input.has(lengths[i]!.conductor)) ? "signals" : its.some((i) => outside.has(i)) ? (its.some((i) => low.has(i)) ? "external-lv" : "external-elv") : its.some((i) => io.has(i)) ? "signals" : undefined;
    if (k) for (const i of its) kind[i] = k;
  });
  return { lengths, at, joints, up, order, line, kind, on, els };
}

/** The built-in row each panel leg is on, by its id, where it's on one. */
export const wireRowsOf = (project: Project): Map<string, WireRow> => rowsIn(feedsOf(project));
function rowsIn({ lengths, kind }: Feeds): Map<string, WireRow> {
  const out = new Map<string, WireRow>();
  lengths.forEach((l, i) => { if (kind[i] && !l.field) for (const { seg } of l.legs) out.set(seg.id, kind[i]!); });
  return out;
}

/** A line's size, or the one's it's switched from where it's given none, and whose it is. */
export function lineSize(project: Pick<Project, "distributions">, d: Distribution | undefined): { size: string; line?: string } {
  for (let x = d, n = 0; x && n < 20; x = x.from ? project.distributions.find((y) => y.id === x!.from) : undefined, n++) if (x.size) return { size: x.size, line: x.id };
  return { size: "", ...(d ? { line: d.id } : {}) };
}

/** Every panel leg's size and where it's from, by the leg's id. */
export const wireSizes = (project: Project): Map<string, WireSized> => projectMemo(project, project, "wireSizes", () => workedSizes(project));
function workedSizes(project: Project): Map<string, WireSized> {
  const f = feedsOf(project);
  const { lengths, joints, up, order, line, kind } = f;
  const lines = new Map<string, Distribution>(project.distributions.map((d) => [d.id, d]));
  const row = (k: WireRow) => project.wireRows?.[k]?.size ?? "";
  const legOf = (i: number) => lengths[i]!.legs[0]!.seg.id;
  const out: (WireSized | undefined)[] = lengths.map(() => undefined);
  const bare = ({ size, line: l, hand, kind: k }: WireSized): WireSized => ({ size, ...(l ? { line: l } : {}), ...(hand ? { hand } : {}), ...(k ? { kind: k } : {}) });
  const put = (i: number, had: WireSized) => void (out[i] = lengths[i]!.own ? { size: lengths[i]!.own, own: true, hand: legOf(i), instead: had.size } : had);
  const mates = new Set<number>();
  // What's set by hand straight past a breaker, by its main poles: its other poles take it, the biggest of several.
  const poles = new Map<string, number>();
  if (lengths.some((l) => l.own)) for (const i of order) { const u = up[i]; if (u?.pole && u.via && lengths[i]!.own) { const was = poles.get(u.via); if (was === undefined || big(lengths[was]!.own, lengths[i]!.own) !== lengths[was]!.own) poles.set(u.via, i); } }
  for (const i of order) {
    const u = up[i];
    if (!u) {
      put(i, lineSize(project, lines.get(line[i]!)));
      continue;
    }
    const feed = out[u.from]!;
    const k = kind[i];
    const mate = u.pole && u.via ? poles.get(u.via) : undefined;
    if (k && k !== kind[u.from] && row(k)) put(i, { size: row(k), kind: k });
    else if (mate !== undefined && mate !== i) (put(i, { size: lengths[mate]!.own, hand: legOf(mate) }), mates.add(i));
    else put(i, bare(feed));
  }
  // Fed by nothing: its row's. What's on neither is set by hand, and carries on to the rest of it both ways.
  const loose: number[] = [];
  lengths.forEach((l, i) => {
    if (out[i]) return;
    const k = kind[i];
    put(i, k && row(k) ? { size: row(k), kind: k } : { size: "", ...(k ? { kind: k } : {}) });
    if (!k && l.own) loose.push(i);
  });
  for (const i of loose)
    for (const j of lengths[i]!.joints)
      for (const m of [...joints[j]!.lengths, ...joints[j]!.across.flatMap((a) => joints[a.to]!.lengths)])
        if (!out[m]!.size && !kind[m] && up[m] === undefined) (out[m] = { size: out[i]!.size, hand: out[i]!.hand! }, loose.push(m));
  if (out.some((x) => x!.hand)) returns(project, f, out as WireSized[], mates);
  const by = new Map<string, WireSized>();
  lengths.forEach((l, i) => { if (!l.field) for (const { seg } of l.legs) by.set(seg.id, out[i]!); });
  return by;
}

/**
 * The neutral follows the live: back along the return of what a size set by hand feeds, up to its rail. Of several that
 * share it, the biggest; where any of them is still at its line's size, or it isn't known what one is, it keeps what it has.
 * One set by hand on the way keeps its own; above a part with the live through it as well, it follows the live above it.
 */
function returns(project: Project, { lengths, up, order, line, on, els }: Feeds, out: WireSized[], mates: ReadonlySet<number>): void {
  const lines = new Map<string, Distribution>(project.distributions.map((d) => [d.id, d]));
  /** Each length's line, at the head of what feeds it; on a return, where that's one. */
  const head: (string | undefined)[] = lengths.map(() => undefined);
  for (const i of order) head[i] = up[i] ? head[up[i]!.from] : line[i];
  const back = (i: number): boolean => { const d = head[i] === undefined ? undefined : lines.get(head[i]!); return !!d && !roleFeeds(d.role); };
  /** What a return takes from the live at a load: the biggest of them, where that's one set by hand. */
  const taken = (live: number[]): WireSized | undefined => {
    const sizes = live.map((i) => out[i]!).filter((x) => x.size);
    const most = sizes.reduce<WireSized | undefined>((a, x) => (!a || (parseFloat(x.size) || 0) > (parseFloat(a.size) || 0) || (!a.hand && x.hand && x.size === a.size) ? x : a), undefined);
    return most?.hand ? most : undefined;
  };
  /** The live's lengths on the supply's side of a part, for a return through it. */
  const above = new Map<string, number[]>();
  const over = (part: string): number[] => {
    let its = above.get(part);
    if (!its) above.set(part, (its = [...new Set([...(on.get(part)?.values() ?? [])].flat().flatMap((i) => (up[i]?.via === part ? [up[i]!.from] : [])))].filter((i) => !back(i))));
    return its;
  };
  const got = new Map<number, (WireSized | undefined)[]>();
  const follow = (from: number, size: WireSized | undefined) => {
    for (let n: number | undefined = from, s = size; n !== undefined; ) {
      got.set(n, [...(got.get(n) ?? []), s]);
      // Past one set by hand on the way, it's as it was, as far as a part the live goes through too.
      if (out[n]!.own) s = undefined;
      const u: Up | null | undefined = up[n];
      if (u?.via) { const live = over(u.via); if (live.length) s = taken(live); }
      n = u?.from;
    }
  };
  const views = new Map<string, string[]>();
  for (const e of els.values()) if (e.symbol === "plant-view") views.set(e.params.plant as string, [...(views.get(e.params.plant as string) ?? []), e.id]);
  const told = new Set<string>();
  for (const l of circuitOf(project).loads) {
    if (l.kind === "dry") continue;
    const plant = parsePointRef(l.el)?.plant;
    const parts = plant ? (views.get(plant) ?? []) : [l.el];
    const landing = (node: string): { at: number; el: string }[] => {
      const n = node.replace(/~\d+$/, "");
      const pin = /^pin:[^:]+:(.+)$/.exec(n)?.[1];
      return parts.flatMap((el) => [...(on.get(el) ?? [])].flatMap(([t, ls]) => ls.filter((i) => (pin !== undefined ? t === pin : lengths[i]!.legs.some(({ seg }) => seg.conductor === n))).map((at) => ({ at, el }))));
    };
    const ends = [...new Set([l.a, l.b, ...(l.more ?? []), ...(l.lines ?? [])])].flatMap(landing);
    const size = taken(ends.filter((x) => !back(x.at)).map((x) => x.at));
    for (const { at, el } of ends) {
      told.add(`${at} ${el}`);
      if (back(at)) follow(at, size);
    }
  }
  // Whatever else is on a return, a module's common or a sensor's 0 V: it keeps what it has.
  for (const [el, terms] of on) {
    const e = els.get(el)!;
    for (const [t, ls] of terms) {
      if (!ls.some((i) => back(i) && !told.has(`${i} ${el}`))) continue;
      if (poleMates(e, t, project).length || requireSymbol(e.symbol).bridged?.(e, project).some((g) => g.length > 1 && g.includes(t))) continue;
      for (const i of ls) if (back(i) && !told.has(`${i} ${el}`)) follow(i, undefined);
    }
  }
  for (const [n, sizes] of got) {
    if (mates.has(n) || sizes.some((s) => !s)) continue;
    const most = sizes.reduce((a, x) => (big(a!.size, x!.size) === a!.size ? a : x))!;
    out[n] = out[n]!.own ? { ...out[n]!, instead: most.size } : { size: most.size, hand: most.hand! };
  }
}

/**
 * Where a size it wasn't set to is from, as it's said beside it (v0.9 E921): *from 13-31*, the wire it was set on; *L1's*,
 * its supply's line; *Signals*. None where nothing gives it one.
 */
export function sizeFrom(project: Project, w: WireSized): string {
  if (w.hand) {
    const c = project.pages.flatMap((pg) => pg.segments).find((s) => s.id === w.hand)?.conductor;
    return `from ${project.conductors.find((x) => x.id === c)?.number || "the wire it was set on"}`;
  }
  if (!w.size) return "";
  if (w.kind) return WIRE_ROWS[w.kind];
  const d = w.line ? project.distributions.find((x) => x.id === w.line) : undefined;
  return d ? `${d.name || "its supply"}'s` : "";
}
/** A line with nowhere to step down (v0.9 E928): its sizes, the biggest first, and where its biggest comes in. */
export interface NoStepDown {
  line: Distribution;
  sizes: string[];
  /** The breakers a smaller size comes back from that it doesn't go through: one pole more on each would take it down with the live. */
  breakers: { page: Page; el: Element; poles: number }[];
  page: Page;
  at: string;
}
/**
 * The lines with places of more than one size on them and nowhere to go from one to the next (v0.9 E928, ruled 1 Jan 2027,
 * 10:24): no terminal with a size each side, no group of its terminals jumpered together, and no distribution block. Each is
 * the designer's to draw, as it's fitted in the panel; Ferrule adds none. A pan assembly's lines are on its busbars, which
 * are made for it.
 */
export function noStepDowns(project: Project): NoStepDown[] {
  const f = feedsOf(project);
  const { lengths, joints, up, line, els } = f;
  const by = wireSizes(project);
  const sized = (i: number): WireSized | undefined => (lengths[i]!.field ? undefined : by.get(lengths[i]!.legs[0]!.seg.id));
  const places = new Map<string, number[]>();
  line.forEach((d, i) => { if (d !== undefined && sized(i)?.size) places.set(d, [...(places.get(d) ?? []), i]); });
  const most = (a: string, b: string) => parseFloat(b) - parseFloat(a);
  /** Each joint's sizes: of a terminal, or of a block or rail on no supply, more than one is a step down. */
  const steps = (j: Joint) => new Set(j.lengths.flatMap((i) => sized(i)?.size || [])).size > 1;
  let bridged: string[][] | undefined;
  const out: NoStepDown[] = [];
  for (const d of project.distributions) {
    const its = places.get(d.id) ?? [];
    const sizes = [...new Set(its.map((i) => sized(i)!.size))].sort(most);
    if (sizes.length < 2) continue;
    // Out from its places through terminals, as far as the first part that opens: what's drawn on it.
    const seen = new Set(its);
    const terms = new Set<string>();
    let can = pansOf(project).some(({ it }) => panLines(project, it).has(d.id)) || project.pages.some((pg) => pg.elements.some((e) => e.symbol === "busbar" && e.params.dist === d.id));
    for (const i of seen)
      for (const n of lengths[i]!.joints) {
        const j = joints[n]!;
        const el = els.get(j.el);
        if (el?.symbol === "terminal") terms.add(el.id);
        if ((el?.symbol === "terminal" || isBar(el)) && steps(j)) can = true;
        for (const m of j.lengths) if (line[m] === undefined) seen.add(m);
      }
    if (can) continue;
    bridged ??= project.pages.flatMap((pg) => (pg.gaItems ?? []).flatMap((r) => (r.strips ?? []).flatMap((rs) => (rs.jumpers ?? []).map((k) => jumperSpan(rs, k).bridged.flatMap((b) => b.levels[k.level]?.on ?? [])))));
    if (bridged.some((ids) => ids.filter((id) => terms.has(id)).length > 1)) continue;
    const breakers = new Map<string, NoStepDown["breakers"][number]>();
    if (!roleFeeds(d.role))
      for (const i of its) {
        const u = up[f.at.get(sized(i)!.hand ?? "") ?? -1];
        const el = u?.pole && u.via ? els.get(u.via) : undefined;
        const poles = el?.symbol === "isolator" ? mainPoles(el).length : 0;
        if (poles !== 1 && poles !== 3) continue;
        breakers.set(el!.id, { page: project.pages.find((pg) => pg.elements.includes(el!))!, el: el!, poles });
      }
    // Where it comes in: its first place of the biggest size, by sheet.
    const first = its.filter((i) => sized(i)!.size === sizes[0]).flatMap((i) => lengths[i]!.legs).sort((a, b) => project.pages.indexOf(a.page) - project.pages.indexOf(b.page))[0]!;
    const bar = [first.seg.from[0], first.seg.to[0]].find((id) => first.page.elements.some((e) => e.id === id && isBar(e) && e.params.dist === d.id));
    out.push({ line: d, sizes, breakers: [...breakers.values()], page: first.page, at: bar ?? first.seg.id });
  }
  return out;
}
/** One panel leg's size (v0.9 E921); an earth wire's and a field core's are their own (`legWire`). */
export const sizeOfLeg = (project: Project, seg: Pick<Segment, "id">): WireSized => wireSizes(project).get(seg.id) ?? { size: "" };
/** The legs of the length a leg is of, itself among them. */
export function lengthOf(project: Project, segId: string): Length | undefined {
  const f = feedsOf(project);
  const i = f.at.get(segId);
  return i === undefined ? undefined : f.lengths[i];
}
/**
 * After a change: each length's legs have one size set by hand (v0.9 E928), one teed in, or joined to another, taking the
 * length's. And each leg's built-in row, where either has a colour: both from one reading of the drawing.
 */
export function shareOwnSizes(project: Project): Map<string, WireRow> | undefined {
  const own = project.pages.some((pg) => pg.segments.some((s) => s.ownSize));
  const coloured = Object.values(project.wireRows ?? {}).some((r) => r.colour);
  if (!own && !coloured) return undefined;
  const f = coloured ? feedsOf(project) : undefined;
  if (own) for (const l of (f ?? lengthsOf(project)).lengths) if (l.own && !l.field) for (const { seg } of l.legs) if (seg.ownSize !== l.own) seg.ownSize = l.own;
  return f && rowsIn(f);
}
