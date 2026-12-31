import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { asCsv, csvRows, equipmentRows, equipmentSheet, equipmentTemplate, layoutOf, reviewSheet, takeSheet, type SheetLine } from "./gridsheet";
import { addDesignPlant, addDesignPoint, setPlantDesign } from "./design";
import { learnPattern, shapeKey } from "./descfromtag";
import { networkTemplate } from "./netsheet";
import { parseCsv } from "./csv";
import { newProject, clone, type Project } from "./model";
import { updateDesignPoint } from "./design";
import { updatePlant } from "./ops";
import { isXlsx, readXlsx, writeXlsx } from "./xlsx";

const count = (rows: { kind: string }[]) => rows.reduce((a, r) => ({ ...a, [r.kind]: (a[r.kind] ?? 0) + 1 }), {} as Record<string, number>);
const lines = (rows: readonly string[][]): SheetLine[] => {
  const l = layoutOf(rows);
  if (l.kind !== "grid") throw new Error(l.kind);
  return l.lines;
};
function sample(): Project {
  const p = newProject("e767");
  for (const [tag, words, pts] of [["EF-01", "Extract fan 1", ["Enable", "Fault"]], ["EF-02", "Extract fan 2", ["Enable", "Fault"]], ["TT-01", "Space temperature", ["Sensor"]]] as const) {
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag, description: words });
    setPlantDesign(p, it.id, { system: "Ventilation" });
    for (const name of pts) {
      addDesignPoint(p, it.id, { name });
      updateDesignPoint(p, it.id, name, { form: name === "Enable" ? "dry-in" : name === "Fault" ? "contact" : "analogue-out" });
    }
  }
  p.systems = ["Ventilation"];
  return p;
}

test("a workbook written is read back as it was typed", () => {
  const rows = [["Tag", "Terminals", "Drawn"], ["EF-01", "+V=Input Enable=Common", "1-31"], ["=A1", "'quoted'", "<&>\"é"]];
  const b = writeXlsx([{ name: "Equipment", rows, cols: [{ w: 10, list: ["a", "b"] }] }]);
  expect(isXlsx(b)).toBe(true);
  expect(readXlsx(b)).toEqual(rows);
});

test("the export comes straight back in, all of it the same, as Excel and as a CSV", () => {
  const p = sample();
  for (const rows of [readXlsx(writeXlsx([equipmentSheet(p)])), csvRows(new TextEncoder().encode(asCsv(equipmentRows(p))))]) {
    const r = reviewSheet(p, lines(rows), { whole: true });
    expect(count(r.rows)).toEqual({ same: 5 });
  }
});

test("what's flagged in the project already isn't the import's to say where the sheet leaves it (E786)", () => {
  const p = newProject("flags");
  for (const n of ["01", "02", "03"]) {
    const it = addDesignPlant(p, "");
    updatePlant(p, it.id, { tag: `FCU-02-N-${n}-TT`, description: "FCU-02-N-01 supply air temperature" });
    setPlantDesign(p, it.id, { system: "Air" });
  }
  const rows = equipmentRows(p);
  const l = layoutOf(rows);
  if (l.kind !== "grid") throw new Error(l.kind);
  expect(reviewSheet(p, l.lines).rows.map((r) => r.kind)).toEqual(["same", "same", "same"]);
  // Changed to something that isn't right, it's a change, flagged at its cell.
  const d = rows[0]!.indexOf("Description");
  rows[3]![d] = "FCU-02-N-01 return air temperature";
  const again = layoutOf(rows);
  const r = reviewSheet(p, again.kind === "grid" ? again.lines : []).rows;
  expect(r.map((x) => x.kind)).toEqual(["same", "same", "change"]);
});
test("into a new project, the sheet's the same going out as it was coming in", () => {
  const p = sample();
  const rows = equipmentRows(p);
  const q = newProject("new");
  const r = reviewSheet(q, lines(rows));
  expect(count(r.rows)).toEqual({ add: 5 });
  takeSheet(q, r.rows, () => true);
  const plain = (x: string[][]) => x.map((c) => [...c.slice(0, 8), ...c.slice(9)]);
  expect(plain(equipmentRows(q))).toEqual(plain(rows));
});

test("Equipment's sheet has a Network column and isn't a network sheet; a network's is", () => {
  expect(layoutOf(equipmentRows(sample())).kind).toBe("grid");
  expect(layoutOf(networkTemplate()[0]!.rows).kind).toBe("network");
  expect(layoutOf([["Plant Ref", "Point Description", "Pt Type"], ["EF-01", "Enable", "DO"]]).kind).toBe("other");
  const t = layoutOf(readXlsx(writeXlsx(equipmentTemplate())));
  expect(t.kind === "grid" && [t.lines.length, t.examples]).toEqual([0, 3]);
});

test("a plant's own cell changed on one of its rows is taken once, and the row that says it shows it", () => {
  const p = sample();
  const rows = equipmentRows(p);
  rows.find((r) => r[1] === "EF-02" && r[5] === "Fault")![2] = "Toilet extract";
  const r = reviewSheet(p, lines(rows), { whole: true });
  expect(count(r.rows)).toEqual({ same: 4, change: 1 });
  const ch = r.rows.find((x) => x.kind === "change")!;
  expect([ch.cells.point, ch.was]).toEqual(["Fault", { description: "Extract fan 2" }]);
  const q = clone(p);
  takeSheet(q, r.rows, (x) => x.kind === "change");
  expect(q.plant.find((x) => x.tag === "EF-02")!.description).toBe("Toilet extract");
});

test("a problem says what it is; a value that isn't right is taken as typed, flagged; an empty cell leaves what's there", () => {
  const p = sample();
  const head = equipmentRows(p)[0]!;
  const row = (o: Record<string, string>) => head.map((h) => o[h] ?? "");
  const r = reviewSheet(p, lines([head, row({ Tag: "EF-01", Point: "Enable", Description: "" }), row({ Point: "x", Description: "none above" }), row({ Tag: "EF-03", Point: "#NAME?" }), row({ Tag: "EF-04", Description: "Fan", Point: "Enable", "IO type": "DO", Channel: "A9 DO1" }), row({ Tag: "EF-04", Point: "Enable" })]));
  const by = Object.fromEntries(r.rows.map((x) => [x.line!, x]));
  expect(by[2]!.kind).toBe("same");
  expect(by[3]!.cells.tag).toBe("EF-01");
  expect(by[4]!.what).toMatch(/formula/);
  expect([by[5]!.kind, by[5]!.bad?.channel?.says]).toEqual(["add", expect.stringMatching(/no such channel/)]);
  expect(by[6]!.what).toMatch(/in it twice/);
});

test("a tag changed with its words and points the same is a rename, or new where that's asked", () => {
  const p = sample();
  const rows = equipmentRows(p).map((r) => r.map((c) => (c === "EF-02" ? "EF-20" : c)));
  const r = reviewSheet(p, lines(rows), { whole: true });
  expect(count(r.rows)).toEqual({ same: 3, rename: 2 });
  const q = clone(p);
  takeSheet(q, r.rows, (x) => x.kind === "rename");
  expect(q.plant.map((x) => x.tag)).toEqual(["EF-01", "EF-20", "TT-01"]);
  expect(count(reviewSheet(p, lines(rows), { whole: true, asNew: new Set(["EF-20"]) }).rows)).toEqual({ same: 3, add: 2, gone: 1 });
});

test("what's not in the sheet stays till it's ticked to go", () => {
  const p = sample();
  const rows = equipmentRows(p).filter((r) => r[1] !== "TT-01" && r[5] !== "Fault");
  const r = reviewSheet(p, lines(rows), { whole: true });
  expect(count(r.rows)).toEqual({ same: 2, gone: 3 });
  const q = clone(p);
  takeSheet(q, r.rows, () => true);
  expect(q.plant.map((x) => [x.tag, x.points?.length])).toEqual([["EF-01", 1], ["EF-02", 1]]);
});

test("the examples go out and come back the same", () => {
  // Built by the build scripts where they've been run; else passed over.
  for (const f of ["cp01", "db01", "cp02", "bms01"]) {
    let text = "";
    try {
      text = readFileSync(`/tmp/fx-${f}.ferrule`, "utf8");
    } catch {
      continue;
    }
    const p = JSON.parse(text) as Project;
    expect(Object.keys(count(reviewSheet(p, lines(equipmentRows(p)), { whole: true }).rows))).toEqual(["same"]);
  }
});

test("a new plant whose words its tag's pattern gives follows it, brought in; the sheet's own words are its own", () => {
  const p = newProject("follows");
  const first = addDesignPlant(p, "");
  updatePlant(p, first.id, { tag: "FCU-04-N-01-TT", description: "FCU supply air temperature, Level 04, North, Unit 01" });
  p.tagPatterns = { [shapeKey("FCU-04-N-01-TT")!]: learnPattern("FCU-04-N-01-TT", first.description)! };
  const { rows } = reviewSheet(p, [
    { line: 2, cells: { tag: "FCU-04-N-02-TT", point: "Value", type: "AI" } },
    { line: 3, cells: { tag: "FCU-04-N-03-TT", description: "Its own", point: "Value", type: "AI" } },
  ]);
  takeSheet(p, rows, () => true);
  const by = (t: string) => p.plant.find((x) => x.tag === t)!;
  expect([by("FCU-04-N-02-TT").description, by("FCU-04-N-02-TT").descByTag]).toEqual(["FCU supply air temperature, Level 04, North, Unit 02", "worked"]);
  expect([by("FCU-04-N-03-TT").description, by("FCU-04-N-03-TT").descByTag]).toEqual(["Its own", undefined]);
});
