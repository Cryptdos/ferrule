/** v0.8.x8 step 5b: a plant view shows its maker and model, or Generic (E139). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Element, type Project } from "./model";
import { addPlant, placePlantView, updatePlant } from "./ops";
import { addController, addModule } from "./controllers";
import { moduleTitle } from "./modules";
import { parseProject } from "./validate";
import { localGeometry, viewLayout } from "./symbols";
import { elementTexts } from "./tags";

const { project: p, parts } = buildKs01(null);
const under = (q: Project, v: Element) =>
  localGeometry(v, elementTexts(v, q))
    .prims.filter((x): x is Extract<typeof x, { t: "text" }> => x.t === "text" && x.at[1] > viewLayout(v).bottom)
    .sort((a, b) => a.at[1] - b.at[1]);

describe("E139, turned round by E247: maker and model, or Generic, read from the device", () => {
  test("a new plant with no device prints Generic on a line of its own under the description, its size", () => {
    const q = newProject("t");
    const pg = q.pages[0]!.id;
    const it = addPlant(q, "", "Supply fan", ["1", "2"]);
    expect("generic" in it).toBe(false);
    const v = placePlantView(q, pg, it.id, [30, 30]);
    const ts = under(q, v);
    const desc = ts.find((x) => x.text === "Supply fan")!;
    const gen = ts.find((x) => x.text === "Generic")!;
    expect(gen.at[1]).toBeGreaterThan(desc.at[1]);
    expect([gen.size, gen.anchor, gen.at[0]]).toEqual([desc.size, desc.anchor, desc.at[0]]);
  });
  test("KS-01's supply fan and damper actuator, with devices, print their devices' maker and model", () => {
    const fan = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view" && e.params.pdesc === "Supply fan")!;
    const act = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view" && e.params.pdesc === "Damper actuator")!;
    expect(under(p, fan).map((x) => x.text)).toContain("Maker A FAN-200");
    expect(under(p, act).map((x) => x.text)).toContain("Maker A ACT-24");
    void parts;
  });
  test("a module the same: its maker and model, or Generic, at the end of its title", () => {
    const q = newProject("t");
    const c = addController(q, "Outstation");
    const m = addModule(q, c.id, { type: "di", channels: 8 });
    const v = placePlantView(q, q.pages[0]!.id, m.id, [20, 20], 8);
    expect(moduleTitle(q, v)).toMatch(/ · Generic$/);
  });
});

