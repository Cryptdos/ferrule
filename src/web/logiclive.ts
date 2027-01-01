/**
 * The *Logic* window while Simulate runs (v0.9 E866, ruled on the board 31 Dec 2026, 19:59 to 21:15): a block is as its own contact
 * is on the sheet, one that's off says what it's waiting on, down to what's worked by hand, and a press works it as its part on the
 * sheet would be. It reads Simulate and works it by the same hands, and has nothing of its own.
 */
import { lineFor } from "../core/logicask";
import { holds, isNow, keepsOff, outNow, soNow, type Line, type Logic, type Out, type Term } from "../core/logic";
import { settle, type Circuit, type SimState } from "../core/sim";
import { partTag } from "../core/tags";
import { pieceAt } from "./logiclayout";
import type { Listed } from "./logicrows";

/** What Simulate's worked by, on the sheet and in its panel. */
export interface Hands {
  readonly circuit: Circuit;
  readonly state: SimState;
  isInput(id: string): boolean;
  isPress(id: string): boolean;
  isOn(id: string): boolean;
  value(id: string): number;
  flagOf(id: string): "run" | "now" | undefined;
  operate(id: string, back?: boolean): void;
  hold(id: string, down: boolean): void;
  flag(id: string): void;
}
/** What one that's off is waiting on: what's to be worked, what's open that's closed as things start, and flags to let go. */
interface Needs { terms: Term[]; open: string[]; flags: string[] }
const NONE: Needs = { terms: [], open: [], flags: [] };
const some = (n: Needs) => n.terms.length + n.open.length + n.flags.length > 0;

/** What a state is but for its clock: the same while a timer runs and nothing else has moved. */
export const stillOf = (s: SimState): string => JSON.stringify([s.inputs, s.energised, s.flags, s.timed, s.lamps, s.live, s.returns]);

/** The window's answers for Simulate as it stands. Made anew with each change of it. */
export function liveOf(v: Listed, sim: Hands) {
  const { circuit: c, state: s } = sim;
  const is = soNow(v.logic, c, s);
  const on = (o: Out) => outNow(v.logic, s, o);
  const tagOf = (id: string) => v.speak.thing(id)?.tag || (v.at.has(id) ? partTag(v.at.get(id)!.e, v.project) : "") || "It";
  /** A relay in it that's flagged by hand: its contact's as that has it, whatever the thing it stands for is doing (19:59). */
  const flagged = (t: Term) => (t.via ?? (t.kind === "relay" || t.kind === "timer" ? [t.ref] : [])).find((r) => sim.flagOf(r));
  const opens = new Map<string, string[]>();
  /** What's open that's closed as things start, a breaker or a fuse, where closing it would do. */
  const openFor = (o: Out): string[] => opens.get(o.ref) ?? (opens.set(o.ref, lookFor(o)), opens.get(o.ref)!);
  const lookFor = (o: Out): string[] => {
    const open = c.inputs.filter((i) => i.initial === 1 && (s.inputs[i.el] ?? 1) === 0).map((i) => i.el);
    const does = (els: string[]) => outNow(v.logic, settle(c, { ...s, inputs: { ...s.inputs, ...Object.fromEntries(els.map((e) => [e, 1])) } }), o);
    const one = open.filter((e) => does([e]));
    return one.length ? one : open.length > 1 && does(open) ? open : [];
  };
  /** A thing that's as it's asked to be, its relay out all the same: what's open that leaves that with no feed. */
  const unfed = (t: Term): string[] => {
    const { via, viaOn, ...own } = t;
    return via?.length && viaOn && !is(t) && isNow(c, s, own) ? openFor({ ref: via[0]!, kind: "relay" }) : [];
  };
  /** One that's worked by others in its turn. */
  const worksOn = (t: Pick<Term, "kind">) => t.kind === "rail" || t.kind === "relay" || t.kind === "timer";
  const known = new Map<string, Needs>();
  const needs = (t: Pick<Term, "kind" | "ref">, seen: readonly string[] = []): Needs => {
    if (seen.includes(t.ref)) return NONE;
    const had = seen.length ? undefined : known.get(t.ref);
    if (had) return had;
    const l = lineFor(v.logic, t.ref);
    const off = l ? keepsOff(l.when, is) : [];
    const each = off.map((p): Needs => {
      const q = pieceAt(l!.when, p) as Term;
      const f = flagged(q);
      if (f) return { ...NONE, flags: [f] };
      const shut = unfed(q);
      if (shut.length) return { ...NONE, open: shut };
      const n = worksOn(q) && q.on ? needs(q, [...seen, t.ref]) : NONE;
      return some(n) ? n : { ...NONE, terms: [q] };
    });
    const all: Needs = off.length
      ? { terms: each.flatMap((n) => n.terms).filter((q, i, a) => a.findIndex((x) => x.ref === q.ref) === i), open: [...new Set(each.flatMap((n) => n.open))], flags: [...new Set(each.flatMap((n) => n.flags))] }
      : { ...NONE, open: openFor(l?.out ?? { ref: t.ref, kind: "rail" }) };
    if (!seen.length) known.set(t.ref, all);
    return all;
  };
  const waits = (t: Term) => worksOn(t) && t.on && !is(t);
  /** What one that's off is waiting on, where that's not the thing itself. */
  const waiting = (t: Term): Needs => (waits(t) ? needs(t) : { ...NONE, open: unfed(t) });
  /** A switch turned to the nearest position that does, the short way along its face, as a hand turns it (21:15): *Auto* from *0* never passes through *Hand*. */
  const turnTo = (ref: string, does: (v: number) => boolean): void => {
    const face = c.inputs.find((x) => x.el === ref)?.face ?? Array.from({ length: v.by.positions(ref) }, (_, k) => k);
    const at = () => Math.max(0, face.indexOf(sim.value(ref)));
    const to = face.flatMap((p, k) => (does(p) ? [k] : [])).sort((a, b) => Math.abs(a - at()) - Math.abs(b - at()))[0];
    // Which way a plain step goes is the switch's own: the other, where that's not the way.
    for (let n = 0; to !== undefined && at() !== to && n < face.length; n++) sim.operate(ref, (sim.state.steps?.[ref] ?? (at() > 0 ? -1 : 1)) !== (to > at() ? 1 : -1));
  };
  /** Put as it's asked to be, as it stands by then: one worked before it may have done it. */
  const put = (t: Term): void => {
    const so = soNow(v.logic, c, sim.state)(t);
    if (t.kind === "switch") turnTo(t.ref, (p) => !!t.at?.includes(p));
    else if (sim.isPress(t.ref)) sim.hold(t.ref, !so !== sim.isOn(t.ref));
    else if (sim.isInput(t.ref) && !so) sim.operate(t.ref);
  };

  return {
    is,
    on,
    /** How a coil's flagged, where it is. */
    flagOf: (ref: string) => sim.flagOf(ref),
    /** Whether a piece of a line is so, by its place. */
    so: (x: Logic) => (path: string): boolean => { const q = pieceAt(x, path); return !!q && holds(q, is); },
    /** What's holding a line off, by its place. */
    holding: (x: Logic): ReadonlySet<string> => new Set(keepsOff(x, is)),
    /** It's lit by a lamp test, and by nothing else. */
    tested: (l: Line): boolean => !!l.out.test && on(l.out) && !holds(l.when, is) && holds(l.out.test, is),
    /** Said on a block in place of its contact: that it's flagged, or what it's waiting on, *wants PU-01 healthy*. A press does it (20:08). */
    wants: (t: Term): string => {
      const f = flagged(t);
      if (f) return `${tagOf(f)} flagged`;
      const n = waiting(t);
      const said = [n.terms.length ? v.speak.words(n.terms) : "", ...n.open.map((e) => `${tagOf(e)} closed`), ...n.flags.map((e) => `${tagOf(e)}'s flag off`)].filter(Boolean).join(" and ");
      return said ? `wants ${said}` : "";
    },
    /** Everything it asks for so, and still off: what's open in its wires. */
    open: (l: Line): { id: string; tag: string }[] => (l.when.op !== "never" && holds(l.when, is) && !on(l.out) ? openFor(l.out).map((id) => ({ id, tag: tagOf(id) })) : []),
    /**
     * A block pressed, worked: a flag let go; a switch put there, or, there already, back to where it's drawn (off it, where
     * that's where it's drawn); a button or a point the other way; what one that's off is waiting on, done. Whether anything was.
     */
    press: (t: Term): boolean => {
      if (t.missing) return false;
      const f = flagged(t);
      if (f) return sim.flag(f), true;
      if (t.kind === "switch") {
        const rest = c.inputs.find((x) => x.el === t.ref)?.initial ?? 0;
        if (is(t)) turnTo(t.ref, (p) => (t.at?.includes(rest) ? !t.at.includes(p) : p === rest));
        else put(t);
        return true;
      }
      const n = waiting(t);
      if (worksOn(t) || some(n)) {
        for (const q of n.terms) put(q);
        for (const e of n.open) sim.operate(e);
        for (const e of n.flags) sim.flag(e);
        return some(n);
      }
      if (sim.isPress(t.ref)) return sim.hold(t.ref, !sim.isOn(t.ref)), true;
      return sim.isInput(t.ref) && (sim.operate(t.ref), true);
    },
  };
}
export type Live = ReturnType<typeof liveOf>;
