/** What's said of the drawing's logic, said and taken back (v0.9 E864, E865). */
import { isThere, termOf, wasOf } from "./logicask";
import type { Line } from "./logic";
import { type Never, type Project, type ProjectLogic, type While, newId } from "./model";
import { OpError } from "./ops";

const kept = (project: Project): ProjectLogic => (project.logic ??= { right: [], never: [] });
/** Nothing said is nothing in the file. */
const trim = (project: Project) => { if (project.logic && !project.logic.right.length && !project.logic.never.length) delete project.logic; };

/** Lines marked right, each held as it's read now. */
export function markRight(project: Project, lines: readonly Pick<Line, "id" | "when">[]): void {
  const ids = new Set(lines.map((l) => l.id));
  const k = kept(project);
  k.right = [...k.right.filter((x) => !ids.has(x.ref)), ...lines.map((l) => ({ ref: l.id, was: wasOf(l.when) }))];
  trim(project);
}
/** Lines let go: not looked at again. */
export function letGo(project: Project, refs: readonly string[]): void {
  if (!project.logic) return;
  const ids = new Set(refs);
  project.logic.right = project.logic.right.filter((x) => !ids.has(x.ref));
  trim(project);
}

function during(project: Project, ref: string, list: readonly While[]): While[] {
  if (!list.length) throw new OpError("Say what it's never to be on during");
  for (const w of list) {
    if (w.ref === ref) throw new OpError("It can't be asked against itself");
    if (!termOf(project, w)) throw new OpError("Pick a point, a rail or a part that can be on or off");
  }
  return list.map((w) => ({ ref: w.ref, on: w.on, ...(w.at ? { at: [...w.at] } : {}) }));
}
/** *Never on while…*, asked of a thing; `always`, always on while. Its id. */
export function askNever(project: Project, ref: string, list: readonly While[], more: { always?: boolean; why?: string } = {}): string {
  if (!isThere(project, ref)) throw new OpError("That isn't on the drawing");
  const n: Never = { id: newId("nv"), ref, while: during(project, ref, list), ...(more.always ? { always: true } : {}), ...(more.why?.trim() ? { why: more.why.trim() } : {}) };
  kept(project).never.push(n);
  return n.id;
}
/** One changed: what it's asked against, and whether it's never on or always. */
export function changeNever(project: Project, id: string, patch: { while?: readonly While[]; always?: boolean }): void {
  const n = project.logic?.never.find((x) => x.id === id);
  if (!n) throw new OpError("That isn't asked of the logic now");
  if (patch.while) n.while = during(project, n.ref, patch.while);
  if (patch.always) n.always = true;
  else if (patch.always === false) delete n.always;
}
export function dropNever(project: Project, id: string): void {
  if (!project.logic) return;
  project.logic.never = project.logic.never.filter((x) => x.id !== id);
  trim(project);
}
