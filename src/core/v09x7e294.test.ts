/** v0.9 E294: a module's points each have a form of their own, and only channels take plant. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type Project } from "./model";
import { addPlant, updatePoint } from "./ops";
import { addController, addModule, generateModule } from "./controllers";
import { channelTypes, suggestAllocation } from "./design";
import { generatePins } from "./modules";
import { checkProject } from "./checks";

/** A controller with a universal IO module of 4 channels and a 24 V out, and a plant sensor. */
function rig() {
  const p: Project = newProject("t");
  const ctrl = addController(p, "Outstation");
  const m = addModule(p, ctrl.id, { type: "uio", channels: 4 });
  generateModule(p, m.id, { channels: 4, ids: "IO C", first: 1, group: "IO#", form: "dry-in", shared: "C", shareBy: 2 });
  const mod = p.plant.find((x) => x.id === m.id)!;
  // Its 24 V out, as a host's run or the one line makes it, with a channel's form.
  mod.terminals = [...mod.terminals, "20", "21"];
  mod.points = [...(mod.points ?? []), { name: "24V out", form: "contact", pins: ["20", "21"] }];
  const s = addPlant(p, "FCU-04-N-07-TT", "Supply air temp");
  s.points = [{ name: "Value", form: "analogue-out", pins: [] }];
  return { p, mod, s };
}

describe("v0.9 E294: Generate's form goes to the channels it makes, and only to them", () => {
  test("a channel that keeps its name takes the form picked in Generate (it kept its old form before)", () => {
    const { p, mod } = rig();
    generateModule(p, mod.id, { channels: 4, ids: "IO C", first: 1, group: "IO#", form: "analogue-in", shared: "C", shareBy: 2 });
    expect(mod.points!.filter((q) => /^IO/.test(q.name)).map((q) => q.form)).toEqual(["analogue-in", "analogue-in", "analogue-in", "analogue-in"]);
  });
  test("a run of a power form isn't universal: only a channel's form makes a universal channel", () => {
    const g = generatePins({ channels: 1, ids: "+ -", first: 20, group: "24V out", form: "supply-out", universal: "io" });
    expect(g.points[0]!.universal).toBeUndefined();
    expect(generatePins({ channels: 2, ids: "IO C", first: 1, group: "UI#", form: "dry-in", universal: "io" }).points[0]!.universal).toBe("io");
  });
});

describe("v0.9 E294: each point its own form; Suggest and Check take only channels", () => {
  test("24V out set to Power output where it is: no longer a channel, so Suggest never offers it", () => {
    const { p, mod, s } = rig();
    updatePoint(p, mod.id, "24V out", { form: "supply-out" });
    expect(channelTypes(mod, mod.points!.find((q) => q.name === "24V out")!)).toEqual([]);
    const sug = suggestAllocation(p).find((x) => x.plant === s.id)!;
    expect(sug.channel?.point).not.toBe("24V out");
  });
  test("Check: an error for a plant point on a module point that isn't a channel", () => {
    const { p, mod, s } = rig();
    // On it as Suggest put it there before, when it counted as a channel.
    s.points![0]!.channel = { module: mod.id, point: "24V out" };
    updatePoint(p, mod.id, "24V out", { form: "supply-out" });
    const f = checkProject(p).filter((x) => /which isn't a channel/.test(x.message));
    expect(f.map((x) => [x.level, x.message])).toEqual([["error", "FCU-04-N-07-TT Value is on 24V out, which isn't a channel"]]);
  });
  test("a module's Terminals has a Form for each of its points, set by hand", () => {
    const body = readFileSync(new URL("../web/components/TerminalsBody.svelte", import.meta.url), "utf8");
    expect(body.includes("updatePoint(p, item.id, q.name, { form: e.currentTarget.value as PointForm")).toBe(true);
    expect(body.includes('<th title="Each point\'s form, set where it is: a channel\'s, or a power or comms point\'s">Form</th>')).toBe(true);
  });

});
