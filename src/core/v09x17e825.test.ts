import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { addDesignPlant, setPlantDesign, tidyDesign } from "./design";
import { settleProject } from "./elementindex";
import { newProject, type Project } from "./model";
import { syncPlantViews, updatePlant } from "./ops";
import { wordsOf } from "./owntag";
import { setCell, type PCol } from "./plantgrid";
import { tidiedOnce } from "./tidying";

// E825: many rows at once, a column set, cells pasted, an Import taken, went through the whole project at each of their cells
// (31 Dec 2026, a job of 4,065 plant: 12.6 s to paste it, 9.7 s to take its import, 5 to 7 s to set a column of it).

const project = (n: number): Project => {
  const p = newProject("T");
  tidiedOnce(p, () => {
    for (let i = 1; i <= n; i++) {
      const it = addDesignPlant(p);
      updatePlant(p, it.id, { tag: `FCU-${String(i).padStart(4, "0")}-TT`, description: "Room temperature" });
    }
  });
  return p;
};
const set = (p: Project, c: PCol, v: (i: number) => string) => p.plant.forEach((x, i) => setCell(p, { id: "", plant: x.id, first: true }, c, v(i)));

describe("many cells set, tidied once", () => {
  test("it's what setting each on its own makes, systems, marks, power and all", () => {
    const one = project(40), many = JSON.parse(JSON.stringify(one)) as Project;
    const work = (p: Project) => {
      set(p, "system", (i) => (i % 3 ? `Level ${i % 5}` : ""));
      set(p, "power", (i) => (i % 2 ? "From the panel" : "By others"));
      set(p, "mark", (i) => (i % 4 ? "" : "Fan"));
      set(p, "tag", (i) => `AHU-${100 - i}-TT`);
    };
    work(one);
    tidiedOnce(many, () => work(many));
    expect(many).toEqual(one);
    expect(many.systems).toEqual(one.systems);
  });
  test("the project's tidied after the last of them, once, and as it stands when each is on its own", () => {
    const p = project(3);
    tidiedOnce(p, () => {
      p.plant[0]!.system = "Plant room";
      tidyDesign(p);
      syncPlantViews(p);
      // Left till the end: its system isn't on the list yet.
      expect(p.systems ?? []).not.toContain("Plant room");
      // Another project's, worked on inside it, is its own.
      const q = project(1);
      q.plant[0]!.system = "Roof";
      tidyDesign(q);
      expect(q.systems).toEqual(["Roof"]);
      // Work inside work is one.
      tidiedOnce(p, () => setPlantDesign(p, p.plant[1]!.id, { system: "Plant room" }));
      expect(p.systems ?? []).not.toContain("Plant room");
    });
    expect(p.systems).toEqual(["Plant room"]);
    p.plant[0]!.system = "Loft";
    tidyDesign(p);
    expect(p.systems).toContain("Loft");
  });
  test("work that's refused leaves nothing waiting", () => {
    const p = project(1);
    expect(() =>
      tidiedOnce(p, () => {
        tidyDesign(p);
        throw new Error("no");
      }),
    ).toThrow("no");
    p.plant[0]!.system = "Roof";
    tidyDesign(p);
    expect(p.systems).toEqual(["Roof"]);
  });
  test("a column of 2,000 is set in well under a second", () => {
    const p = project(2000);
    const at = performance.now();
    tidiedOnce(p, () => set(p, "system", () => "Fan coils"));
    expect(p.plant.every((x) => x.system === "Fan coils")).toBe(true);
    // Here in 0.1 s; at each cell, 5 s and more.
    expect(performance.now() - at).toBeLessThan(1500);
  });
  test("the grid and Import do it so, and what's picked is looked for once", () => {
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
    expect(src("../web/components/PlantGrid.svelte")).toContain("editor.apply((p) => tidiedOnce(p, () => work(p)))");
    expect(src("./gridsheet.ts")).toContain("tidiedOnce(project, () => putEach(");
    expect(src("../web/components/RowPanel.svelte")).toContain("const picked = new Set(pick.plant);");
  });
  test("plant on a sheet has its views kept up as before, among plant on none", () => {
    const was = JSON.stringify(buildCp01(null).project);
    const p = JSON.parse(was) as Project, q = JSON.parse(was) as Project;
    const drawn = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "plant-view");
    expect(drawn.length).toBeGreaterThan(5);
    // On none of its sheets: gone past.
    tidiedOnce(q, () => {
      for (let i = 0; i < 60; i++) updatePlant(q, addDesignPlant(q).id, { tag: `SP-${i}`, terminals: ["1", "2"] });
    });
    // What a view draws gone from its plant, in both.
    const on = p.plant.find((x) => !x.module && (x.terminals?.length ?? 0) > 3 && drawn.some((e) => e.params.plant === x.id))!;
    for (const x of [p, q]) updatePlant(x, on.id, { terminals: on.terminals!.slice(0, 2) });
    expect(JSON.stringify(q.pages)).toBe(JSON.stringify(p.pages));
    expect(JSON.stringify(p.pages)).not.toBe(JSON.stringify((JSON.parse(was) as Project).pages));
  });
});

describe("a description copied from another", () => {
  test("found the same from the project's own list of them", () => {
    const p = project(6);
    p.plant[0]!.description = "FCU-0001 supply air";
    p.plant[1]!.description = "FCU-0001 supply air";
    p.plant[2]!.description = "FCU-0003 return air";
    p.plant[3]!.description = "Level 3 return air";
    const loose = p.plant.map((x) => wordsOf(p, x, x.description)?.tag);
    expect(loose).toEqual([undefined, "FCU-0001-TT", undefined, undefined, undefined, undefined]);
    settleProject(p);
    expect(p.plant.map((x) => wordsOf(p, x, x.description)?.tag)).toEqual(loose);
  });
});
