/**
 * Interlocks (design-v0.4 §6): "this point is never on while that condition
 * holds", on a plant item. A hardwired interlock is a contact in an enable
 * circuit, and that's an expectation Ferrule already has: each interlock
 * generates a "never" expectation, marked with the interlock's id so it
 * follows the interlock when that's edited or removed. Hand-written
 * expectations are never touched. Simulate judges them live, as it does any
 * expectation; nothing proves them (v0.6 E19).
 */
import { newId, type Condition, type Expectation, type Interlock, type PlantItem, type Project, plantLabel } from "./model";
import { pointName, things } from "./points";

/** The point's ref, as conditions name it. */
const ref = (plant: PlantItem, point: string) => `plant:${plant.id}:${point}`;

/** An interlock's conditions, at most. */
export const MAX_CONDITIONS = 6;

/**
 * The generated expectations for one interlock (v0.4.x T1): with `or` (or
 * unset), one "never" per condition, *point on and that condition*; with
 * `and`, one, *point on and every condition holds*: "never enabled while the
 * fire alarm isn't healthy and the override is off".
 */
export function interlockExpectations(plant: PlantItem, il: Interlock): Expectation[] {
  if (il.join === "and" && il.when.length > 1)
    return [{ id: `x_${il.id}_0`, kind: "never" as const, when: [{ ref: ref(plant, il.point), on: true }, ...il.when.map((c) => ({ ref: c.ref, on: c.on }))], join: "and" as const, interlock: il.id }];
  return il.when.map((c, i) => ({
    id: `x_${il.id}_${i}`,
    kind: "never" as const,
    when: [{ ref: ref(plant, il.point), on: true }, { ref: c.ref, on: c.on }],
    join: "and" as const,
    interlock: il.id,
  }));
}

/**
 * Generated expectations made to match the interlocks: new ones added,
 * changed ones rewritten in place, those whose interlock has gone removed.
 * Hand-written expectations are left as they are, in their order.
 */
export function syncInterlocks(project: Project): void {
  const want = new Map<string, Expectation>();
  for (const plant of project.plant) for (const il of plant.interlocks ?? []) for (const e of interlockExpectations(plant, il)) want.set(e.id, e);
  const out: Expectation[] = [];
  for (const e of project.expectations) {
    if (!e.interlock) out.push(e);
    else if (want.has(e.id)) {
      out.push(want.get(e.id)!);
      want.delete(e.id);
    }
  }
  out.push(...want.values());
  project.expectations = out;
}

/** "Pump Enable (P1) never on while Pump Fault (PU1) on" (v0.6 E15: description, point, tag). */
export function describeInterlock(project: Project, plant: PlantItem, il: Interlock): string {
  const said = (p: PlantItem, point: string) => {
    const pt = p.points?.find((q) => q.name === point);
    return pt ? pointName(project, p, pt) : `${plantLabel(p)} ${point}`;
  };
  const name = (c: Condition) => {
    const m = /^plant:([^:]+):(.+)$/.exec(c.ref);
    if (!m) {
      // A part (v0.8 E347): its own words, *K12-5 de-energised*.
      const t = things(project).find((x) => x.ref === c.ref);
      return t ? `${t.name} ${c.on ? t.onWord : t.offWord}` : "(missing)";
    }
    const other = project.plant.find((p) => p.id === m[1]);
    const what = other ? said(other, m[2]!) : "(missing)";
    return c.on ? what : `${what} off`;
  };
  return `${said(plant, il.point)} never on while ${il.when.map(name).join(il.join === "and" ? " and " : " or ")}`;
}

/** Add an interlock: the plant's own point, never on while a condition holds. */
export function newInterlock(point: string, when: Condition): Interlock {
  return { id: newId("il"), point, when: [when] };
}
