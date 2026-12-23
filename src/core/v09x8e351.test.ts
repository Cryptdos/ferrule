/** v0.9.x8 PR 1: Check warns of a part through an internal wall (E351). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { wallCrossingChecks, checkProject } from "./checks";
import { wallCrossings } from "./ga";

describe("v0.9 E351: a part through an internal wall", () => {
  test("KS-01's enclosure light on the top runs through wall C1|C2: one warning naming both", () => {
    const { project: p } = buildKs01(null);
    const top = wallCrossings(p).filter((c) => c.it.page.ga?.view === "top");
    expect(top).toHaveLength(1);
    expect(wallCrossingChecks(p).map((f) => f.message)).toContain("Top: E39-53 crosses internal wall C1|C2");
  });

  test("moved clear of the wall, it's said no more; a part on the wall's own face never crosses it", () => {
    const { project: p } = buildKs01(null);
    const c = wallCrossings(p).find((x) => x.it.page.ga?.view === "top")!;
    const it = c.it.page.gaItems!.find((g) => g.id === c.it.it.id)!;
    it.x = 600;
    expect(wallCrossings(p).some((x) => x.it.it.id === it.id)).toBe(false);
    // A wall's own parts stand against it.
    expect(wallCrossings(p).some((x) => x.it.page.ga?.view === "wall")).toBe(false);
  });

  test("it's one of Check's findings", () => {
    const { project: p } = buildKs01(null);
    expect(checkProject(p).some((f) => f.message === "Top: E39-53 crosses internal wall C1|C2")).toBe(true);
  });
});
