/**
 * What's been said of the drawing's logic (v0.9 E864, E865): a line that's *right* is held as it was read, and comes back when
 * the wiring makes it something else; and what a thing must never be on during is asked of the wiring as it stands, or before
 * it's wired. One not looked at says nothing. Nothing here says how it should be wired (ruled 31 Dec 2026, 19:15: "they would
 * just update it in the draft and watch it change"). All of it is about what the wiring does, on or off, never how it's
 * drawn: a contact moved to another pole changes nothing here.
 */
import { all, any, asks, backOf, deadLines, keyOf, logicOf, outNow, shared, soNow, termFor, throughLines, tidy, type DrawnLogic, type Line, type Logic, type Out, type Term } from "./logic";
import { speakerOf, type Speaker } from "./logicsaid";
import { reasonIn, termKey, TooLong, wayWith, type State, type Wired } from "./logicsteady";
import type { LogicWas, Never, Project, ProjectLogic, While } from "./model";
import { elementById } from "./elementindex";
import { isAnalogueForm, isInputForm, parsePointRef } from "./points";
import { atRest, circuitOf, type Circuit, type SimState } from "./sim";
import { contactKind, selectorPositions } from "./symbols";
import { contactMade, masterOf } from "./xref";

export type Positions = (ref: string) => number;
/** How many positions each switch has. */
export function positionsOf(project: Project): Positions {
  const n = new Map(circuitOf(project).inputs.map((i) => [i.el, i.positions?.length ?? 2]));
  return (ref) => n.get(ref) ?? 2;
}
/** Whether what a thing's known by is there: a part on a sheet, a plant's or a module's point, a conductor. */
export function isThere(project: Project, ref: string): boolean {
  const at = parsePointRef(ref);
  if (at) return !!project.plant.find((p) => p.id === at.plant)?.points?.some((q) => q.name === at.point);
  return project.distributions.some((d) => d.id === ref) || project.pages.some((pg) => pg.elements.some((e) => e.id === ref));
}
/** What's been said, of what's there: it goes with the part it's about, and is back with it where that's undone. */
export function logicSaid(project: Project): ProjectLogic {
  const s = project.logic;
  if (!s || (!s.right.length && !s.never.length)) return { right: [], never: [] };
  const there = new Map<string, boolean>();
  const is = (ref: string) => there.get(ref) ?? (there.set(ref, isThere(project, ref)), there.get(ref)!);
  return { right: s.right.filter((x) => is(x.ref)), never: s.never.filter((x) => is(x.ref)) };
}

/** What's been said of a part that's gone taken out of the file, as it's opened: till then it's back with its part where that's undone. */
export function tidyLogic(project: Project): void {
  if (!project.logic) return;
  const left = logicSaid(project);
  if (left.right.length || left.never.length) project.logic = left;
  else delete project.logic;
}

/** A line's logic as it's kept: what it asks about alone, with none of where it's wired. */
export function wasOf(x: Logic): LogicWas {
  if (x.op === "and" || x.op === "or") return { op: x.op, of: x.of.map(wasOf) };
  return x.op === "is" ? { op: "is", kind: x.kind, ref: x.ref, on: x.on, ...(x.at ? { at: [...x.at] } : {}) } : { op: x.op };
}
/** One kept, to be held against the wiring's. */
export const fromWas = (x: LogicWas): Logic => (x.op === "is" ? { ...x, by: [] } : x.op === "and" || x.op === "or" ? { op: x.op, of: x.of.map(fromWas) } : { op: x.op });

/** What something's to be, as the logic asks about it; none where it's gone, or is nothing that can be on or off. */
export function termOf(project: Project, w: While): Term | undefined {
  const t = termFor(project, w.ref);
  if (!t) return undefined;
  if (t.kind !== "switch") return { ...t, on: w.on };
  const n = positionsOf(project)(w.ref);
  // Said on or off and no position, as an expectation had it: out of 0, or in it.
  const at = (w.at ?? Array.from({ length: n }, (_, v) => v).filter((v) => (v !== 0) === w.on)).filter((v) => v < n);
  return at.length ? { ...t, on: true, at } : undefined;
}

const pointOf = (project: Project, ref: string) => { const at = parsePointRef(ref); return at && project.plant.find((p) => p.id === at.plant)?.points?.find((q) => q.name === at.point); };
/**
 * A thing as it's asked against: a relay's or a switch's contact is that relay in or out, that switch in the positions it's made in;
 * a lamp is nothing to ask against.
 */
export function askedOf(project: Project, c: While): While | undefined {
  const el = elementById(project, c.ref);
  if (!el) return pointOf(project, c.ref) || project.distributions?.some((d) => d.id === c.ref) ? c : undefined;
  if (el.symbol === "lamp") return undefined;
  const master = masterOf(project, el)?.el;
  if (!master) return c;
  if (master.symbol !== "selector") return { ref: master.id, on: (el.symbol === "contact" && contactKind(el) === "nc") !== c.on };
  const made = contactMade(project, el);
  const at = Array.from({ length: Number(selectorPositions(master)) }, (_, v) => v).filter((v) => made.includes(v) === c.on);
  return at.length ? { ref: master.id, on: true, at } : undefined;
}
/**
 * A thing as it's asked about, where the wiring can work it: a relay, by its coil or a contact, a lamp, a rail, a plant's or a
 * controller's input. An analogue one's there or it isn't, and has no line of its own.
 */
export function workedOf(project: Project, c: While): While | undefined {
  const el = elementById(project, c.ref);
  if (!el) { const q = pointOf(project, c.ref); return q ? (isInputForm(q.form) && !isAnalogueForm(q.form) ? c : undefined) : askedOf(project, c); }
  if (el.symbol === "lamp") return c;
  const a = askedOf(project, c);
  return a && elementById(project, a.ref)?.symbol === "coil" ? a : undefined;
}

/** What it's asked against, where all of it's still there. */
export function whileOf(project: Project, n: Never): Term[] | undefined {
  const ts = n.while.map((w) => termOf(project, w));
  return ts.every((t): t is Term => !!t) ? ts : undefined;
}

/** The other way about. */
export function not(x: Logic, positions: Positions): Logic {
  switch (x.op) {
    case "always":
      return { op: "never" };
    case "never":
      return { op: "always" };
    case "is": {
      // The relay it's said through is the other way about too.
      const turned = x.viaOn === undefined ? x : { ...x, viaOn: !x.viaOn };
      if (!x.at) return { ...turned, on: !x.on };
      const at = Array.from({ length: positions(x.ref) }, (_, v) => v).filter((v) => !x.at!.includes(v));
      return at.length ? { ...turned, at } : { op: "never" };
    }
    case "and":
      return any(x.of.map((q) => not(q, positions)), positions);
    case "or":
      return all(x.of.map((q) => not(q, positions)));
  }
}

/** What something worked is asked about as, in another's line. */
const outKey = (o: Out): string => termKey({ kind: o.kind === "relay" || o.kind === "rail" ? o.kind : "point", ref: o.ref });
/**
 * What the drawing's states are looked for by: what each thing worked is on by, as its own line or what it's worked with has
 * it, and how each is with nothing wrong. One fed by nothing yet can be either way: it's asked about before it's wired (E865).
 */
export function wiredOf(project: Project, logic: DrawnLogic, s: Speaker): Wired {
  const lines = new Map<string, Logic>();
  const put = (o: Out, x: Logic) => { const k = outKey(o); if (o.kind !== "timer" && o.kind !== "lamp" && !lines.has(k)) lines.set(k, x); };
  for (const l of [...logic.lines, ...logic.through.flatMap(throughLines)]) {
    put(l.out, l.when);
    for (const w of l.works) put(w.out, { op: "is", kind: l.out.kind as Term["kind"], ref: l.id, on: w.on, by: [] });
  }
  const inputs = new Map(circuitOf(project).inputs.map((i) => [i.el, i]));
  return { lines, positions: positionsOf(project), usual: (t) => (t.at ? (inputs.get(t.ref)?.initial ?? 0) : s.odd([{ ...t, on: true }]).length ? 0 : 1) };
}
/** The same, and nothing said of one that's too long. */
function wayOr<T>(x: () => T, long: T): T {
  try {
    return x();
  } catch (e) {
    if (e instanceof TooLong) return long;
    throw e;
  }
}

/** Where two differ as the drawing's wired: on by one and not by the other, the least that shows it. Nothing where they do the same, however they're drawn. */
export function apart(was: Logic, now: Logic, by: Wired): { on: Term[] } | { off: Term[] } | undefined {
  const why = (q: State) => [...new Map([...reasonIn(now, q, by, false), ...reasonIn(was, q, by, false)].map((t) => [termKey(t), t])).values()];
  const more = wayWith([now, not(was, by.positions)], by, why);
  if (more) return { on: more };
  const less = wayWith([was, not(now, by.positions)], by, why);
  return less ? { off: less } : undefined;
}

/**
 * A line with each relay that's to be in opened out into what brings it in (ruled 31 Dec 2026, 20:21: "this logi doesn't fully
 * describe HP-02 HEATING, as this point is also interlocked by the DPS"), so all it takes is one picture. One that's to be out
 * stays as it is, and so does one that comes round to itself.
 */
export function inFull(logic: DrawnLogic, l: Line, positions: Positions): Logic {
  const by = new Map(logic.lines.filter((x) => x.out.kind === "relay").map((x) => [x.out.ref, x]));
  const go = (q: Logic, seen: readonly string[]): Logic => {
    if (q.op === "and") return all(q.of.map((y) => go(y, seen)));
    if (q.op === "or") {
      const y = any(q.of.map((z) => go(z, seen)), positions);
      return y.op === "or" && q.back !== undefined && y.of.length === q.of.length ? { ...y, back: q.back } : y;
    }
    const x = q.op === "is" && q.kind === "relay" && q.on && !seen.includes(q.ref) ? by.get(q.ref) : undefined;
    return x ? go(x.when, [...seen, x.out.ref]) : q;
  };
  return tidy(shared(go(l.when, [l.out.ref])), positions);
}

export type Stand =
  | { is: "none" }
  | { is: "right" }
  /** It was right, and the wiring's made it something else since; `apart`, a case that shows it, where one's found. */
  | { is: "changed"; was: Logic; apart?: { on: Term[] } | { off: Term[] } };

/** How a line stands against what was said of it: by what it does, never by how it's drawn. */
export function standOf(project: Project, said: ProjectLogic, l: Line, by: Wired): Stand {
  const s = said.right.find((x) => x.ref === l.id);
  if (!s) return { is: "none" };
  const was = fromWas(s.was);
  if (keyOf(was, by.positions) === keyOf(l.when, by.positions)) return { is: "right" };
  // What's gone since is off, and in no position.
  const here = (q: Logic): Logic => (q.op === "is" ? (isThere(project, q.ref) ? q : q.at || q.on ? { op: "never" } : { op: "always" }) : q.op === "and" ? all(q.of.map(here)) : q.op === "or" ? any(q.of.map(here), by.positions) : q);
  const d = wayOr<ReturnType<typeof apart> | null>(() => apart(here(was), l.when, { ...by, before: outKey(l.out) }), null);
  return d === undefined ? { is: "right" } : { is: "changed", was, ...(d ? { apart: d } : {}) };
}

/** Not held: a way it comes about, and `blind`, whether nothing in what makes the thing looks at what it's asked against at all. */
export interface NotHeld {
  ok: false;
  how: Term[];
  blind: boolean;
  /** More goes into it than can be worked through: nothing's known of it. */
  long?: true;
}
/**
 * Whether a *never on while* holds in the wiring as it is, and if not, how it comes about. `during` is what it's asked against
 * (`whileOf`). Never on, it's not to come on over what's there already; always on, it's to be on once all's settled: a heater
 * that drops out with its fan is never on without it.
 */
export function neverHolds(logic: DrawnLogic, n: Never, during: readonly Term[], l: Pick<Line, "out" | "when">, all: Wired): { ok: true } | NotHeld {
  const by = n.always ? all : { ...all, before: outKey(l.out) };
  const so = n.always ? not(l.when, by.positions) : l.when;
  const how = wayOr<Term[] | undefined | null>(() => wayWith([...during, so], by, (q) => reasonIn(so, q, by, true).filter((t) => !during.some((w) => termKey(w) === termKey(t)))), null);
  if (how === null) return { ok: false, how: [], blind: false, long: true };
  if (!how) return { ok: true };
  const seen = comesTo(logic, l.when);
  return { ok: false, how, blind: !during.some((t) => seen.has(t.ref)) };
}
/** Everything a piece of logic comes down to, through the rails and relays in it, themselves among them. */
function comesTo(logic: DrawnLogic, x: Logic): Set<string> {
  const by = new Map(logic.lines.map((l) => [l.out.ref, l]));
  const seen = new Set<string>();
  const go = (y: Logic) => {
    for (const t of asks(y)) {
      if (seen.has(t.ref)) continue;
      seen.add(t.ref);
      for (const v of t.via ?? []) seen.add(v);
      const l = by.get(t.ref);
      if (l) go(l.when);
    }
  };
  go(x);
  return seen;
}
/**
 * Why it isn't held, in words (ruled 31 Dec 2026, 18:27, "what is the take away from this line of information"): that nothing
 * looks at it, else what still lets it. What's as it should be on a panel with nothing wrong isn't said: that's how it stands.
 */
export function notHeldWords(s: Speaker, n: Never, during: readonly Term[], h: NotHeld): string {
  if (h.long) return "more goes into it than can be worked through";
  const odd = s.how(s.odd(h.how));
  const on = n.always ? "off" : "on";
  if (h.blind) return `nothing in its wiring looks at ${s.names(during)}, so ${odd ? `it can be ${on} with ${odd}` : n.always ? "it isn't kept on" : "it stays on"}`;
  return `it's still ${on}${odd ? ` with ${odd}` : ""}`;
}
/** The same beside the line's own picture, which has what's missing drawn in it: *Not wired: it stays on*, *Not held: on with S8-19 in Hand*. */
export function notHeldShort(s: Speaker, n: Never, h: NotHeld): string {
  if (h.long) return "Too much goes into it to work through";
  const odd = s.how(s.odd(h.how));
  const on = n.always ? "off" : "on";
  return `${h.blind ? "Not wired" : "Not held"}: ${odd ? `${on} with ${odd}` : n.always ? "it isn't kept on" : "it stays on"}`;
}

/** Each of a piece of logic's terms, marked. */
const marked = (q: Logic, as: { missing: true } | { stray: true }): Logic => (q.op === "is" ? { ...q, ...as } : q.op === "and" || q.op === "or" ? { ...q, of: q.of.map((y) => marked(y, as)) } : q);
/** A line with the feed from another supply drawn in it, as another way in: what's wrong is seen beside what's right. `plain`, with no mark on it: it's wired, and can be what feeds it (v0.9 E901). */
export const withStray = (x: Logic, other: Logic | undefined, positions: Positions, plain = false): Logic => (other ? any([x, plain ? other : marked(other, { stray: true })], positions) : x);
/**
 * A line with what's asked of it and isn't in its wiring drawn where it would go (ruled 31 Dec 2026, 18:29, "it was just
 * information - not malleable to work with"): in series for *never on while*, side by side for *always on while*.
 */
export const withMissing = (x: Logic, asked: readonly { always?: true; during: readonly Term[] }[], positions: Positions): Logic =>
  asked.reduce<Logic>((y, n) => {
    const at = all(n.during.map((t) => ({ ...t })));
    const more = marked(n.always ? at : not(at, positions), { missing: true });
    return n.always ? any([y, more], positions) : all([y, more]);
  }, x);

const found = new WeakMap<DrawnLogic, Map<string, Line>>();
/** The line that says when a thing's on: its own, or that of the relay that works it alone. */
export function lineFor(logic: DrawnLogic, ref: string): Line | undefined {
  let by = found.get(logic);
  if (!by) {
    found.set(logic, (by = new Map()));
    const put = (k: string, l: Line) => void (by!.has(k) || by!.set(k, l));
    for (const l of logic.lines) put(l.out.ref, l);
    for (const l of logic.lines) for (const w of l.works) if (w.on) put(w.out.ref, l);
    for (const l of [...logic.through.flatMap(throughLines), ...deadLines(logic)]) put(l.out.ref, l);
  }
  return by.get(ref);
}

/** What a line works by the name it's asked about: itself, or what goes with it. */
export const outIn = (l: Line, ref: string): Out => (l.out.ref === ref ? l.out : (l.works.find((w) => w.out.ref === ref)?.out ?? l.out));
/**
 * Each that's come true in Simulate as it stands (v0.9 E866): what's never to be on, on with all it's asked against so; what's
 * always to be on, off with that so, once nothing's part-way through timing.
 */
export function happened(project: Project, c: Circuit, s: SimState): Never[] {
  const said = logicSaid(project).never;
  if (!said.length) return [];
  const logic = logicOf(project);
  const now = soNow(logic, c, s);
  return said.filter((n) => {
    const l = lineFor(logic, n.ref);
    const during = l && whileOf(project, n);
    if (!during || !during.every(now)) return false;
    const on = outNow(logic, s, outIn(l, n.ref));
    return n.always ? !on && atRest(c, s) : on;
  });
}
/** One in words: *R8-23 never on while R8-16 is in*. */
export function neverSaid(project: Project, n: Never): string {
  const s = speakerOf(project);
  const l = lineFor(logicOf(project), n.ref);
  const during = whileOf(project, n);
  return `${s.out(l ? outIn(l, n.ref) : { ref: n.ref, kind: "plant" }).main} ${n.always ? "always" : "never"} on while ${during ? s.whole(during) : "something that's gone"}`;
}

/**
 * What stops a back-feed, by the way it comes round (ruled 31 Dec 2026, 19:39): an NC contact of the relay whose coil it comes
 * back past, in the wire from the last thing on the way. Put there, that relay in opens the way round and nothing else: before
 * the coil itself, whichever relay's in first would keep the other out, the one that's wanted among them.
 */
export function stopFor(logic: DrawnLogic, l: Line, round: Logic): { relay?: string; after?: Term } {
  const terms = asks(round);
  const nets = (t: Term) => (t.ends ?? []).flatMap((e) => [e.a, e.b]);
  const after = terms.find((t) => nets(t).some((n) => logic.coils.get(n) === l.out.ref));
  const relay = terms.flatMap(nets).map((n) => logic.coils.get(n)).find((r) => r !== undefined && r !== l.out.ref);
  return { ...(relay ? { relay } : {}), ...(after ? { after } : {}) };
}
/** A line's back-feed in words: what it comes on with by it, and where a contact stops it. */
export function backSaid(logic: DrawnLogic, s: Speaker, l: Line): { how: string; stop: string } | undefined {
  const round = l.back ? backOf(l.when) : undefined;
  if (!round) return undefined;
  const { relay, after } = stopFor(logic, l, round);
  const what = relay ? `an NC contact of ${s.thing(relay)?.tag ?? "the other relay"}` : "a contact that's open then";
  return { how: s.how(asks(round)), stop: after ? `${what} in the wire after ${s.chip(after).main}` : `${what} in that way in` };
}

/** The case that shows a line's changed: *with Run B pressed, it's on now, and was off*. */
export function apartSaid(s: Speaker, at: { on: Term[] } | { off: Term[] }): string {
  const how = s.how(s.odd("on" in at ? at.on : at.off));
  return `${how ? `with ${how}, ` : ""}it's ${"on" in at ? "on now, and was off" : "off now, and was on"}`;
}
/** What another supply comes to a rail from, and how: *from B24 with Test pressed*. */
export function otherSaid(s: Speaker, other: Logic): string {
  const from = asks(other).filter((t) => t.kind === "rail");
  const how = s.how(s.odd(asks(other).filter((t) => t.kind !== "rail")));
  return `from ${s.names(from)}${how ? ` with ${how}` : ""}`;
}

export interface LogicFinding {
  level: "error" | "warning";
  message: string;
  /** What it's about: a part's id, a point's ref, a conductor's id. */
  ref: string;
  /** The others it's about too, where two wait on each other. */
  also?: string[];
  /** A rail's: what it's made through, for the sheet it's made on. */
  by?: string[];
}
/**
 * What Check says of the logic: a second supply that comes to a rail through a contact (v0.9 E875; one joined by wire is its
 * supplies'), a feed that comes back round (E862), a line that's changed since it was marked right, a *never* that can be.
 */
export function logicFindings(project: Project): LogicFinding[] {
  const said = logicSaid(project);
  const logic = logicOf(project);
  const s = speakerOf(project);
  const by = wiredOf(project, logic, s);
  const out: LogicFinding[] = [];
  const name = (ref: string, l?: Line) => { const o = s.out(l?.out ?? { ref, kind: "plant" }); return l?.out.kind === "rail" ? o.main : [o.main, o.sub].filter(Boolean).join(" "); };
  for (const l of logic.lines) {
    if (l.other && !l.over) out.push({ level: "error", message: `${name(l.id, l)} is fed from another supply too, ${otherSaid(s, l.other)}`, ref: l.id, by: asks(l.other).flatMap((t) => t.by) });
    const b = backSaid(logic, s, l);
    if (b) out.push({ level: "warning", message: `${name(l.id, l)} comes on by a back-feed too, with ${b.how}: ${b.stop} stops it`, ref: l.id });
  }
  for (const x of said.right) {
    const l = lineFor(logic, x.ref);
    if (!l) {
      out.push({ level: "warning", message: `${name(x.ref)} was marked right in Logic, and isn't worked by anything now`, ref: x.ref });
      continue;
    }
    const st = standOf(project, said, l, by);
    if (st.is !== "changed") continue;
    const at = st.apart;
    out.push({ level: "warning", message: l.when.op === "never" ? `${name(x.ref, l)} was marked right in Logic, and nothing brings it on now` : `${name(x.ref, l)} has changed since you marked it right${at ? `: ${apartSaid(s, at)}` : ""}`, ref: x.ref });
  }
  for (const n of said.never) {
    const l = lineFor(logic, n.ref);
    const during = whileOf(project, n);
    if (!during) {
      out.push({ level: "warning", message: `${name(n.ref, l)} is ${n.always ? "always" : "never"} on while something that's gone: take it away in Logic, or ask it again`, ref: n.ref });
      continue;
    }
    if (!l) continue;
    const h = neverHolds(logic, n, during, l, by);
    if (!h.ok) out.push({ level: h.long ? "warning" : "error", message: `${name(n.ref, l)} ${h.long ? `is ${n.always ? "always" : "never"} on` : n.always ? "isn't always on" : "can be on"} while ${s.whole(during)}: ${notHeldWords(s, n, during, h)}`, ref: n.ref });
  }
  return out;
}
