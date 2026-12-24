// v0.9 E422: the import's review (N1's board 4, ruled 23 Dec 2026, 18:26 to 18:53): every row against the project, an
// Add, Change, Rename, Same, Problem or Not in the file; Take, Keep or Skip, set to start by its kind; its cells edited in
// place, the row reviewed again; a problem's fixes; the foot's words; what's taken, one undo.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { applyReview, decisionOf, kindCounts, reviewRows, reviewSummary, START, type RawRow } from "./review";

const ks = () => structuredClone(buildKs01(null).project) as Project;
const row = (line: number, cells: RawRow["cells"]): RawRow => ({ line, cells });

describe("v0.9 E422: each row against the project", () => {
  test("an add, a change, the same, a problem, and what's not in the file (a whole file only)", () => {
    const p = ks();
    const raw = [
      row(2, { tag: "FCU-02-E-15-TT", description: "Fan coil 15 supply air temperature", point: "Value", form: "analogue output", signal: "10K3A1", type: "AI", terminals: "Sig=Signal Ret=Return" }),
      row(3, { tag: "FCU-02-E-15-TT", description: "Fan coil 15 supply air temperature", point: "Status", form: "volt-free contact", type: "DI" }),
      row(4, { tag: "B3-36", description: "Temperature sensor", point: "Value", form: "analogue output", signal: "PT1000", type: "AI" }),
      row(5, { tag: "B3-23", description: "Flow switch", point: "Flow", form: "volt-free contact", type: "DI" }),
      row(6, { tag: "HWS-01-TT", description: "Hot water", point: "Value", form: "analogue output", type: "DI" }),
      row(7, { tag: "#EX-01", description: "an example" }),
    ];
    const rows = reviewRows(p, raw, { whole: true });
    const by = (line: number) => rows.find((r) => r.line === line)!;
    expect(by(2).kind).toBe("add");
    expect(by(2).what).toBe("a new plant: AI, analogue output, 10K3A1, Sig=Signal Ret=Return");
    expect(by(3).what).toBe("a new point on it: DI, volt-free contact");
    expect(by(4).kind).toBe("change");
    expect(by(4).what).toBe("Signal none → PT1000");
    expect(by(5).kind).toBe("same");
    // A problem says what's wrong and offers what's meant.
    expect(by(6).kind).toBe("problem");
    expect(by(6).what).toBe("DI isn't what an analogue output needs (its form is AI)");
    expect(by(6).fixes).toEqual([{ label: "Read it as AI", col: "type", value: "AI" }]);
    // An example row is skipped, not listed.
    expect(rows.some((r) => r.line === 7)).toBe(false);
    // What's in the project and not in the file, kept to start.
    const gone = rows.filter((r) => r.kind === "gone");
    expect(gone.length).toBeGreaterThan(10);
    expect(gone.every((r) => decisionOf(r, {}) === "keep")).toBe(true);
    // A paste isn't a whole file: nothing's said to be gone.
    expect(reviewRows(p, raw).some((r) => r.kind === "gone")).toBe(false);
  });

  test("a role its form hasn't: what's meant, and its fix (*Make it Return*)", () => {
    const p = ks();
    const rows = reviewRows(p, [row(2, { tag: "FCU-02-E-11-TT", description: "Fan coil 11", point: "Value", form: "analogue output", type: "AI", terminals: "Sig=Signal Ret=NO" })]);
    expect(rows[0]!.kind).toBe("problem");
    expect(rows[0]!.what).toBe("NO doesn't suit an analogue output: you may want Return");
    expect(rows[0]!.fixes).toEqual([{ label: "Make it Return", col: "terminals", value: "Sig=Signal Ret=Return" }]);
  });

  test("a rename: a new tag whose points, terminals and description are a gone plant's, offered as new", () => {
    const p = ks();
    const it = p.plant.find((x) => x.tag === "B3-23")!;
    const rows = reviewRows(p, [row(2, { tag: "B3-24", description: it.description, point: "Flow", form: "volt-free contact", type: "DI" })], { whole: true });
    const r = rows.find((x) => x.line === 2)!;
    expect(r.kind).toBe("rename");
    expect(r.from).toBe("B3-23");
    expect(r.what).toBe("B3-23 → B3-24 · points, description and terminals the same");
    expect(r.fixes?.[0]?.label).toBe("Add it as new");
    expect(rows.some((x) => x.kind === "gone" && x.cells.tag === "B3-23")).toBe(false);
    // Taken as new, it's an add, and B3-23 is gone again.
    const asNew = reviewRows(p, [row(2, { tag: "B3-24", description: it.description, point: "Flow", form: "volt-free contact", type: "DI" })], { whole: true, asNew: new Set(["B3-24"]) });
    expect(asNew.find((x) => x.line === 2)!.kind).toBe("add");
  });

  test("a cell edited in place: the row's reviewed again (a change edited back is the same)", () => {
    const p = ks();
    const raw = [row(4, { tag: "B3-36", description: "Temperature sensor", point: "Value", form: "analogue output", signal: "PT1000", type: "AI" })];
    expect(reviewRows(p, raw)[0]!.kind).toBe("change");
    expect(reviewRows(p, raw, { edits: { "line:4": { signal: "" } } })[0]!.kind).toBe("same");
    // A problem fixed in place becomes what it is.
    const bad = [row(6, { tag: "HWS-01-TT", description: "Hot water", point: "Value", form: "analogue output", type: "DI" })];
    expect(reviewRows(p, bad, { edits: { "line:6": { type: "AI" } } })[0]!.kind).toBe("add");
  });
});

describe("v0.9 E422: what's taken", () => {
  test("to start: adds, changes and renames taken, problems skipped, what's not in the file kept; the foot's words", () => {
    expect(START).toEqual({ add: "take", change: "take", rename: "take", same: "skip", problem: "skip", gone: "keep" });
    const p = ks();
    const raw = [
      row(2, { tag: "FCU-02-E-15-TT", description: "Fan coil 15", point: "Value", form: "analogue output", type: "AI" }),
      row(3, { tag: "B3-36", description: "Temperature sensor", point: "Value", form: "analogue output", signal: "PT1000", type: "AI" }),
      row(4, { tag: "HWS-01-TT", description: "Hot water", point: "Value", form: "analogue output", type: "DI" }),
    ];
    const rows = reviewRows(p, raw, { whole: true });
    const said = reviewSummary(rows, (r) => decisionOf(r, {}));
    expect(said.said).toMatch(/^Takes 1 add and 1 change · keeps \d+ not in the file · skips 1 problem · one undo$/);
    expect(said.taking).toBe(2);
    expect(kindCounts(rows).problem).toBe(1);
  });
  test("taken: the adds and changes go in with their edits, a problem skipped, the file's tag form kept; a gone plant taken out only where Take is picked", () => {
    const p = ks();
    const raw = [
      row(2, { system: "Fan coils, level 2 east", tag: "fcu 02 e 15 tt", description: "Fan coil 15", point: "Value", form: "analogue output", signal: "ntc 10k", type: "AI", terminals: "Sig=Signal Ret=Return" }),
      row(3, { tag: "B3-36", description: "Temperature sensor", point: "Value", form: "analogue output", signal: "PT1000", type: "AI" }),
      row(4, { tag: "HWS-01-TT", description: "Hot water", point: "Value", form: "analogue output", type: "DI" }),
    ];
    const rows = reviewRows(p, raw, { whole: true, edits: { "line:3": { signal: "PT100" } } });
    const gone = rows.find((r) => r.kind === "gone" && r.cells.tag === "B4-26")!;
    const decided = { [gone.id]: "take" as const };
    const n = applyReview(p, rows, (r) => decisionOf(r, decided));
    expect(n).toBeGreaterThanOrEqual(4);
    const fcu = p.plant.find((x) => x.tag === "FCU-02-E-15-TT")!;
    expect(fcu.system).toBe("Fan coils, level 2 east");
    expect(fcu.points?.[0]).toMatchObject({ name: "Value", form: "analogue-out", signal: "NTC 10k", sensor: "passive" });
    expect(fcu.points?.[0]?.roles && Object.values(fcu.points[0].roles)).toEqual(["signal", "return"]);
    expect(p.plant.find((x) => x.tag === "B3-36")!.points?.[0]?.signal).toBe("PT100");
    expect(p.plant.some((x) => x.tag === "HWS-01-TT")).toBe(false);
    expect(p.plant.some((x) => x.tag === "B4-26")).toBe(false);
    expect(p.plant.some((x) => x.tag === "B3-23")).toBe(true);
  });
});
