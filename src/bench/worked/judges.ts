/**
 * What works what in one of the bench's panels (v0.9 E927), found twice, and never by the code it's there to judge: by Simulate,
 * which runs the drawing; and by hand, from the nets the panel was asked for alone, its relays let settle. Each output, contact
 * or signal is turned on with everything else every way it can be, from every state the relays can have been left in, and it's
 * seen what that brings on and what it takes off.
 */
import { pointRef } from "../../core/points";
import { advance, compile, initialState, settle, type Circuit, type SimState } from "../../core/sim";
import { leavesOf, type Net, type Panel } from "./panel";

/** How everything worked by hand is: 1 or 0, a selector's position; and which relays are in. */
type Hands = ReadonlyMap<string, number>;
type Relays = ReadonlyMap<string, boolean>;
/** What's looked at: a net that brings something on, whether it comes off the switched rail, and what it is to Simulate. */
export interface Watched {
  net: Net;
  offRail?: boolean;
  ref: string;
}
/** What turning each of some things on does to each of those watched, as *what:which*. */
export interface Ways {
  on: Set<string>;
  off: Set<string>;
}
const ways = (): Ways => ({ on: new Set(), off: new Set() });
const note = (w: Ways, key: string, before: boolean, after: boolean) => void (before === after || (after ? w.on : w.off).add(key));
export const sameWays = (a: Ways, b: Ways): boolean => (["on", "off"] as const).every((k) => a[k].size === b[k].size && [...a[k]].every((x) => b[k].has(x)));

/** What's worked by hand, by the name it goes by: a contact and the same one the other way about are one thing. */
function handOf(leaf: string, follows: ReadonlyMap<string, Net>): string | undefined {
  const cut = leaf.indexOf(":");
  const [kind, name] = cut < 0 ? [leaf, ""] : [leaf.slice(0, cut), leaf.slice(cut + 1)];
  switch (kind) {
    case "DO":
    case "DN":
      return `DO:${name}`;
    case "F":
    case "G":
      return follows.has(name) ? undefined : `F:${name}`;
    case "P":
    case "AO":
    case "S":
    case "ES":
    case "PB":
    case "OL":
      return leaf;
    case "SEL":
      return "SEL";
    case "IS":
    case "ISNT":
      return name.startsWith("DO:") ? name : undefined;
    default:
      return undefined;
  }
}

/** The panel worked out by hand, from the nets it was asked for. */
export class ByHand {
  readonly hands: string[];
  private readonly sizes: number[];
  private readonly nets: ReadonlyMap<string, Net>;
  /** Every way what's worked by hand can be. */
  readonly every: Hands[] = [];
  /** Every state the relays can be left in, by anything that's gone before; and how many ways it never settles. */
  readonly left: Relays[] = [];
  buzzes = 0;

  /**
   * `race`: K1 and K5 lock each other out, so both asked for at once, with both out, is down to which relay's the quicker: nothing's
   * made of that. Or `quicker`, the one that always is.
   */
  constructor(
    private readonly panel: Panel,
    watched: readonly Watched[],
    private readonly race = false,
    private readonly quicker?: string,
  ) {
    // A contact that follows something is as a relay on that is.
    this.nets = new Map([...panel.nets, ...[...panel.follows].map(([name, net]): [string, Net] => [`~${name}`, net])]);
    this.hands = [...new Set([...this.nets.values(), ...watched.map((w) => w.net)].flatMap(leavesOf).flatMap((x) => handOf(x, panel.follows) ?? []))];
    this.sizes = this.hands.map((h) => (h === "SEL" ? 3 : 2));
    const ways = this.sizes.reduce((a, b) => a * b, 1);
    for (let i = 0; i < ways; i++) {
      let r = i;
      this.every.push(new Map(this.hands.map((h, j): [string, number] => { const v = r % this.sizes[j]!; r = Math.floor(r / this.sizes[j]!); return [h, v]; })));
    }
    // Before it's first switched on: every relay out, and each contact that follows something as that has it.
    const none: Relays = new Map([...this.nets.keys()].map((k) => [k, false]));
    const out: Relays = new Map([...none.keys()].map((k) => [k, k.startsWith("~") && this.made(this.nets.get(k)!, true, this.every[0]!, none)]));
    const key = (k: Relays) => [...k.values()].map(Number).join("");
    const had = new Set([key(out)]);
    this.left.push(out);
    for (const was of this.left)
      for (const v of this.every) {
        const now = this.settle(v, was);
        if (!now) this.buzzes += Number(!this.races(v, !was.get("K1") && !was.get("K5")));
        else if (!had.has(key(now))) had.add(key(now)), this.left.push(now);
      }
  }
  races(v: Hands, out: boolean): boolean {
    return this.race && out && v.get("DO:1") === 1 && v.get("DO:3") === 1;
  }
  /** Whether a net's made from one side to the other, or gives something of its own. */
  private made(net: Net, on: boolean, v: Hands, k: Relays): boolean {
    if (typeof net !== "string") {
      if ("far" in net) return this.made(net.far, on, v, k);
      if ("co" in net) return this.made(k.get(net.co) ? net.yes : net.no, on, v, k);
      if ("line" in net) return net.line.reduce((a, x) => this.made(x, a, v, k), on);
      return net.beside.some((x) => this.made(x, on, v, k));
    }
    const cut = net.indexOf(":");
    const [kind, name] = cut < 0 ? [net, ""] : [net.slice(0, cut), net.slice(cut + 1)];
    const plant = (name: string) => (this.nets.has(`~${name}`) ? !!k.get(`~${name}`) : v.get(`F:${name}`) === 1);
    switch (kind) {
      case "K":
        return on && !!k.get(name);
      case "N":
        return on && !k.get(name);
      case "DO":
        return (this.panel.fromCommon || on) && v.get(net) === 1;
      case "DN":
        return on && v.get(`DO:${name}`) === 0;
      case "AO":
      case "S":
      case "P":
        return v.get(net) === 1;
      case "F":
        return on && plant(name);
      case "G":
        return on && !plant(name);
      case "ES":
        return on && v.get(net) === 0;
      case "PB":
      case "OL":
        return on && v.get(net) === 1;
      case "SEL":
        return on && v.get("SEL") === Number(name);
      case "IS":
      case "ISNT":
        return (name.startsWith("K:") ? !!k.get(name.slice(2)) : v.get(name) === 1) === (kind === "IS");
      default:
        return on;
    }
  }
  /** What's watched, on or off, with the relays as they are. */
  isOn(w: Watched, v: Hands, k: Relays): boolean {
    return this.made(w.net, !w.offRail || !!k.get("RAIL"), v, k);
  }
  /** The relays let settle from how they were: none where they never do. */
  settle(v: Hands, was: Relays): Relays | undefined {
    const asked = (name: string, k: Relays): boolean => this.made(this.nets.get(name)!, !this.panel.offRail.has(name) || !!k.get("RAIL"), v, k);
    let k = was;
    for (let i = 0; i < 60; i++) {
      // The quicker's there before the rest have moved.
      const then = this.quicker ? new Map(k).set(this.quicker, asked(this.quicker, k)) : k;
      const now = new Map([...this.nets.keys()].map((name): [string, boolean] => [name, name === this.quicker ? then.get(name)! : asked(name, then)]));
      if ([...now].every(([name, x]) => k.get(name) === x)) return now;
      k = now;
    }
    return undefined;
  }
  /** What each of some things does to each of those watched. */
  ways(turn: readonly string[], watched: readonly Watched[]): Ways {
    const w = ways();
    for (const t of turn.filter((x) => this.hands.includes(x)))
      for (const was of this.left)
        for (const v of this.every) {
          if (v.get(t) !== 0) continue;
          const then = new Map(v).set(t, 1);
          const out = !was.get("K1") && !was.get("K5");
          if (this.races(v, out) || this.races(then, out)) continue;
          const [a, b] = [this.settle(v, was), this.settle(then, was)];
          if (a && b) watched.forEach((x, i) => note(w, `${t}>${i}`, this.isOn(x, v, a), this.isOn(x, then, b)));
        }
    return w;
  }
}

/** Simulate as it is before a panel's first switched on: everything out, and each contact that follows something as that has it. */
export function allOut(c: Circuit): SimState {
  const rest = c.followers.filter((f) => (f.join === "or" ? f.when.some((w) => !w.on) : f.when.every((w) => !w.on))).map((f): [string, boolean] => [`${f.id}:f`, true]);
  return { ...initialState(c), energised: Object.fromEntries(rest), timed: Object.fromEntries(rest), flags: {}, since: {}, lamps: {}, live: [], returns: [] };
}
/** The same by Simulate, from each of the states its relays can be left in: how many it looked at, and how many of those were a short or never settled. */
export function bySimulate(panel: Panel, hand: ByHand, turn: readonly string[], watched: readonly Watched[]): { ways: Ways; states: number; odd: number } {
  const c = compile(panel.project);
  const start = initialState(c);
  const refs = hand.hands.map((h) => panel.handOf(h));
  const set = (v: Hands): SimState["inputs"] => ({ ...start.inputs, ...Object.fromEntries(hand.hands.map((h, i) => [refs[i]!, v.get(h)!])) });
  // A timer's let run out, and a contact that follows something let follow it.
  const slow = panel.timers.size > 0 || panel.follows.size > 0;
  const run = (from: SimState, v: Hands): SimState => { const s = settle(c, { ...from, inputs: set(v) }); return slow ? advance(c, s, 30) : s; };
  const odd = (s: SimState) => !!s.short || !!s.unstable;
  const left: SimState[] = [allOut(c)];
  if (hand.left.length > 1) {
    const ids = [...[...panel.coils.values()].map((k) => k.id), ...[...panel.follows.keys()].map((name) => `${pointRef(panel.plant.get(name)!.id, "State")}:f`)];
    const key = (s: SimState) => ids.map((i) => `${Number(!!s.energised[i])}${Number(!!s.timed[i])}`).join("");
    const had = new Set([key(left[0]!)]);
    for (const was of left) {
      if (left.length >= 80) break;
      for (const v of hand.every) {
        const now = run(was, v);
        if (!odd(now) && !had.has(key(now))) had.add(key(now)), left.push(now);
      }
    }
  }
  const out = { ways: ways(), states: 0, odd: 0 };
  for (const t of turn.filter((x) => hand.hands.includes(x)))
    for (const was of left)
      for (const v of hand.every) {
        if (v.get(t) !== 0) continue;
        const then = new Map(v).set(t, 1);
        const idle = ["K1", "K5"].every((k) => !was.energised[panel.coils.get(k)?.id ?? ""]);
        if (hand.races(v, idle) || hand.races(then, idle)) continue;
        const [a, b] = [run(was, v), run(was, then)];
        out.states++;
        if (odd(a) || odd(b)) out.odd++;
        else watched.forEach((x, i) => note(out.ways, `${t}>${i}`, !!a.energised[x.ref], !!b.energised[x.ref]));
      }
  return out;
}
