/**
 * A point's dots (v0.8 E346), on its tabs in Equipment's panel: *Expectations* and *Interlocks* how many it has, and
 * Check's worst on one of them (R36: red an error, CK-25; amber a warning, CK-59; else blue, grey with none); and what's
 * still to set of it, for its cells' dots and its channel's and module's marks.
 */
import type { Finding } from "../core/checks";
import { goesTo, pointType, sensorKindsFor } from "../core/design";
import { ioTypeOf, holdsSignal } from "../core/iotype";
import { VOLTAGE_FORMS, type IoPoint, type PlantItem, type Project } from "../core/model";
import { pointVoltage } from "../core/voltage";
import { plantLabel } from "../core/ops";
import { descGaps } from "../core/descfromtag";
import { pointRef } from "../core/points";
import { type Flag, leftSaid, type Mark, markOf, plantFlags } from "./checkdots";

export type Dot = { n: number; level: "error" | "warning" | "count" | "none"; said: string };

/** One thing of a point's that's to be set (v0.9 E130): its key, its name, and whether it's set. */
type PointStep = { key: string; label: string; set: boolean };

/**
 * What a point's to be given (v0.9 E130): the one place it's counted, read by its cells' dots (`griddots.ts`), its
 * channel's and its module's marks and their hovers, so they agree.
 */
export function pointSteps(project: Project, plant: PlantItem, point: IoPoint): PointStep[] {
  const formed = point.form !== "none";
  // *IO type*, then *Signal* where it's held (E797): a digital point's says itself, a power point's needs its voltage.
  const io = ioTypeOf(point.form);
  const out: PointStep[] = [{ key: "io", label: "IO type", set: formed }];
  if (!formed) return [...out, { key: "signal", label: "Signal", set: false }];
  const t = pointType(point.form);
  const where = goesTo(point);
  if (holdsSignal(io)) out.push({ key: "signal", label: "Signal", set: !!point.signal });
  // A power point's voltage (v0.9 E611, ruled 15:20: required), set by its pick or by its device where it says.
  else if (!plant.module && VOLTAGE_FORMS.has(point.form)) out.push({ key: "signal", label: "Voltage", set: !!pointVoltage(project, plant, point) });
  // Its sensor's kind only where its signal leaves more than one (a current: loop-powered or active); else it's set by itself.
  if (point.form === "analogue-out" && !plant.module && point.signal && sensorKindsFor(point.signal).length > 1) out.push({ key: "sensor", label: "Powered", set: !!point.sensor });
  // Where it goes has an answer to start, its channel, so nothing's asked.
  if (t && where !== "panel") out.push({ key: "channel", label: "Channel", set: !!point.channel });
  // A comms point's terminals have no roles, and an Ethernet port has none (E724).
  if (io !== "COMMS") out.push({ key: "terms", label: "Terminals", set: !!point.pins.length && point.pins.every((x) => !!point.roles?.[x]) });
  return out;
}

/** How many of its steps are still to set, and which (v0.9 E130). */
export function stepsLeft(project: Project, plant: PlantItem, point: IoPoint): { left: number; of: number; names: string[] } {
  const all = pointSteps(project, plant, point);
  const names = all.filter((s) => !s.set).map((s) => s.label);
  return { left: names.length, of: all.length, names };
}

/** Every plant's and module's mark (v0.9 E131), by its id: its points' steps left, a module's the points' on its channels; Check's findings on it. */
export function itemMarks(project: Project, findings: Finding[]): Map<string, Mark> {
  const left = new Map<string, { n: number; said: string[] }>();
  const add = (id: string, n: number, said: string) => {
    const was = left.get(id) ?? { n: 0, said: [] };
    left.set(id, { n: was.n + n, said: [...was.said, said] });
  };
  for (const p of project.plant) {
    if (p.module) continue;
    // Its *Description*, while a code's still to answer (v0.9 E614).
    if (descGaps(project, p).length) add(p.id, 1, leftSaid(["Description"], plantLabel(p)));
    for (const q of p.points ?? []) {
      const s = stepsLeft(project, p, q);
      if (!s.left) continue;
      const said = leftSaid(s.names, `${plantLabel(p)} ${q.name}`);
      add(p.id, s.left, said);
      if (q.channel) add(q.channel.module, s.left, said);
    }
  }
  const flags = plantFlags(project, findings);
  const out = new Map<string, Mark>();
  for (const id of new Set([...left.keys(), ...flags.keys()])) {
    const mk = markOf(left.get(id)?.n ?? 0, left.get(id)?.said ?? [], flags.get(id));
    if (mk) out.set(id, mk);
  }
  return out;
}

/** A channel's mark (v0.9 E131): the steps left on the point it has, and Check's findings on either. */
export function channelMark(project: Project, on: { plant: PlantItem; point: IoPoint } | undefined, flag?: { level: Flag; said: string }): Mark | undefined {
  const s = on && !on.plant.module ? stepsLeft(project, on.plant, on.point) : undefined;
  return markOf(s?.left ?? 0, s?.left ? [leftSaid(s.names, `${plantLabel(on!.plant)} ${on!.point.name}`)] : [], flag);
}

function dot(n: number, fs: Finding[], what: string): Dot {
  const err = fs.filter((f) => f.level === "error");
  const warn = fs.filter((f) => f.level === "warning");
  if (err.length) return { n, level: "error", said: err.map((f) => f.message).join("\n") };
  if (warn.length) return { n, level: "warning", said: warn.map((f) => f.message).join("\n") };
  return { n, level: n ? "count" : "none", said: n ? `${n} ${what}${n === 1 ? "" : "s"}` : `No ${what}s` };
}

/** Its expectations' dot: those about it (or a never naming it), not an interlock's own. */
export function expectationDot(project: Project, plant: PlantItem, point: IoPoint, findings: Finding[]): Dot {
  const ref = pointRef(plant.id, point.name);
  const mine = project.expectations.filter((x) => !x.interlock && (x.point === ref || (x.kind === "never" && x.when.some((c) => c.ref === ref))));
  const ids = new Set(mine.map((x) => x.id));
  return dot(mine.length, findings.filter((f) => f.expectation && ids.has(f.expectation)), "expectation");
}

/** Its interlocks' dot: its interlocks, Check's on the expectation each one is judged by. */
export function interlockDot(project: Project, plant: PlantItem, point: IoPoint, findings: Finding[]): Dot {
  const mine = (plant.interlocks ?? []).filter((il) => il.point === point.name);
  const ilIds = new Set(mine.map((il) => il.id));
  const exIds = new Set(project.expectations.filter((x) => x.interlock && ilIds.has(x.interlock)).map((x) => x.id));
  return dot(mine.length, findings.filter((f) => f.expectation && exIds.has(f.expectation)), "interlock");
}

/** Whether a point can be interlocked at all (not *Comms* or *Through*): its row's *Interlocks* is a blank otherwise. */
export const interlocksApply = (point: IoPoint) => point.form !== "comms" && point.form !== "through";
