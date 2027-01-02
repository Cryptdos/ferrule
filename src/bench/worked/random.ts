/**
 * Panels at random for the bench of what works what (v0.9 E927): an output to a plant, a plant's contact to an input, an
 * analogue signal either way, each through whatever a panel has between them, in any order and on either of two sheets. The same
 * seed draws the same panel. Which channels are the point's own is the rule's, worked from what the two judges saw.
 */
import type { IoPoint, PlantItem } from "../../core/model";
import { addPlant } from "../../core/ops";
import { pointRef } from "../../core/points";
import { ByHand, bySimulate, sameWays, type Watched, type Ways } from "./judges";
import { beside, BESIDE, inLine, leavesOf, Panel, type Net, type OutputKind, type Ref } from "./panel";

/** One panel drawn, with a point on it to ask about. */
export interface Drawn {
  panel: Panel;
  plant: PlantItem;
  point: IoPoint;
  /** The module its channels are on, and those it can be asked of: none that's another point's. */
  module: PlantItem;
  channels: string[];
  /** The point's own channels, by the rule; those that bring it on, and those that take it off. */
  own: Set<string>;
  on: Set<string>;
  off: Set<string>;
  /** Outputs whose own contact is in its line, whether they make any odds or not. */
  inIt?: Set<string>;
  /** An input's: nothing but the rail it's on is its own contact's doing. */
  byRail?: boolean;
  /** Of two that lock each other out, whether the other one's takes it off where its relay's the quicker. */
  quicker?: (channel: string) => boolean;
  did: string[];
  /** Its relays never settle one way or the other, so there's nothing to ask; or the two judges differ, which is the bench's own fault. */
  buzzes: boolean;
  apart: boolean;
  states: number;
}

/** A run of numbers that's the same for the same seed. */
export class Dice {
  private n: number;
  constructor(seed: number) {
    this.n = ((seed + 1) * 2654435761) % 4294967296;
    for (let i = 0; i < 5; i++) this.next();
  }
  next(): number {
    this.n ^= this.n << 13;
    this.n ^= this.n >>> 17;
    this.n ^= this.n << 5;
    this.n >>>= 0;
    return this.n / 4294967296;
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.next() * list.length)]!;
  }
  chance(of: number): boolean {
    return this.next() < of;
  }
  upTo(n: number): number {
    return Math.floor(this.next() * (n + 1));
  }
}

const CHANNELS = [1, 2, 3, 4];

/** What goes in a panel's lines besides what works the point, and what's put in the rest of it. */
class Maker {
  readonly did: string[] = [];
  private fields = 0;
  constructor(
    readonly panel: Panel,
    readonly dice: Dice,
  ) {}
  say(x: string | false): void {
    if (x) this.did.push(x);
  }
  /** A relay, one in seven of them a timer; `plain`, never one. */
  relay(name: string, net: Net, plain = false): void {
    if (this.panel.coils.has(name)) return;
    const timer = !plain && this.dice.chance(0.15) ? this.dice.pick(["on", "off"] as const) : undefined;
    this.say(!!timer && `${name} a timer, ${timer}-delay`);
    this.panel.relay(name, net, timer);
  }
  /** An interlock, a field contact, or a part it only goes through, each as it's wired in a line. */
  private item(): Net {
    const n = ++this.fields;
    let which = this.dice.pick(["another output's", "proven", "fault", "field", "field, closed", "stop", "overload", "fuse", "breaker", "terminal", "fused terminal", "knife terminal", "through a plant", "both", "permit", "either", "damper"]);
    // A damper has the one end switch, so it's in one place.
    if (which === "damper" && this.panel.plant.has("damper")) which = "field";
    this.say(which);
    switch (which) {
      case "another output's":
        return (this.relay("K2", "DO:2"), "N:K2");
      case "proven":
        return (this.relay("K3", "F:proven"), "K:K3");
      case "fault":
        return (this.relay("K4", "F:fault"), "N:K4");
      case "both":
        return (this.relay("K6", inLine("DO:2", "F:other")), "N:K6");
      case "permit":
        return (this.relay("K9", "DO:4"), "K:K9");
      case "either":
        return (this.relay("K10", beside("F:a", "F:b")), "K:K10");
      case "damper":
        this.panel.driven("damper", this.dice.pick<Net>(["DO:2", "DO:4", inLine("DO:4", "OL:damper")]));
        return "F:damper";
      case "field":
        return `F:direct${n}`;
      case "field, closed":
        return `G:closed${n}`;
      case "stop":
        return `ES:${n}`;
      case "overload":
        return `OL:${n}`;
      case "through a plant":
        return `THRU:link${n}`;
      default:
        return { fuse: "FUSE", breaker: "MCB", terminal: "T", "fused terminal": "TF", "knife terminal": "TK" }[which]!;
    }
  }
  /** Up to so many of them, one in eight on the other sheet. */
  some(most: number): Net[] {
    return Array.from({ length: this.dice.upTo(most) }, () => {
      const x = this.item();
      const far = this.dice.chance(0.12);
      this.say(far && "carried to another sheet");
      return far ? { far: x } : x;
    });
  }
  /** In three panels of ten, a thing or two more that's still to do, and nothing to do with it. */
  andBeside(): void {
    if (!this.dice.chance(0.3)) return;
    for (let n = 1 + this.dice.upTo(2); n > 0; n--) {
      const x = this.dice.pick(BESIDE);
      this.say(x);
      this.panel.beside(x);
    }
  }
  /** Some of the plant's contacts follow an output or a relay, as a damper's end switch does its drive. */
  follow(but: readonly string[] = []): void {
    for (const [name, item] of this.panel.plant) {
      const q = item.points?.[0];
      if (q?.form !== "contact" || item.points!.length > 1 || but.includes(name) || !this.dice.chance(0.2)) continue;
      const relays = [...this.panel.coils.keys()];
      const what = this.dice.chance(0.6) || !relays.length ? `DO:${this.dice.pick(CHANNELS)}` : `K:${this.dice.pick(relays)}`;
      const on = this.dice.chance(0.8);
      q.follows = [{ ref: what.startsWith("DO:") ? pointRef(this.panel.outputs.id, what.replace(":", "")) : this.panel.coils.get(what.slice(2))!.id, on }];
      this.panel.follows.set(name, `${on ? "IS" : "ISNT"}:${what}`);
      this.say(`${name} ${on ? "follows" : "is off with"} ${what}`);
    }
  }
}
/** What the judges make of it. */
function judge(m: Maker, turn: string[], watched: Watched[], lines: Net[], race = false): { hand: ByHand; ways: Ways; buzzes: boolean; apart: boolean; states: number } {
  const hand = new ByHand(m.panel, [...watched, ...lines.map((net) => ({ net, ref: "" }))], race);
  const ways = hand.ways(turn, watched);
  const sim = bySimulate(m.panel, hand, turn, watched);
  return { hand, ways, buzzes: hand.buzzes > 0 || sim.odd > 0, apart: !sameWays(ways, sim.ways), states: sim.states };
}

/** An output to a plant's input, volt-free or powered. */
export function outputs(seed: number): Drawn {
  const d = new Dice(seed);
  // A universal channel's an output as the points on it have it: all of them volt-free, or all powered.
  const any = d.chance(0.1);
  const kind: OutputKind = any ? d.pick(["universal", "universal volts"]) : d.pick(["contact", "contact", "contact", "changeover", "changeover", "shared", "volts", "volts"]);
  const panel = new Panel(kind, () => d.chance(0.3), d.chance(0.3));
  const m = new Maker(panel, d);
  m.say(`outputs: ${kind}`);
  const { fromCommon } = panel;
  const style = d.pick(["relay", ...(kind === "universal" ? [] : ["direct"]), "two", "three", "stops", "stops twice", ...(fromCommon ? [] : ["latched"]), ...(kind === "changeover" ? ["closed", "closed"] : []), "hand-off-auto", "hand-off-auto on the coil", "either", "either on the coil", "both", "one works two", "locked out", "changeover"]);
  m.say(style);
  const powered = any ? kind === "universal volts" : (fromCommon && style === "direct") || d.chance(0.5);
  m.say(powered ? "powered" : "volt-free");
  const onCoil = m.some(2);
  let [before, after] = [m.some(2), m.some(1)];
  if (fromCommon && style === "direct") [before, after] = [[], [...before, ...after]];
  if (d.chance(0.25)) (m.say("a switched rail"), panel.switchRail(d.pick<Net>(["F:rail", "ES:rail", inLine("F:rail", "FUSE"), "PB:reset"])));
  const k1 = (...more: Net[]) => m.relay("K1", inLine("DO:1", ...onCoil, ...more));
  const core = ((): Net => {
    switch (style) {
      case "direct":
        return "DO:1";
      case "closed":
        return "DN:1";
      case "two":
        return (k1(), m.relay("K7", "K:K1"), "K:K7");
      case "three":
        return (k1(), m.relay("K7", "K:K1"), m.relay("K8", "K:K7"), "K:K8");
      case "stops":
        return (k1(), "N:K1");
      case "stops twice":
        return (k1(), m.relay("K7", "N:K1"), "N:K7");
      case "latched":
        return (m.relay("K1", inLine(beside("DO:1", "K:K1"), ...onCoil, "ES:latch")), "K:K1");
      case "hand-off-auto":
        return (k1(), beside("SEL:1", inLine("SEL:2", "K:K1")));
      case "hand-off-auto on the coil":
        return (m.relay("K1", inLine(beside("SEL:1", fromCommon ? inLine("DO:1", "SEL:2") : inLine("SEL:2", "DO:1")), ...onCoil)), "K:K1");
      case "either":
        return (k1(), m.relay("K5", "DO:3"), beside("K:K1", "K:K5"));
      case "either on the coil":
        return (m.relay("K1", inLine(beside("DO:1", "DO:3"), ...onCoil)), "K:K1");
      case "both":
        return (k1(), m.relay("K5", "DO:3"), inLine("K:K1", "K:K5"));
      case "one works two":
        return (k1(), m.relay("K7", "DO:1"), inLine("K:K1", "K:K7"));
      case "locked out":
        // Neither a timer, as by hand there's no telling which of the two is the quicker.
        return (m.relay("K1", inLine("DO:1", ...onCoil, "N:K5"), true), m.relay("K5", inLine("DO:3", "N:K1"), true), "K:K1");
      case "changeover":
        return (k1(), m.relay("K5", "DO:3"), d.chance(0.4) ? { co: "K5", yes: "F:hand", no: "K:K1" } : inLine("K:K1", "N:K5"));
      default:
        return (k1(), "K:K1");
    }
  })();
  let line = inLine(...before, core, ...after);
  if (d.chance(0.2) && !(fromCommon && style === "direct")) (m.say("a fire override"), m.relay("KO", "F:override"), (line = beside(line, "K:KO")));

  // The plant, and its line wired, with a contact in its return in some.
  const fan = panel.add("fan", [powered ? { name: "Enable", form: "powered-in", roles: { A: "signal", B: "return" }, signal: "24 V DC" } : { name: "Enable", form: "dry-in", roles: { A: "common", B: "input" } }], "EF");
  const view = panel.view(fan, [118, 74]);
  const back: Net = powered && d.chance(0.25) ? (m.say("a contact in the return"), d.pick<Net>(["F:ret", "G:ret"])) : inLine();
  panel.wireRelays();
  const mains = powered && !fromCommon && d.chance(0.2) ? (m.say("fed from the mains"), panel.mains()) : undefined;
  if (powered) {
    panel.join(panel.run(line, mains?.live ?? panel.live()), [view.id, "A"]);
    panel.join(panel.run(back, [view.id, "B"]), mains?.back ?? panel.back());
  } else {
    const [a, b] = d.chance(0.3) ? ["B", "A"] : ["A", "B"];
    panel.join(panel.run(line, [view.id, a!]), [view.id, b!]);
  }
  m.follow();
  m.andBeside();

  // Some of the outputs are another plant's already: not drawn yet, drawn on the one it's on, or on another by mistake.
  const point = fan.points![0]!;
  const channel = (n: number) => `DO${n}`;
  const theirs = new Set<string>();
  const taken = new Set<string>();
  /** One that's been put on another's by mistake, and the channel it's on. */
  let wrongly: { item: PlantItem; on: string } | undefined;
  const other = (n: number): PlantItem => {
    const it = addPlant(panel.project, "", `Else ${n}`, ["A", "B"], { prefix: "EF", points: [any && powered ? { name: "Enable", form: "powered-in", pins: ["A", "B"], roles: { A: "signal", B: "return" } } : { name: "Enable", form: "dry-in", pins: ["A", "B"], roles: { A: "common", B: "input" } }] });
    it.points![0]!.channel = { module: panel.outputs.id, point: channel(n) };
    taken.add(channel(n));
    return it;
  };
  if (any) {
    for (const n of [2, 3, 4]) (other(n), theirs.add(channel(n)));
    point.channel = { module: panel.outputs.id, point: channel(1) };
  } else if (d.chance(0.4)) {
    const n = d.pick(CHANNELS);
    const how = fromCommon || ["direct", "closed"].includes(style) ? "not drawn" : d.pick(["not drawn", "not drawn", "right", "wrong"]);
    m.say(`${channel(n)} another's, ${how}`);
    const it = other(n);
    if (how === "wrong") wrongly = { item: it, on: channel(n) };
    else theirs.add(channel(n));
    if (how !== "not drawn") {
      const by = how === "right" ? n : d.pick(CHANNELS.filter((x) => x !== n));
      const v = panel.view(it, [134, 60]);
      panel.relay("KE", `DO:${by}`);
      panel.wireRelays();
      panel.join(panel.run("K:KE", [v.id, "A"]), [v.id, "B"]);
    }
  }
  const turn = CHANNELS.map((n) => `DO:${n}`);
  const watched: Watched[] = [{ net: inLine(line, back), offRail: powered && !mains && panel.railed, ref: pointRef(fan.id, "Enable") }];
  const judged = judge(m, turn, watched, [line, back], style === "locked out");
  const quicker = style !== "locked out" ? undefined : (c: string) => c === "DO3" && new ByHand(panel, watched, false, "K5").ways(["DO:3"], watched).off.size > 0;
  const names = (w: Set<string>) => new Set([...w].map((k) => k.slice(0, k.indexOf(">")).replace(":", "")));
  const [on, off] = [names(judged.ways.on), names(judged.ways.off)];
  // Put on another's by mistake, it may be brought on by that one after all: through the rail they both come off, or a wire they
  // share, which the nets it was asked for don't say. So by Simulate alone.
  if (wrongly && names(bySimulate(panel, judged.hand, [wrongly.on.replace("DO", "DO:")], [{ net: "K:KE", ref: pointRef(wrongly.item.id, "Enable") }]).ways.on).size) theirs.add(wrongly.on);
  // Its own: what brings it on, and with that whatever's own contact is in its line; with none, what it's worked the other way about by.
  const mine = (w: Set<string>) => [...w].filter((c) => !theirs.has(c));
  const inIt = new Set(leavesOf(line).concat(leavesOf(back)).filter((x) => /^D[ON]:/.test(x)).map((x) => `DO${x.slice(3)}`));
  const own = new Set(mine(on).length ? [...mine(on), ...mine(off).filter((c) => inIt.has(c))] : mine(off));
  return { panel, plant: fan, point, module: panel.outputs, channels: CHANNELS.map(channel).filter((c) => !taken.has(c)), own, on, off, inIt, did: m.did, ...(quicker ? { quicker } : {}), ...judged };
}

/** A plant's contact, or a voltage it gives, to an input. */
export function inputs(seed: number): Drawn {
  const d = new Dice(seed);
  const panel = new Panel("contact", () => d.chance(0.3), d.chance(0.3));
  const m = new Maker(panel, d);
  const volts = d.chance(0.2);
  const wet = volts || d.chance(0.35);
  const any = !volts && d.chance(0.25);
  m.say(any ? "universal inputs" : wet ? "inputs that take a voltage" : "volt-free inputs");
  const di = any
    ? panel.addSignals("uio", { ids: "I C", group: "DI#", form: "analogue-in", shared: "C", shareBy: 4, roles: { I: "signal", C: "return" } })
    : panel.addSignals("di", wet ? { ids: "I C", group: "DI#", form: "powered-in", shared: "C", shareBy: 4, roles: { I: "signal", C: "return" } } : { ids: "I C", group: "DI#", form: "dry-in", shared: "C", shareBy: 4, roles: { I: "input", C: "common" } });
  const closed = !volts && d.chance(0.4);
  const src = volts ? "P:src" : closed ? "G:src" : "F:src";
  const style = d.pick(["direct", "relay", "two", "relay, closed", "two, closed"]);
  m.say(style);
  m.say(volts ? "gives a voltage" : closed ? "closed at rest" : "open at rest");
  let chain = inLine(...(volts ? [] : m.some(1)), src, ...m.some(1));
  if (!volts && d.chance(0.3)) (m.say("another beside it"), (chain = beside(chain, d.pick<Net>(["F:also", inLine("F:also", "FUSE")]))));
  let line = chain;
  let third: Net | undefined;
  if (style !== "direct") {
    m.relay("K1", chain);
    if (style.startsWith("two")) m.relay("K7", "K:K1");
    line = inLine(...m.some(1), `${style.endsWith("closed") ? "N" : "K"}:${style.startsWith("two") ? "K7" : "K1"}`, ...m.some(1));
    third = "K:K1";
  }
  panel.wireRelays();
  // Each to its input: fed for one that takes a voltage; else from the common and back, or the two of them on one rail.
  const volt = wet && !any;
  const onRail = !volt && d.chance(0.4);
  m.say(onRail && "its common on a rail");
  if (volt || onRail) panel.join(panel.signalAt(1, "back"), panel.back());
  // What they're fed from off a rail of its own in some, switched by the contact's own relay as often as not, and watched by an input.
  const switched = volt && d.chance(0.4) ? d.pick<Net>(["F:rail", "ES:rail", ...(style === "direct" ? [] : ["K:K1", "K:K1"])]) : undefined;
  const watched = !!switched && d.chance(0.5);
  if (switched) (m.say(`a switched rail, ${switched === "K:K1" ? "by its own relay" : "by another"}${watched ? ", watched" : ""}`), panel.switchRail(switched));
  const into = (net: Net, n: number) => panel.join(panel.run(net, volt ? panel.live() : onRail ? panel.back() : panel.signalAt(n, "back")), panel.signalAt(n, "sig"));
  // One that only its rail's wired to, in some: its own where nothing nearer is.
  const alone = switched === "K:K1" && d.chance(0.3);
  m.say(alone && "nothing of it but the rail");
  const lines: (Net | undefined)[] = [alone ? undefined : line, "F:second", alone ? undefined : third, watched ? inLine() : undefined];
  lines.forEach((net, i) => net && into(net, i + 1));
  m.follow(["src"]);
  m.andBeside();
  const item = panel.plant.get("src")!;
  const point = item.points![0]!;
  const names = CHANNELS.map((n) => `DI${n}`);
  // A universal one's what the point on it makes it, so each is looked at with the point there.
  const judged = { ways: { on: new Set<string>(), off: new Set<string>() }, buzzes: false, apart: false, states: 0 };
  for (const i of any ? [0, 1, 2, 3] : [-1]) {
    if (i >= 0) point.channel = { module: di.id, point: names[i]! };
    const of = lines.flatMap((net, j): (Watched & { i: number })[] => (net && (i < 0 || i === j) ? [{ net, offRail: !!switched, ref: pointRef(di.id, names[j]!), i: j }] : []));
    const turn = volts ? "P:src" : "F:src";
    const x = judge(m, [turn], of, lines.filter((n): n is Net => !!n));
    for (const k of ["on", "off"] as const) for (const w of x.ways[k]) judged.ways[k].add(names[of[Number(w.slice(w.indexOf(">") + 1))]!.i]!);
    judged.buzzes ||= x.buzzes;
    judged.apart ||= x.apart;
    judged.states += x.states;
  }
  delete point.channel;
  const { on, off } = judged.ways;
  // Its own: those it makes any odds to, but by the rail alone; with none, one that watches the rail.
  const any_ = names.filter((n) => on.has(n) || off.has(n));
  const near = any_.filter((n) => panel.has(lines[names.indexOf(n)]!, /^[FGP]:src$/));
  const own = new Set(near.length ? near : any_.filter((n) => !leavesOf(lines[names.indexOf(n)]!).length));
  return { panel, plant: item, point, module: di, channels: names, own, on, off, byRail: !near.length, did: m.did, buzzes: judged.buzzes, apart: judged.apart, states: judged.states };
}

/** An analogue output to a plant's input: straight, through contacts, changed over, or given up to a fixed one on a fire. */
export function signalsOut(seed: number): Drawn {
  const d = new Dice(seed);
  const panel = new Panel("contact", () => d.chance(0.3), d.chance(0.3));
  const m = new Maker(panel, d);
  const any = d.chance(0.25);
  m.say(any && "universal outputs");
  const ao = panel.addSignals(any ? "uio" : "ao", { ids: "S RET", group: "AO#", form: any ? "analogue-in" : "analogue-out", roles: { S: "signal", RET: "return" } });
  const style = d.pick(["straight", "switched", "two", "changeover", "override", "never"]);
  m.say(style);
  const worked = (): Net => d.pick<Net>(["F:run", "SEL:2", "DO:1", "DO:2"]);
  if (style !== "straight") m.relay("K1", inLine(worked(), ...m.some(1)));
  if (style === "two") m.relay("K7", worked());
  if (style === "never") m.relay("K7", "K:K1");
  if (style === "override") m.relay("KO", "F:override");
  const two = d.chance(0.5);
  const core = ((): Net => {
    switch (style) {
      case "switched":
        return inLine("AO:1", "K:K1");
      case "two":
        return inLine("AO:1", "K:K1", "K:K7");
      case "never":
        return inLine("AO:1", "K:K1", "N:K7");
      case "changeover":
        return two && !any ? { co: "K1", yes: "AO:1", no: "AO:2" } : any ? inLine("AO:1", "K:K1") : beside(inLine("AO:1", "K:K1"), inLine("AO:2", "N:K1"));
      case "override":
        return two ? { co: "KO", yes: "FUSE", no: "AO:1" } : beside(inLine("AO:1", "N:KO"), inLine("K:KO", "FUSE"));
      default:
        return "AO:1";
    }
  })();
  const line = inLine(core, d.chance(0.3) && "T", d.chance(0.15) && "F:direct", d.chance(0.2) && { far: "T" });
  const fan = panel.add("fan", [{ name: "Speed", form: "analogue-in", roles: { A: "signal", B: "return" }, signal: "Voltage" }], "EF");
  const view = panel.view(fan, [118, 74]);
  panel.wireRelays();
  panel.join(panel.run(line, panel.live()), [view.id, "A"]);
  for (const n of CHANNELS) panel.join(panel.signalAt(n, "back"), panel.back());
  const back: Net = d.chance(0.15) ? (m.say("a contact in the return"), "F:ret") : inLine();
  panel.join(panel.run(back, [view.id, "B"]), panel.back());
  m.follow();
  m.andBeside();
  const point = fan.points![0]!;
  if (any) point.channel = { module: ao.id, point: "AO1" };
  const turn = CHANNELS.map((n) => `AO:${n}`);
  const judged = judge(m, turn, [{ net: inLine(line, back), ref: pointRef(fan.id, "Speed") }], [line, back]);
  // A signal's its channel's where there's a way for it through the contacts between, whatever's in the return.
  const alone = new ByHand(panel, [{ net: line, ref: "" }]).ways(turn, [{ net: line, ref: "" }]);
  const on = new Set([...alone.on].map((k) => k.slice(0, k.indexOf(">")).replace(":", "")));
  return { panel, plant: fan, point, module: ao, channels: any ? ["AO1"] : CHANNELS.map((n) => `AO${n}`), own: on, on, off: new Set(), did: m.did, ...judged };
}

/** An analogue sensor to a controller's input: straight, through contacts, or one of two picked by a relay. */
export function signalsIn(seed: number): Drawn {
  const d = new Dice(seed);
  const panel = new Panel("contact", () => d.chance(0.3), d.chance(0.3));
  const m = new Maker(panel, d);
  const any = d.chance(0.25);
  m.say(any && "universal inputs");
  const ai = panel.addSignals(any ? "uio" : "ai", { ids: "I C", group: "AI#", form: any ? "dry-in" : "analogue-in", shared: "C", shareBy: 4, roles: any ? { I: "input", C: "common" } : { I: "signal", C: "return" } });
  for (const name of ["one", "two"]) panel.add(name, [{ name: "Signal", form: "analogue-out", roles: { "1": "signal", "2": "return" }, signal: "Voltage" }], "B");
  const style = d.pick(["straight", "switched", "either"]);
  m.say(style);
  if (style !== "straight") m.relay("K1", inLine(d.pick<Net>(["F:run", "SEL:2", "DO:1"]), ...m.some(1)));
  const core: Net = style === "straight" ? "S:one" : style === "switched" ? inLine("S:one", "K:K1") : beside(inLine("S:one", "K:K1"), inLine("S:two", "N:K1"));
  const line = inLine(core, d.chance(0.3) && "T", d.chance(0.15) && "TF", d.chance(0.15) && { far: "T" });
  panel.wireRelays();
  const from: Ref = panel.live();
  panel.join(panel.run(line, from), panel.signalAt(1, "sig"));
  const second = style !== "either";
  if (second) panel.join(panel.run("S:two", from), panel.signalAt(2, "sig"));
  for (const name of ["one", "two"]) panel.join([panel.view(panel.plant.get(name)!).id, "2"], panel.signalAt(1, "back"));
  m.follow();
  m.andBeside();
  const item = panel.plant.get("one")!;
  const point = item.points![0]!;
  if (any) point.channel = { module: ai.id, point: "AI1" };
  const judged = judge(m, ["S:one"], [{ net: line, ref: pointRef(ai.id, "AI1") }, ...(second && !any ? [{ net: "S:two" as Net, ref: pointRef(ai.id, "AI2") }] : [])], [line]);
  delete point.channel;
  const on = new Set([...judged.ways.on].map((k) => `AI${Number(k.slice(k.indexOf(">") + 1)) + 1}`));
  return { panel, plant: item, point, module: ai, channels: CHANNELS.map((n) => `AI${n}`), own: on, on, off: new Set(), did: m.did, ...judged };
}

export const KINDS = { outputs, inputs, "signals out": signalsOut, "signals in": signalsIn } as const;
export type Kind = keyof typeof KINDS;
