/** v0.9 E846, ruled 31 Dec 2026, 15:05: "this just sounds like a tidy up? Y". */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { changeCounts, renumberPreview } from "../core/renumber";

describe("v0.9 E846: Renumber lists a controller's modules apart, and says *5 plant*", () => {
  test("a module is a *Module*, after the plant; each with its count, *plant* the same for one or many", () => {
    const { project: p } = buildCp02(null);
    const mods = p.plant.filter((x) => x.module && !x.locked);
    const drawn = new Set(p.pages.flatMap((g) => g.elements.map((e) => e.params.plant)));
    const plant = p.plant.filter((x) => !x.module && !x.equipment && drawn.has(x.id)).slice(0, 5);
    for (const x of plant) delete x.locked;
    for (const x of [...mods, ...plant]) x.tag = "Z-99";
    const { changes } = renumberPreview(p);
    const [m, q] = [changes.filter((c) => c.kind === "Module"), changes.filter((c) => c.kind === "Plant")];
    expect([m.length, q.length]).toEqual([mods.length, 5]);
    expect(m.length).toBeGreaterThan(1);
    // Plant, then modules, then what's on the sheets.
    expect([...new Set(changes.map((c) => c.kind))].slice(0, 2)).toEqual(["Plant", "Module"]);
    expect(changeCounts(changes).slice(0, 2)).toEqual(["5 plant", `${m.length} modules`]);
  });
  test("the count's words", () => {
    const of = (kind: "Plant" | "Module" | "Tag", n: number) => Array.from({ length: n }, () => ({ kind, where: "", from: "", to: "" }));
    expect(changeCounts([...of("Plant", 5), ...of("Module", 3), ...of("Tag", 1)])).toEqual(["5 plant", "3 modules", "1 tag"]);
    expect(changeCounts([...of("Plant", 1), ...of("Module", 1), ...of("Tag", 12)])).toEqual(["1 plant", "1 module", "12 tags"]);
  });
});
