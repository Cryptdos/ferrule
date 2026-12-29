/**
 * A point's three dots (v0.8 E346), on its row's buttons and its fly-out's sections: *Set up* the steps still to set;
 * *Expectations* and *Interlocks* how many it has, and Check's worst on one of them (R36: red an error, CK-25; amber a
 * warning, CK-59; else blue, grey with none).
 */
import type { Finding } from "../core/checks";
import { goesTo, pointType, sensorKindsFor, signalsOffered } from "../core/design";
import { ioTypeOf, kindBySignal, kindOf } from "../core/iotype";
import { VOLTAGE_FORMS, type IoPoint, type PlantItem, type Project } from "../core/model";
import { pointVoltage } from "../core/voltage";
import { plantLabel } from "../core/ops";
import { descGaps } from "../core/descfromtag";
import { plantTodo, pointTodo, type PlantStep } from "../core/steps";
import { isOutputForm, pointRef } from "../core/points";
import { type Flag, leftSaid, type Mark, markOf, plantFlags } from "./checkdots";

export type Dot = { n: number; level: "error" | "warning" | "count" | "none"; said: string };

/** One step of a point's set-up that counts (v0.9 E130): its key and name in the fly-out, and whether it's set. */
type PointStep = { key: string; label: string; set: boolean };

/**
 * A point's set-up, step by step (v0.9 E130): the one place they're counted, read by its row's mark, its tip, the
 * fly-out's tab and the fly-out's own steps, so they agree. *Measures* isn't one: it's for reference, and nothing reads
 * it (v0.9 E627 puts it in the IO type's group, asked only where the steps before it haven't said it). (Before E130 the fly-out counted it and the row didn't, and a channel reading no signal of its form was counted
 * by the row and not asked for by the fly-out.) Group and Form are both still to set with no form.
 */
export function pointSteps(project: Project, plant: PlantItem, point: IoPoint): PointStep[] {
  const formed = point.form !== "none";
  // *IO type* and *What kind* (v0.9 E319), in place of *Group* and *Form*: the form is worked out from them.
  const io = ioTypeOf(point.form);
  const out: PointStep[] = [{ key: "io", label: "IO type", set: formed }];
  if (!formed) return [...out, { key: "kind", label: "What kind", set: false }];
  // An analogue point's kind is its signal's family, so it's set with its signal; the rest's is their form.
  if (io !== "COMMS") out.push({ key: "kind", label: "What kind", set: !kindBySignal(io) || !!kindOf(point) });
  const t = pointType(point.form);
  const where = goesTo(point);
  // A power point's *Voltage* (v0.9 E611, ruled 15:20: required), set by its pick or by its device where it says.
  const volt = !plant.module && VOLTAGE_FORMS.has(point.form);
  if (signalsOffered(project, plant, point).length) out.push({ key: "signal", label: volt ? "Voltage" : kindOf(point)?.value === "resistance" ? "Sensor" : "Signal", set: volt ? !!pointVoltage(project, plant, point) : !!point.signal });
  // Its sensor's kind only where its signal leaves more than one (a current: loop-powered or active); else it's set by itself.
  if (point.form === "analogue-out" && !plant.module && point.signal && sensorKindsFor(point.signal).length > 1) out.push({ key: "sensor", label: "Powered", set: !!point.sensor });
  if (t) out.push({ key: "goes", label: "Goes to", set: !pointTodo(point, "goes") });
  if (t && where !== "panel") out.push({ key: "channel", label: "Channel", set: !!point.channel });
  out.push({ key: "terms", label: "Terminals", set: !!point.pins.length && point.pins.every((x) => !!point.roles?.[x]) });
  if (isOutputForm(point.form)) out.push({ key: "sim", label: "In Simulate", set: !pointTodo(point, "sim") });
  return out;
}

/** How many of its steps are still to set, and which (v0.9 E130). */
export function stepsLeft(project: Project, plant: PlantItem, point: IoPoint): { left: number; of: number; names: string[] } {
  const all = pointSteps(project, plant, point);
  const names = all.filter((s) => !s.set).map((s) => s.label);
  return { left: names.length, of: all.length, names };
}

const STEP_LABELS: Record<PlantStep, string> = {
  device: "Device",
  tag: "Tag",
  desc: "Description",
  system: "System",
  connects: "Connects by",
  protocol: "Protocol",
  network: "Network",
  mark: "Mark",
  power: "Power",
  info: "Information",
  address: "Address",
  inputs: "Inputs",
  outputs: "Outputs",
};

/** Every plant's and module's mark (v0.9 E131), by its id: its points' steps left, a module's the points' on its channels; Check's findings on it. */
export function itemMarks(project: Project, findings: Finding[]): Map<string, Mark> {
  const left = new Map<string, { n: number; said: string[] }>();
  const add = (id: string, n: number, said: string) => {
    const was = left.get(id) ?? { n: 0, said: [] };
    left.set(id, { n: was.n + n, said: [...was.said, said] });
  };
  for (const p of project.plant) {
    // Its own steps cleared to come back to (v0.9 E132), a module's too; its *Description* while a code's still to answer
    // (v0.9 E614).
    const todo: string[] = plantTodo(p).map((k) => STEP_LABELS[k]);
    if (!p.module && !todo.includes("Description") && descGaps(project, p).length) todo.push("Description");
    if (todo.length) add(p.id, todo.length, `${plantLabel(p)}: ${leftSaid(todo)}`);
    if (p.module) continue;
    for (const q of p.points ?? []) {
      const s = stepsLeft(project, p, q);
      if (!s.left) continue;
      const said = `${plantLabel(p)} ${q.name}: ${leftSaid(s.names)}`;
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
  return markOf(s?.left ?? 0, s?.left ? [`${plantLabel(on!.plant)} ${on!.point.name}: ${leftSaid(s.names)}`] : [], flag);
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
