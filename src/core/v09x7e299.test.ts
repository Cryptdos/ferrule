/** v0.9 E299: a module's supply points are listed where you'd look, whatever their form, until it's set by hand. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { addPlant, updatePoint } from "./ops";
import { addController, addModule, generateModule } from "./controllers";
import { channelTypes, suggestAllocation, supplyNamed } from "./design";
import { checkProject } from "./checks";
import { parseProject } from "./validate";

/** A universal module whose *24V out* has a channel's form, as *Generate* gave it, and a sensor. */
function rig() {
  const p: Project = newProject("t");
  const ctrl = addController(p, "Outstation");
  const m = addModule(p, ctrl.id, { type: "uio", channels: 4 });
  generateModule(p, m.id, { channels: 4, ids: "IO C", first: 1, group: "IO#", form: "dry-in", shared: "C", shareBy: 2 });
  const mod = p.plant.find((x) => x.id === m.id)!;
  mod.terminals = [...mod.terminals, "20", "21"];
  mod.points = [...(mod.points ?? []), { name: "24V out", form: "contact", pins: ["20", "21"] }];
  const s = addPlant(p, "FCU-04-N-07-TT", "Supply air temp");
  s.points = [{ name: "Value", form: "analogue-out", pins: [] }];
  return { p, mod, s, out: () => mod.points!.find((q) => q.name === "24V out")! };
}

describe("v0.9 E299: a point named as a supply", () => {
  test("names read as a supply: 24V, 24V out, 0V, +V, V-, 230 V AC; a channel's name doesn't", () => {
    for (const n of ["24V", "24V out", "0V", "+V", "V-", "230 V AC", "24vdc", "+24V"]) expect([n, supplyNamed(n)]).toEqual([n, true]);
    for (const n of ["IO1", "AI2", "DO3", "UI10", "Ch1", "VO", "Value", "Run", "Volts"]) expect([n, supplyNamed(n)]).toEqual([n, false]);
  });
  test("with a channel's form, it's listed among the module's other points, not its channels (it was the 24th row of them)", () => {
    const { mod, out } = rig();
    expect(out().form).toBe("contact");
    expect(channelTypes(mod, out())).toEqual([]);
    expect(channelTypes(mod, mod.points!.find((q) => q.name === "IO1")!).length).toBe(4);
  });
  test("Suggest leaves it alone, and a sensor on it is Check's error", () => {
    const { p, mod, s } = rig();
    expect(suggestAllocation(p).find((x) => x.plant === s.id)?.channel?.point).not.toBe("24V out");
    // On it as Suggest put it there before, when it counted as a channel.
    s.points![0]!.channel = { module: mod.id, point: "24V out" };
    expect(checkProject(p).filter((x) => /isn't a channel/.test(x.message)).map((x) => x.message)).toEqual(["FCU-04-N-07-TT Value is on 24V out, which isn't a channel"]);
  });
  test("its form set by hand, the form decides: a channel's form makes it a channel; Generate's doesn't count as by hand", () => {
    const { p, mod, out } = rig();
    updatePoint(p, mod.id, "24V out", { form: "dry-in", formByHand: true });
    expect(out().formByHand).toBe(true);
    expect(channelTypes(mod, out()).length).toBe(4);
    updatePoint(p, mod.id, "24V out", { form: "supply-out", formByHand: true });
    expect(channelTypes(mod, out())).toEqual([]);
  });
  test("set by hand is kept in the file (the format moves on)", () => {
    const { p, mod } = rig();
    updatePoint(p, mod.id, "24V out", { form: "supply-out", formByHand: true });
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(117);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.id === mod.id)!.points!.find((q) => q.name === "24V out")!.formByHand).toBe(true);
  });
  test("a plant's own point is never marked: its form is set in Design", () => {
    const { p, s } = rig();
    updatePoint(p, s.id, "Value", { form: "analogue-out", formByHand: true });
    expect(s.points![0]!.formByHand).toBeUndefined();
  });
  test("the module's Terminals and a point's set-up in Controller set it by hand", () => {
    const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
    expect(src("TerminalsBody.svelte").includes("form: e.currentTarget.value as PointForm, formByHand: true")).toBe(true);
    expect(src("ControllerProps.svelte").includes("form: e.currentTarget.value as PointForm, formByHand: true")).toBe(true);
  });
});
