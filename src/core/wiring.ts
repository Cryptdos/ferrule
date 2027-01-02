/**
 * Is a point wired to its channel? (design-v0.4 §5) Read off what the wiring does, never guessed, and never by how near it's
 * drawn (v0.9 E927):
 *
 *  - direct: the point's wire reaches the channel's own pin;
 *  - via: its channel works it, or it works its channel, through whatever's between: relays, contacts, timers, rails, and
 *    other sheets (`worked.ts`);
 *  - held, or not: its channel only holds it off, or doesn't work it at all, and where another does, which;
 *  - part: something's still to wire on the way, so it can't be told yet.
 *
 * Either of the first two is wired only with its other wire too (v0.9 E249, `otherwire.ts`): with it missing it's half wired.
 *
 * "Reaches" uses the conductors Ferrule already works out (wires, terminals
 * passed straight through, link ends) and plant views joined to their
 * device's pins. Supply rails (busbars and distributions) don't count, and
 * nor does a pin shared with another point (an input's common), so a point
 * isn't passed because it shares 0 V with its channel.
 *
 * One can still be confirmed by hand, for what no drawing shows (through another maker's box). It's kept against the wiring at
 * both ends as it was: change either and it's judged again by itself.
 */
import { projectMemo } from "./elementindex";
import { plantLabel, type Element, type IoPoint, type PlantItem, type Project } from "./model";
import type { Left } from "./logic";
import { isMaster, slavesOf } from "./xref";
import { terminalNames } from "./symbols";
import { OpError } from "./ops";
import { Joins, otherWire } from "./otherwire";
import { pointsAsUsed } from "./modules";
import { elementName, isAnalogueForm, parsePointRef, pointName, saysSides, sidesOf } from "./points";
import { displayTag } from "./tags";
import { worksFor, type Worked, type Works } from "./worked";

export type Wired =
  | { kind: "direct" }
  /** Worked through what's between: its relays, the nearest the point first, or none where it's contacts alone. */
  | { kind: "via"; relay: string }
  /** One of its wires is missing (v0.9 E249), or its wiring stops short: what's wrong, worded for after its name. */
  | { kind: "half"; missing: string }
  | { kind: "confirmed" }
  /** Something's still to wire on the way, so which channel's its own can't be told yet (v0.9 E927): what is, is said of itself. */
  | { kind: "part" }
  /** Terminals don't say what they do, so it can't be followed past them (v0.9 E927): `whose`, as it's said: *its*, *its channel's*, *JB1's*. */
  | { kind: "unsaid"; whose: string }
  /** Its channel never works it, or an input's or a signal's never gets there (v0.9 E927); `by`, the channel that does; `bare`, where its own isn't wired yet. */
  | { kind: "not"; by?: Worked; bare?: true }
  /** Its channel can only hold it off, and `by`'s coming on is what brings it on: it's on an interlock's. */
  | { kind: "held"; by: Worked }
  /** Nothing's wired to it at all (E808): said so, never as wired wrong. */
  | { kind: "unwired" }
  | { kind: "not-drawn" }
  | { kind: "no-channel" };

/** A point's own pins: those it doesn't share with another point of its device (a common). */
function ownPins(item: PlantItem, point: IoPoint): string[] {
  const own = point.pins.filter((t) => !(item.points ?? []).some((q) => q !== point && q.pins.includes(t)));
  return own.length ? own : point.pins;
}

/** The plain wiring: what each terminal and device pin is joined to, through wire alone. */
export class Nets {
  private parent = new Map<string, string>();
  private conductorOf = new Map<string, string>();
  private readonly shown = new Set<string>();
  private joined?: Set<string>;
  readonly byId = new Map<string, Element>();
  private circuit?: Joins;
  /** The circuit Simulate runs, worked out once it's asked for (v0.9 E249). */
  get joins(): Joins {
    return (this.circuit ??= new Joins(this.project));
  }
  private readonly worked = new Map<string, Works>();
  /** What works what, by the drawing's logic, for a point to ask it of: worked out once it's asked for (v0.9 E927). */
  works(point: IoPoint): Works {
    const had = this.worked.get(point.form);
    if (had) return had;
    const w = worksFor(this.project, point);
    this.worked.set(point.form, w);
    return w;
  }

  constructor(readonly project: Project) {
    for (const c of project.conductors) for (const [id, t] of c.terminals) this.conductorOf.set(`${id}\u0000${t}`, c.id);
    for (const pg of project.pages) {
      for (const el of pg.elements) {
        this.byId.set(el.id, el);
        if (el.symbol !== "plant-view") continue;
        for (const t of String(el.params.show ?? "").split(",").filter(Boolean)) {
          const pin = Nets.pin(String(el.params.plant), t);
          this.shown.add(pin);
          this.union(this.term(el.id, t), pin);
        }
      }
    }
    // A module's commons linked inside it (v0.4.x M6): a return reaching any of them reaches them all.
    for (const item of project.plant) for (const list of item.module?.commons ?? []) for (const t of list.slice(1)) this.union(Nets.pin(item.id, list[0]!), Nets.pin(item.id, t));
  }

  static pin(plant: string, pin: string): string {
    return `pin\u0000${plant}\u0000${pin}`;
  }

  /** A drawn terminal's node: its conductor, or itself when it's wired to nothing. */
  term(el: string, t: string): string {
    return this.conductorOf.get(`${el}\u0000${t}`) ?? `t\u0000${el}\u0000${t}`;
  }

  find(x: string): string {
    let r = x;
    while (this.parent.has(r) && this.parent.get(r) !== r) r = this.parent.get(r)!;
    return r;
  }

  private union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }

  /** The nets a device's pins are on. */
  netsOf(plant: string, pins: string[]): Set<string> {
    return new Set(pins.map((p) => this.find(Nets.pin(plant, p))));
  }

  /** Is the pin on any sheet? */
  drawn(plant: string, pin: string): boolean {
    return this.shown.has(Nets.pin(plant, pin));
  }
  /** Whether any of some nets has a wire on it, from one terminal to another. */
  wired(nets: ReadonlySet<string>): boolean {
    this.joined ??= new Set(this.project.conductors.filter((c) => c.terminals.length > 1).map((c) => this.find(c.id)));
    return [...nets].some((n) => this.joined!.has(n));
  }
}

/** Do two sets of nets share one, and is that net more than a lone terminal (actually wired)? */
const meet = (a: Set<string>, b: Set<string>) => [...a].some((x) => b.has(x));

/**
 * One relay between, its coil on one side and a contact of it on the other:
 * for a wire that's been left off there, to say which (v0.9 E249).
 */
function viaOneRelay(nets: Nets, from: Set<string>, to: Set<string>): { relay: string; coil: string; contacts: string[]; coilOn: "from" | "to" } | undefined {
  for (const pg of nets.project.pages) {
    for (const coil of pg.elements) {
      if (!isMaster(coil) || coil.symbol !== "coil") continue;
      const coilNets = new Set(terminalNames(coil).map((t) => nets.find(nets.term(coil.id, t))));
      for (const [a, b] of [
        [from, to],
        [to, from],
      ] as const) {
        if (!meet(coilNets, a)) continue;
        const contacts = slavesOf(nets.project, coil)
          .filter((s) => meet(new Set(terminalNames(s.el).map((t) => nets.find(nets.term(s.el.id, t)))), b))
          .map((s) => s.el.id);
        if (contacts.length) return { relay: coil.tag || "the relay", coil: coil.id, contacts, coilOn: a === from ? "from" : "to" };
      }
    }
  }
  return undefined;
}

const gives = (q: IoPoint) => q.form === "contact" || q.form === "powered-out";
/** The relays between a point and its channel, by their tags, the nearest the point first. */
const relaysOf = (nets: Nets, x: Worked): string => x.via.map((id) => nets.byId.get(id)?.tag || "a relay").join(", ");
type Side = "sig" | "ret";
/** What a point's side is called: a contact's, by what it does to what's wired to it. */
const sideSaid = (q: IoPoint, side: Side): string => (side === "sig" ? "signal" : q.form === "dry-in" ? "common" : "return");

/** Whether a point is wired to its channel, by the rules above. */
export function wiringOf(project: Project, plant: PlantItem, point: IoPoint, nets = new Nets(project)): Wired {
  if (!point.channel) return { kind: "no-channel" };
  const module = project.plant.find((p) => p.id === point.channel!.module);
  const own = module?.points?.find((q) => q.name === point.channel!.point);
  if (!module || !own) return { kind: "no-channel" };
  const mine = ownPins(plant, point);
  const theirs = ownPins(module, own);
  if (!mine.length || !mine.some((t) => nets.drawn(plant.id, t)) || !theirs.some((t) => nets.drawn(module.id, t))) return { kind: "not-drawn" };
  const a = nets.netsOf(plant.id, mine);
  const b = nets.netsOf(module.id, theirs);
  // A universal channel's what the point on it makes it (E746).
  const ch = pointsAsUsed(project, module).find((q) => q.name === own.name)!;
  const on = pointName(project, module, own);
  const here = { module: module.id, channel: own.name };
  const byHand = (or: Wired): Wired => (point.confirmed && point.confirmed === wiringSignature(project, plant, point, nets) ? { kind: "confirmed" } : or);
  const half = (missing: string): Wired => byHand({ kind: "half", missing });
  const via = (x: Worked): Wired => ({ kind: "via", relay: relaysOf(nets, x) });

  const works = (): Works => nets.works(point);
  /** Whether its channel's wired, by its signal: a spare one's common is wired as often as not. */
  const used = nets.wired(nets.netsOf(module.id, sidesOf(module, ch).sig));
  /** What's still to wire, or to say, on the way from either end: what's said of itself first, as nothing can be told till that's put right. */
  let left: Left | undefined | null = null;
  const still = (): Left | undefined => {
    if (left !== null) return left;
    const [x, y] = [works().left(plant, point), used ? works().left(module, ch) : undefined];
    return (left = [x, y].find((q) => q?.why === "told") ?? x ?? y);
  };
  /** Its channel's its own as it stands, wired right through: an output that only holds it off, where nothing else is to come. */
  const stands = (): Worked | undefined => {
    const x = works().its(plant, point, here, false);
    return x?.own && (x.w.on || gives(point) || !still()) ? x.w : undefined;
  };
  const unsaid = !saysSides(plant, point) ? "its" : !saysSides(module, ch) ? "its channel's" : undefined;
  const its = () => works().its(plant, point, here);
  /** What brings it on as it stands, which nothing else to come makes any less so. */
  const sure = (): Worked | undefined => { const x = works().first(plant, point, false); return x && (x.on || gives(point)) ? x : undefined; };
  /** All there, and not to its channel: which it is. */
  const another = (): Wired => {
    const by = sure() ?? works().first(plant, point);
    // One that only holds it off is its own where nothing's to bring it on, and a rail's input where it has none nearer: neither can be told while there's a contact still to wire.
    if (by && (by.rail || (!by.on && !gives(point))) && works().spareParts()) return byHand({ kind: "part" });
    // Nor what an input's on by, while there's something on its own way in that's said of itself: a contact on no relay yet that feeds its rail.
    if (by && gives(point)) {
      const its = project.plant.find((p) => p.id === by.module)!;
      if (works().left(its, pointsAsUsed(project, its).find((q) => q.name === by.channel)!)?.why === "told") return byHand({ kind: "part" });
    }
    const x = its();
    if (x && !x.w.on && by?.on) return byHand({ kind: "held", by });
    return byHand({ kind: "not", ...(by && (by.module !== here.module || by.channel !== here.channel) ? { by } : {}), ...(used ? {} : { bare: true }) });
  };

  /** A side with nothing on it; an analogue signal's return is its reference's to say (E341). */
  const loose = (it: PlantItem, q: IoPoint): Side | undefined => (isAnalogueForm(q.form) ? (["sig"] as const) : (["sig", "ret"] as const)).find((k) => { const pins = sidesOf(it, q)[k]; return pins.length > 0 && pins.every((t) => works().loose(it.id, t)); });
  /** The same, but not where its wire comes to what's said of itself already: a link arrow that goes nowhere, a fuse with nothing on its other side. */
  const unsaidSide = (it: PlantItem, q: IoPoint): Side | undefined => { const side = loose(it, q); return side && sidesOf(it, q)[side].some((t) => works().cut(it.id, t)) ? undefined : side; };
  /** Where it's wired on both sides and one gets nowhere, what's on the way that says why: a terminal nothing's said of, or one the wiring stops at. */
  const onTheWay = (): Wired | undefined => {
    const way = still();
    if (!way || way.why === "told") return undefined;
    return way.why === "unsaid" ? byHand({ kind: "unsaid", whose: `${plantLabel(project.plant.find((p) => p.id === way.at)!)}'s` }) : half(`wiring stops at ${placeSaid(project, nets, way.at)}`);
  };

  if (meet(a, b)) {
    const missing = otherWire(nets.joins, plant, point, module, ch);
    if (unsaid ? !missing : stands()) return { kind: "direct" };
    if (missing) {
      if (unsaid || unsaidSide(plant, point) || unsaidSide(module, ch)) return half(missing);
      return still()?.why === "told" ? { kind: "direct" } : (onTheWay() ?? half(missing));
    }
    // Straight to it, and only waiting on the rest; or wired right through so that it makes no odds.
    return unsaid || still() || its()?.own ? { kind: "direct" } : another();
  }
  if (!nets.wired(a)) return byHand({ kind: "unwired" });
  const right = unsaid ? undefined : stands();
  if (right) return via(right);
  const one = viaOneRelay(nets, a, b);
  // With nothing said of a terminal, it's followed through one relay by the wire alone, and no further.
  if (unsaid) return one ? { kind: "via", relay: one.relay } : byHand({ kind: "unsaid", whose: unsaid });

  // --- Something missing of its own, or its channel's ---
  const x = its();
  const mineIs = !!x?.own;
  // By one relay, a wire of it left off. Looked at by the contact it lands on, on the channel for an input, on the plant for an output; one of them will do.
  const each = one && one.coilOn === (gives(point) ? "from" : "to") ? one.contacts.map((contact) => otherWire(nets.joins, plant, point, module, ch, { contact, relay: one.relay })) : [undefined];
  const wire = each.some((x) => !x) ? undefined : each[0];
  const bare = unsaidSide(plant, point);
  const end = mineIs ? unsaidSide(module, ch) : undefined;
  const off =
    (mineIs && (bare || end || !still()) && wire) ||
    (bare && `${sideSaid(point, bare)} ${nets.wired(nets.netsOf(plant.id, sidesOf(plant, point)[bare])) ? "goes nowhere" : "isn't wired"}`) ||
    (end && (gives(point) ? `${end === "sig" ? "signal" : "return"} goes nowhere: ${on}'s ${sideSaid(ch, end)} has nothing on it` : `channel is wired on one side: ${on}'s ${sideSaid(ch, end)} has nothing on it`));
  if (off) return half(off);

  // --- Something missing on the way ---
  // Said of itself: which is whose can't be told till it's put right.
  if (still()?.why === "told") return mineIs ? via(x.w) : byHand({ kind: "part" });
  // What brings it on as it stands is certain, but wire that stops somewhere could be for the channel it's on, where that's wired at all.
  const way = sure() && !used ? undefined : onTheWay();
  if (way) return way;
  if (mineIs) {
    // All there, and it can't come on: a side of it that's wired to others and gets nowhere with them.
    const side = sure() ? undefined : gives(point) ? works().nowhere(module, ch) : works().nowhere(plant, point);
    return side ? half(nowhereSaid(point, side, on, ch)) : via(x.w);
  }
  return wire ? half(wire) : another();
}
/** A side that's wired and gets nowhere it needs to, worded for after the point's name. */
function nowhereSaid(point: IoPoint, side: Side, on: string, ch: IoPoint): string {
  if (gives(point)) return side === "sig" ? `signal doesn't reach ${on}` : `return doesn't reach ${on}'s ${sideSaid(ch, "ret")}`;
  if (point.form === "dry-in") return side === "sig" ? "signal comes from nothing that switches it" : "common doesn't come back to what switches it";
  return side === "sig" ? "signal isn't on a supply" : "common isn't on its supply's return";
}
/** Where a point's wire stops, by its name: a strip's terminal, a contact, another plant's. */
function placeSaid(project: Project, nets: Nets, ref: string): string {
  const at = parsePointRef(ref);
  const item = at && project.plant.find((p) => p.id === at.plant);
  const q = item?.points?.find((x) => x.name === at!.point);
  if (item) return q ? pointName(project, item, q) : plantLabel(item);
  const el = nets.byId.get(ref);
  return el ? displayTag(el, project) || elementName(project, el) : "there";
}

/** A channel a point's wire comes to on the drawing: straight, or through what's between (`relay`, by their tags, where there are any). */
export interface WiredTo {
  module: string;
  channel: string;
  relay?: string;
}

/**
 * The channels of a point's own, whatever it's been given and whether it's said to go to one at all (v0.9 E890): those its wire
 * comes straight to, then those that work it, what brings it on first and then the nearest (v0.9 E927), by the same rules as
 * `wiringOf`. A wire missing is Check's to say, not a reason it isn't its channel. The logic's only read for one with something
 * wired to it that could be worked, and only once it's asked for past the straight ones.
 */
export function* channelsWired(project: Project, plant: PlantItem, point: IoPoint): Generator<WiredTo> {
  if (plant.module || !["contact", "powered-out", "dry-in", "powered-in", "analogue-in", "analogue-out"].includes(point.form)) return;
  const { nets, channels } = projectMemo(project, project, "wiredchannels", () => {
    const nets = new Nets(project);
    const channels = new Map<string, WiredTo[]>();
    for (const m of project.plant) if (m.module) for (const ch of m.points ?? []) for (const n of nets.netsOf(m.id, ownPins(m, ch))) channels.get(n)?.push({ module: m.id, channel: ch.name }) ?? channels.set(n, [{ module: m.id, channel: ch.name }]);
    return { nets, channels };
  });
  const mine = nets.netsOf(plant.id, ownPins(plant, point));
  const had = new Set<string>();
  const first = (c: WiredTo) => { const k = `${c.module}\u0000${c.channel}`; return !had.has(k) && !!had.add(k); };
  for (const n of mine) for (const c of channels.get(n) ?? []) if (first(c)) yield c;
  if (!nets.wired(mine)) return;
  const works = nets.works(point);
  for (const x of works.own(plant, point)) {
    // One that only holds it off, or a rail's input, isn't offered while anything that could be nearer is still to wire.
    if ((x.rail || (!x.on && !gives(point))) && (works.spareParts() || works.left(plant, point))) return;
    const c: WiredTo = { module: x.module, channel: x.channel, ...(x.via.length ? { relay: relaysOf(nets, x) } : {}) };
    if (first(c)) yield c;
  }
}
/** All of them. */
export const wiredChannels = (project: Project, plant: PlantItem, point: IoPoint): WiredTo[] => [...channelsWired(project, plant, point)];

/**
 * The wiring at both ends as it is now: every terminal on the nets of the
 * point's own pins and of its channel's own pins. A confirmation stores
 * this; any change to either end changes it.
 */
function wiringSignature(project: Project, plant: PlantItem, point: IoPoint, nets = new Nets(project)): string {
  if (!point.channel) return "";
  const module = project.plant.find((p) => p.id === point.channel!.module);
  const ch = module?.points?.find((q) => q.name === point.channel!.point);
  if (!module || !ch) return "";
  const ends = [...nets.netsOf(plant.id, ownPins(plant, point)), ...nets.netsOf(module.id, ownPins(module, ch))];
  const members: string[] = [];
  for (const c of project.conductors) if (ends.includes(nets.find(c.id))) members.push(c.terminals.map(([id, t]) => `${id}:${t}`).sort().join(","));
  return hash(`${point.channel.module}:${point.channel.point}|${members.sort().join("|")}`);
}

/** FNV-1a, 32 bits, as hex: short enough to keep in the file. */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Confirm by hand that a point is wired to its channel, as the wiring stands now; or take that back. */
export function confirmWiring(project: Project, plantId: string, pointName: string, on = true): void {
  const plant = project.plant.find((p) => p.id === plantId);
  const point = plant?.points?.find((q) => q.name === pointName);
  if (!plant || !point) throw new OpError("No such point");
  if (!on) {
    delete point.confirmed;
    return;
  }
  if (!point.channel) throw new OpError(`${point.name} isn't on a channel`);
  point.confirmed = wiringSignature(project, plant, point);
}
