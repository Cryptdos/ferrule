import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { viewsOf } from "./modules";

describe("v0.9 E62: an active sensor powered by its plant isn't warned of", () => {
  test("KS-01's M5-34 Feedback, an active 0–10 V sensor, its plant powered on its Power point: no warning", () => {
    const ks = buildKs01(null);
    const act = ks.project.plant.find((x) => x.description === "Damper actuator")!;
    expect(act.points!.find((q) => q.name === "Feedback")!.sensor).toBe("active-v");
    const f = checkProject(ks.project).filter((x) => x.design?.plant === act.id && x.design?.point === "Feedback" && /active/.test(x.message));
    expect(f).toEqual([]);
  });
  test("the same with its Power point unwired: warned, naming the power point", () => {
    const ks = buildKs01(null);
    const p = ks.project;
    const act = p.plant.find((x) => x.description === "Damper actuator")!;
    // Its supply unwired: every wire on its view's 24 V terminal (2) taken off.
    const views = new Set(viewsOf(p, act.id).map((v) => v.el.id));
    const onIt = (end: [string, string]) => views.has(end[0]) && end[1] === "2";
    for (const pg of p.pages) pg.segments = pg.segments.filter((sg) => !onIt(sg.from as [string, string]) && !onIt(sg.to as [string, string]));
    const f = checkProject(p).filter((x) => x.design?.plant === act.id && x.design?.point === "Feedback" && /active/.test(x.message));
    expect(f.map((x) => x.message)).toEqual([expect.stringMatching(/its plant's Power isn't powered/)]);
  });
});
