/**
 * What a project from before 0.9.187 holds as expectations and interlocks, read in as it's opened as what's asked of the logic (v0.9
 * E865, ruled 31 Dec 2026, 20:43: what's said of a thing is said on its line, in the one place). An interlock is *never on while…*;
 * *should be on when* is *always on while*, and *should be off when*, *never on while*. Where any one of several would do it's asked
 * of each. *Never both* is asked of each of the two that the wiring works, as it's each one's own wiring that keeps it out.
 */
import { askedOf, workedOf } from "./logicask";
import type { Never, Project, While } from "./model";
import { pointRef } from "./points";

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isObj) : []);
const conditions = (v: unknown): While[] => arr(v).flatMap((c) => (typeof c.ref === "string" && c.ref ? [{ ref: c.ref, on: c.on !== false }] : []));
const words = (v: unknown): { why: string } | object => (typeof v === "string" && v.trim() ? { why: v.trim() } : {});

/** `input`, the file as it's written; `from`, its plant and sheets as read. */
export function neversFrom(input: { expectations?: unknown; plant?: unknown }, from: Pick<Project, "plant" | "pages">): Never[] {
  const project = from as Project;
  const out: Never[] = [];
  const said = new Set<string>();
  const ask = (id: string, what: While | undefined, during: (While | undefined)[], more: object = {}) => {
    const list = during.filter((w): w is While => !!w && w.ref !== what?.ref);
    if (!what || !list.length || list.length < during.length) return;
    const n: Never = { id, ref: what.ref, while: list, ...(what.on ? {} : { always: true as const }), ...more };
    const key = JSON.stringify([n.ref, n.while, n.always]);
    if (!said.has(key)) said.add(key), out.push(n);
  };
  /** One with *any of them* is one for each of them. */
  const each = (id: string, what: While, when: While[], any: boolean, more: object = {}) =>
    any && when.length > 1 ? when.forEach((w, i) => ask(`${id}_${i}`, workedOf(project, what), [askedOf(project, w)], more)) : ask(id, workedOf(project, what), when.map((w) => askedOf(project, w)), more);
  for (const pl of arr(input.plant))
    for (const il of arr(pl.interlocks))
      if (typeof pl.id === "string" && typeof il.id === "string" && typeof il.point === "string") each(il.id, { ref: pointRef(pl.id, il.point), on: true }, conditions(il.when), il.join !== "and");
  for (const e of arr(input.expectations)) {
    // One an interlock made is that interlock's.
    if (typeof e.id !== "string" || e.interlock) continue;
    const id = e.id;
    const when = conditions(e.when);
    const any = e.join === "or";
    if (e.kind !== "never") {
      // Should be on when: always on while, which is never off while.
      if (typeof e.point === "string") each(id, { ref: e.point, on: e.on === false }, when, any, words(e.note));
    } else if (!any) when.forEach((w, i) => ask(`${id}_${i}`, workedOf(project, w), when.filter((_, k) => k !== i).map((x) => askedOf(project, x)), words(e.note)));
  }
  return out;
}
