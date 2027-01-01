/**
 * The *Functions* test sheet, from the logic (v0.9 E867, ruled 31 Dec 2026, 20:56 to 21:12): a row for each way each thing comes
 * on, one for what works others by itself, and one for each *never*. What the panel's tested against is its own wiring, so nobody
 * writes it out. In the drawing's order, sheet by sheet.
 *
 * Written as the logic it is ("FALSE WHEN: FAI not healthy OR ES pressed"): what's checked; what it's true when, one test as it
 * takes them all together; and what it's false when, a test each, as any one will do. One that changes nothing is linked out or
 * wired round, which a sheet of what comes on can't show by itself. A thing with two ways on has a row for each, so *neither* is
 * never written: it's each way's own falses. One that keeps itself in is tested for that too, once it's in.
 */
import { lineFor, logicSaid, neverHolds, outIn, whileOf, wiredOf } from "./logicask";
import { all, asks, holds, logicOf, type Line, type Logic, type Out, type Term } from "./logic";
import { speakerOf } from "./logicsaid";
import type { Project } from "./model";
import { circuitOf } from "./sim";

/** More ways than this and each alternative's tried with the rest at their first, not with every other. */
const MOST = 24;
/**
 * Each way a piece of logic can be so, as all it takes, in the order the current passes them. One that can't be, a switch in two
 * positions at once, isn't a way, and nor is one that comes back round through something meant for another.
 */
export function waysOf(x: Logic): Term[][] {
  const go = (q: Logic): Term[][] => {
    if (q.op === "is") return [[q]];
    if (q.op === "or") return q.of.flatMap((y, i) => (i === q.back ? [] : go(y)));
    if (q.op === "never") return [];
    if (q.op === "always") return [[]];
    const each = q.of.map(go);
    if (each.some((w) => !w.length)) return [];
    if (each.reduce((n, w) => n * w.length, 1) <= MOST) return each.reduce<Term[][]>((ws, next) => ws.flatMap((w) => next.map((v) => [...w, ...v])), [[]]);
    return [each.map((w) => w[0]!).flat(), ...each.flatMap((w, i) => w.slice(1).map((v) => each.map((o, j) => (i === j ? v : o[0]!)).flat()))];
  };
  return go(x).flatMap((w) => {
    const q = all(w);
    return q.op === "never" ? [] : [q.op === "is" ? [q] : q.op === "and" ? q.of.filter((t): t is Term => t.op === "is") : []];
  });
}

const keyOf = (t: { kind: string; ref: string }) => `${t.kind}:${t.ref}`;
const once = (l: readonly string[]) => [...new Set(l.filter(Boolean))];
/** Taken all at once: one box. */
const together = (l: readonly string[]) => (once(l).length ? `☐ ${once(l).join(" AND ")}` : "");
/** Any one of them: a box each. */
const either = (l: readonly string[]) => once(l).map((x) => `☐ ${x}`).join(" OR ");

/** *Sheet*, *Check*, *True when*, *False when*. */
export function functionRows(project: Project): string[][] {
  const logic = logicOf(project);
  const s = speakerOf(project);
  const c = circuitOf(project);
  const by = wiredOf(project, logic, s);
  const initial = new Map(c.inputs.map((i) => [i.el, i.initial]));
  const tag = (ref: string) => s.thing(ref)?.tag ?? "";
  const bms = (sub: string) => sub.replace(/^BMS (input|output|channel) /, "BMS ");
  /** What's done for one thing to be so: a switch turned, a contact worked. */
  const does = (t: Term): string => {
    const k = s.chip(t);
    if (t.kind === "switch") return `${tag(t.ref)} to ${k.main}`;
    if (t.kind === "input") return `${tag(t.ref)} ${k.main}${k.state ? ` ${k.not ? "not " : ""}${k.state}` : k.not ? " off" : ""}`.trim();
    if (t.kind === "timer") return `${k.main} ${k.not ? "not timed out" : "timed out"}`;
    if (t.kind === "relay") return `${k.main} ${k.not ? "out" : "in"}`;
    if (k.sub.startsWith("BMS ")) return `${bms(k.sub)} ${k.not ? "off" : "on"}`;
    return k.state ? `${k.main} ${k.not ? (k.has ? "no " : "not ") : ""}${k.state}` : `${k.main} ${k.not ? "off" : "on"}`;
  };
  /** And for it not to be. */
  const undone = (t: Term): string => {
    const k = s.chip(t);
    return t.kind === "rail" ? `${k.main} ${t.on ? "dead" : "live"}` : k.has && !k.not ? `${k.main} ${k.state} cleared` : does({ ...t, on: !t.on });
  };
  /**
   * Each thing a way needs that stops it, undone with the rest of it as it is, all else at rest and the thing itself in by then,
   * where it keeps itself in. A switch goes to the position it's drawn in, or the next that stops it.
   */
  const undoes = (l: Line, w: readonly Term[]): string[] => {
    const mine = new Map(w.map((t) => [keyOf(t), t]));
    const but = (k: string, v: { on?: boolean; at?: number }) => (t: Term): boolean => {
      const m = mine.get(keyOf(t));
      if (t.ref === l.out.ref) return t.on;
      if (t.at) return t.at.includes(keyOf(t) === k && v.at !== undefined ? v.at : (m?.at?.[0] ?? initial.get(t.ref) ?? 0));
      if (keyOf(t) === k && v.on !== undefined) return t.on === v.on;
      return m ? m.on === t.on : !s.odd([t]).length;
    };
    return w.flatMap((t) => {
      if (!t.at) return holds(l.when, but(keyOf(t), { on: !t.on })) ? [] : [undone(t)];
      const to = [initial.get(t.ref) ?? 0, ...Array.from({ length: by.positions(t.ref) }, (_, v) => v)].find((v) => !t.at!.includes(v) && !holds(l.when, but(keyOf(t), { at: v })));
      return to === undefined ? [] : [does({ ...t, at: [to] })];
    });
  };
  /** What's seen of one thing worked; `stays`, once it's in. */
  const seen = (o: Out, on: boolean, stays = false): string => {
    const k = s.out(o);
    const is = (a: string, b: string) => (on ? (stays ? `stays ${a}` : a) : b);
    if (o.kind === "relay") return `${k.main} ${is("in", "out")}`;
    if (o.kind === "timer") {
      const t = c.timers.get(o.ref);
      return `${k.main} ${on ? (stays ? "stays in" : t?.mode === "on" ? `times out after ${t.delay} s` : `in, ${s.timing(o.ref)}`) : "out"}`;
    }
    if (o.kind === "lamp") return `${tag(o.ref) || k.main} ${is("lit", "goes out")}`;
    if (o.kind === "rail") return `${k.main} ${is("live", "dead")}`;
    if (o.kind === "bms") return `${bms(k.sub)} ${is("on", "off")}`;
    return `${k.main} ${is("on", "off")}`;
  };
  const sheet = (ref: string, near: readonly string[] = []) => s.page(ref) ?? project.pages.find((p) => p.elements.some((e) => near.includes(e.id)))?.number ?? 0;
  const rows: { at: number; k: number; row: string[] }[] = [];
  for (const l of logic.lines) {
    // One joined by wire, or through fuses alone, has nothing in it to work.
    if (l.straight || l.fused) continue;
    const rail = l.out.kind === "rail";
    const put = (stays: boolean, yes: string, no: string) => rows.push({ at: sheet(rail ? "" : l.out.ref, asks(l.when).flatMap((t) => t.by)), k: rail ? 0 : 1, row: [once([seen(l.out, true, stays), ...l.works.map((w) => seen(w.out, w.on, stays && w.on))]).join(", "), yes, no] });
    const ways = waysOf(l.when);
    const self = (t: Term) => t.ref === l.out.ref && t.on;
    const starts = ways.filter((w) => !w.some(self));
    for (const w of starts) put(false, together(w.map(does)), either(undoes(l, w)));
    for (const w of ways.filter((x) => x.some(self))) {
      const rest = w.filter((t) => !self(t));
      const mine = new Set(rest.map((t) => `${keyOf(t)}:${t.at ?? t.on}`));
      const go = starts.flat().filter((t) => !mine.has(`${keyOf(t)}:${t.at ?? t.on}`));
      // What brought it in let go, and it's in still.
      if (go.length) put(true, `${together([...rest.map(does), ...go.map((t) => (t.at ? does({ ...t, at: [initial.get(t.ref) ?? 0] }) : undone(t)))])}, once it's in`, either(undoes(l, rest)));
    }
  }
  for (const t of logic.through) {
    // The way about that lights its lamp, a fault made or a healthy one lost; with no lamp, as it's named.
    const lamp = t.effects.find((e) => e.out.kind === "lamp");
    const on = lamp ? lamp.on : true;
    const cause = on ? t.cause : { ...t.cause, on: false };
    const at = t.effects.map((e) => sheet(e.out.ref, e.by)).filter(Boolean);
    rows.push({ at: at.length ? Math.min(...at) : 0, k: 2, row: [once(t.effects.map((e) => seen(e.out, e.on === on))).join(", "), together([does(cause)]), either([undone(cause)])] });
  }
  for (const n of logicSaid(project).never) {
    const l = lineFor(logic, n.ref);
    const during = whileOf(project, n);
    if (!l || !during) continue;
    // All of it at once, and nothing else that's tried changes it.
    const told = `${together(during.map(does))}, whatever else is tried${neverHolds(logic, n, during, l, by).ok ? "" : " (not held by the wiring yet)"}`;
    rows.push({ at: sheet(n.ref), k: 3, row: n.always ? [seen(outIn(l, n.ref), true), told, ""] : [seen(outIn(l, n.ref), true), "", told] });
  }
  return rows.sort((a, b) => a.at - b.at || a.k - b.k).map((r) => [String(r.at || ""), ...r.row]);
}
