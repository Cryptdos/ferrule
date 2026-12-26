// v0.9 E419: plant as a grid (N1's board 1, as redrawn, ruled 22 Dec 2026 20:11 and 23 Dec 18:38 to 18:45): one row a
// point, the plant's tag and description repeated grey; drop-downs filtered by the row; a wrong value kept as typed and
// flagged, what's meant offered, Check counting it; grouped by system or not; the empty row at a system's foot; copy and
// paste with a spreadsheet, a paste read as the import's rows for its review (E422).
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkUnindexed } from "./checks";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { PANEL_GROUP, addFromEmpty, cellOf, copyRows, keptCount, kindOf, meantWord, optionsOf, parseTsv, pasteRows, plantGroups, plantRows, setCell, termSets, typeOf, type PRow } from "./plantgrid";
import { reviewRows } from "./review";
import { addSystem, setPlantDesign } from "./design";
import { parseProject } from "./validate";

const base = buildKs01(null).project;
const ks = () => structuredClone(base) as Project;
const rowOf = (p: Project, tag: string, point?: string): PRow => {
  const r = plantRows(p).find((x) => p.plant.find((q) => q.id === x.plant)?.tag === tag && (point === undefined || x.point === point));
  if (!r) throw new Error(`no row ${tag} ${point ?? ""}`);
  return r;
};

describe("v0.9 E419: one row a point", () => {
  test("a plant's points a row each, its tag and description black on its first row and grey after", () => {
    const p = ks();
    const plant = p.plant.find((x) => !x.module && !x.equipment && (x.points?.length ?? 0) > 1)!;
    const rows = plantRows(p).filter((r) => r.plant === plant.id);
    expect(rows.map((r) => r.point)).toEqual(plant.points!.map((q) => q.name));
    expect(rows[0]!.first).toBe(true);
    expect(cellOf(p, rows[0]!, "tag").grey).toBeUndefined();
    expect(cellOf(p, rows[1]!, "tag")).toEqual({ text: cellOf(p, rows[0]!, "tag").text, grey: true });
    expect(cellOf(p, rows[1]!, "description").grey).toBe(true);
  });
  test("grouped by system in the project's order, the panel's last; a group counts its plant and points", () => {
    const p = ks();
    const gs = plantGroups(p);
    const named = gs.filter((g) => g.key.startsWith("sys:") && g.system);
    expect(named.map((g) => g.system)).toEqual((p.systems ?? []).filter((s) => named.some((g) => g.system === s)));
    for (const g of gs) expect(g.points).toBe(g.rows.filter((r) => r.point).length);
    // A module and network equipment aren't plant here.
    expect(gs.flatMap((g) => g.rows).every((r) => { const it = p.plant.find((x) => x.id === r.plant)!; return !it.module && !it.equipment; })).toBe(true);
  });
  test("what kind a point is, in the grid's words, and its IO type", () => {
    expect(kindOf({ form: "contact" })).toBe("Volt-free contact");
    expect(kindOf({ form: "dry-in" })).toBe("Volt-free");
    expect(kindOf({ form: "analogue-out", signal: "10K3A1" })).toBe("Resistance");
    expect(kindOf({ form: "analogue-out", signal: "4–20 mA" })).toBe("Current");
    expect(kindOf({ form: "analogue-in", signal: "0–10 V" })).toBe("Voltage");
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    const it = p.plant.find((x) => x.id === r.plant)!;
    expect(typeOf(it, it.points!.find((q) => q.name === "Value"))).toBe("AI");
  });
});

describe("v0.9 E419: drop-downs filtered by the row", () => {
  test("an AI's kinds; a resistance's signals only resistances; a DI's kinds", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    expect(optionsOf(p, r, "kind")).toEqual(["Voltage", "Current", "Resistance", "Potentiometer"]);
    setCell(p, r, "kind", "Resistance");
    expect(cellOf(p, r, "kind").text).toBe("Resistance");
    const sigs = optionsOf(p, r, "signal");
    expect(sigs.length).toBeGreaterThan(0);
    expect(sigs.every((s) => kindOf({ form: "analogue-out", signal: s }) === "Resistance")).toBe(true);
    const d = rowOf(p, "B3-23", "Flow");
    expect(optionsOf(p, d, "kind")).toEqual(["Volt-free contact", "Voltage"]);
  });
  test("the terminals' usual sets for its form, every role suiting it", () => {
    expect(termSets("analogue-out").map((s) => s.text)).toEqual(["+V Sig=Signal", "Sig=Signal Ret=Return", "+V Sig=Signal 0V=Return"]);
    expect(termSets("contact")[0]!.text).toBe("C=Common NO=NO");
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    for (const s of optionsOf(p, r, "terminals")) {
      setCell(p, r, "terminals", s);
      expect(cellOf(p, r, "terminals")).toEqual({ text: s });
    }
  });
  test("a channel offered is free and of its type", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    const opts = optionsOf(p, r, "channel").filter(Boolean);
    expect(opts.length).toBeGreaterThan(0);
    setCell(p, r, "channel", opts[0]!);
    expect(cellOf(p, r, "channel").text).toBe(opts[0]!);
    expect(cellOf(p, r, "channel").wrong).toBeUndefined();
  });
});

describe("v0.9 E419: a wrong value kept as typed and flagged", () => {
  test("NO on an AI: kept, flagged with what's meant, counted by Check, put right with Use it", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    setCell(p, r, "terminals", "Sig=Signal Ret=NO");
    const c = cellOf(p, r, "terminals");
    expect(c.text).toBe("Sig=Signal Ret=NO");
    expect(c.wrong).toEqual({ says: "NO doesn't suit an analogue input", meant: "Sig=Signal Ret=Return" });
    expect(meantWord(c.text, c.wrong!.meant!)).toBe("Return");
    expect(keptCount(p)).toBe(1);
    const f = checkUnindexed(p).filter((x) => x.message.includes("kept as typed"));
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toBe('Temperature sensor Value (B3-36): Terminals "Sig=Signal Ret=NO" kept as typed in the plant grid: NO doesn\'t suit an analogue input. You may want Return');
    expect(f[0]!.group).toBe("Plant and controller");
    expect(f[0]!.design).toEqual({ plant: r.plant, point: "Value" });
    // *Use it*: what's meant set, and what was typed gone.
    setCell(p, r, "terminals", c.wrong!.meant!);
    expect(cellOf(p, r, "terminals")).toEqual({ text: "Sig=Signal Ret=Return" });
    expect(keptCount(p)).toBe(0);
    expect(checkUnindexed(p).some((x) => x.message.includes("kept as typed"))).toBe(false);
  }, 60_000);
  test("a signal that isn't one is kept; a near one (case, a dash) is taken as it", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    setCell(p, r, "signal", "banana");
    expect(cellOf(p, r, "signal").wrong?.says).toMatch(/^banana isn't a signal for/);
    setCell(p, r, "kind", "Resistance");
    const s = optionsOf(p, r, "signal")[0]!;
    setCell(p, r, "signal", s.toLowerCase());
    expect(cellOf(p, r, "signal")).toEqual({ text: s });
  });
  test("the format moves on: 127; a file of 126 is refused, naming the Ferrule it needs", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(127);
    const old = JSON.parse(JSON.stringify(newProject("t")));
    old.version = 126;
    expect(() => parseProject(old)).toThrow(/Ferrule/);
  });
  test("what's kept is saved with the project and read back", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    setCell(p, r, "terminals", "Sig=Signal Ret=NO");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(cellOf(back, r, "terminals").wrong?.meant).toBe("Sig=Signal Ret=Return");
  });
});

describe("v0.9 E419: the empty row at a system's foot", () => {
  test("a point typed goes on the plant above; a tag typed is a new plant in that system", () => {
    const p = ks();
    addSystem(p, "Ventilation");
    setPlantDesign(p, rowOf(p, "B3-36").plant, { system: "Ventilation" });
    const g = plantGroups(p).find((x) => x.system === "Ventilation")!;
    expect(plantGroups(p).map((x) => x.key)).toContain(PANEL_GROUP);
    const above = g.rows[g.rows.length - 1]!;
    const id = addFromEmpty(p, g, "point", "Alarm")!;
    expect(id).toBe(`${above.plant}:Alarm`);
    expect(p.plant.find((x) => x.id === above.plant)!.points!.some((q) => q.name === "Alarm")).toBe(true);
    const nid = addFromEmpty(p, g, "tag", "EF-09")!;
    const made = p.plant.find((x) => `${x.id}:` === nid)!;
    expect(made.tag).toBe("EF-09");
    expect(made.system).toBe(g.system);
  });
});

describe("v0.9 E419: copy and paste with a spreadsheet", () => {
  test("rows copied as tab-separated lines, read back the same", () => {
    const p = ks();
    const g = plantGroups(p).find((x) => x.rows.length > 2)!;
    const text = copyRows(p, g.rows.slice(0, 3), ["tag", "point", "type"]);
    const back = parseTsv(text);
    expect(back).toHaveLength(3);
    expect(back[0]![0]).toBe(cellOf(p, { ...g.rows[0]!, first: true }, "tag").text);
    expect(parseTsv('"a\tb"\tc\n"say ""hi"""\td')).toEqual([["a\tb", "c"], ['say "hi"', "d"]]);
  });
  test("a paste over a row is a change to it; one past the last is new plant, through the review", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    const rows = plantRows(p);
    const at = rows.indexOf(rows.find((x) => x.id === r.id)!);
    const raw = pasteRows(p, "PT1000", { row: at, col: "signal" }, rows, ["tag", "description", "point", "type", "kind", "signal"]);
    expect(raw).toHaveLength(1);
    expect(raw[0]!.cells.tag).toBe("B3-36");
    const rv = reviewRows(p, raw);
    expect(rv[0]!.kind).toBe("change");
    expect(rv[0]!.what).toBe("Signal none → PT1000");
    const add = pasteRows(p, "EF-10\tExtract fan\tRun\tDI\tVolt-free contact", { row: rows.length, col: "tag" }, rows, ["tag", "description", "point", "type", "kind", "signal"], "Ventilation");
    expect(add[0]!.cells).toMatchObject({ tag: "EF-10", description: "Extract fan", point: "Run", type: "DI", form: "volt-free contact", system: "Ventilation" });
    expect(reviewRows(p, add)[0]!.kind).toBe("add");
  });
});
