/**
 * The drawing's logic as Claude's tools read and ask of it (v0.9 E870): each line in words, how it stands, what's wrong with it,
 * and each *never* with whether the wiring holds it and how it would come about. Marking a line right is the user's, and nothing
 * here does it.
 */
import { asks, logicOf, throughLines, type Line } from "./logic";
import { apartSaid, askedOf, backSaid, lineFor, logicSaid, neverHolds, neverSaid, notHeldWords, otherSaid, standOf, whileOf, wiredOf, workedOf } from "./logicask";
import { lineName, speakerOf } from "./logicsaid";
import { madeOn } from "./logicwires";
import type { Never, Project, While } from "./model";
import { findThing } from "./points";
import { circuitOf } from "./sim";

export interface NeverRead {
  id: string;
  /** *R8-23 never on while R8-16 is in*. */
  asked: string;
  why?: string;
  /** Whether the wiring holds it; unset, what it's about isn't wired yet. */
  held?: boolean;
  /** Where it isn't, how it would come about. */
  how?: string;
}
export interface LineRead {
  /** What's worked. */
  thing: string;
  sheet?: number;
  /** When it's on. */
  on: string;
  /** What goes with it by itself. */
  works?: string[];
  /** The lines it's asked about in. */
  goesInto?: string[];
  keepsItselfIn?: true;
  /** As the user marked it: *right*, or that it's changed since, and how. */
  marked?: string;
  /** What the wiring does that's never meant. */
  wrong?: string[];
  nevers?: NeverRead[];
}

/** One *never*, as it stands. */
export function neverRead(project: Project, n: Never): NeverRead {
  const logic = logicOf(project);
  const l = lineFor(logic, n.ref);
  const during = whileOf(project, n);
  const s = speakerOf(project);
  const h = l && during ? neverHolds(logic, n, during, l, wiredOf(project, logic, s)) : undefined;
  return { id: n.id, asked: neverSaid(project, n), ...(n.why ? { why: n.why } : {}), ...(h ? { held: h.ok } : {}), ...(h && !h.ok ? { how: notHeldWords(s, n, during!, h) } : {}) };
}

/** A sheet's lines, a thing's, or every one; and what's asked of things nothing works yet. */
export function readLogic(project: Project, of: { sheet?: number; ref?: string } = {}): { lines: LineRead[]; notWired?: NeverRead[] } {
  const logic = logicOf(project);
  const s = speakerOf(project);
  const said = logicSaid(project);
  const by = wiredOf(project, logic, s);
  const sheet = (l: Line) => (l.out.kind === "rail" ? madeOn(project, logic, l) : s.page(l.out.ref));
  const every = [...logic.lines, ...logic.through.flatMap(throughLines)];
  const read = (l: Line): LineRead => {
    const st = standOf(project, said, l, by);
    const back = backSaid(logic, s, l);
    const wrong = [l.straight ? "wired straight to the rail it's made from: nothing switches it" : "", l.other && !l.over ? `another supply feeds it too, ${otherSaid(s, l.other)}` : "", back ? `a back-feed: it comes on too with ${back.how}; ${back.stop} stops it` : ""].filter(Boolean);
    const into = of.ref ? every.filter((x) => x.id !== l.id && asks(x.when).some((t) => t.ref === l.out.ref || t.ref === of.ref)).map((x) => lineName(s, x)) : [];
    const mine = said.never.filter((n) => lineFor(logic, n.ref)?.id === l.id);
    const at = sheet(l);
    return {
      thing: lineName(s, l),
      ...(at ? { sheet: at } : {}),
      on: s.say(l.when),
      ...(l.works.length ? { works: l.works.map((w) => `${w.on ? "" : "not "}${s.out(w.out).main}`) } : {}),
      ...(into.length ? { goesInto: [...new Set(into)] } : {}),
      ...(l.holds ? { keepsItselfIn: true as const } : {}),
      ...(st.is === "right" ? { marked: "right" } : st.is === "changed" ? { marked: `changed since it was marked right${st.apart ? `: ${apartSaid(s, st.apart)}` : ""}` } : {}),
      ...(wrong.length ? { wrong } : {}),
      ...(mine.length ? { nevers: mine.map((n) => neverRead(project, n)) } : {}),
    };
  };
  const own = of.ref === undefined ? undefined : lineFor(logic, of.ref);
  const lines = of.ref !== undefined ? (own ? [own] : []) : every.filter((l) => of.sheet === undefined || sheet(l) === of.sheet);
  const loose = of.ref !== undefined || of.sheet === undefined ? said.never.filter((n) => !lineFor(logic, n.ref) && (of.ref === undefined || n.ref === of.ref)) : [];
  return { lines: lines.map(read), ...(loose.length ? { notWired: loose.map((n) => neverRead(project, n)) } : {}) };
}

/** A thing by the name people give it, a rail's among them: *R8-23*, *HP-02 Heating*, *FCCT*. */
export function refNamed(project: Project, name: string): string | undefined {
  const n = name.trim().toLowerCase().replace(/^rail /, "");
  const s = speakerOf(project);
  const rail = project.distributions.find((d) => d.id === name) ?? project.distributions.filter((d) => s.out({ ref: d.id, kind: "rail" }).main.toLowerCase() === n)[0];
  return findThing(project, name)?.ref ?? rail?.id;
}
/** What a thing's asked about as: `worked`, what it's about; else what it's asked against, a switch's position by its name. */
export function askedNamed(project: Project, name: string, on: boolean, position?: string): { worked?: While; asked?: While } {
  const ref = refNamed(project, name);
  if (!ref) return {};
  const it = circuitOf(project).inputs.find((i) => i.el === ref);
  if (position !== undefined && it?.positions) {
    const s = speakerOf(project);
    const at = it.positions.flatMap((p, v) => ([p, s.chip({ op: "is", kind: "switch", ref, on: true, at: [v], by: [] }).main].some((x) => x.toLowerCase() === position.trim().toLowerCase()) ? [v] : []));
    return at.length ? { asked: { ref, on: true, at } } : {};
  }
  const w = { ref, on };
  const [worked, asked] = [workedOf(project, w), askedOf(project, w)];
  return { ...(worked ? { worked } : {}), ...(asked ? { asked } : {}) };
}
