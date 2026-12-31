/**
 * A lot of cells set at once, tidied once. Every operation on a plant leaves the whole project tidy after it: its channels
 * (`tidyDesign`), then what each view on a sheet draws (`syncPlantViews`). Thousands of cells pasted or imported went
 * through all of it at each of them.
 */
import type { Project } from "./model";

/** What's left to be done, in the order it's done in. */
const ORDER = ["design", "views"] as const;
let held: { project: Project; owed: Map<(typeof ORDER)[number], () => void> } | undefined;

/** Whether a tidying of the project is left till the work it's in is done; `again` is it, done then. */
export function tidiedLater(project: Project, what: (typeof ORDER)[number], again: () => void): boolean {
  if (held?.project !== project) return false;
  held.owed.set(what, again);
  return true;
}

/** Work that sets many of a project's cells, the project tidied once, after the last of them. */
export function tidiedOnce<T>(project: Project, work: () => T): T {
  if (held?.project === project) return work();
  const was = held;
  const mine: NonNullable<typeof held> = { project, owed: new Map() };
  held = mine;
  try {
    return work();
  } finally {
    held = was;
    for (const what of ORDER) mine.owed.get(what)?.();
  }
}
