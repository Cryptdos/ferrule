/** E723: a system renamed once for all its plant, and in order. E724: *Suggest* for the points picked alone. */
import { describe, expect, test } from "bun:test";
import { buildFloor } from "../bench/floor";
import type { Project } from "./model";
import { orderSystems, renameSystem, suggestAllocation, suggestAnswersOf, acceptSuggestion } from "./design";
import { cellOf, rowsOfPlant, setCell } from "./plantgrid";
import { addDesignPoint, addDesignPlant } from "./design";

const at = (p: Project, tag: string) => p.plant.find((x) => x.tag === tag)!;
const N = "FCU supply air, north";
const S = "FCU supply air, south";

describe("E723 systems", () => {
  test("renamed, all its plant and Suggest's order follow", () => {
    const p = buildFloor();
    const n = p.plant.filter((x) => x.system === N).length;
    p.suggest = suggestAnswersOf(p);
    renameSystem(p, N, "FCU Supply Air, North");
    expect(p.plant.filter((x) => x.system === "FCU Supply Air, North").length).toBe(n);
    expect(p.systems!.includes(N) || p.suggest!.systems.includes(N)).toBe(false);
    expect(p.suggest!.systems).toContain("FCU Supply Air, North");
  });
  test("to a name another has, refused unless they're put together; together, one in the list", () => {
    const p = buildFloor();
    expect(() => renameSystem(p, S, N)).toThrow();
    const n = p.plant.filter((x) => x.system === N || x.system === S).length;
    renameSystem(p, S, N, true);
    expect(p.plant.filter((x) => x.system === N).length).toBe(n);
    expect(p.systems!.filter((x) => x === N).length).toBe(1);
  });
  test("its own name typed again in a cell in other capitals renames it everywhere; another's name, however typed, is that one", () => {
    const p = buildFloor();
    const a = at(p, "FCU-02-N-01-TT");
    setCell(p, rowsOfPlant(a)[0]!, "system", "FCU Supply Air, North");
    expect(p.plant.some((x) => x.system === N)).toBe(false);
    setCell(p, rowsOfPlant(a)[0]!, "system", "safety");
    expect(a.system).toBe("Safety");
    expect(at(p, "FCU-02-N-02-TT").system).toBe("FCU Supply Air, North");
  });
  test("put in order, the rows with them where asked", () => {
    const p = buildFloor();
    orderSystems(p, ["Safety", ...p.systems!.filter((x) => x !== "Safety")], true);
    expect(p.plant.filter((x) => !x.module)[0]!.tag).toBe("FA-02");
    expect(p.systems![0]).toBe("Safety");
  });
});

describe("E724 Suggest, for the points picked alone", () => {
  test("one point: the next free channel that takes it, the rest left", () => {
    const p = buildFloor();
    const f = at(p, "EF-02-S-002");
    const q = f.points![0]!;
    const got = suggestAllocation(p, suggestAnswersOf(p), new Set([`${f.id}:${q.name}`]));
    expect(got.length).toBe(1);
    acceptSuggestion(p, got);
    expect(q.channel).toBeDefined();
    expect(p.plant.flatMap((x) => (x.module ? [] : (x.points ?? []))).filter((x) => x.channel).length).toBe(1);
    // The first of its type, as it's the only one being placed.
    expect(q.channel!.point).toBe("DO1");
  });
});
