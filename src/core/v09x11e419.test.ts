// v0.9 E419: plant as a grid (N1's board 1, as redrawn, ruled 22 Dec 2026 20:11 and 23 Dec 18:38 to 18:45): one row a
// point, the plant's tag and description repeated grey; drop-downs filtered by the row; a wrong value kept as typed and
// flagged, what's meant offered, Check counting it; grouped by system or not; the empty row at a system's foot; copy and
// paste with a spreadsheet, a paste read as the import's rows for its review (E422).
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkUnindexed } from "./checks";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import { PANEL_GROUP, addFromEmpty, cellOf, copyRows, keptCount, meantWord, optionsOf, parseTsv, plantGroups, plantRows, setCell, termSets, typeOf, type PRow } from "./plantgrid";
import { addSystem, setPlantDesign, signalSaid } from "./design";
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
  test("a point's IO type, and its signal in the one set of words (v0.9 E797)", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    const it = p.plant.find((x) => x.id === r.plant)!;
    const q = it.points!.find((x) => x.name === "Value")!;
    expect(typeOf(it, q)).toBe("AI");
    expect(signalSaid(p, it, q)).toBe(cellOf(p, r, "signal").text);
  });
});

describe("v0.9 E419: drop-downs filtered by the row", () => {
  test("an AI's signals; a DI's (v0.9 E797: *What kind* and its lists of ranges and curves before)", () => {
    const p = ks();
    const r = rowOf(p, "B3-36", "Value");
    expect(optionsOf(p, r, "signal")).toEqual(["Voltage", "Current", "Resistance"]);
    setCell(p, r, "signal", "Resistance");
    expect(cellOf(p, r, "signal").text).toBe("Resistance");
    const d = rowOf(p, "B3-23", "Flow");
    expect(optionsOf(p, d, "signal")).toEqual(["Volt-free", "Voltage", "Voltage, 230 V AC", "Pulse"]);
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
    setCell(p, r, "signal", "resistance");
    expect(cellOf(p, r, "signal")).toEqual({ text: "Resistance" });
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
  test("any cell filled in is a new plant, in its group's system (v0.9 E705: a point went on the plant above)", () => {
    const p = ks();
    addSystem(p, "Ventilation");
    setPlantDesign(p, rowOf(p, "B3-36").plant, { system: "Ventilation" });
    const g = plantGroups(p).find((x) => x.system === "Ventilation")!;
    expect(plantGroups(p).map((x) => x.key)).toContain(PANEL_GROUP);
    const n = p.plant.length;
    const id = addFromEmpty(p, g, "point", "Alarm")!;
    expect(id).toMatch(/:Alarm$/);
    expect(p.plant.length).toBe(n + 1);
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
});
