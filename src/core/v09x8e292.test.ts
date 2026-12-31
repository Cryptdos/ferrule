/** v0.9.x8 PR 2: a point keeps its settings when its terminals go (E292, ruled 22 Dec 2026 on 0.9.123): a one-line edit's too. */
import { describe, expect, test } from "bun:test";

import { newProject } from "./model";
import { addPlant, setQuickEntry, updatePoint } from "./ops";

describe("v0.9 E292: a one-line edit that leaves a point out", () => {
  test("the point stays, everything set on it kept, its terminals gone", () => {
    const p = newProject("T");
    const it = addPlant(p, "FAI-04", "Fire alarm interface", []);
    setQuickEntry(p, it.id, "Alarm: C NO | Supply: L N");
    updatePoint(p, it.id, "Alarm", { form: "contact", label: "FIRE" });
    // To draw's *Give it terminals* is the one line there is (v0.9 E705): it never deletes, so it has nothing to ask.
    setQuickEntry(p, it.id, "Supply: L N");
    const points = p.plant.find((x) => x.id === it.id)!.points!;
    expect(points.map((q) => q.name)).toEqual(["Supply", "Alarm"]);
    expect(points[1]).toMatchObject({ pins: [], form: "contact", label: "FIRE" });
  });
});
