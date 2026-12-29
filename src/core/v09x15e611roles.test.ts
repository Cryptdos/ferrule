import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { DRAWN_ONLY, FORMAT_VERSION, POINT_ROLES, newProject, type PointForm, type Project } from "./model";
import { addController, addModule } from "./controllers";
import { autoColourOfLeg } from "./legcolours";
import { addElement, addPlant, connect, placePlantView, updatePoint } from "./ops";
import { carryingPins, deadPins, parseQuickEntry, roleNotices, roleOfWord, roleProblems, ROLE_WORDS } from "./points";
import { renumber } from "./renumber";
import { cableSchedule, wireMarkers } from "./schedules";
import { parseProject } from "./validate";
import { earthWires, legLabels } from "./wires";

// v0.9 E611, PR 2 (ruled 28 Dec 2026, 08:47 to 15:27, on the board *Ferrule: point terminals board*): a point's terminal
// can be its earth, drawn only. Every point offers *FE* after its own roles but a supply point, which keeps *Earth*; a
// comms port offers *FE* alone. Neither is warned of; a role's cap greys it and a click moves it; a terminal with no role
// is told what to do; and a wire on an *Earth* or *FE* terminal is an earth wire (v0.9 E609).
const web = readFileSync(new URL("../web/components/PointTerminals.svelte", import.meta.url), "utf8");

function sensor(): { p: Project; pg: string; plantId: string } {
  const p = newProject("T");
  const pg = p.pages[0]!.id;
  const it = addPlant(p, "TT", "Supply air temperature", ["1", "2", "3"], {
    prefix: "B",
    points: [{ name: "Value", form: "analogue-in", pins: ["1", "2", "3"], roles: { "1": "signal", "2": "return" } }],
  });
  return { p, pg, plantId: it.id };
}

describe("v0.9 E611: FE and Earth, drawn only", () => {
  test("fail first: an AI with 3 and no role warns 3 has no role; set to FE, nothing", () => {
    const { p, plantId } = sensor();
    const it = () => p.plant.find((x) => x.id === plantId)!;
    const q = () => it().points![0]!;
    expect(roleNotices(it(), q())).toEqual(["3 has no role: give it one, or untick it if the point doesn't use it"]);
    // Properties' list of terminals that do nothing keeps its words.
    expect(deadPins(it()).get("3")).toBe("3 has no role: it does nothing in Simulate");
    updatePoint(p, plantId, "Value", { roles: { "3": "fe" } });
    expect(q().roles?.["3"]).toBe("fe");
    expect(roleProblems(it(), q())).toEqual([]);
    expect(deadPins(it()).has("3")).toBe(false);
    // Simulate reads it as nothing: drawn only.
    expect(carryingPins(q())).toEqual(["1", "2"]);
  });
  test("fail first: a module's FE wired to a plain terminal is an earth wire by its FE end: green-yellow by itself, no number", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const m = addModule(p, addController(p, "Controller").id, { type: "ai", channels: 2, pattern: { ids: "S C FE", group: "AI#", roles: { S: "signal", C: "return", FE: "fe" } } });
    expect(m.points![0]!.roles).toEqual({ "1": "signal", "2": "return", "3": "fe" });
    const v = placePlantView(p, pg, m.id, [20, 20]);
    // The FE end alone makes it one: the terminal it lands on is a plain one.
    const t = addElement(p, pg, "terminal", [60, 40]);
    const w = connect(p, pg, [v.id, "3"], [t.id, "1"]);
    renumber(p);
    expect(earthWires(p).has(w.id)).toBe(true);
    expect(autoColourOfLeg(p, w.id)).toBe("GnYe");
    expect(p.pages[0]!.segments.find((s) => s.id === w.id)!.colour).toBe("GnYe");
    expect(legLabels(p, p.pages[0]!).get(w.id)?.number).toBeUndefined();
    expect(wireMarkers(p).some((r) => r.end.startsWith(`${m.tag}:`))).toBe(false);
    // To an earth terminal or an earth symbol, as any earth wire is.
    const e = addElement(p, pg, "terminal", [70, 30], { params: { function: "earth" } });
    const w2 = connect(p, pg, [v.id, "5"], [e.id, "1"]);
    renumber(p);
    expect(earthWires(p).has(w2.id)).toBe(true);
    expect(autoColourOfLeg(p, w2.id)).toBe("GnYe");
    expect(legLabels(p, p.pages[0]!).get(w2.id)?.number).toBeUndefined();
  });
  test("fail first: a field FE wire is an earth wire too: no number, its colour the cable's", () => {
    const { p, pg, plantId } = sensor();
    updatePoint(p, plantId, "Value", { roles: { "3": "fe" } });
    const v = placePlantView(p, pg, plantId, [40, 60]);
    const t = addElement(p, pg, "terminal", [20, 40]);
    const toTerm = connect(p, pg, [t.id, "2"], [v.id, "3"]);
    renumber(p);
    expect(earthWires(p).has(toTerm.id)).toBe(true);
    expect(legLabels(p, p.pages[0]!).get(toTerm.id)?.number).toBeUndefined();
    // A field wire's Auto is none (v0.8 E16): its core is the cable's.
    expect(autoColourOfLeg(p, toTerm.id)).toBe("");
  });
  test("a supply point's Earth an earth end too: PE looped device to device is E to E", () => {
    const p = newProject("T");
    const pg = p.pages[0]!.id;
    const mk = (tag: string) => addPlant(p, tag, "Fan", ["L", "N", "E"], { prefix: "EF", points: [{ name: "Power", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } }] });
    const a = placePlantView(p, pg, mk("1").id, [20, 50]);
    const b = placePlantView(p, pg, mk("2").id, [70, 50]);
    const loop = connect(p, pg, [a.id, "E"], [b.id, "E"]);
    expect(earthWires(p).has(loop.id)).toBe(true);
    // Not joined to the Earth by name: an end only (netJoins, v0.8 E149), so its conductor is what it's wired to.
    expect(p.conductors.find((c) => c.id === loop.conductor)!.terminals.length).toBe(2);
  });
  test("FE offered after every form's own roles but a supply point's; a supply point keeps Earth; a comms port FE alone", () => {
    const has = (f: PointForm, r: string) => POINT_ROLES[f].some((x) => x.role === r);
    for (const f of ["contact", "dry-in", "powered-out", "powered-in", "analogue-out", "analogue-in", "through"] as PointForm[]) {
      expect(POINT_ROLES[f].at(-1)!.role).toBe("fe");
      expect(has(f, "earth")).toBe(false);
    }
    for (const f of ["supply-in", "supply-out", "supply-io"] as PointForm[]) {
      expect(has(f, "earth")).toBe(true);
      expect(has(f, "fe")).toBe(false);
    }
    expect(POINT_ROLES.comms.map((x) => x.role)).toEqual(["fe"]);
    expect(POINT_ROLES.none).toEqual([]);
    expect(POINT_ROLES["analogue-in"].at(-1)).toEqual({ role: "fe", label: "FE", does: "Drawn only: a screen or a clean earth" });
    expect([...DRAWN_ONLY].sort()).toEqual(["earth", "fe"]);
  });
  test("a comms port still warns of nothing, its screen FE or not", () => {
    const p = newProject("T");
    const it = addPlant(p, "M", "Meter", ["+", "-", "0V", "SCR"], { points: [{ name: "Bus", form: "comms", pins: ["+", "-", "0V", "SCR"], roles: { SCR: "fe" } }] });
    expect(roleProblems(it, it.points![0]!)).toEqual([]);
    expect(deadPins(it).size).toBe(0);
  });
  test("quick entry, the grid and the import take FE as a role word", () => {
    expect(ROLE_WORDS.fe).toBe("FE");
    expect(roleOfWord("fe")).toBe("fe");
    expect(roleOfWord("FE")).toBe("fe");
    const q = parseQuickEntry("Value: S=Signal C=Return SCR=FE");
    const pt = q.points.find((x) => x.name === "Value")!;
    const scr = q.terminals.find((t) => q.pins[t]?.id === "SCR")!;
    expect(pt.roles?.[scr]).toBe("fe");
  });
  test("the cable schedule reads an FE terminal as an earth core, as Earth", () => {
    const { p, pg, plantId } = sensor();
    updatePoint(p, plantId, "Value", { roles: { "3": "fe" } });
    const v = placePlantView(p, pg, plantId, [40, 70]);
    p.pages[0]!.boundaryY = 60;
    for (const [i, pin] of ["1", "2", "3"].entries()) connect(p, pg, [addElement(p, pg, "terminal", [30 + 4 * i, 60]).id, "2"], [v.id, pin]);
    renumber(p);
    const cable = cableSchedule(p).find((c) => c.description === "Supply air temperature")!;
    expect(cable.cores.find((c) => c.plantTerminal === "3")!.core).toBe("E");
  });
  test("FE is kept in the file; the format moved on (134)", () => {
    const { p, plantId } = sensor();
    updatePoint(p, plantId, "Value", { roles: { "3": "fe" } });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant.find((x) => x.id === plantId)!.points![0]!.roles?.["3"]).toBe("fe");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(134);
  });
  test("KS-01's sheet 45: the panel fans' PE looped, E to E, and on to the earth symbol, both earth wires", () => {
    const { project, wires, sheets, plant } = buildKs01(null);
    const page = project.pages.find((pg) => pg.id === sheets.earthWires.id)!;
    expect(page.title).toBe("Earth wires");
    // Its E is terminal 3, its Earth.
    expect([plant.panelFan, plant.exhaustFan].every((f) => f!.pins?.["3"]?.id === "E" && f!.points![0]!.roles?.["3"] === "earth")).toBe(true);
    const earth = earthWires(project);
    const labels = legLabels(project, page);
    for (const w of [wires.fanLoop!, wires.fanEarth!]) {
      expect(earth.has(w.id)).toBe(true);
      expect(autoColourOfLeg(project, w.id)).toBe("GnYe");
      expect(labels.get(w.id)?.number).toBeUndefined();
    }
    // Neither has a marker; the fans' L and N have theirs.
    const fanTags = [plant.panelFan!.tag, plant.exhaustFan!.tag];
    const marks = wireMarkers(project).filter((r) => fanTags.some((t) => r.end.startsWith(`${t}:`)));
    expect(marks.map((r) => r.end).sort()).toEqual(fanTags.flatMap((t) => [`${t}:L`, `${t}:N`]).sort());
  });
  test("KS-01's three-phase points keep three Lines each, with nothing to say", () => {
    const { project } = buildKs01(null);
    const three = project.plant.flatMap((it) => (it.points ?? []).filter((q) => q.pins.filter((t) => q.roles?.[t] === "line").length === 3).map((q) => ({ it, q })));
    expect(three.length).toBeGreaterThanOrEqual(6);
    for (const { it, q } of three) expect(roleProblems(it, q)).toEqual([]);
  });
  test("the chips: the form's own roles, a thin rule, then Earth or FE dashed; Line's cap three, Earth's and FE's none, every other one", () => {
    expect(web).toContain('{#if drawn.length}<span class="drawn">{#if own.length}<span class="rule" aria-hidden="true"></span>{/if}');
    expect(web).toContain('class="chip dashed"');
    expect(web).toContain('const capOf = (r: PinRole) => (DRAWN_ONLY.has(r) ? Infinity : r === "line" ? 3 : 1);');
    expect(web).toContain("class:full={!on && full(r.role, t)}");
    // A click at the cap gives it here and takes it off the latest given: one undo.
    expect(web).toContain("updatePoint(p, item.id, point.name, { roles: { [pin]: r, [latest]: \"\" } })");
    expect(web).toContain("{#each roleNotices(item, point) as m (m)}");
  });
});
