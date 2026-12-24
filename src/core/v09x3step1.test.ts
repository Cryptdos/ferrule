import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addElement, addGaItem } from "./ops";
import { getSymbol } from "./symbols";
import { terminalFn } from "./strips";
import { panel3d, proudOf } from "./panel3d";
import { buildKs01 } from "../bench/ks01";

describe("v0.9 E72: a door device's head stands proud of what's under it (by its own front depth since v0.9 E127)", () => {
  test("a lamp on its label plate stands past the plate; one with none past the door's face", () => {
    const { project: p } = buildKs01(null);
    const plate = p.pages.find((pg) => pg.surface && pg.ga?.view === "backplate")!;
    const v = panel3d(p, plate)!;
    const D = v.d + v.door!.t;
    const doorDevs = v.blocks.filter((b) => b.door && b.z[1] > D && b.kind !== "label" && b.kind !== "handle");
    expect(doorDevs.length).toBeGreaterThan(0);
    for (const b of doorDevs) {
      const under = v.blocks.find((l) => l.kind === "label" && l.door && l.z[0] >= D && l.x[0] < b.x[1] && b.x[0] < l.x[1] && l.y[0] < b.y[1] && b.y[0] < l.y[1]);
      const proud = b.z[1] - (under ? under.z[1] : D);
      const it = p.pages.flatMap((pg) => pg.gaItems ?? []).find((x) => x.id === b.id)!;
      expect(proud).toBeCloseTo(proudOf(p, it), 6);
    }
  });
});

describe("v0.9 E78: no switched fuse terminal; a fused terminal is the one that disconnects at its fuse", () => {
  test("a terminal's Type offers four kinds", () => {
    const def = getSymbol("terminal")!.params.find((x) => x.key === "function")!;
    expect(def.options!.map((o) => o.value)).toEqual(["plain", "fuse", "disconnect", "earth"]);
  });
  test("a terminal's function is its level's on the strip (v0.9 E397): fused is fused, a knife a disconnect", () => {
    const p: Project = newProject("x");
    const pg = p.pages[0]!.id;
    const f = addElement(p, pg, "terminal", [10, 10], { params: { function: "fuse" } });
    const k = addElement(p, pg, "terminal", [20, 10], { params: { function: "disconnect" } });
    const t = addElement(p, pg, "terminal", [30, 10]);
    expect([terminalFn(f), terminalFn(k), terminalFn(t)]).toEqual(["fuse", "disconnect", "feed"]);
    void addGaItem;
  });
});
