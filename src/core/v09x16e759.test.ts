/** v0.9 E759: a description that says its own tag says the new one's when it's copied, filled down or its tag's changed. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { addSystem, duplicateAsTagged } from "./design";
import { savePattern, teachFrom } from "./descfromtag";
import { newProject } from "./model";
import { addPlant, updatePlant } from "./ops";
import { onTag, ownWords, saidFront } from "./owntag";
import { cellOf, fillCell, rowsOfPlant, setCell } from "./plantgrid";

const fcus = (n: number) => {
  const p = newProject("t");
  const made = Array.from({ length: n }, (_, k) => addPlant(p, `FCU-02-N-0${k + 1}-TT`, ""));
  updatePlant(p, made[0]!.id, { description: "FCU-02-N-01 supply air temperature" });
  return { p, made };
};
describe("v0.9 E759: a description says its own plant's tag", () => {
  test("the front of its tag it says, a tag by itself, never a part of a longer one", () => {
    expect(saidFront("FCU-02-N-01-TT", "FCU-02-N-01 supply air temperature")).toBe("FCU-02-N-01");
    expect(saidFront("EF-01", "EF-01 extract fan")).toBe("EF-01");
    expect(saidFront("EF-01-TT", "Extract air temperature")).toBeUndefined();
    expect(saidFront("FCU-02-N-02-TT", "FCU-02-N-01 supply air temperature")).toBeUndefined();
    expect(saidFront("EF-01", "Interlocked with EF-010 and EF-01-A")).toBeUndefined();
    expect(onTag("FCU-02-N-01 supply (by FCU-02-N-01)", "FCU-02-N-01-TT", "FCU-02-S-08A-TT")).toBe("FCU-02-S-08A supply (by FCU-02-S-08A)");
    expect(onTag("Extract fan, north", "EF-01", "EF-02")).toBe("Extract fan, north");
  });
  test("filled down or pasted on the grid; typed, it's as typed", () => {
    const { p, made } = fcus(3);
    for (const it of made.slice(1)) fillCell(p, rowsOfPlant(it)[0]!, "description", made[0]!.description);
    expect(p.plant.map((x) => x.description)).toEqual(["01", "02", "03"].map((n) => `FCU-02-N-${n} supply air temperature`));
    setCell(p, rowsOfPlant(made[1]!)[0]!, "description", "FCU-02-N-01 supply air temperature");
    expect(made[1]!.description).toBe("FCU-02-N-01 supply air temperature");
  });
  test("its tag changed, and a copy given its tag after its words", () => {
    const { p, made } = fcus(1);
    updatePlant(p, made[0]!.id, { tag: "FCU-02-N-09-TT" });
    expect(made[0]!.description).toBe("FCU-02-N-09 supply air temperature");
    const it = addPlant(p, "", "FCU-02-N-09 supply air temperature");
    updatePlant(p, it.id, { tag: "FCU-02-N-10-TT" });
    expect(it.description).toBe("FCU-02-N-10 supply air temperature");
  });
  test("duplicated with tags of their own", () => {
    const { p, made } = fcus(1);
    const r = duplicateAsTagged(p, [made[0]!.id], [["FCU-02-S-01-TT"], ["FCU-02-E-02-TT"]]);
    expect(r.plant.map((x) => x.description)).toEqual(["FCU-02-S-01 supply air temperature", "FCU-02-E-02 supply air temperature"]);
  });
  test("one that follows its pattern stays its pattern's, and words that say no tag are left", () => {
    const { p, made } = fcus(2);
    teachFrom(p, made[0]!.id);
    savePattern(p, "FCU-·-·…");
    expect(made[1]!.descByTag).toBe("worked");
    const was = made[1]!.description;
    updatePlant(p, made[1]!.id, { tag: "FCU-02-N-07-TT" });
    expect(made[1]!.description).toBe(was.replace("N-02", "N-07"));
    expect(ownWords(p, made[1]!, "Supply air temperature")).toBe("Supply air temperature");
  });
  test("one that still says another's is said at its cell, with what's meant, and not in Check; what's meant is right", () => {
    const { p, made } = fcus(4);
    addSystem(p, "North");
    for (const it of made.slice(1)) it.description = made[0]!.description;
    // Said at its cell, with what's meant, and not in Check (28 Dec 2026: Check isn't for data entry).
    const cell = (k: number) => cellOf(p, rowsOfPlant(made[k]!)[0]!, "description");
    expect(cell(0).wrong).toBeUndefined();
    expect(cell(1).wrong).toEqual({ says: "It says FCU-02-N-01, as copied from FCU-02-N-01-TT, not its own tag", meant: "FCU-02-N-02 supply air temperature" });
    expect(checkProject(p).some((f) => /copied from/.test(f.message))).toBe(false);
    // What's meant put in, nothing's said of it.
    for (const k of [1, 2, 3]) made[k]!.description = cell(k).wrong!.meant!;
    expect([1, 2, 3].map((k) => cell(k).wrong)).toEqual([undefined, undefined, undefined]);
  });
});
