/**
 * A digital point's other wire (v0.9 E249). `wiringOf` finds the signal's: that it reaches its channel. This finds what
 * the signal needs to work, which is nowhere near as hard to leave off:
 *
 *  - an input's return reaches its channel's common, by a wire, along a rail, through a terminal, or through another of
 *    the module's commons where they're linked;
 *  - an output's contact is wired on its other side too: for a dry input, to the plant's common; for one that's given a
 *    voltage, to a supply, the plant's common being on that supply's return.
 *
 * A point that goes through a relay is looked at by the contact it lands on. It's read from the circuit Simulate runs,
 * every part in the way closed, so what's said to be missing is what would keep it from ever coming on.
 */
import type { IoPoint, PlantItem, Project } from "./model";
import { contactPins, plantCommons, pointName, signalPins } from "./points";
import { circuitOf, isOpenableTerminal, pinNode, type Circuit } from "./sim";
import { pointRef } from "./points";
import { terminalNames } from "./symbols";

/** The circuit, and what each node is joined to. */
export class Joins {
  readonly c: Circuit;
  private readonly near = new Map<string, { to: string; el: string; fixed: boolean }[]>();
  constructor(readonly project: Project) {
    this.c = circuitOf(project);
    // A knife or fused terminal opens in Simulate, and is a terminal all the same: the wire goes straight through it (E782).
    const through = new Set(project.pages.flatMap((pg) => pg.elements.filter(isOpenableTerminal).map((e) => e.id)));
    for (const l of this.c.links)
      for (const [a, b] of [[l.a, l.b], [l.b, l.a]] as const) {
        const to = { to: b, el: l.el, fixed: !!l.fixed || through.has(l.el) };
        const list = this.near.get(a);
        if (list) list.push(to);
        else this.near.set(a, [to]);
      }
  }
  /** A drawn terminal's node. */
  term(el: string, t: string): string {
    return this.c.nodes.get(`${el}:${t}`) ?? `${el}:${t}`;
  }
  /** What's joined to some nodes through every part but one (`not`), keeping out of `avoid`; or by plain joins alone. */
  reach(from: readonly string[], opts: { not?: string; avoid?: ReadonlySet<string>; fixed?: boolean } = {}): Set<string> {
    const seen = new Set(from.filter((n) => !opts.avoid?.has(n)));
    const queue = [...seen];
    for (let v = queue.pop(); v !== undefined; v = queue.pop())
      for (const n of this.near.get(v) ?? []) {
        if (n.el === opts.not || (opts.fixed && !n.fixed) || seen.has(n.to) || opts.avoid?.has(n.to)) continue;
        seen.add(n.to);
        queue.push(n.to);
      }
    return seen;
  }
}

/** A channel's reference (v0.8 E341): its Return, or its Common or 0 V, or with none its module's commons. */
export function channelRefs(module: PlantItem, ch: IoPoint): string[] {
  const own = [signalPins(ch).ret, ...ch.pins.filter((t) => ch.roles?.[t] === "common" || ch.roles?.[t] === "0v")].filter((t): t is string => !!t);
  return own.length ? [...new Set(own)] : [...plantCommons(module), ...(module.module?.commons ?? []).flat()];
}

/** The contact a point is switched by: its nodes on the signal, those on its other side, and the part it is. */
interface Switch {
  signal: string[];
  other: string[];
  part: string;
}
const overlap = (a: Iterable<string>, b: ReadonlySet<string>) => [...a].some((x) => b.has(x));

/**
 * What's missing of a digital point that reaches its channel, worded for after the point's name; undefined where it has
 * both its wires, or where its terminals don't say enough to judge. `via` is the relay contact it goes through.
 */
export function otherWire(joins: Joins, plant: PlantItem, point: IoPoint, module: PlantItem, ch: IoPoint, via?: { contact: string; relay: string }): string | undefined {
  const { project, c } = joins;
  const on = pointName(project, module, ch);
  const node = (it: PlantItem) => (t: string) => pinNode(it.id, t);
  const input = point.form === "contact" || point.form === "powered-out";
  if (!input && point.form !== "dry-in" && point.form !== "powered-in") return undefined;

  // What senses it: the channel for an input, the plant for an output; its signal and its reference.
  const [target, tp] = input ? [module, ch] : [plant, point];
  if (tp.form !== "dry-in" && tp.form !== "powered-in") return undefined;
  const refs = channelRefs(target, tp).map(node(target));
  const signalPin = signalPins(tp).sig;
  const signal = signalPin ? joins.reach([node(target)(signalPin)], { fixed: true }) : undefined;
  if (!signal || !refs.length) return undefined;

  // What switches it: a relay's contact, the plant's or the channel's own, or an output that gives its own voltage.
  let by: Switch | undefined;
  let ends: string[] = [];
  const [source, sp] = input ? [plant, point] : [module, ch];
  const what = via ? `${via.relay}'s contact` : input ? "its contact" : `${on}'s contact`;
  if (via) {
    const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === via.contact);
    ends = el ? terminalNames(el).map((t) => joins.term(el.id, t)) : [];
    by = { signal: ends.filter((n) => signal.has(n)), other: ends.filter((n) => !signal.has(n)), part: via.contact };
  } else if (sp.form === "contact") {
    const { c: common, no, nc } = contactPins(sp);
    if (!common || !(no || nc)) return undefined;
    const sides = [common, no, nc].filter((t): t is string => !!t).map(node(source));
    // The common on the signal, its other side's one of the two it closes on; one of those on it, the common.
    const theirs = signal.has(sides[0]!) ? sides.slice(1) : [sides[0]!];
    ends = sides;
    by = { signal: sides.filter((n) => signal.has(n)), other: theirs.filter((n) => !signal.has(n)), part: pointRef(source.id, sp.name) };
  } else if (sp.form === "powered-out") {
    // It gives the voltage itself, against its Return or its item's common: that's to reach the other's.
    const ret = signalPins(sp).ret;
    const mine = (ret ? [ret] : channelRefs(source, sp)).map(node(source));
    if (!mine.length || overlap(joins.reach(mine, { not: pointRef(source.id, sp.name), avoid: signal }), new Set(refs))) return undefined;
    return input ? `return doesn't reach ${on}'s common` : `common doesn't reach ${on}'s`;
  } else return undefined;
  // In series with others between it and the signal (v0.9 E894): a flow switch's contact, say, before the run relay's. It's on
  // the signal through them, every part in the way closed, and its other side's judged as any other's. A point's or a channel's
  // own contact is no different (v0.9 E927): with its common on one side of it, its signal can come round by what's between.
  if (!by.signal.length && ends.length) {
    const round = joins.reach([...signal], { not: by.part, avoid: joins.reach(refs, { fixed: true }) });
    const on = ends.filter((n) => round.has(n));
    const theirs = via || on.includes(ends[0]!) ? ends : [ends[0]!];
    if (on.length) by = { ...by, signal: on, other: theirs.filter((n) => !round.has(n)) };
  }
  // What joins them is its return or common alone, its signal left off.
  if (!by.signal.length) return input ? `signal doesn't reach ${on}: only its return does` : `signal doesn't reach ${what}: only its common does`;
  if (!by.other.length) return undefined;

  const reached = joins.reach(by.other, { not: by.part, avoid: signal });
  if (tp.form === "dry-in") {
    if (overlap(refs, reached)) return undefined;
    if (!input) return `common doesn't reach the other side of ${what}`;
    return via ? `return doesn't reach ${on}'s common: ${what} is wired on one side` : `return doesn't reach ${on}'s common`;
  }
  // One that's given a voltage: its switch's other side on a supply, and its common on that supply's return.
  const fed = c.supplies.filter((x) => c.points.get(x.el)?.form !== "analogue-out" && overlap(x.phases, reached));
  const common = joins.reach(refs, { not: by.part, avoid: signal });
  const whose = input ? `${on}'s` : "";
  if (fed.length) {
    if (fed.some((x) => !x.ret.length || overlap(x.ret, common))) return undefined;
    return input ? `contact is fed, but ${whose} common isn't on that supply's return` : "common isn't on its supply's return";
  }
  // On a rail nothing feeds yet: that the rail isn't fed is said of the rail.
  if (overlap(c.railNodes, reached)) return undefined;
  return `signal is on one side of ${what}, and the other side isn't on a supply`;
}
