/** v0.8.x6 step 5, second PR (E120): a plant's Power and its Controls each say where the other is, with a Go to. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import type { Element, Project } from "./model";
import { otherSection } from "./modules";
import { deleteElements, moveElements, setPlantViewShows } from "./ops";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const build = () => buildKs01(AvoidLib.getInstance());

const words = (p: Project, el: Element) =>
  localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" && x.breakWords ? [x.text] : []));
const breaks = (p: Project, el: Element) => localGeometry(el, elementTexts(el, p)).prims.filter((x) => (x.t === "line" && x.pts.length === 4 && x.pts.slice(1).every((q, i) => q[0] !== x.pts[i]![0] && q[1] !== x.pts[i]![1]))).length;

describe("E120: each section says where the other is", () => {
  const k = build();
  const { project: p, parts, sheets } = k;
  test("KS-01's supply fan: sheet 1's Power view reads CONTROLS ON 5-n, sheet 5's Controls POWER ON 1-n, each beside a break", () => {
    const power = otherSection(p, parts.fanPower!)!;
    const controls = otherSection(p, parts.fan!)!;
    expect(power.other).toBe("controls");
    expect(power.at!.el.id).toBe(parts.fan!.id);
    expect(controls.at!.el.id).toBe(parts.fanPower!.id);
    expect(words(p, parts.fanPower!).join(" ")).toBe(`CONTROLS ON ${power.at!.address}`);
    expect(words(p, parts.fan!).join(" ")).toBe(`POWER ON ${controls.at!.address}`);
    expect(power.at!.address).toMatch(/^5-\d+$/);
    expect(controls.at!.address).toMatch(/^1-\d+$/);
    expect(breaks(p, parts.fanPower!)).toBe(1);
    expect(breaks(p, parts.fan!)).toBe(1);
  });
  test("one view moved a column: the other's words follow", () => {
    const before = words(p, parts.fanPower!).join(" ");
    moveElements(p, sheets.views.id, [parts.fan!.id], [2, 0]);
    const after = words(p, parts.fanPower!).join(" ");
    expect(after).not.toBe(before);
    expect(after).toBe(`CONTROLS ON ${otherSection(p, parts.fanPower!)!.at!.address}`);
  });
});

describe("E120: while the other isn't drawn, and with both on one view", () => {
  test("the Controls view deleted: the Power view reads CONTROLS NOT DRAWN, and has nowhere to go", () => {
    const k = build();
    deleteElements(k.project, k.sheets.views.id, [k.parts.fan!.id]);
    const power = k.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === k.parts.fanPower!.id)!;
    expect(otherSection(k.project, power)).toEqual({ other: "controls" });
    expect(words(k.project, power).join(" ")).toBe("CONTROLS NOT DRAWN");
  });
  test("a view showing both sections: no break and no words", () => {
    const k = build();
    deleteElements(k.project, k.sheets.views.id, [k.parts.fan!.id]);
    setPlantViewShows(k.project, k.sheets.current.id, k.parts.fanPower!.id, "both");
    const power = k.project.pages.flatMap((pg) => pg.elements).find((e) => e.id === k.parts.fanPower!.id)!;
    expect(otherSection(k.project, power)).toBeNull();
    expect(words(k.project, power)).toEqual([]);
    expect(breaks(k.project, power)).toBe(0);
  });
  test("power by others is as it was; a module's view has no section words", () => {
    const k = build();
    for (const el of k.project.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "plant-view")) {
      const t = localGeometry(el, elementTexts(el, k.project)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
      if (el.params.pmod || el.params.pbo) expect(words(k.project, el)).toEqual([]);
      if (el.params.pbo) expect(t.join(" ")).toContain("POWER BY");
    }
  });
});
