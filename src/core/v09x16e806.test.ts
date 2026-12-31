/**
 * v0.9 E806 (ruled 30 Dec 2026, 21:07): a terminal's strip is set from the Terminals schedule, those set and no others;
 * and one typed in Draft carries the ones after it at once, as Renumber did later (NU-12).
 */
import { describe, expect, test } from "bun:test";
import type { Project } from "./model";
import { addElement } from "./ops";
import { carryStrip, putOnStrips, renumber } from "./renumber";
import { terminalRows } from "./schedules";
import { newProject } from "./model";

/** Eight terminals along a sheet, none given a strip. */
function eight() {
  const p: Project = newProject("t");
  const pg = p.pages[0]!;
  const ids = Array.from({ length: 8 }, (_, i) => addElement(p, pg.id, "terminal", [10 + 4 * i, 40]).id);
  renumber(p);
  const strips = () => ids.map((id) => pg.elements.find((e) => e.id === id)!.params.strip);
  return { p, pg, ids, strips };
}

describe("v0.9 E806: a terminal's strip from its schedule", () => {
  test("those set and no others, and Renumber leaves them all where they're shown", () => {
    const { p, ids, strips } = eight();
    putOnStrips(p, [{ id: ids[2]!, strip: "X2" }, { id: ids[3]!, strip: "X2" }]);
    expect(strips()).toEqual(["X1", "X1", "X2", "X2", "X1", "X1", "X1", "X1"]);
    renumber(p);
    expect(strips()).toEqual(["X1", "X1", "X2", "X2", "X1", "X1", "X1", "X1"]);
  });
  test("filled down to the last: the ones after follow nothing, and a new terminal at the end follows the last", () => {
    const { p, pg, ids, strips } = eight();
    putOnStrips(p, ids.slice(3).map((id) => ({ id, strip: "X2" })));
    const n = addElement(p, pg.id, "terminal", [60, 40]);
    renumber(p);
    expect(strips()).toEqual(["X1", "X1", "X1", "X2", "X2", "X2", "X2", "X2"]);
    expect(n.params.strip).toBe("X2");
  });
  test("one placed since the last Renumber still follows the one before it, whatever's set elsewhere", () => {
    const { p, pg, ids } = eight();
    putOnStrips(p, [{ id: ids[7]!, strip: "X3" }]);
    const n = addElement(p, pg.id, "terminal", [60, 40]);
    expect(n.params.strip).not.toBe("X3");
    putOnStrips(p, [{ id: ids[0]!, strip: "X0" }]);
    renumber(p);
    expect(n.params.strip).toBe("X3");
  });
  test("its rows have their terminal's id, strip by strip", () => {
    const { p, ids } = eight();
    putOnStrips(p, [{ id: ids[0]!, strip: "X2" }]);
    const rows = terminalRows(p);
    expect(rows.map((r) => r.row.strip)).toEqual(["X1", "X1", "X1", "X1", "X1", "X1", "X1", "X2"]);
    expect(rows[7]!.id).toBe(ids[0]!);
  });
  test("a strip has a name", () => expect(() => { const { p, ids } = eight(); putOnStrips(p, [{ id: ids[0]!, strip: " " }]); }).toThrow("always on a strip"));
});

describe("v0.9 E806: a strip typed on one in Draft", () => {
  test("carries the ones after it at once, up to the next given a strip of its own", () => {
    const { p, pg, ids, strips } = eight();
    putOnStrips(p, [{ id: ids[6]!, strip: "X5" }]);
    const el = pg.elements.find((e) => e.id === ids[2]!)!;
    el.params.strip = "X2";
    delete el.params.stripAuto;
    expect(carryStrip(p, ids[2]!)).toEqual([ids[3]!, ids[4]!, ids[5]!]);
    expect(strips()).toEqual(["X1", "X1", "X2", "X2", "X2", "X2", "X5", "X1"]);
    const now = strips();
    renumber(p);
    expect(strips()).toEqual(now);
  });
});
