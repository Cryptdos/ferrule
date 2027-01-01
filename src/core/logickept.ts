/**
 * What's been said of the drawing's logic kept true as the drawing's worked on (v0.9 E864, E865): it follows a point renamed,
 * and a plant's *never on while*s go with its copies and its templates. Data alone; what it's held against is `logicask.ts`'s.
 */
import { type LogicWas, type Never, type Project, newId } from "./model";

const plantOf = (ref: string) => /^plant:([^:]+):/.exec(ref)?.[1];

/** A point renamed: what's said of it names it as it is now. */
export function renameInLogic(project: Project, from: string, to: string): void {
  if (!project.logic) return;
  const was = (x: LogicWas): LogicWas => (x.op === "is" ? (x.ref === from ? { ...x, ref: to } : x) : x.op === "and" || x.op === "or" ? { ...x, of: x.of.map(was) } : x);
  for (const r of project.logic.right) {
    if (r.ref === from) r.ref = to;
    r.was = was(r.was);
  }
  for (const n of project.logic.never) {
    if (n.ref === from) n.ref = to;
    for (const w of n.while) if (w.ref === from) w.ref = to;
  }
}

/** The *never*s about some plant's own points; `alone`, those that ask against nothing but theirs, which is what a template can carry. */
export function neversOf(list: readonly Never[] | undefined, plant: ReadonlySet<string>, alone = false): Never[] {
  const mine = (ref: string) => plant.has(plantOf(ref) ?? "");
  return (list ?? []).filter((n) => mine(n.ref) && (!alone || n.while.every((w) => mine(w.ref))));
}

/** The same asked of copies: each thing in them by its copy's ref, one outside the copies as it is. */
export function copyNevers(project: Project, list: readonly Never[], remap: (ref: string) => string): void {
  if (!list.length) return;
  project.logic ??= { right: [], never: [] };
  for (const n of list) project.logic.never.push({ ...n, id: newId("nv"), ref: remap(n.ref), while: n.while.map((w) => ({ ...w, ref: remap(w.ref) })) });
}
