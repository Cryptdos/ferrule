/**
 * What works what, read off the drawing's logic (v0.9 E927, asked for 1 Jan 2027, 10:26: "100 percent success rate", as a false
 * line in Check loses faith in all of them).
 *
 * An output is a point's channel where its coming on can bring the point on, however many relays, contacts, timers and rails are
 * between, and wherever in the line each is drawn. One that can only hold it off is an interlock's, unless nothing else on the
 * drawing brings it on: then it's worked the other way about, and is its channel. An input is a contact's where that contact
 * makes any odds to it; one that only watches a rail the contact switches is its own only where it has none nearer. An analogue
 * signal goes through contacts alone, and it's its channel's where there's a way for it to get there.
 *
 * Every relay in a line is opened out into what works that, down to what nothing on the drawing works, and the answer's looked
 * for among the states that leaves: never by which contact's nearest, never by where anything's drawn. What's still to wire is
 * read as it's meant to be, and what that is can be asked for, so nothing's said of it before it's there. Nothing's kept (R32).
 * It's held to its bench (`src/bench/worked/`): every wiring of one output, and panels at random, whole and part done, each
 * answer found twice.
 */
import { mightTake } from "./design";
import { projectMemo, settleProject } from "./elementindex";
import { asks, meantLogicOf, workedLogicOf, type Left, type Logic, type Out, type Term, type WorkedLogic } from "./logic";
import { logicSaid, not, termOf, type LogicFinding } from "./logicask";
import { speakerOf } from "./logicsaid";
import { mayBe, termKey } from "./logicsteady";
import type { IoPoint, PlantItem, Project } from "./model";
import { asUsed, isUniversal, pointsAsUsed } from "./modules";
import { isAnalogueForm, pointRef, sidesOf } from "./points";
import { circuitOf, pinNode, type Circuit } from "./sim";

/** What's worked by a line of its own, and stands in another's. */
const WORKED = new Set<Term["kind"]>(["relay", "timer", "rail"]);
type Positions = (ref: string) => number;

/** A logic with one thing on, or off. */
function given(x: Logic, ref: string, on: boolean): Logic {
  if (x.op === "and" || x.op === "or") return { op: x.op, of: x.of.map((q) => given(q, ref, on)) };
  return x.op === "is" && x.ref === ref ? { op: x.on === on ? "always" : "never" } : x;
}
const has = (x: Logic, ref: string): boolean => (x.op === "and" || x.op === "or" ? x.of.some((q) => has(q, ref)) : x.op === "is" && x.ref === ref);
/**
 * All that has to be so for one thing's going on (`on`), or off, to be what brings a logic on: everything it's in series with
 * made, everything it's in parallel with open, and it alone turned. None where its going that way never could.
 */
function turned(x: Logic, ref: string, on: boolean, pos: Positions): Logic[] | undefined {
  if (x.op === "is") return x.on === on ? [] : undefined;
  if (x.op !== "and" && x.op !== "or") return undefined;
  const [its, rest] = [x.of.filter((q) => has(q, ref)), x.of.filter((q) => !has(q, ref))];
  const beside = x.op === "and" ? rest : rest.map((q) => not(q, pos));
  // In more than one of its ways: the lot of them on with it turned, and not without.
  const these: Logic = its.length === 1 ? its[0]! : { op: x.op, of: its };
  const turn = its.length === 1 ? turned(these, ref, on, pos) : [given(these, ref, on), not(given(these, ref, !on), pos)];
  return turn && [...beside, ...turn];
}

/** A drawing's logic opened out: each thing that's worked by another in place of what works it, but one that comes round to itself. */
class Opened {
  private readonly lines = new Map<string, Logic | undefined>();
  private readonly starts = new Map<string, boolean>();
  private readonly starting = new Set<string>();
  /** `keep`: what's being asked about, left as itself whatever it follows, or whatever works it. */
  constructor(
    private readonly logic: WorkedLogic,
    private readonly pos: Positions,
    private readonly follows: ReadonlyMap<string, Logic>,
    private readonly keep: ReadonlySet<string> = new Set(),
  ) {}
  /** What works a thing, as it's wired or as it follows: a plant's output what that's said to, and its input, where that's what's followed, what's wired to it. */
  private own(t: { kind: Term["kind"]; ref: string }): Logic | undefined {
    if (this.keep.has(t.ref)) return undefined;
    return WORKED.has(t.kind) ? this.logic.own(t.ref) : t.kind === "point" ? (this.follows.get(t.ref) ?? this.logic.own(t.ref)) : undefined;
  }
  private go(q: Logic, had: readonly string[]): Logic {
    if (q.op === "and" || q.op === "or") return { op: q.op, of: q.of.map((y) => this.go(y, had)) };
    if (q.op !== "is") return q;
    const own = this.own(q);
    if (!own) return q;
    // One that nothing starts, its only way in through itself, never comes on: a fan wanting its own airflow to run.
    if (had.includes(q.ref)) return this.starting.has(q.ref) || this.startable(q) ? q : { op: q.on ? "never" : "always" };
    const y = this.go(own, [...had, q.ref]);
    return q.on ? y : not(y, this.pos);
  }
  /** Whether anything but itself can bring it on. */
  private startable(t: Term): boolean {
    const had = this.starts.get(t.ref);
    if (had !== undefined) return had;
    this.starting.add(t.ref);
    const can = mayBe([given(this.go(this.own(t)!, [t.ref]), t.ref, false)], { lines: new Map(), positions: this.pos });
    this.starting.delete(t.ref);
    this.starts.set(t.ref, can);
    return can;
  }
  /** A thing's line, down to what nothing on the drawing works: its own where it isn't given. */
  of(ref: string, line: Logic | undefined = this.logic.own(ref)): Logic | undefined {
    if (!this.lines.has(ref)) this.lines.set(ref, line && this.go(line, [ref]));
    return this.lines.get(ref);
  }
  /**
   * What's in it that comes round to itself (a latch, two relays that lock each other out) is as it was a moment before, in or
   * out, by its own line with everything as it was then: so it's only ever somewhere the wiring could have left it.
   */
  private before(x: Logic): { lines: Map<string, Logic>; positions: Positions } {
    const lines = new Map<string, Logic>();
    const then = (q: Logic): Logic => {
      if (q.op === "and" || q.op === "or") return { op: q.op, of: q.of.map(then) };
      if (q.op !== "is") return q;
      const own = this.own(q);
      if (!own) return { ...q, ref: `${q.ref}~` };
      // Each by its own line as it's wired, so they're only ever in and out together as they could be.
      const k = termKey(q);
      if (!lines.has(k)) {
        lines.set(k, { op: "never" });
        if (this.startable(q)) lines.set(k, then(own));
      }
      return q;
    };
    for (const t of asks(x)) if (this.own(t)) then(t);
    return { lines, positions: (r) => this.pos(r.replace(/~$/, "")) };
  }
  /**
   * Two that lock each other out, both out and both asked for at once: each one's line is made but for the other. Which comes in
   * is down to which is the quicker, so nothing's made of it; and neither stays out, as each has it by its own line.
   */
  private races(x: Logic): Logic[] {
    const round = [...new Map(asks(x).filter((t) => this.own(t)).map((t) => [t.ref, t])).values()];
    return round.flatMap((a, i) => round.slice(i + 1).flatMap((b): Logic[] => {
      const [la, lb] = [[a, b], [b, a]].map(([p, q]) => this.go(this.own(p!)!, [p!.ref, q!.ref]));
      if (!has(la!, b.ref) || !has(lb!, a.ref)) return [];
      const made = (l: Logic, ref: string): Logic[] => [given(l, ref, false), not(given(l, ref, true), this.pos)];
      return [{ op: "and", of: [{ ...a, on: false }, { ...b, on: false }, ...made(la!, b.ref), ...made(lb!, a.ref)] }];
    }));
  }
  /** What has to be so for one thing's turning to be what brings another on, or off: no race among it, with it or without. */
  private turning(x: Logic, src: string, on: boolean, races: readonly Logic[], pos: Positions): Logic[] | undefined {
    const want = turned(x, src, on, pos);
    return want && [...want, ...races.flatMap((r) => [true, false].map((so) => not(given(r, src, so), pos)))];
  }
  /** What each of some things' coming on can do to another, everything else as it may be: bring it on, or only take it off, or nothing. */
  odds(x: Logic, srcs: readonly string[]): ("on" | "off" | undefined)[] {
    const races = this.races(x);
    const by = this.before({ op: "and", of: [x, ...races] });
    const can = (src: string, on: boolean) => { const want = this.turning(x, src, on, races, by.positions); return !!want && mayBe(want, by); };
    return srcs.map((src) => (can(src, true) ? "on" : can(src, false) ? "off" : undefined));
  }
  /** Whether one brings it on by itself, with others that do off. */
  alone(x: Logic, src: string, others: readonly string[]): boolean {
    const races = this.races(x);
    const by = this.before({ op: "and", of: [x, ...races] });
    const want = this.turning(x, src, true, races, by.positions);
    return !!want && mayBe([...want, ...others.map((ref): Logic => ({ op: "is", kind: "point", ref, on: false, by: [] }))], by);
  }
  /** Whether it can ever be so. */
  can(x: Logic): boolean {
    return x.op !== "never" && mayBe([x], this.before(x));
  }
  /** Any piece of it, and whether it can ever be so. */
  way(x: Logic): boolean {
    return this.can(this.go(x, []));
  }
  /** The relays between a line and one of the things that works it, the nearest first, by the fewest. */
  between(line: Logic, src: string): string[] {
    let at: { line: Logic; via: string[] }[] = [{ line, via: [] }];
    for (const seen = new Set<string>(); at.length; ) {
      const next: typeof at = [];
      for (const n of at)
        for (const t of asks(n.line)) {
          if (t.ref === src) return n.via;
          const own = seen.has(t.ref) ? undefined : this.own(t);
          seen.add(t.ref);
          if (own) next.push({ line: own, via: t.kind === "relay" || t.kind === "timer" ? [...n.via, t.ref] : n.via });
        }
      at = next;
    }
    return [];
  }
}

/** A channel that works a point, or is worked by it, and how. */
export interface Worked {
  module: string;
  channel: string;
  /** The relays between, the nearest the point first. */
  via: string[];
  /** Its own contact's in the line, with no relay between and no other plant's contact that follows it. */
  straight: boolean;
  /** It can bring the point on; else it only takes it off, or holds it off. */
  on: boolean;
  /** Only by a rail it switches, which that input watches. */
  rail?: true;
}

/** What's worked by an output, and what works an input. */
const takes = (q: IoPoint) => q.form === "dry-in" || q.form === "powered-in";
const gives = (q: IoPoint) => q.form === "contact" || q.form === "powered-out";

interface Channel {
  module: PlantItem;
  /** As it's used: a universal one is what the point on it makes it (E746). */
  ch: IoPoint;
  /** A universal one, which to a point that's asking is what that one would make it. */
  any: boolean;
  ref: string;
  /** Its place among them all, which two that are as near go by. */
  n: number;
}
/** One reading of the wiring, opened out, and each thing in it by what asks about it. */
interface Reading {
  logic: WorkedLogic;
  opened: Opened;
  askedBy?: Map<string, string[]>;
  lists: Map<string, Worked[]>;
  /** By a contact: how far each channel is from it, and what it does to each that's been asked about. */
  near: Map<string, { of: Channel; rail: boolean }[]>;
  does: Map<string, { its: Opened; to: Map<Channel, Worked | undefined> }>;
}

/**
 * What can never come on, and why: each only through itself, or through the others (`round`); the contacts on its way never all
 * made at once, and the fewest that aren't (`wants`); nothing feeding them, or nowhere for them to go back to, by the one wire.
 */
export interface Dead {
  refs: string[];
  why: "round" | "apart" | "feed" | "return";
  wants?: Term[];
}

/** What works what on a drawing, worked out once for all its points. */
export class Works {
  private readonly c: Circuit;
  private readonly pos: Positions;
  private readonly follows = new Map<string, Logic>();
  private readonly channels = new Map<string, Channel>();
  private readonly relays: ReadonlySet<string>;
  private readonly stands: Reading;
  private meant?: Reading;
  private spare?: boolean;
  constructor(readonly project: Project) {
    this.c = circuitOf(project);
    this.relays = new Set(this.c.loads.flatMap((l) => (l.kind === "coil" || l.kind === "timer" ? [l.el] : [])));
    const n = new Map(this.c.inputs.map((i) => [i.el, i.positions?.length ?? 2]));
    this.pos = (ref) => n.get(ref) ?? 2;
    // What a plant's output is said to follow (a damper's end switch, its drive): on by that, as Simulate has it.
    for (const f of this.c.followers) {
      const of = f.when.map((w) => termOf(project, w));
      if (of.length && of.every((t) => !!t)) this.follows.set(f.id, { op: f.join, of: of as Term[] });
    }
    for (const module of project.plant)
      if (module.module)
        for (const ch of pointsAsUsed(project, module)) {
          const ref = pointRef(module.id, ch.name);
          this.channels.set(ref, { module, ch, any: isUniversal(module, ch), ref, n: this.channels.size });
        }
    this.stands = this.read(workedLogicOf(project));
  }
  private read(logic: WorkedLogic): Reading {
    return { logic, opened: new Opened(logic, this.pos, this.follows), lists: new Map(), near: new Map(), does: new Map() };
  }
  /** The wiring as it stands, or as it's meant where it's part done. */
  private reading(meant: boolean): Reading {
    return meant ? (this.meant ??= this.stands.logic.unfinished() ? this.read(meantLogicOf(this.project)) : this.stands) : this.stands;
  }
  /** Whether a pin has nothing on the other end of its wire. */
  loose(plant: string, pin: string): boolean {
    return this.stands.logic.loose(pinNode(plant, pin));
  }
  /** Whether its wire comes to what's said of itself already: an arrow that goes nowhere, a fuse with nothing on its other side. */
  cut(plant: string, pin: string): boolean {
    return this.stands.logic.cut(pinNode(plant, pin));
  }
  /** Whether there's a relay or a contact that isn't wired up yet, so that it could be in any line. */
  spareParts(): boolean {
    return (this.spare ??= this.stands.logic.spareParts());
  }
  /** What's still to wire, or to say, on the way to what works a point or a channel, or from it to what it works. */
  left(item: PlantItem, q: IoPoint): Left | undefined {
    const { sig, ret } = sidesOf(item, q);
    return this.stands.logic.left(pointRef(item.id, q.name), takes(q) ? undefined : [...sig, ...(gives(q) ? ret : [])].map((t) => pinNode(item.id, t)));
  }
  /** Whether something's still to do on the way to a thing, a rail among them, that's said of itself. */
  waits(ref: string): boolean {
    return this.stands.logic.left(ref, undefined, true)?.why === "told";
  }
  /** Which side of a point, or of an input channel, gets to nothing it needs, where it can't come on. */
  nowhere(item: PlantItem, q: IoPoint): "sig" | "ret" | undefined {
    // As it's meant, as a rail nothing feeds yet is said of the rail.
    const side = this.reading(true).logic.nowhere(pointRef(item.id, q.name));
    return side && (side === "a" ? "sig" : "ret");
  }
  /** What's on an input channel, one that's universal as the point that's asking would make it. */
  private lineOf(r: Reading, of: Channel, point: IoPoint): Logic | undefined {
    if (takes(of.ch)) return r.logic.own(of.ref);
    if (!of.any) return undefined;
    if (point.form !== "contact") return r.logic.own(of.ref);
    const { sig, ret } = sidesOf(of.module, of.ch);
    return sig.length && ret.length ? r.logic.joins(of.ref, pinNode(of.module.id, sig[0]!), pinNode(of.module.id, ret[0]!)) : undefined;
  }
  /** Every channel a contact's wiring could get to, through whatever asks about it, the nearest first: by a switched rail after all that aren't, then by the relays between. */
  private near(r: Reading, from: string): { of: Channel; rail: boolean }[] {
    const had = r.near.get(from);
    if (had) return had;
    if (!r.askedBy) {
      const by = (r.askedBy = new Map<string, string[]>());
      const put = (ref: string, x: Logic | undefined) => {
        if (x) for (const t of new Set(asks(x).map((q) => q.ref))) by.get(t)?.push(ref) ?? by.set(t, [ref]);
      };
      for (const l of this.c.loads) put(l.el, r.logic.own(l.el));
      for (const d of this.project.distributions) put(d.id, r.logic.own(d.id));
      for (const [ref, x] of this.follows) put(ref, x);
      for (const of of this.channels.values()) if (of.any) put(of.ref, this.lineOf(r, of, { ...of.ch, form: "contact" }));
    }
    const rails = new Set(this.project.distributions.map((d) => d.id));
    const seen = new Map<string, number>();
    /** What's that many steps off, a rail counted as more than any number of relays. */
    const steps: string[][] = [[from]];
    const RAIL = 1000;
    for (let n = 0; n < steps.length; n++)
      for (const at of steps[n] ?? []) {
        if (seen.has(at)) continue;
        seen.set(at, n);
        for (const ref of r.askedBy.get(at) ?? []) {
          if (seen.has(ref)) continue;
          const to = n + (rails.has(ref) ? RAIL : this.relays.has(ref) ? 1 : 0);
          (steps[to] ??= []).push(ref);
        }
      }
    const list = [...seen].flatMap(([ref, n]) => { const of = this.channels.get(ref); return of && ref !== from ? [{ of, n }] : []; }).sort((x, y) => x.n - y.n || x.of.n - y.of.n);
    const out = list.map(({ of, n }) => ({ of, rail: n >= RAIL }));
    r.near.set(from, out);
    return out;
  }
  /** What a contact does to one channel, asked once. */
  private does(r: Reading, mine: string, point: IoPoint, { of, rail }: { of: Channel; rail: boolean }): Worked | undefined {
    const mem = r.does.get(mine) ?? { its: new Opened(r.logic, this.pos, this.follows, new Set([mine])), to: new Map<Channel, Worked | undefined>() };
    r.does.set(mine, mem);
    if (mem.to.has(of)) return mem.to.get(of);
    const line = this.lineOf(r, of, point);
    // Off a rail it switches, with something of its own in its line, it's that thing's: only one that's the rail alone is there to watch it.
    const own = rail && line && asks(line).some((t) => t.kind !== "rail") ? undefined : mem.its.of(of.ref, line);
    const d = own && asks(own).some((t) => t.ref === mine) ? mem.its.odds(own, [mine])[0] : undefined;
    const w = d && { module: of.module.id, channel: of.ch.name, via: mem.its.between(line!, mine).reverse(), straight: asks(line!).some((t) => t.ref === mine), on: d === "on", ...(rail ? { rail: true as const } : {}) };
    mem.to.set(of, w);
    return w;
  }
  /** Every channel that works a point, or that a signal gets to: as it's wired, or as it's meant where it's part done. */
  private on(plant: PlantItem, point: IoPoint, meant: boolean): Worked[] {
    const r = this.reading(meant);
    const mine = pointRef(plant.id, point.name);
    const had = r.lists.get(mine);
    if (had) return had;
    const out: { w: Worked; n: number }[] = [];
    const put = (of: Channel, via: string[], straight: boolean, on: boolean) => void out.push({ w: { module: of.module.id, channel: of.ch.name, via, straight, on }, n: of.n });
    if (isAnalogueForm(point.form)) {
      const a = sidesOf(plant, point).sig[0];
      for (const of of a ? this.channels.values() : []) {
        const b = of.any || (isAnalogueForm(of.ch.form) && of.ch.form !== point.form) ? sidesOf(of.module, of.ch).sig[0] : undefined;
        if (b && r.opened.way(r.logic.between(pinNode(plant.id, a!), pinNode(of.module.id, b)))) put(of, [], true, true);
      }
    } else if (takes(point)) {
      const line = r.logic.own(mine);
      const own = r.opened.of(mine, line);
      const by = own ? [...new Set(asks(own).map((t) => t.ref))].filter((ref) => { const of = this.channels.get(ref); return !!of && gives(of.ch); }) : [];
      if (by.length) r.opened.odds(own!, by).forEach((d, i) => d && put(this.channels.get(by[i]!)!, r.opened.between(line!, by[i]!), asks(line!).some((t) => t.ref === by[i]), d === "on"));
    }
    const list = out.sort((p, q) => p.w.via.length - q.w.via.length || p.n - q.n).map((x) => x.w);
    r.lists.set(mine, list);
    return list;
  }
  /**
   * The channels of a point's own, as it's wired, or as it's meant where it's part done. For one that's brought on by an output
   * that isn't rightly another point's, those, and any whose own contact is in its line, no relay between, whichever side of the
   * contact it's on; with none, the ones that only hold it off, as it's worked the other way about; what brings it on first, and
   * then the nearest. A contact's are all the inputs it makes any odds to, the nearest first, each looked at as it's asked for.
   * What it takes off with a whole rail isn't wired to it: an input that watches that rail is its own only where it has no other.
   */
  *own(plant: PlantItem, point: IoPoint, meant = true): Generator<Worked> {
    if (gives(point)) {
      const r = this.reading(meant);
      const mine = pointRef(plant.id, point.name);
      let railed: boolean | undefined;
      for (const at of this.near(r, mine)) {
        if (railed === false && at.rail) return;
        const w = this.does(r, mine, point, at);
        if (w) (railed ??= at.rail), yield w;
      }
      return;
    }
    const own = this.mine(plant, point, meant);
    // Of several outputs as near, the one that brings it on by itself: another's that gets to it back through its own doesn't (E859).
    const near = takes(point) ? own.filter((w) => w.on && w.via.length === own[0]!.via.length) : [];
    if (near.length > 1) {
      const { opened } = this.reading(meant);
      const line = opened.of(pointRef(plant.id, point.name))!;
      const ref = (w: Worked) => pointRef(w.module, w.channel);
      const first = near.find((w) => opened.alone(line, ref(w), near.filter((y) => y !== w).map(ref)));
      if (first) yield first;
      return yield* own.filter((w) => w !== first);
    }
    yield* own;
  }
  /** A worked point's own, or a signal's: what brings it on first, then the nearest, two that are as near in their modules' order. */
  private mine(plant: PlantItem, point: IoPoint, meant: boolean): Worked[] {
    const list = this.on(plant, point, meant);
    if (!takes(point)) return list;
    const mine = list.filter((w) => !this.anothers(point, w));
    const own = mine.some((w) => w.on) ? mine.filter((w) => w.on || w.straight) : mine;
    return [...own].sort((a, b) => Number(b.on) - Number(a.on) || a.via.length - b.via.length);
  }
  /** What one channel does to a point, or the point to it, and whether it's the point's own. */
  its(plant: PlantItem, point: IoPoint, c: { module: string; channel: string }, meant = true): { w: Worked; own: boolean } | undefined {
    const same = (w: Worked) => w.module === c.module && w.channel === c.channel;
    if (!gives(point)) {
      const w = this.on(plant, point, meant).find(same);
      return w && { w, own: this.mine(plant, point, meant).includes(w) };
    }
    const r = this.reading(meant);
    const mine = pointRef(plant.id, point.name);
    const at = this.near(r, mine).find((x) => x.of.module.id === c.module && x.of.ch.name === c.channel);
    const w = at && this.does(r, mine, point, at);
    return w && { w, own: !w.rail || !!this.first(plant, point, meant)?.rail };
  }
  /** The first of its own. */
  first(plant: PlantItem, point: IoPoint, meant = true): Worked | undefined {
    for (const w of this.own(plant, point, meant)) return w;
    return undefined;
  }
  /**
   * The relays, timers and lamps that can never come on as they're wired (v0.9 E929): one that wants itself in first, or two
   * that each want the other; one whose contacts are never all made at once. Only where all of the wiring on the way is there to
   * be judged, as what's left to do is said of itself; and only what's the cause: what waits on another that can't is put right with it.
   */
  dead(): Dead[] {
    const { logic, opened } = this.stands;
    const dead = new Set<string>();
    for (const l of this.c.loads) {
      if (l.kind !== "coil" && l.kind !== "timer" && l.kind !== "lamp") continue;
      const own = logic.own(l.el);
      if (own && (own.op === "never" || !opened.can(opened.of(l.el)!)) && logic.settled(l.el)) dead.add(l.el);
    }
    if (!dead.size) return [];
    /** The dead ones each has to have in before it, through rails and what follows, and through those in turn. */
    const waits = new Map([...dead].map((ref) => {
      const on = new Set<string>();
      const seen = new Set<string>();
      const look = (from: string, x: Logic | undefined) => {
        if (!x || seen.has(from)) return;
        seen.add(from);
        for (const t of asks(x)) {
          if (!t.on) continue;
          if (dead.has(t.ref)) on.add(t.ref);
          if (dead.has(t.ref) || !WORKED.has(t.kind) || t.kind === "rail") look(t.ref, this.follows.get(t.ref) ?? logic.own(t.ref));
        }
      };
      look(ref, logic.own(ref));
      return [ref, on] as const;
    }));
    const out: Dead[] = [];
    /** By the piece of wire that goes nowhere: those it's the same one for are told together. */
    const cut = new Map<string, Dead>();
    const told = new Set<string>();
    for (const ref of dead) {
      const on = waits.get(ref)!;
      // Waiting on one that doesn't wait on it: that one's the cause, and is told.
      if (told.has(ref) || [...on].some((x) => !waits.get(x)!.has(ref) && x !== ref)) continue;
      const refs = [ref, ...[...on].filter((x) => x !== ref)];
      for (const x of refs) told.add(x);
      // Each of them free to come on, could they?
      const freed = new Opened(logic, this.pos, this.follows, new Set(refs));
      if (on.has(ref) && refs.every((x) => freed.can(freed.of(x)!))) {
        out.push({ refs, why: "round" });
        continue;
      }
      const all = logic.wants(ref);
      if ("no" in all) {
        const had = cut.get(`${all.no} ${all.at}`);
        if (had) had.refs.push(ref);
        else cut.set(`${all.no} ${all.at}`, { refs, why: all.no }), out.push(cut.get(`${all.no} ${all.at}`)!);
        continue;
      }
      // Of the contacts it can't do without, one that's never made, or else two that never are at once.
      const pairs = all.flatMap((a, i) => all.slice(i + 1).map((b) => [a, b]));
      const wants = [...all.map((x) => [x]), ...pairs].find((x) => !freed.way({ op: "and", of: x }));
      out.push({ refs, why: "apart", ...(wants ? { wants } : {}) });
    }
    return out;
  }
  /**
   * Whether an output's rightly another point's: where it brings that one on, or where that one isn't drawn yet to say. An
   * extract fan that runs with the supply fan's output isn't on it, and two that have been put on each other's are both told.
   */
  private anothers(point: IoPoint, w: Worked): boolean {
    for (const p of this.project.plant) {
      if (p.module) continue;
      for (const q of p.points ?? []) {
        if (q === point || q.channel?.module !== w.module || q.channel.point !== w.channel) continue;
        const same = (y: Worked) => y.module === w.module && y.channel === w.channel;
        if (this.on(p, q, false).find(same)?.on) return true;
        const its = this.on(p, q, true);
        const x = its.find(same);
        if (!its.length || (x && (x.on || !its.some((y) => y.on)))) return true;
      }
    }
    return false;
  }
}
export const worksOf = (project: Project): Works => projectMemo(project, project, "works", () => new Works(project));
/** What can never come on, as Check has it (CK-155): but one that's been marked right, as it stands or as it was, which is said of that where it's changed. */
export function deadFindings(project: Project): LogicFinding[] {
  const right = new Set(logicSaid(project).right.map((x) => x.ref));
  const s = speakerOf(project);
  const kind = (ref: string): Out["kind"] => { const k = circuitOf(project).loads.find((l) => l.el === ref)?.kind; return k === "timer" || k === "lamp" ? k : "relay"; };
  const name = (ref: string) => { const o = s.out({ ref, kind: kind(ref) }); return [o.main, o.sub].filter(Boolean).join(" "); };
  return worksOf(project).dead().filter(({ refs }) => !refs.some((r) => right.has(r))).map(({ refs, why, wants }) => {
    const names = refs.map(name);
    const one = names.length === 1;
    const said = { round: one ? "it wants itself in first" : names.length === 2 ? "each wants the other in first" : "each wants another of them in first", apart: wants ? `${one ? "it wants" : `${names[0]} wants`} ${s.words(wants)}, which ${wants.length > 1 ? "are never so at once" : "is never so"}` : "no way in to it is ever made", feed: `nothing feeds ${one ? "it" : "them"}`, return: one ? "it has no way back to its supply" : "they've no way back to their supply" }[why];
    return { level: "warning", message: `${one ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`} can never come on as ${one ? "it's" : "they're"} wired: ${said}`, ref: refs[0]!, ...(one ? {} : { also: refs.slice(1) }) };
  });
}
/**
 * The same for a point to ask it of. For one that's worked, a universal channel with nothing on it yet is the output it'd be
 * with this one there, where its device says it can be one (E696, E746): till then it's an input, which works nothing.
 */
export function worksFor(project: Project, point: IoPoint): Works {
  if (!takes(point)) return worksOf(project);
  const form = point.form === "dry-in" ? "contact" : "powered-out";
  return projectMemo(project, project, `works:${form}`, () => {
    const taken = new Set(project.plant.flatMap((p) => (p.module ? [] : (p.points ?? []).flatMap((q) => (q.channel ? [pointRef(q.channel.module, q.channel.point)] : [])))));
    const could = (m: PlantItem, ch: IoPoint) => isUniversal(m, ch) && !taken.has(pointRef(m.id, ch.name)) && mightTake(project, m, ch).includes("DO");
    if (!project.plant.some((m) => m.module && m.points?.some((ch) => could(m, ch)))) return worksOf(project);
    const seen: Project = { ...project, plant: project.plant.map((m) => (m.module && m.points ? { ...m, points: m.points.map((ch) => (could(m, ch) ? asUsed(ch, form) : ch)) } : m)) };
    settleProject(seen);
    return new Works(seen);
  });
}
