/** E731: Suggest's plan: systems together or modules in order, the spare over the controller or on each module. */
import { describe, expect, test } from "bun:test";
import { newProject, plantLabel, type IoPoint, type Project } from "./model";
import { addController, addModule, updateController } from "./controllers";
import { acceptSuggestion, addDesignPoint, addSystem, allocate, pointKey, setPlantDesign, suggestAllocation, suggestAnswersOf, suggestBack, suggestSplits } from "./design";
import { addPlant } from "./ops";
import { parseProject } from "./validate";

/** A fan coil floor: a DI-16, three UIO-16 and a DO-8, and what goes on them, as one was laid out by hand. */
function floor() {
  const p = newProject("t");
  const c = addController(p, "Panel controller");
  for (const type of ["host", "di", "uio", "uio", "uio", "do"] as const) addModule(p, c.id, { type, channels: type === "do" ? 8 : 16, ...(type === "host" ? { pattern: null } : {}) });
  const add = (system: string, tag: string, ...points: [string, IoPoint["form"]][]) => {
    if (!p.systems?.includes(system)) addSystem(p, system);
    const it = addPlant(p, tag, "");
    setPlantDesign(p, it.id, { system });
    for (const [name, form] of points) addDesignPoint(p, it.id, { name, form });
    return it;
  };
  const tt = (system: string, ...tags: string[]) => tags.forEach((t) => add(system, `${t}-TT`, ["Temp", "analogue-out"]));
  add("Safety", "FAI-01-S1", ["Fire", "contact"]);
  add("Safety", "FAI-01-S2", ["Fire", "contact"]);
  tt("Cooling", "AC-01");
  tt("Air handling unit", "AHU-SA", "AHU-EA");
  const run = (z: string, n: number, ab: number) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, "0")).flatMap((x) => (Number(x) === ab ? [`FCU-${z}-${x}A`, `FCU-${z}-${x}B`] : [`FCU-${z}-${x}`]));
  tt("North", ...run("N", 14, 8));
  tt("South", ...run("S", 15, 9));
  tt("East", "FCU-E-01", "FCU-E-02");
  for (const f of ["EF-01", "EF-02", "EF-03"]) add("Extract", f, ["Enable", "dry-in"], ["Fault", "contact"]);
  tt("Extract", "EF-01", "EF-02", "EF-03");
  add("Valves", "CV-01", ["Position", "analogue-in"], ["Feedback", "analogue-out"]);
  updateController(p, c.id, { spareWanted: 10 });
  const mods = c.slots.map((s) => s.module!);
  return { p, c, mods };
}
const at = (p: Project, lines: ReturnType<typeof suggestAllocation>, module: string) =>
  lines.filter((l) => l.channel?.module === module).sort((a, b) => Number(/\d+$/.exec(a.channel!.point)![0]) - Number(/\d+$/.exec(b.channel!.point)![0])).map((l) => `${plantLabel(p.plant.find((x) => x.id === l.plant)!)} ${l.point}`);
const base = (p: Project) => suggestAnswersOf(p);

describe("E731: how Suggest fills the modules", () => {
  test("modules in order, as listed, the spare over the controller: as it was laid out by hand", () => {
    const { p, mods } = floor();
    const lines = suggestAllocation(p, { ...base(p), fill: "order" });
    expect(lines.every((l) => l.channel)).toBe(true);
    const [, di, a, b, c, dout] = mods as [string, string, string, string, string, string];
    expect(at(p, lines, di)).toEqual(["FAI-01-S1 Fire", "FAI-01-S2 Fire", "EF-01 Fault", "EF-02 Fault", "EF-03 Fault"]);
    expect(at(p, lines, dout)).toEqual(["EF-01 Enable", "EF-02 Enable", "EF-03 Enable"]);
    expect(at(p, lines, a)).toHaveLength(16);
    expect(at(p, lines, a).slice(0, 4)).toEqual(["AC-01-TT Temp", "AHU-SA-TT Temp", "AHU-EA-TT Temp", "FCU-N-01-TT Temp"]);
    expect(at(p, lines, a)[15]).toBe("FCU-N-12-TT Temp");
    expect(at(p, lines, b)).toHaveLength(16);
    expect(at(p, lines, b)[0]).toBe("FCU-N-13-TT Temp");
    expect(at(p, lines, c)).toEqual(["FCU-S-14-TT Temp", "FCU-S-15-TT Temp", "FCU-E-01-TT Temp", "FCU-E-02-TT Temp", "EF-01-TT Temp", "EF-02-TT Temp", "EF-03-TT Temp", "CV-01 Position", "CV-01 Feedback"]);
    expect(suggestSplits(p, lines).map((x) => x.system)).toEqual(["North", "South"]);
  });
  test("to start, each system whole on one module, the spare over the controller", () => {
    const { p, mods } = floor();
    const lines = suggestAllocation(p);
    expect(lines.every((l) => l.channel)).toBe(true);
    const n = mods.map((m) => at(p, lines, m).length);
    expect(n).toEqual([0, 5, 10, 15, 16, 3]);
    expect(at(p, lines, mods[3]!).every((x) => x.startsWith("FCU-N"))).toBe(true);
    expect(at(p, lines, mods[4]!).every((x) => x.startsWith("FCU-S"))).toBe(true);
    expect(suggestSplits(p, lines)).toEqual([]);
  });
  test("the spare on each module: each leaves its share, and what has no room says why", () => {
    const { p, mods } = floor();
    const lines = suggestAllocation(p, { ...base(p), spare: "module" });
    for (const m of mods.slice(2, 5)) expect(at(p, lines, m).length).toBeLessThanOrEqual(14);
    expect(lines.filter((l) => l.channel)).toHaveLength(49);
    const tight = suggestAllocation(p, { ...base(p), spare: "module", fill: "order" });
    expect(tight.filter((l) => !l.channel)).toEqual([]);
    updateController(p, p.controllers![0]!.id, { spareWanted: 20 });
    const left = suggestAllocation(p, { ...base(p), spare: "module", fill: "order" }).filter((l) => !l.channel);
    expect(left).toHaveLength(5);
    expect(left[0]!.why).toBe("what's left is your 20 % spare");
  });
  test("one put somewhere by hand: the rest of its system goes with it, and the others round them", () => {
    const { p, mods } = floor();
    const n = p.plant.find((x) => x.tag === "FCU-N-01-TT")!;
    allocate(p, n.id, "Temp", { module: mods[4]!, point: "IO3" });
    const lines = suggestAllocation(p);
    expect(lines.every((l) => l.channel)).toBe(true);
    expect(at(p, lines, mods[4]!).every((x) => x.startsWith("FCU-N"))).toBe(true);
    expect(at(p, lines, mods[4]!)).toHaveLength(14);
    expect(suggestSplits(p, lines)).toEqual([]);
  });
  test("left out, they're not planned; one point alone goes where its system is", () => {
    const { p, mods } = floor();
    const s1 = p.plant.find((x) => x.tag === "FCU-S-01-TT")!;
    expect(suggestAllocation(p, base(p), { out: new Set([pointKey(s1.id, "Temp")]) }).some((l) => l.plant === s1.id)).toBe(false);
    acceptSuggestion(p, suggestAllocation(p, base(p), { out: new Set([pointKey(s1.id, "Temp")]) }), base(p));
    const [one] = suggestAllocation(p, base(p), new Set([pointKey(s1.id, "Temp")]));
    expect(one!.channel).toEqual({ module: mods[4]!, point: "IO16" });
  });
  test("everything again: from nothing but those that stay, any with any other's channel, as one", () => {
    const { p, mods } = floor();
    acceptSuggestion(p, suggestAllocation(p, { ...base(p), fill: "order" }), { ...base(p), fill: "order" });
    expect(p.suggest).toEqual({ systems: [], within: "listed", fill: "order", spare: "over" });
    const stay = p.plant.find((x) => x.tag === "FCU-N-13-TT")!;
    const keep = new Set([pointKey(stay.id, "Temp")]);
    const a = { ...base(p), fill: "together" as const };
    const lines = suggestAllocation(p, a, { again: keep });
    expect(lines).toHaveLength(48);
    expect(lines.some((l) => l.plant === stay.id)).toBe(false);
    expect(suggestSplits(p, lines, keep)).toEqual([]);
    expect(acceptSuggestion(p, lines, a)).toBe(48);
    expect(stay.points![0]!.channel).toEqual({ module: mods[3]!, point: "IO1" });
    expect(new Set(p.plant.filter((x) => x.system === "North").map((x) => x.points![0]!.channel!.module)).size).toBe(1);
    // And the file keeps the answers.
    expect(suggestAnswersOf(parseProject(JSON.parse(JSON.stringify(p))))).toEqual(a);
  });
});

describe("E731: as few modules as it can", () => {
  test("where the systems' order would part one, the biggest are fitted first, each module's in the systems' order", () => {
    const { p, mods } = floor();
    // The valve wired on slot 5's last channels: South no longer fits there whole after the rest.
    const cv = p.plant.find((x) => x.tag === "CV-01")!;
    allocate(p, cv.id, "Position", { module: mods[4]!, point: "IO12" });
    allocate(p, cv.id, "Feedback", { module: mods[4]!, point: "IO13" });
    const lines = suggestAllocation(p);
    expect(lines.every((l) => l.channel)).toBe(true);
    expect(suggestSplits(p, lines)).toEqual([]);
    expect(at(p, lines, mods[4]!)).toEqual(["AHU-SA-TT Temp", "AHU-EA-TT Temp", "FCU-E-01-TT Temp", "FCU-E-02-TT Temp", "EF-01-TT Temp", "EF-02-TT Temp", "EF-03-TT Temp"]);
  });
  test("one bigger than any has room for is over two, not a point here and a point there", () => {
    const { p, mods } = floor();
    const cv = p.plant.find((x) => x.tag === "CV-01")!;
    for (const m of mods.slice(2, 5)) { const it = addPlant(p, `X-${m}`, ""); setPlantDesign(p, it.id, { system: "Valves" }); addDesignPoint(p, it.id, { name: "T", form: "analogue-out" }); allocate(p, it.id, "T", { module: m, point: "IO1" }); }
    void cv;
    updateController(p, p.controllers![0]!.id, { spareWanted: null });
    const lines = suggestAllocation(p);
    expect(lines.every((l) => l.channel)).toBe(true);
    const south = suggestSplits(p, lines).find((x) => x.system === "South");
    expect(south?.modules.length).toBe(2);
  });
});

describe("E731: each system on after the last (ruled 14:40)", () => {
  test("with room along the rail, the systems are on it in the order they're listed, each whole", () => {
    const { p } = floor();
    const c = p.controllers![0]!;
    addModule(p, c.id, { type: "uio", channels: 16, at: 5 });
    const [, , a, b, d, e] = c.slots.map((s) => s.module!) as [string, string, string, string, string, string];
    const lines = suggestAllocation(p);
    expect(lines.every((l) => l.channel)).toBe(true);
    expect(at(p, lines, a)).toEqual(["AC-01-TT Temp", "AHU-SA-TT Temp", "AHU-EA-TT Temp"]);
    expect([at(p, lines, b).length, at(p, lines, d).length]).toEqual([15, 16]);
    expect(at(p, lines, e)).toEqual(["FCU-E-01-TT Temp", "FCU-E-02-TT Temp", "EF-01-TT Temp", "EF-02-TT Temp", "EF-03-TT Temp", "CV-01 Position", "CV-01 Feedback"]);
    expect([suggestSplits(p, lines), suggestBack(p, base(p), lines)]).toEqual([[], []]);
    // Dragged up the list, it goes on where it's come to.
    const names = base(p).systems;
    const first = suggestAllocation(p, { ...base(p), systems: ["Valves", ...names.filter((n) => n !== "Valves")] });
    expect(at(p, first, a).slice(0, 2)).toEqual(["CV-01 Position", "CV-01 Feedback"]);
  });
  test("where the modules run out, the ones in a gap are said", () => {
    const { p, mods } = floor();
    const lines = suggestAllocation(p);
    expect(suggestBack(p, base(p), lines)).toEqual(["East", "Extract", "Valves"]);
    expect(at(p, lines, mods[2]!)).toHaveLength(10);
    const order = { ...base(p), fill: "order" as const };
    expect(suggestBack(p, order, suggestAllocation(p, order))).toEqual([]);
  });
});
