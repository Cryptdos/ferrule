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

describe("E139: maker and model, or Generic", () => {
  test("a new plant is Generic, its view printing Generic on a line of its own under the description, its size", () => {
    const q = newProject("t");
    const pg = q.pages[0]!.id;
    const it = addPlant(q, "", "Supply fan", ["1", "2"]);
    expect(it.generic).toBe(true);
    const v = placePlantView(q, pg, it.id, [30, 30]);
    const ts = under(q, v);
    const desc = ts.find((x) => x.text === "Supply fan")!;
    const gen = ts.find((x) => x.text === "Generic")!;
    expect(gen.at[1]).toBeGreaterThan(desc.at[1]);
    expect([gen.size, gen.anchor, gen.at[0]]).toEqual([desc.size, desc.anchor, desc.at[0]]);
    // Unticked, with no device: nothing in its place.
    updatePlant(q, it.id, { generic: false });
    expect(under(q, v).some((x) => x.text === "Generic")).toBe(false);
    expect(parseProject(JSON.parse(JSON.stringify(q))).plant[0]!.generic).toBeUndefined();
  });
  test("KS-01's supply fan and damper actuator, unticked, print their devices' maker and model", () => {
    const fan = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view" && e.params.pdesc === "Supply fan")!;
    const act = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view" && e.params.pdesc === "Damper actuator")!;
    expect(under(p, fan).map((x) => x.text)).toContain("Maker A FAN-200");
    expect(under(p, act).map((x) => x.text)).toContain("Maker A ACT-24");
    // Every other plant on KS-01 is Generic.
    const others = p.plant.filter((x) => !x.module && x.id !== fan.params.plant && x.id !== act.params.plant);
    expect(others.length).toBeGreaterThan(5);
    expect(others.every((x) => x.generic === true)).toBe(true);
    void parts;
  });
  test("a module the same: its maker and model, or Generic, at the end of its title", () => {
    const q = newProject("t");
    const c = addController(q, "Outstation");
    const m = addModule(q, c.id, { type: "di", channels: 8 });
    const v = placePlantView(q, q.pages[0]!.id, m.id, [20, 20], 8);
    expect(moduleTitle(q, v)).toMatch(/ · Generic$/);
    updatePlant(q, m.id, { generic: false });
    expect(moduleTitle(q, v)).not.toMatch(/Generic/);
  });
});
