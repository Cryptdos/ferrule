/**
 * Lock numbering (v0.7 E27). The per-item locks (*Tag fixed* on a part,
 * a plant's typed tag, *Lock number* on a wire) stay as they are; the
 * project's lock sits over them: while it's on, everything that has a number
 * keeps it through Renumber, unless released in its Properties.
 */
import type { Conductor, Element, PlantItem, Project } from "./model";

export const numberingLocked = (project: Pick<Project, "numberingLock">): boolean => !!project.numberingLock;

/** A part's own lock: *Tag fixed*. */
export const elementLocked = (el: Element): boolean => el.params.locked === true;

/** Does Renumber keep this part's tag (or a terminal's number)? Locked by hand, or by the project's lock and not released. Only one it has. */
export function keepsTag(project: Pick<Project, "numberingLock">, el: Element): boolean {
  if (!el.tag) return false;
  return elementLocked(el) || (numberingLocked(project) && el.params.released !== true);
}

/** Does Renumber keep this plant's tag? Typed (locked), or by the project's lock and not released. */
export function keepsPlantTag(project: Pick<Project, "numberingLock">, item: PlantItem): boolean {
  if (!item.tag) return false;
  return !!item.locked || (numberingLocked(project) && !item.released);
}

/** Does Renumber keep this wire's number? *Lock number*, or the project's lock and not released. */
export function keepsNumber(project: Pick<Project, "numberingLock">, c: Conductor): boolean {
  // Locked blank (v0.8 E354): kept with no number.
  if (c.locked) return true;
  if (!c.number) return false;
  return numberingLocked(project) && !c.released;
}

/** A wire locked with no number (v0.8 E354): no number, no marker, and no place in the numbering. */
export const lockedBlank = (c: Pick<Conductor, "locked" | "number">): boolean => !!c.locked && !c.number;

/** Turn *Lock numbering* on, noting the latest revision's issue, or off, which clears every release: each item is as it was. */
export function setNumberingLock(project: Project, on: boolean): void {
  if (on) {
    if (!project.numberingLock) project.numberingLock = { at: project.revisions[project.revisions.length - 1]?.rev ?? "" };
    return;
  }
  delete project.numberingLock;
  for (const pg of project.pages) for (const el of pg.elements) delete el.params.released;
  for (const it of project.plant) delete it.released;
  for (const c of project.conductors) delete c.released;
}
