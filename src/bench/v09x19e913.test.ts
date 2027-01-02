import { describe, expect, test } from "bun:test";
import { checkProject } from "../core/checks";
import { deviceRows } from "../core/devicerows";
import { resolveFields } from "../core/fields";
import { elementDevice } from "../core/ga";
import type { Project } from "../core/model";
import { plateChoices, SHOWN_PLATE } from "../core/shownplate";
import { buildBms01 } from "./bms01";
import { buildCp01 } from "./cp01";
import { buildCp02 } from "./cp02";
import { buildDb01 } from "./db01";

/**
 * v0.9 E913: the examples say what their parts are, and the four of them are finished by your rule (R62): with no warnings and
 * no errors, a draft's fully defined. KS-01 is the cases that aren't.
 */
const all: [string, Project][] = ([["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const of = (name: string) => all.find(([n]) => n === name)![1];
const elements = (p: Project) => p.pages.flatMap((pg) => pg.elements);
const plate = (p: Project) => p.pages.find((pg) => pg.ga?.view === "backplate")!;

describe("v0.9 E913: the four examples, finished", () => {
  test("no warnings and no errors on any of them", () => {
    for (const [name, p] of all) expect([name, checkProject(p).filter((f) => f.level !== "info").map((f) => f.message)]).toEqual([name, []]);
  });
  test("every part has a device named by what it is, never by its label; those alike share one", () => {
    for (const [name, p] of all) {
      expect([name, deviceRows(p).filter((r) => !r.device && r.group !== "other").map((r) => r.key)]).toEqual([name, []]);
      for (const e of elements(p)) {
        const dev = elementDevice(p, e);
        const label = e.label.replace(/\s+/g, " ").trim();
        if (dev && e.symbol !== "plant-view" && label.length > 3) expect([name, dev.name.toUpperCase().includes(label.toUpperCase())]).toEqual([name, false]);
      }
    }
    const cp = of("CP-02");
    const named = (symbol: string) => [...new Set(elements(cp).filter((e) => e.symbol === symbol).map((e) => elementDevice(cp, e)!.name))].sort();
    expect([named("selector"), named("pushbutton"), named("transformer")]).toEqual([["Selector, 2 position", "Selector, 3 position"], ["Push button, NO"], ["Transformer, 230/24 V 300 VA"]]);
  });
  test("what stays live with the isolator off is orange on CP-01 and CP-02, and a plate over it says so; CP-01 shows it on its power sheet too", () => {
    const colours = (p: Project) => Object.fromEntries(p.distributions.map((d) => [d.name, d.colour]));
    expect(colours(of("CP-01"))["24DC"]).toBe("Og");
    expect(colours(of("CP-02"))).toMatchObject({ UL: "Og", UN: "Og", G: "Og", "+24V": "Og", L: "Bn", CCT: "Rd" });
    for (const [name, on] of [["CP-01", [8]], ["CP-02", []]] as const) {
      const p = of(name);
      const back = plate(p);
      const live = back.gaItems!.find((it) => it.kind === "label" && /STAY LIVE/.test(it.text ?? ""))!;
      expect(live).toMatchObject({ colour: "yellow", fixing: "adhesive" });
      // Its colours by short codes since v0.9 E953, so they're what *Supplies* has.
      expect([name, resolveFields(live.text!, p)]).toEqual([name, "ORANGE AND VIOLET WIRES\nSTAY LIVE WITH THIS\nISOLATOR OFF"]);
      expect([name, live.text!.match(/\{supply:[^}]+\.COLOUR\}/g)!.length]).toEqual([name, 2]);
      const q = elements(p).find((e) => e.symbol === "isolator" && e.params.function !== "breaker")!;
      const body = back.gaItems!.find((it) => it.refs?.includes(q.id) && !it.part)!;
      // Over it, in line with it, and on nothing that's on the plate.
      expect([name, live.y + live.h <= body.y, Math.abs(live.x + live.w / 2 - body.x - body.w / 2) < 1]).toEqual([name, true, true]);
      const over = back.gaItems!.filter((it) => it !== live && it.x < live.x + live.w && it.x + it.w > live.x && it.y < live.y + live.h && it.y + it.h > live.y);
      expect([name, over.map((it) => it.kind)]).toEqual([name, []]);
      expect([name, plateChoices(p).find((c) => c.id === live.id)!.on]).toEqual([name, [...on]]);
      expect(elements(p).filter((e) => e.symbol === SHOWN_PLATE)).toHaveLength(on.length);
    }
  });
  test("trunking: each run has its depth, and each across meets the uprights either end", () => {
    for (const name of ["CP-01", "BMS-01"]) {
      const runs = plate(of(name)).gaItems!.filter((it) => it.kind === "trunking");
      const [up, across] = [runs.filter((it) => it.h > it.w), runs.filter((it) => it.w > it.h)];
      expect([name, up.length, across.length > 3, [...new Set(runs.map((it) => it.depth))]]).toEqual([name, 2, true, [60]]);
      const [l, r] = up.sort((a, b) => a.x - b.x);
      for (const it of across) expect([name, it.x, it.x + it.w]).toEqual([name, l!.x + l!.w, r!.x]);
    }
  });
  test("BMS-01: every analogue signal in a screened cable, its drain on an earth terminal; its supply fan's enable on the output that brings it on", () => {
    const { project: p, plant, modules } = buildBms01(null);
    const screens = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "screen").map((e) => ({ pg, e })));
    expect(screens).toHaveLength(7);
    for (const { pg, e } of screens) {
      const s = pg.segments.find((x) => x.from[0] === e.id || x.to[0] === e.id)!;
      const end = pg.elements.find((x) => x.id === (s.from[0] === e.id ? s.to[0] : s.from[0]))!;
      expect([end.symbol, end.params.function]).toEqual(["terminal", "earth"]);
    }
    expect(plant.SFD!.points!.find((q) => q.name === "Enable")!.channel).toMatchObject({ module: modules.do.id, point: "DO1" });
  });
});
