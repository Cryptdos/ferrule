/** v0.9 E899: what's a plant's own, or a supply's, is said once in a review, on one of its rows: left there, another of them doesn't bring it in. */
import { describe, expect, test } from "bun:test";
import { reviewSheet, takeSheet, type SheetLine } from "./gridsheet";
import { newProject, type Project } from "./model";
import { addPlant, addSupply, conductorsOf } from "./ops";
import { reviewSupplies, takeSupplies } from "./supplypaste";

describe("v0.9 E899: a plant's own, in Import's review", () => {
  const project = () => {
    const p = newProject("New");
    addPlant(p, "EF-01", "Extract fan", [], { points: [{ name: "Enable", form: "dry-in", pins: [] }, { name: "Fault", form: "contact", pins: [] }] });
    return p;
  };
  const lines = (...rows: SheetLine["cells"][]): SheetLine[] => rows.map((cells, i) => ({ line: i + 2, cells: { tag: "EF-01", description: "Toilet extract fan", ...cells } }));
  /** What's there once those rows are taken, the rest left. */
  const taking = (p: Project, raw: SheetLine[], ...take: number[]) => {
    const q = structuredClone(p);
    takeSheet(q, reviewSheet(q, raw).rows, (r) => take.includes(r.line!));
    const it = q.plant[0]!;
    return [it.description, ...(it.points ?? []).map((x) => `${x.name} ${x.form}`)];
  };
  const raw = lines({ point: "Enable", type: "DO" }, { point: "Fault", type: "DI", signal: "24 V DC" });
  test("its description is said on its first row, and the next says its own change alone", () => {
    expect(reviewSheet(project(), raw).rows.map((r) => r.what)).toEqual(["Description Extract fan → Toilet extract fan", "Signal Volt-free → Voltage"]);
  });
  test("left on its own row, the next brings in what it says and no more; taken there, it comes in by that", () => {
    expect(taking(project(), raw, 3)).toEqual(["Extract fan", "Enable dry-in", "Fault powered-out"]);
    expect(taking(project(), raw, 2)).toEqual(["Toilet extract fan", "Enable dry-in", "Fault contact"]);
    expect(taking(project(), raw, 2, 3)).toEqual(["Toilet extract fan", "Enable dry-in", "Fault powered-out"]);
  });
  test("a new point's row says its plant's change where it's the first with it", () => {
    const more = lines({ point: "Speed", type: "AO", signal: "0-10 V" }, { point: "Fault", type: "DI", signal: "24 V DC" });
    expect(reviewSheet(project(), more).rows.map((r) => [r.kind, r.what])).toEqual([["add", "A new point on it · Description Extract fan → Toilet extract fan"], ["change", "Signal Volt-free → Voltage"]]);
    expect(taking(project(), more, 3)[0]).toBe("Extract fan");
    expect(taking(project(), more, 2)).toEqual(["Toilet extract fan", "Enable dry-in", "Fault contact", "Speed analogue-in"]);
  });
  test("a new plant's is brought in by whichever of its rows are taken", () => {
    const fresh: SheetLine[] = ["Enable", "Fault"].map((point, i) => ({ line: i + 2, cells: { tag: "EF-09", description: "Another fan", point, type: i ? "DI" : "DO" } }));
    const q = newProject("New");
    takeSheet(q, reviewSheet(q, fresh).rows, (r) => r.line === 3);
    expect(q.plant.map((x) => [x.tag, x.description, x.points?.map((y) => y.name).join()])).toEqual([["EF-09", "Another fan", "Fault"]]);
  });
});

describe("v0.9 E899: a supply's own, pasted over one that's here", () => {
  const made = () => {
    const p = newProject("New");
    const s = addSupply(p, { name: "Ctl", system: "1ph", voltage: 24 });
    return { p, id: s.id, own: conductorsOf(p, s.id).map((d) => d.name) };
  };
  const line = (own: string[], role: string, name: string, more = {}) => ({ supply: "Ctl", system: "Single phase AC", voltage: "48 V", role: role.replace("$", own[0]!), name, ...more });
  const volts = (x: ReturnType<typeof made>, raw: Record<string, string>[], ...take: string[]) => {
    const q = structuredClone(x.p);
    takeSupplies(q, reviewSupplies(q, raw), (r) => take.includes(r.cells.name));
    return [q.supplies.find((s) => s.id === x.id)!.voltage, q.distributions.filter((d) => d.supply === x.id).map((d) => d.name).join()];
  };
  test("its voltage left on its first row, a new conductor's row doesn't bring it in", () => {
    const x = made();
    const raw = [line(x.own, "Line", x.own[0]!), line(x.own, "from $", "PCCT")];
    expect(reviewSupplies(x.p, raw).map((r) => r.what)).toEqual(["Voltage 24 V → 48 V", "A new conductor on it"]);
    expect(volts(x, raw, "PCCT")).toEqual([24, [...x.own, "PCCT"].join()]);
    expect(volts(x, raw, x.own[0]!, "PCCT")).toEqual([48, [...x.own, "PCCT"].join()]);
  });
  test("where a new conductor's row is the only one with it, that row says it, and brings it in", () => {
    const x = made();
    const raw = [line(x.own, "from $", "PCCT")];
    expect(reviewSupplies(x.p, raw).map((r) => [r.what, r.was])).toEqual([["A new conductor on it · Voltage 24 V → 48 V", { voltage: "24 V" }]]);
    expect(volts(x, raw, "PCCT")).toEqual([48, [...x.own, "PCCT"].join()]);
  });
});
