/**
 * A set-up step cleared (v0.9 E132): its entries emptied and the step counted as still to set again, so what was put in
 * for now is come back to. A step that always has an answer (a plant's *None*, a point's *Goes to*) is remembered as
 * cleared in the file (`todo`), and stays so only while it holds nothing of its own: given something, or its default
 * picked by hand (`answerStep`), it's set. A step that can't be empty (a module's *Type*, its *Channels*) has no *Clear*.
 */
import { setSlotAddress, updateModule } from "./controllers";
import { allocate, setPlantDesign, updateChannel, updateDesignPoint } from "./design";
import type { IoPoint, PlantItem, PointForm, Project } from "./model";
import { ioTypeOf, kindBySignal } from "./iotype";
import { OpError, setDevices, updatePlant, updatePoint } from "./ops";

/** A plant's and a module's steps that can be cleared, by key, as their fly-outs have them. */
export const PLANT_STEPS = ["device", "tag", "desc", "system", "connects", "protocol", "network", "mark", "power", "info", "address", "inputs", "outputs"] as const;
export type PlantStep = (typeof PLANT_STEPS)[number];
/** A point's (v0.9 E319: *IO type* and *What kind* in place of *Group* and *Form*, its form worked out from them). */
export const POINT_STEPS = ["io", "kind", "signal", "sensor", "measures", "goes", "channel", "terms", "sim"] as const;
export type PointStepKey = (typeof POINT_STEPS)[number];

/** Whether a plant's step holds something of its own, past its default. */
function plantStepHolds(item: PlantItem, key: PlantStep): boolean {
  switch (key) {
    case "device":
      return !!item.device;
    case "tag":
      return !!(item.tag || item.prefix);
    // Set as soon as it has a description, typed or inferred (v0.9 E601: it was never set again once cleared).
    case "desc":
      return !!item.description;
    case "system":
      return !!item.system;
    case "connects":
      return !!item.connects;
    case "protocol":
      return !!item.protocol;
    case "network":
      return !!item.network;
    case "mark":
      return !!item.mark;
    case "power":
      return !!item.power;
    case "info":
      return !!(item.info || item.inPanel);
    case "address":
      return !!item.module?.address;
    case "inputs":
      return !!(item.module?.diWets || item.module?.diReads?.length);
    case "outputs":
      return (item.points ?? []).some((q) => q.outType || q.maxA);
  }
}

/** The steps cleared and not set since. */
export const plantTodo = (item: PlantItem): PlantStep[] => ((item.todo ?? []) as PlantStep[]).filter((k) => !plantStepHolds(item, k));

/** Whether a point's defaulted step was cleared and not set since: *Goes to* (a channel) and *In Simulate* (clicked). */
export const pointTodo = (p: IoPoint, key: "goes" | "sim"): boolean => !!p.todo?.includes(key) && (key === "goes" ? !p.goesTo : !p.follows?.length);

const without = (list: string[] | undefined, key: string) => (list ?? []).filter((k) => k !== key);
function keep(of: { todo?: string[] }, list: string[]): void {
  if (list.length) of.todo = list;
  else delete of.todo;
}
function plantOf(project: Project, id: string): PlantItem {
  const it = project.plant.find((p) => p.id === id);
  if (!it) throw new OpError("No such plant");
  return it;
}

export function clearPlantStep(project: Project, id: string, key: PlantStep): void {
  const it = plantOf(project, id);
  if (key === "device") setDevices(project, [`plant:${id}`], null);
  else if (key === "tag") updatePlant(project, id, { tag: "", prefix: "" });
  // Its description emptied (v0.9 E601), so inferred again from its pattern where its shape has one.
  else if (key === "desc") updatePlant(project, id, { description: "" });
  else if (key === "system" || key === "protocol" || key === "network") setPlantDesign(project, id, { [key]: "" });
  else if (key === "connects") setPlantDesign(project, id, { connects: "hardwired" });
  else if (key === "mark") setPlantDesign(project, id, { mark: "", markText: "" });
  else if (key === "power") updatePlant(project, id, { power: "none", powerPoints: [] });
  else if (key === "info") {
    updatePlant(project, id, { info: "" });
    if (it.inPanel) setPlantDesign(project, id, { inPanel: false });
  } else if (key === "inputs") updateModule(project, id, { diWets: null, diReads: null });
  else if (key === "outputs") for (const q of it.points ?? []) if (q.outType || q.maxA) updateChannel(project, id, q.name, { outType: "", maxA: 0 });
  if (key === "address") {
    const c = project.controllers?.find((x) => x.slots.some((s) => s.module === id));
    if (c) setSlotAddress(project, c.id, c.slots.findIndex((s) => s.module === id), null);
  }
  keep(it, [...without(it.todo, key), key]);
}

export function clearPointStep(project: Project, id: string, name: string, key: PointStepKey): void {
  const it = plantOf(project, id);
  const pt = it.points?.find((q) => q.name === name);
  if (!pt) throw new OpError(`No point ${name}`);
  if (key === "io" || (key === "kind" && !kindBySignal(ioTypeOf(pt.form)))) {
    // Its IO type, or a kind that is its form (v0.9 E319): the form goes, and its channel with it.
    if (pt.channel) allocate(project, id, name, null);
    updateDesignPoint(project, id, name, { form: "none" as PointForm });
  } else if (key === "signal" || key === "kind") updateDesignPoint(project, id, name, { signal: "" });
  else if (key === "sensor") updateDesignPoint(project, id, name, { sensor: "" });
  else if (key === "measures") updateDesignPoint(project, id, name, { measures: "", sensorType: "" });
  else if (key === "goes") updateDesignPoint(project, id, name, { goesTo: "channel" });
  else if (key === "channel") allocate(project, id, name, null);
  else if (key === "terms") updatePoint(project, id, name, { roles: Object.fromEntries(pt.pins.map((x) => [x, "" as const])) });
  else if (key === "sim") updatePoint(project, id, name, { follows: null });
  const now = it.points!.find((q) => q.name === name)!;
  // Only a step with a default needs remembering: an empty one is still to set by being empty.
  if (key === "goes" || key === "sim") keep(now, [...without(now.todo, key), key]);
}

/** A step's default picked by hand (*None*, *Hardwired*, *Clicked*): it's set, cleared before or not. */
export function answerStep(project: Project, id: string, key: string, point?: string): void {
  const it = plantOf(project, id);
  const of = point === undefined ? it : it.points?.find((q) => q.name === point);
  if (of?.todo) keep(of, without(of.todo, key));
}
