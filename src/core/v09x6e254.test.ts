/** v0.9.x6 PR 4: *Put together* (E254), the step after the last thing's fitted: what goes in, and what's bonded to what. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, piecesOf } from "./buildpack";
import { newProject } from "./model";
import { bondPicture, TOGETHER, togetherList, togetherPages } from "./packend";
import { PLATES_BOTTOM } from "./platesheet";

describe("v0.9 E254: put together", () => {
  test("the step after the last fitting one, with a box a line and N/A on every bond", () => {
    for (const { project } of [buildKs01(null), buildCp01(null)]) {
      const steps = buildPack(project).filter((q) => q.step);
      const at = steps.findIndex((q) => q.together);
      expect(steps[at]!.title).toBe("Put together");
      expect(steps.slice(at + 1).every((q) => q.together)).toBe(true);
      for (const l of steps[at]!.together!.lines) if (l.t === "row") expect(!!l.na).toBe(!!l.to);
    }
  });
  test("one plate and one door; what comes off is asked for, and no size or fixing is said", () => {
    const { project } = buildCp02(null);
    const list = togetherList(project, piecesOf(project));
    expect(list).toEqual({
      into: ["Backplate in", "Door on"],
      // Its door's wired parts take a loom (v0.9 E269).
      looms: ["Door loom fixed both sides of the hinge; the door opens fully without pulling it and shuts without pinching it"],
      bonds: [
        ["Door", "the enclosure"],
        ["Gland plates, every one", "the enclosure"],
        ["Left side, if it comes off", "the enclosure"],
        ["Right side, if it comes off", "the enclosure"],
        ["Top, if it comes off", "the enclosure"],
        ["Back, if it comes off", "the enclosure"],
        ["Enclosure", "the backplate"],
        ["Backplate", "the incoming earth"],
      ],
    });
    expect(JSON.stringify(list)).not.toMatch(/mm²|crimp|stud|bolt|earth bar/i);
  });
  test("KS-01: each of its two plates by name, its wall, and each leaf of a door by its own", () => {
    const { project } = buildKs01(null);
    const list = togetherList(project, piecesOf(project));
    // Its spare fuses too since v0.9 E943.
    expect(list.into).toEqual(["Backplate C1 in", "Backplate C2 in", "Door on", "Spare fuses in: 1 × 1 A, 1 × 2 A, 1 × NO RATING"]);
    expect(list.bonds.slice(-4)).toEqual([["Wall C1|C2, if it comes off", "the enclosure"], ["Enclosure", "backplate C1"], ["Enclosure", "backplate C2"], ["The backplate the supply comes to", "the incoming earth"]]);
    // CP-01's door is two leaves.
    const cp = buildCp01(null).project;
    expect(togetherList(cp, piecesOf(cp)).into).toEqual(["Backplate in", "Door, leaf 1 on", "Door, leaf 2 on"]);
    const door = project.pages.find((x) => x.surface && x.title === "Door")!;
    door.ga!.leaves = [{ w: 700, hinge: "left" }, { w: 200, hinge: "right" }];
    expect(togetherList(project, piecesOf(project)).into).toContain("Door, leaf 2 on");
    expect(bondPicture(project).hinges).toEqual(["left", "right"]);
    expect(bondPicture(project).plates.map((q) => q.name)).toEqual(["BACKPLATE C1", "BACKPLATE C2"]);
  });
  test("a long list goes on over the page, its heading again; nothing past the foot", () => {
    const pages = togetherPages({ into: Array.from({ length: 12 }, (_, i) => `Door ${i} on`), bonds: Array.from({ length: 30 }, (_, i) => [`Door ${i}`, "the enclosure"] as [string, string]) });
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flatMap((q) => q.filter((l) => l.t === "row"))).toHaveLength(42);
    for (const q of pages) {
      expect(q[0]!.t).toBe("sub");
      for (const l of q) expect(l.y).toBeLessThanOrEqual(PLATES_BOTTOM);
      const rows = q.filter((l) => l.t === "row");
      for (const [i, l] of rows.slice(1).entries()) expect(l.y - rows[i]!.y).toBeGreaterThanOrEqual(TOGETHER.row - 1e-9);
    }
  });
  test("a project with no panel has none", () => {
    expect(buildPack(newProject("t")).some((q) => q.together)).toBe(false);
  });
});
