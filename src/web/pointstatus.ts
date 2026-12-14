/**
 * A point's three dots (v0.8 E346), on its row's buttons and its fly-out's sections: *Set up* the steps still to set;
 * *Expectations* and *Interlocks* how many it has, and Check's worst on one of them (R36: red an error, CK-25; amber a
 * warning, CK-59; else blue, grey with none).
 */
import type { Finding } from "../core/checks";
import { goesTo, pointType, signalsFor } from "../core/design";
import type { IoPoint, PlantItem, Project } from "../core/model";
import { isOutputForm, pointRef } from "../core/points";

export type Dot = { n: number; level: "error" | "warning" | "count" | "none"; said: string };

/** How many of its set-up's steps are still to set (Group and Form count as two with no form). */
export function stepsLeft(plant: PlantItem, point: IoPoint): { left: number; of: number } {
  if (point.form === "none") return { left: 2, of: 2 };
  const t = pointType(point.form);
  const where = goesTo(point);
  const checks: boolean[] = [true, true];
  if (signalsFor(plant, point).length) checks.push(!!point.signal);
  if (point.form === "analogue-out" && !plant.module) checks.push(!!point.sensor);
  if (t) checks.push(true);
  if (t && where !== "panel") checks.push(!!point.channel);
  checks.push(!!point.pins.length && point.pins.every((x) => !!point.roles?.[x]));
  if (isOutputForm(point.form)) checks.push(true);
  return { left: checks.filter((x) => !x).length, of: checks.length };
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
