/**
 * A set-up step cleared (v0.9 E132): its entries emptied and the step counted as still to set again, so what was put in
 * for now is come back to. A step that always has an answer (a plant's *None*, a point's *Goes to*) is remembered as
 * cleared in the file (`todo`), and stays so only while it holds nothing of its own: given something, or its default
 * picked by hand (`answerStep`), it's set. A step that can't be empty (a module's *Type*, its *Channels*) has no *Clear*.
 */
import type { IoPoint, PlantItem, Project } from "./model";
import { OpError } from "./ops";

/** A plant's and a module's steps that can be cleared, by key, as their fly-outs have them. */
export const PLANT_STEPS = ["device", "tag", "desc", "system", "connects", "protocol", "network", "mark", "power", "info", "address", "inputs", "outputs"] as const;
export type PlantStep = (typeof PLANT_STEPS)[number];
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

/** A step's default picked by hand (*None*, *Hardwired*, *Clicked*): it's set, cleared before or not. */
export function answerStep(project: Project, id: string, key: string, point?: string): void {
  const it = plantOf(project, id);
  const of = point === undefined ? it : it.points?.find((q) => q.name === point);
  if (of?.todo) keep(of, without(of.todo, key));
}
