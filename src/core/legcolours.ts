/**
 * Wire colours by leg (v0.6 E4). A leg is one drawn wire between two ends (a
 * terminal, a tee or a link end), and each holds its own colour; the number
 * still belongs to the whole wire.
 *
 * A leg with no colour takes the colour of what it's connected to: another
 * leg, or a block or rail that has one. It happens when the leg is drawn, and
 * when something it's connected to is given a colour; legs that take one pass
 * it on in turn. A leg with a colour is never changed by it, and one with no
 * colour connected to two different colours is left as it is.
 *
 * A leg's colour is *Auto* or set by hand (v0.8 E92, `colourSet`). An *Auto*
 * colour follows what gave it: when a block, rail, conductor or leg changes
 * colour, or a leg goes, the *Auto* legs that had its old colour through *Auto*
 * legs are cleared and filled again (`refollow`). A colour set by hand is never
 * changed by anything automatic. The colour stays written on the leg, so
 * every reader of it is unchanged.
 *
 * Connected: joined directly (at a tee, through a terminal, across a linked
 * pair of link ends, on an earth block), or across the poles DR-27 lists (a
 * contact, push button, selector, isolator or fuse, and the pins of a point
 * that switches). A load ends it. A block or rail gives its colour to the
 * legs on it but doesn't join them to each other, and so does an Incoming
 * supply's arrow, its conductor's colour (v0.8 E29).
 *
 * **A leg on a block, a rail or an arrow is that supply's** (E803, his question of 30 Dec 2026, 20:30): it takes its
 * colour, whatever's carried to its other end through a contact or a field wire. So a signal goes out in its own colour,
 * and what comes back from the contact straight onto 0 V is 0 V's.
 *
 * A field wire (set as field by hand, or with an end outside the panel
 * boundary) takes no colour by itself, its *Auto* is none (v0.8 E16, E92), but the panel's colour is
 * carried through it (v0.8 E43): it joins its two ends, as a tee does, and is
 * never a leg that's filled or that gives a colour, so a panel wire out to a
 * field contact and the one back from it are one colour. The leg on an
 * Incoming supply's arrow is a field leg like any other; the arrow still
 * gives its conductor's colour, carried through it to the panel beyond.
 */
import type { Project, Segment, WireRow } from "./model";
import { isBar, poleMates, requireSymbol } from "./symbols";
import { barColour, colourCode, supplyArrowColour } from "./wirecolours";
import { isEarthWire, isFieldWire } from "./wires";
import { wireRowsOf } from "./wiresizes";

/** An earth wire's *Auto* colour (v0.9 E609): green-yellow, by itself, a functional earth's too (no pink, 08:42). */
export const EARTH_AUTO = "GnYe";

/** A block's or rail's id, or an Incoming supply's arrow as `<id>#<terminal>` (v0.8 E29): what gives a colour. */
export const arrowBar = (id: string, terminal: string) => `${id}#${terminal}`;

const key = (el: string, t: string) => `${el}\u0000${t}`;

interface ColourGraph {
  legs: Map<string, Segment>;
  /** Each leg's two ends, as end groups. */
  ends: Map<string, [string, string]>;
  /** The legs at each end group. */
  legsAt: Map<string, string[]>;
  /** The colour a block or rail gives at an end group. */
  given: Map<string, string>;
  /** The block or rail an end group is on. */
  barAt: Map<string, string>;
  /** A field leg's two ends (v0.8 E43): it joins them, and isn't a leg itself. */
  fieldEnds: Map<string, [string, string]>;
  /**
   * The earth wires (v0.9 E609), panel legs with an earth at either of their own ends: each one's *Auto* is green-yellow
   * by itself, and none passes its colour on, so the rest of its conductor keeps its own (a bonded 0 V stays white).
   */
  earth: Set<string>;
  /**
   * The legs on one of *Supplies*' built-in rows that has a colour (v0.9 E921, E952), a signal's or an external voltage's: each
   * one's *Auto* is that, by itself, in place of a common's carried through a contact, and none passes its colour on. Given
   * where it's known: an edit's own fills leave it to `followRows`, run once it's all done.
   */
  row: ReadonlyMap<string, string>;
}

/** What each leg on a built-in row takes, where that row has a colour. `on`, each leg's row, where it's been read. */
function rowColours(project: Project, on?: Map<string, WireRow>): Map<string, string> {
  const rows = project.wireRows;
  if (!rows || !Object.values(rows).some((r) => r.colour)) return new Map();
  return new Map([...(on ?? wireRowsOf(project))].flatMap(([leg, k]) => (rows[k]?.colour ? [[leg, colourCode(rows[k]!.colour!)] as const] : [])));
}

/** The project's legs and what joins them. */
function colourGraph(project: Project, row: ReadonlyMap<string, string> = new Map()): ColourGraph {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!;
    let c = x;
    while (c !== r) {
      const n = parent.get(c)!;
      parent.set(c, r);
      c = n;
    }
    return r;
  };
  const add = (x: string) => {
    if (!parent.has(x)) parent.set(x, x);
  };
  const union = (a: string, b: string) => {
    add(a);
    add(b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  const given = new Map<string, string>();
  const barOf = new Map<string, string>();
  const legs = new Map<string, Segment>();
  const earth = new Set<string>();
  const field: Segment[] = [];
  for (const page of project.pages) {
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    const wired = new Map<string, Set<string>>();
    for (const s of page.segments) {
      // A field wire joins its ends and is no leg of its own (v0.8 E43, E47).
      if (isFieldWire(page, s)) {
        union(key(s.from[0], s.from[1]), key(s.to[0], s.to[1]));
        field.push(s);
      } else {
        legs.set(s.id, s);
        if (isEarthWire(project, page, s)) earth.add(s.id);
      }
      for (const [el, t] of [s.from, s.to]) {
        add(key(el, t));
        if (!wired.has(el)) wired.set(el, new Set());
        wired.get(el)!.add(t);
      }
    }
    for (const [id, names] of wired) {
      const el = byId.get(id);
      if (!el) continue;
      if (el.symbol === "supply") {
        // An Incoming supply's arrow gives its conductor's colour (v0.8 E29), as a rail does; it joins nothing.
        for (const t of names) {
          barOf.set(key(id, t), arrowBar(id, t));
          const c = supplyArrowColour(project, el, t);
          if (c) given.set(key(id, t), c);
        }
        continue;
      }
      if (isBar(el)) {
        // A block or rail gives its colour; it doesn't join its wires to each other.
        const c = barColour(project, el);
        for (const t of names) {
          barOf.set(key(id, t), id);
          if (c) given.set(key(id, t), c);
        }
        continue;
      }
      for (const g of requireSymbol(el.symbol).bridged?.(el, project) ?? []) {
        const present = g.filter((n) => names.has(n));
        for (let i = 1; i < present.length; i++) union(key(id, present[0]!), key(id, present[i]!));
      }
      for (const t of names) for (const m of poleMates(el, t, project)) if (names.has(m)) union(key(id, t), key(id, m));
    }
  }
  // Linked link ends carry the wire on, from sheet to sheet.
  for (const page of project.pages)
    for (const el of page.elements)
      if (el.symbol === "link") for (const other of el.links) if (parent.has(key(el.id, "1")) && parent.has(key(other, "1"))) union(key(el.id, "1"), key(other, "1"));
  const ends = new Map<string, [string, string]>();
  const legsAt = new Map<string, string[]>();
  const givenAt = new Map<string, string>();
  const barAt = new Map<string, string>();
  for (const s of legs.values()) {
    const e: [string, string] = [find(key(s.from[0], s.from[1])), find(key(s.to[0], s.to[1]))];
    ends.set(s.id, e);
    for (const g of new Set(e)) legsAt.set(g, [...(legsAt.get(g) ?? []), s.id]);
  }
  for (const [k, c] of given) givenAt.set(find(k), c);
  for (const [k, b] of barOf) barAt.set(find(k), b);
  const fieldEnds = new Map<string, [string, string]>(field.map((s) => [s.id, [find(key(s.from[0], s.from[1])), find(key(s.to[0], s.to[1]))]]));
  return { legs, ends, legsAt, given: givenAt, barAt, fieldEnds, earth, row };
}

/** Where a fill or a search starts: legs, and blocks or rails. */
interface ColourSeed {
  legs?: string[];
  bars?: string[];
}

function seedGroups(g: ColourGraph, seed: ColourSeed): string[] {
  const out: string[] = [];
  // A field leg just drawn starts a fill from its ends (v0.8 E43): it fills nothing itself.
  for (const id of seed.legs ?? []) out.push(...(g.ends.get(id) ?? g.fieldEnds.get(id) ?? []));
  const bars = new Set(seed.bars ?? []);
  if (bars.size) for (const [grp, b] of g.barAt) if (bars.has(b)) out.push(grp);
  return out;
}

/**
 * Fill from what was just drawn or just given a colour (E4 rules 2 to 6):
 * every leg with no colour reachable from it through legs with none takes the
 * one colour it's connected to, a wave at a time, so a leg two colours reach
 * stays as it is. Returns the legs coloured.
 */
export function fillColours(project: Project, seed: ColourSeed, opts: { barsFirst?: boolean; row?: ReadonlyMap<string, string> } = {}): string[] {
  const g = colourGraph(project, opts.row);
  // Refilled (v0.8 E92): blocks, rails and arrows fill first, legs set by hand then fill what's left,
  // so a leg set by hand (an earth tee) doesn't take over the legs a supply colours.
  const got = opts.barsFirst ? fillPlan(g, seed, new Set(), { hand: false }) : new Map<Segment, string>();
  for (const [s, c] of fillPlan(g, seed, new Set(), { done: got })) got.set(s, c);
  for (const [s, c] of got) s.colour = c;
  return [...got.keys()].map((s) => s.id);
}

/**
 * What `fillColours` would give, without changing anything: `blank` names
 * legs to count as having no colour (what *Auto* would give a leg set by
 * hand, v0.8 E92).
 */
function fillPlan(g: ColourGraph, seed: ColourSeed, blank: Set<string>, opts: { hand?: boolean; done?: Map<Segment, string> } = {}): Map<Segment, string> {
  const got = new Map<Segment, string>(opts.done ?? []);
  const own = (s: Segment) => (blank.has(s.id) ? "" : s.colourSet && opts.hand === false ? "" : (s.colour ?? ""));
  const colourOf = (s: Segment) => got.get(s) ?? own(s);
  const region = new Set<string>();
  const queue = seedGroups(g, seed);
  // A leg set by hand is never filled (v0.8 E92), even to none: it gives its colour, or nothing.
  const fills = (s: Segment) => !got.has(s) && !(s.colour && !blank.has(s.id)) && (!s.colourSet || blank.has(s.id));
  for (const id of seed.legs ?? []) {
    const s = g.legs.get(id);
    if (s && fills(s)) region.add(id);
  }
  const seen = new Set<string>();
  while (queue.length) {
    const grp = queue.pop()!;
    if (seen.has(grp)) continue;
    seen.add(grp);
    for (const id of g.legsAt.get(grp) ?? []) {
      // A leg with a colour, or set by hand, gives it; it isn't passed through.
      if (!fills(g.legs.get(id)!)) continue;
      region.add(id);
      for (const e of g.ends.get(id)!) if (!seen.has(e)) queue.push(e);
    }
  }
  for (;;) {
    const take: [Segment, string][] = [];
    for (const id of region) {
      const s = g.legs.get(id)!;
      if (!fills(s)) continue;
      // An earth wire is green-yellow by itself (v0.9 E609), whatever it's connected to.
      if (g.earth.has(id)) {
        take.push([s, EARTH_AUTO]);
        continue;
      }
      // So is one on a built-in row, its row's (v0.9 E921).
      const row = g.row.get(id);
      if (row) {
        take.push([s, row]);
        continue;
      }
      // On a block, a rail or an arrow, its supply's colour, over any carried to its other end (E803).
      const on = new Set([...new Set(g.ends.get(id)!)].flatMap((e) => g.given.get(e) ?? []));
      if (on.size) {
        if (on.size === 1) take.push([s, [...on][0]!]);
        continue;
      }
      const cs = new Set<string>();
      for (const e of new Set(g.ends.get(id)!)) {
        for (const o of g.legsAt.get(e) ?? []) {
          // An earth wire passes no colour on (v0.9 E609): the rest of its conductor keeps its own. Nor does a signal's.
          const oc = o === id || g.earth.has(o) || g.row.has(o) ? "" : colourOf(g.legs.get(o)!);
          if (oc) cs.add(oc);
        }
      }
      if (cs.size === 1) take.push([s, [...cs][0]!]);
    }
    if (!take.length) break;
    for (const [s, c] of take) got.set(s, c);
  }
  return got;
}

/** What *Auto* gives a leg (v0.8 E92): what it'd take if it had no colour, empty for none. A field leg's is none. */
export function autoColourOfLeg(project: Project, id: string): string {
  const g = colourGraph(project, rowColours(project));
  if (!g.legs.has(id)) return "";
  return fillPlan(g, { legs: [id] }, new Set([id])).get(g.legs.get(id)!) ?? "";
}

/**
 * *Auto* follows what gave it (v0.8 E92): the *Auto* legs connected to `seed`
 * through *Auto* legs that had `from` lose it, and fill again from what
 * they're connected to now, unless something else still gives them `from`
 * (a block, rail or arrow, or a leg set by hand, not in the seed): then
 * they keep it. Call once the change is made, with the colour the seed had.
 * Returns the legs cleared.
 */
export function refollow(project: Project, seed: ColourSeed, from: string): string[] {
  const g = colourGraph(project);
  const seedLegs = new Set(seed.legs ?? []);
  const seedBars = new Set(seed.bars ?? []);
  const cleared = new Set<string>();
  if (from) {
    // Each run of *Auto* legs that had `from`, reached from the seed, on its own.
    const done = new Set<string>();
    for (const start of seedGroups(g, seed)) {
      const run = new Set<string>();
      let fed = false;
      const queue = [start];
      const seen = new Set<string>();
      while (queue.length) {
        const grp = queue.pop()!;
        if (seen.has(grp)) continue;
        seen.add(grp);
        // Still given `from` here by a block or rail not in the seed?
        if (g.given.get(grp) === from && !seedBars.has(g.barAt.get(grp) ?? "")) fed = true;
        for (const id of g.legsAt.get(grp) ?? []) {
          if (seedLegs.has(id) || done.has(id)) continue;
          const s = g.legs.get(id)!;
          if (s.colour !== from) continue;
          if (s.colourSet) {
            fed = true;
            continue;
          }
          run.add(id);
          for (const e of g.ends.get(id)!) if (!seen.has(e)) queue.push(e);
        }
      }
      for (const id of run) done.add(id);
      if (!fed) for (const id of run) cleared.add(id);
    }
  }
  for (const id of seedLegs) {
    const s = g.legs.get(id);
    if (s && !s.colourSet && s.colour === from) cleared.add(id);
  }
  for (const id of cleared) delete g.legs.get(id)!.colour;
  fillColours(project, { legs: [...cleared, ...seedLegs], bars: seed.bars }, { barsFirst: true });
  // A block or rail given its supply after its wires were drawn (E803): an *Auto* leg on it that took another colour from
  // its far end takes the supply's, and what had that colour through it follows.
  if (seedBars.size) {
    const other = new Map<string, string[]>();
    for (const [grp, b] of g.barAt) {
      const c = seedBars.has(b) ? g.given.get(grp) : undefined;
      if (!c) continue;
      for (const id of g.legsAt.get(grp) ?? []) {
        const s = g.legs.get(id)!;
        if (!s.colourSet && s.colour && s.colour !== c && !g.earth.has(id)) other.set(s.colour, [...(other.get(s.colour) ?? []), id]);
      }
    }
    for (const [was, legs] of other) for (const id of refollow(project, { legs }, was)) cleared.add(id);
  }
  return [...cleared];
}

/**
 * *Auto* legs on a built-in row have its colour (v0.9 E921), and one that's on it no more loses it: for after a change,
 * whatever it was to, as which row a wire's on is read from the drawing and Design. `was`, the colour a row had before;
 * `on`, each leg's row, where it's been read.
 */
export function followRows(project: Project, was = "", on?: Map<string, WireRow>): void {
  const rows = [...Object.values(project.wireRows ?? {}).map((r) => r.colour), was].flatMap((c) => (c ? [colourCode(c)] : []));
  if (!rows.length) return;
  const row = rowColours(project, on);
  const off: Segment[] = [];
  for (const pg of project.pages)
    for (const s of pg.segments) {
      if (s.colourSet) continue;
      const c = row.get(s.id);
      if (c) s.colour = c;
      else if (s.colour && rows.includes(s.colour)) off.push(s);
    }
  if (!off.length) return;
  // One with that colour and on no row had it from one, unless what it's joined to gives it: a rail, or a wire set by hand.
  const g = colourGraph(project, row);
  const done = new Set<string>();
  const cleared: string[] = [];
  for (const s of off) {
    if (done.has(s.id) || !g.legs.has(s.id)) continue;
    const run = [s.id];
    let fed = false;
    done.add(s.id);
    for (const id of run)
      for (const e of g.ends.get(id)!) {
        if (g.given.get(e) === s.colour) fed = true;
        for (const o of g.legsAt.get(e) ?? []) {
          const x = g.legs.get(o)!;
          if (x.colour !== s.colour || g.row.has(o) || done.has(o)) continue;
          if (x.colourSet) fed = true;
          else (done.add(o), run.push(o));
        }
      }
    if (!fed) cleared.push(...run);
  }
  for (const id of cleared) delete g.legs.get(id)!.colour;
  if (cleared.length) fillColours(project, { legs: cleared }, { barsFirst: true, row });
}

/**
 * The legs connected to a leg, block or rail that are the given colour (E4's
 * pop-up; `only` those set by hand, or reached through *Auto* legs alone, v0.8 E92): reached through legs of that colour, so a leg set to something
 * else, and what's beyond it, is left alone. The starting legs aren't counted.
 */
export function connectedOfColour(project: Project, seed: ColourSeed, colour: string, opts: { only?: "hand" | "auto" } = {}): string[] {
  if (!colour) return [];
  const g = colourGraph(project);
  const start = new Set(seed.legs ?? []);
  const out = new Set<string>();
  const queue = seedGroups(g, seed);
  const seen = new Set<string>();
  while (queue.length) {
    const grp = queue.pop()!;
    if (seen.has(grp)) continue;
    seen.add(grp);
    for (const id of g.legsAt.get(grp) ?? []) {
      const s = g.legs.get(id)!;
      if (start.has(id) || out.has(id) || s.colour !== colour) continue;
      // Following *Auto* (v0.8 E92): reached through *Auto* legs only.
      if (opts.only === "auto" && s.colourSet) continue;
      out.add(id);
      for (const e of g.ends.get(id)!) if (!seen.has(e)) queue.push(e);
    }
  }
  // DR-28's question asks only about legs set by hand (v0.8 E92): *Auto* legs follow by themselves.
  return [...out].filter((id) => opts.only !== "hand" || g.legs.get(id)!.colourSet);
}

/**
 * Runs of one colour (v0.8 E360): the legs of one colour joined to each other at their ends, through a pole (a
 * contact, a switch, a fuse), a terminal, a tee or a pair of link ends, on any sheet. `given`: a block, rail or
 * Incoming supply's arrow of that colour is on the run, so it says the colour. By leg id; a leg with no colour has none.
 */
export function colourRuns(project: Project): Map<string, { run: string; given: boolean }> {
  const g = colourGraph(project);
  const out = new Map<string, { run: string; given: boolean }>();
  for (const [id, s] of g.legs) {
    if (out.has(id) || !s.colour) continue;
    const colour = colourCode(s.colour);
    const run: string[] = [];
    let given = false;
    const queue = [id];
    const seen = new Set<string>([id]);
    while (queue.length) {
      const leg = queue.pop()!;
      run.push(leg);
      for (const grp of g.ends.get(leg) ?? []) {
        if (g.given.has(grp) && colourCode(g.given.get(grp)!) === colour) given = true;
        for (const next of g.legsAt.get(grp) ?? []) {
          const n = g.legs.get(next)!;
          if (seen.has(next) || !n.colour || colourCode(n.colour) !== colour) continue;
          seen.add(next);
          queue.push(next);
        }
      }
    }
    for (const leg of run) out.set(leg, { run: id, given });
  }
  return out;
}

