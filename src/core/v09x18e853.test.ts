import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { clone, newProject, type Project } from "./model";
import { addSupply, addSwitchedLine, conductorsOf } from "./ops";
import { supplyRows, supplyText, type SCol } from "./supplygrid";
import { SUPPLY_SHEET, anyHere, pasteSupplies, reviewSupplies, suppliesPastedSaid, takeSupplies } from "./supplypaste";

type Cells = Partial<Record<SCol, string>>;
const copyOf = (p: Project, supply?: string): Cells[] =>
  supplyRows(p).filter((r) => !supply || r.supply.name === supply).map((r) => Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, supplyText(p, r, c.key as Exclude<SCol, "fed" | "sheets">)])));
const said = (p: Project, supply?: string) => copyOf(p, supply).map((l) => Object.values(l).join("|"));
const kinds = (p: Project, lines: Cells[], edits?: Record<string, Cells>) => reviewSupplies(p, lines, edits).map((r) => [r.kind, r.what]);
/** Its supplies, a few of its cells changed as they'd be in a spreadsheet. */
const changed = (lines: Cells[], at: (l: Cells) => boolean, to: Cells) => lines.map((l) => (at(l) ? { ...l, ...to } : l));

describe("v0.9 E853: a supply pasted that's here already follows Import's rules", () => {
  const cp02 = buildCp02(null).project;
  const controls = cp02.supplies.find((s) => s.name === "Controls")!;
  const [CCT, ZERO] = conductorsOf(cp02, controls.id).map((d) => d.name);

  test("its own copy pasted over it is all the same, whatever the words a colour or a voltage is typed in", () => {
    const p = clone(cp02);
    const lines = copyOf(p);
    expect(anyHere(p, lines)).toBe(true);
    expect(new Set(reviewSupplies(p, lines).map((r) => r.kind))).toEqual(new Set(["same"]));
    const typed = changed(lines, (l) => l.supply === "Controls", { voltage: "24", colour: "" });
    expect(new Set(reviewSupplies(p, typed).map((r) => r.kind))).toEqual(new Set(["same"]));
  });
  test("a colour, a size and a number changed: each cell with what it was, taken where it's ticked, all else as it was", () => {
    const p = clone(cp02);
    const lines = changed(changed(copyOf(p), (l) => l.supply === "Controls" && l.name === CCT, { colour: "Orange", size: "2.5" }), (l) => l.supply === "Controls" && l.name === ZERO, { tag: "44" });
    const rows = reviewSupplies(p, lines);
    const [a, b] = rows.filter((r) => r.kind !== "same");
    const was = supplyRows(p).find((r) => r.supply.name === "Controls" && r.d.name === CCT)!;
    expect(a!.was).toEqual({ colour: supplyText(p, was, "colour"), size: supplyText(p, was, "size") });
    expect(b!.what).toMatch(/^Wire number \d+ → 44$/);
    expect(rows.filter((r) => r.kind === "change")).toHaveLength(2);
    const [before, others] = [said(p), said(p).filter((l) => !l.startsWith("Controls"))];
    takeSupplies(p, rows, (r) => r.id === a!.id);
    expect(said(p).filter((l, i) => l !== before[i])).toHaveLength(1);
    expect(supplyRows(p).find((r) => r.id === was.id)!.d).toMatchObject({ colour: "Og", size: "2.5" });
    expect(said(p).filter((l) => !l.startsWith("Controls"))).toEqual(others);
    takeSupplies(p, reviewSupplies(p, lines), () => true);
    expect(new Set(reviewSupplies(p, lines).map((r) => r.kind))).toEqual(new Set(["same"]));
  });
  test("one conductor more than there was goes on it; a supply that isn't here is added beside one that is; nothing's removed", () => {
    const p = newProject("t");
    const c = addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const u = addSwitchedLine(p, conductorsOf(p, c.id)[0]!.id, { name: "MINE", tag: 9 });
    const set: Cells[] = [
      { supply: "Controls", system: "DC", voltage: "24 V", role: "+V", name: "CCT", tag: "3", colour: "Red" },
      { supply: "", role: "from CCT", name: "UPS", tag: "7", colour: "Red / White" },
      { supply: "", role: "0V", name: "0V", tag: "4" },
      { supply: "Mains", system: "Single phase AC", voltage: "230 V", role: "Line", name: "L", tag: "1" },
      { supply: "", role: "Neutral", name: "N", tag: "2" },
    ];
    expect(kinds(p, set)).toEqual([
      ["change", "Conductor +V → CCT · Wire number 1 → 3 · Colour none → Red"],
      ["add", "A new conductor on it"],
      ["change", "Wire number 2 → 4"],
      ["add", "New supply"],
      ["add", "Another conductor on it"],
    ]);
    takeSupplies(p, reviewSupplies(p, set), () => true);
    expect(supplyRows(p).map((r) => [r.supply.name, supplyText(p, r, "role"), r.d.name, r.d.tag])).toEqual([
      ["Controls", "+V", "CCT", 3],
      ["Controls", "from CCT", "MINE", 9],
      ["Controls", "from CCT", "UPS", 7],
      ["Controls", "0V", "0V", 4],
      ["Mains", "Line", "L", 1],
      ["Mains", "Neutral", "N", 2],
    ]);
    expect(p.distributions.find((d) => d.id === u.id)!.from).toBe(conductorsOf(p, c.id)[0]!.id);
  });
  test("two conductors' names change places; one another has is said at its cell, and the rest of its row taken", () => {
    const p = newProject("t");
    const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    addSwitchedLine(p, conductorsOf(p, s.id)[0]!.id, { name: "L1" });
    takeSupplies(p, reviewSupplies(p, [{ supply: "Mains", role: "Line", name: "N" }, { supply: "Mains", role: "Neutral", name: "L" }]), () => true);
    expect(conductorsOf(p, s.id).map((d) => d.name)).toEqual(["N", "L"]);
    const lines: Cells[] = [{ supply: "Mains", role: "Neutral", name: "L1", size: "4" }];
    const [r] = reviewSupplies(p, lines);
    expect([r!.kind, r!.what, r!.bad]).toEqual(["change", "Size none → 4", { name: { says: "This supply already has a conductor called L1" } }]);
    takeSupplies(p, [r!], () => true);
    expect([conductorsOf(p, s.id)[1]!.name, conductorsOf(p, s.id)[1]!.size]).toEqual(["L", "4"]);
    // Put right in the review, it's read again.
    expect(reviewSupplies(p, lines, { "line:1": { name: "N2" } })[0]!.what).toBe("Conductor L → N2");
  });
  test("a system with fewer conductors says which go, and only with its own row ticked", () => {
    const p = newProject("t");
    const s = addSupply(p, { name: "Mains", voltage: 400, system: "3ph-n" });
    const lines: Cells[] = [{ supply: "Mains", system: "Single phase AC", voltage: "230 V", role: "Line", name: "L" }, { supply: "Mains", role: "Neutral", name: "N", size: "6" }];
    const rows = reviewSupplies(p, lines);
    expect(rows[0]!.what).toBe("System Three phase AC + N → Single phase AC · Voltage 400 V → 230 V · Role L1 → Line · Conductor L1 → L · L2, L3 go, and what's on them is local");
    expect(rows[1]!.what).toBe("Size none → 6");
    takeSupplies(p, rows, (r) => r.line === 2);
    expect([p.supplies[0]!.system, p.supplies[0]!.voltage, conductorsOf(p, s.id).map((d) => `${d.name} ${d.size ?? ""}`.trim())]).toEqual(["3ph-n", 400, ["L1", "L2", "L3", "N 6"]]);
  });
  test("what says nothing it knows is a problem at its cell, and never taken", () => {
    const p = newProject("t");
    addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
    const was = said(p);
    const rows = reviewSupplies(p, [
      { supply: "Mains", role: "+V", name: "x" },
      { supply: "Mains", role: "Line", name: "L", colour: "teal" },
      { supply: "Mains", role: "Line", name: "L" },
      { supply: "Mains", role: "from CCT", name: "y" },
    ]);
    expect(rows.map((r) => [r.kind, r.what])).toEqual([
      ["problem", "+V isn't one of a Single phase AC supply's"],
      ["problem", "teal isn't a colour here: Brown, Bn, Blue / White"],
      ["problem", "Line is in it twice"],
      ["problem", "there's no CCT for it to be switched from"],
    ]);
    takeSupplies(p, rows, () => true);
    expect(said(p)).toEqual(was);
  });
});

describe("v0.9 E857: a copied supply takes the next free wire numbers", () => {
  test("CP-02's Controls copied in its own project: the next ones free, and Check has nothing new to say", () => {
    const p = clone(buildCp02(null).project);
    const had = checkProject(p).map((f) => f.message);
    const tags = p.distributions.map((d) => d.tag);
    expect(suppliesPastedSaid(p, pasteSupplies(p, copyOf(p, "Controls"), true))).toBe("Controls (2) added");
    const mine = supplyRows(p).filter((r) => r.supply.name === "Controls (2)");
    expect(mine.length).toBe(copyOf(p, "Controls").length);
    for (const r of mine) expect(tags).not.toContain(r.d.tag);
    expect(new Set(p.distributions.map((d) => d.tag)).size).toBe(p.distributions.length);
    expect(checkProject(p).map((f) => f.message).filter((m) => !had.includes(m))).toEqual([]);
    // All else is as it was, colours and sizes too.
    const less = (l: string) => l.split("|").filter((_, i) => i !== SUPPLY_SHEET.findIndex((c) => c.key === "tag") && i !== 0).join("|");
    expect(said(p, "Controls (2)").map(less)).toEqual(said(p, "Controls").map(less));
  });
  test("pasted in another project it keeps its own", () => {
    const from = buildCp02(null).project;
    const to = newProject("t");
    pasteSupplies(to, copyOf(from, "Controls"));
    expect(said(to)).toEqual(said(from, "Controls"));
  });
});
