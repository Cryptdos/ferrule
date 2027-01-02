import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { wireSizeRows } from "./annotations";
import { FORMAT_VERSION, clone, type Project } from "./model";
import { addElement, addSupply, setWireRow, setWires, updateDistribution } from "./ops";
import { renumber } from "./renumber";
import { sizesPanel } from "./sizes.testkit";
import { BUILT_ROWS, SUPPLY_COLS, builtOn, builtProps, builtSets, builtText, setSupplyCell, sizeGiven, supplyProps, supplyRows, supplyText, type SCol } from "./supplygrid";
import { SUPPLY_SHEET, anyHere, pasteSupplies, reviewSupplies, suppliesPastedSaid, takeSupplies } from "./supplypaste";
import { tableCell, tableThings } from "./tablegrid";
import { parseProject } from "./validate";
import { wireRows } from "./wirepage";
import { legLabels } from "./wires";
import { sizeOfLeg, wireRowsOf, wireSizes } from "./wiresizes";

type Cells = Partial<Record<SCol, string>>;
const cp01 = buildCp01(null).project;
const cp02 = buildCp02(null).project;
const ks01 = buildKs01(null).project;
/** What a project's Supplies copies: its lines, then the two built-in rows. */
const copyOf = (p: Project): Cells[] => [
  ...supplyRows(p).map((r) => Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, supplyText(p, r, c.key as Exclude<SCol, "fed" | "sheets">)]))),
  ...BUILT_ROWS.map((r) => Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, builtText(p, r.row, c.key)]))),
];

describe("v0.9 E921: set in Supplies, and nowhere else", () => {
  test("three rows under the supplies (two till v0.9 E952), a colour and a size each and nothing else, empty to start", () => {
    const { p } = sizesPanel();
    expect(BUILT_ROWS.map((r) => [r.id, r.name])).toEqual([["row:signals", "Signals"], ["row:external-elv", "External ELV"], ["row:external-lv", "External LV"]]);
    expect(SUPPLY_COLS.map((c) => builtText(p, "signals", c.key)).filter(Boolean)).toEqual(["Signals", "Built in"]);
    setSupplyCell(p, "row:signals", "colour", "pink");
    setSupplyCell(p, "row:signals", "size", "0.75 mm²");
    setSupplyCell(p, "row:external-elv", "colour", "Vt");
    expect(p.wireRows).toEqual({ signals: { colour: "Pk", size: "0.75" }, "external-elv": { colour: "Vt" } });
    expect([builtText(p, "signals", "colour"), builtText(p, "signals", "size"), builtText(p, "external-elv", "colour")]).toEqual(["Pink", "0.75", "Violet"]);
    expect(() => setSupplyCell(p, "row:signals", "voltage", "24")).toThrow("Signals is built in: its colour and its size are what's set");
    expect(() => setSupplyCell(p, "row:external-elv", "colour", "purplish")).toThrow("isn't a colour here");
    // Emptied, they're gone from the file.
    for (const c of ["colour", "size"] as const) setSupplyCell(p, "row:signals", c, "");
    setSupplyCell(p, "row:external-elv", "colour", "");
    expect(p.wireRows).toBeUndefined();
  });
  test("picked, a row's properties: its colour, a stripe and its size, and the wires it is now", () => {
    const on = builtOn(cp02);
    expect(on["external-elv"]).toEqual({ wires: 22, sheets: "7–12" });
    const rows = builtProps(cp02, "external-elv", on["external-elv"]);
    expect(rows.map((r) => [r.label, r.shown ?? r.value])).toEqual([["Colour", "Vt"], ["Stripe", ""], ["Size", "0.75"], ["Wires", "22, on sheets 7–12"]]);
    expect(builtSets(cp02, "external-elv", "stripe", "Wh")).toEqual({ colour: "VtWh" });
    expect(builtSets(cp02, "external-elv", "size", "1.0")).toEqual({ size: "1.0" });
    expect(builtProps(sizesPanel().p, "signals", { wires: 0, sheets: "" }).at(-1)!.shown).toBe("None on the drawing yet");
  });
  test("a line given none says whose it has, in its cell and its property", () => {
    const { p, lines, switched } = sizesPanel();
    const d = switched(lines[0]!, "FIRE");
    expect([sizeGiven(p, d), sizeGiven(p, lines[0]!)]).toEqual(["2.5, L's", ""]);
    const r = supplyRows(p).find((x) => x.d.id === d.id)!;
    expect(supplyText(p, r, "size")).toBe("");
    expect(supplyProps(p, r, undefined).find((x) => x.id === "size")!.editor).toMatchObject({ placeholder: "2.5, L's" });
    updateDistribution(p, d.id, { size: "1.0" });
    expect(sizeGiven(p, d)).toBe("");
  });
});

describe("v0.9 E921: copied and pasted with the supplies", () => {
  test("into a job with neither, they fill the rows, said once; into one with them, a paste is reviewed first", () => {
    const { p } = sizesPanel();
    const lines = copyOf(cp02).slice(-3);
    expect(anyHere(p, lines)).toBe(false);
    const got = pasteSupplies(p, lines);
    expect([got.rows, p.wireRows]).toEqual([["signals", "external-elv", "external-lv"], { signals: { colour: "Pk", size: "0.75" }, "external-elv": { colour: "Vt", size: "0.75" }, "external-lv": { colour: "Ye", size: "1.0" } }]);
    expect(suppliesPastedSaid(p, got)).toContain("Signals, External ELV and External LV set");
    expect(p.supplies.map((s) => s.name)).toEqual(["Mains"]);
    expect(anyHere(p, lines)).toBe(true);
    expect(reviewSupplies(p, lines).map((r) => [r.kind, r.what])).toEqual([["same", "The same"], ["same", "The same"], ["same", "The same"]]);
  });
  test("one that differs is a change, its cells with what they were, taken where it's ticked; a word that's no colour is a problem", () => {
    const p = clone(cp02);
    const lines = copyOf(p);
    expect(new Set(reviewSupplies(p, lines).map((r) => r.kind))).toEqual(new Set(["same"]));
    const typed = lines.map((l) => (l.supply === "Signals" ? { ...l, colour: "White", size: "0.5" } : l.supply === "External ELV" ? { ...l, colour: "purplish" } : l));
    const rows = reviewSupplies(p, typed);
    const [a, b] = rows.filter((r) => r.kind !== "same");
    expect([a!.kind, a!.what, a!.was]).toEqual(["change", "Colour Pink → White · Size 0.75 → 0.5", { colour: "Pink", size: "0.75" }]);
    expect([b!.kind, b!.cells.colour]).toEqual(["problem", "purplish"]);
    takeSupplies(p, rows, (r) => r.id === a!.id);
    expect(p.wireRows).toEqual({ signals: { colour: "Wh", size: "0.5" }, "external-elv": { colour: "Vt", size: "0.75" }, "external-lv": { colour: "Ye", size: "1.0" } });
  });
  test("a supply that's called Signals is a supply: it has a voltage, a role or a system", () => {
    const { p } = sizesPanel();
    addSupply(p, { name: "Signals", voltage: 24, system: "dc", conductors: [{ name: "S+", colour: "Og" }, { name: "S-", colour: "Wh" }] });
    const lines = copyOf(p).filter((l) => l.supply === "Signals");
    expect(lines).toHaveLength(3);
    const q = sizesPanel().p;
    const got = pasteSupplies(q, lines);
    expect([q.supplies.map((s) => s.name), got.rows, q.wireRows]).toEqual([["Mains", "Signals"], undefined, undefined]);
  });
});

describe("v0.9 E921: read on the sheet, in Properties and in the Table", () => {
  test("a Wire sizes table prints them after the supplies, each while it has either, and a line's size from the one it's switched from", () => {
    const { p, pg, lines, switched } = sizesPanel();
    const d = switched(lines[0]!, "FIRE");
    const el = addElement(p, pg.id, "wiresizes", [100, 20], { sizeRows: [{ name: "Signals", colour: "Wh", size: "0.5" }, { name: "Earth", colour: "GnYe", size: "2.5" }] });
    const own = () => wireSizeRows(p, el).slice(3);
    expect(wireSizeRows(p, el)[2]).toEqual([`${d.tag} Mains FIRE`, "Bn", "2.5mm²"]);
    expect(own()).toEqual([["Signals", "Wh", "0.5mm²"], ["Earth", "Gn/Ye", "2.5mm²"]]);
    setWireRow(p, "signals", { colour: "Pk", size: "0.75" });
    expect(own()).toEqual([["Signals", "Pk", "0.75mm²"], ["Earth", "Gn/Ye", "2.5mm²"]]);
    setWireRow(p, "external-elv", { colour: "Vt" });
    expect(own()).toEqual([["Signals", "Pk", "0.75mm²"], ["External ELV", "Vt", ""], ["Earth", "Gn/Ye", "2.5mm²"]]);
  });
  test("a wire's size in Properties: what gives it, faint; one set there plain, to reset; its colour by its row", () => {
    const { p, pg, rails, foot, put, w, on, breaker } = sizesPanel();
    const [q, lamp] = [breaker(20), put("lamp", 20, 50)];
    const [into, past, back] = [w(on(rails[0]!, 20), [q, "1"]), w([q, "2"], [lamp, "+V"]), w([lamp, "-V"], on(foot, 20))];
    renumber(p);
    setWires(p, pg.id, [past.id], { size: "1.0" });
    const size = (s: typeof into) => { const r = wireRows(p, pg, s).find((x) => x.id === "size")!; return [r.value, r.editor.kind === "combo" ? r.editor.placeholder : ""]; };
    const no = p.conductors.find((c) => c.id === past.conductor)!.number;
    expect([into, past, back].map(size)).toEqual([["", "2.5, L's"], ["1.0", "1.0 here"], ["", `1.0, from ${no}`]].map((x, i) => (i === 1 ? ["1.0", size(past)[1]] : x)) as string[][]);
    expect(wireRows(p, pg, past).find((x) => x.id === "size")!.from).toBe("here");
    const ks = ks01.pages.find((x) => x.number === 48)!;
    const violet = ks.segments.find((s) => wireRowsOf(ks01).get(s.id) === "external-elv")!;
    const r = wireRows(ks01, ks, violet);
    expect(r.find((x) => x.id === "core")!.why).toContain("External ELV' in Supplies");
    expect(r.find((x) => x.id === "size")!.editor).toMatchObject({ placeholder: "0.75, External ELV" });
  });
  test("the Table's Size says the same, and one typed there is set on every length of the wire", () => {
    const { p, rails, foot, put, w, on } = sizesPanel();
    const [t, lamp] = [put("terminal", 20, 30, { params: { strip: "X1" } }), put("lamp", 20, 50)];
    const [a, b] = [w(on(rails[0]!, 20), [t, "1"]), w([t, "2"], [lamp, "+V"])];
    w([lamp, "-V"], on(foot, 20));
    renumber(p);
    const wire = tableThings(p).find((x) => x.kind === "wire" && "cond" in x && (x as { cond: { id: string } }).cond.id === a.conductor)!;
    expect(wire ? tableCell(p, wire, "size").text : "on a rail, it's the supply's row").toBeTruthy();
    setWires(p, p.pages[0]!.id, [b.id], { size: "1.0" });
    expect([a, b].map((s) => sizeOfLeg(p, s).size)).toEqual(["2.5", "1.0"]);
  });
});

describe("v0.9 E921, E928: the file", () => {
  test("format 142: a length's own size and the two rows, kept; what's no row, no colour or no size isn't", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(142);
    const { p, pg, rails, put, w, on, breaker } = sizesPanel();
    const q = breaker(20);
    w(on(rails[0]!, 20), [q, "1"]);
    const past = w([q, "2"], [put("lamp", 20, 50), "+V"]);
    setWires(p, pg.id, [past.id], { size: "1.0" });
    setWireRow(p, "signals", { colour: "Pk", size: "0.75" });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages[0]!.segments.find((s) => s.id === past.id)!.ownSize).toBe("1.0");
    expect(back.wireRows).toEqual({ signals: { colour: "Pk", size: "0.75" } });
    const read = (wireRows: unknown) => parseProject({ ...JSON.parse(JSON.stringify(p)), wireRows }).wireRows;
    for (const x of [{ signals: { colour: 3 } }, { signals: {} }, { comms: { colour: "Pk" } }, [], "pink"]) expect(read(x)).toBeUndefined();
    expect(read({ signals: { colour: "Pk", other: 1 }, comms: { size: "1.0" } })).toEqual({ signals: { colour: "Pk" } });
  });
});

describe("v0.9 E921: the examples", () => {
  const examples: [string, Project][] = [["CP-01", cp01], ["CP-02", cp02], ["BMS-01", buildBms01(null).project], ["KS-01", ks01]];
  test("signals pink and external ELV violet, 0.75 mm², external LV yellow, 1.0 mm² (v0.9 E952), by the rows alone: none of them coloured by hand", () => {
    for (const [name, p] of examples) {
      expect([name, p.wireRows]).toEqual([name, { signals: { colour: "Pk", size: "0.75" }, "external-elv": { colour: "Vt", size: "0.75" }, "external-lv": { colour: "Ye", size: "1.0" } }]);
      const on = wireRowsOf(p);
      const legs = p.pages.flatMap((pg) => pg.segments).filter((s) => on.has(s.id));
      expect([name, legs.length > 0, [...new Set(legs.map((s) => `${on.get(s.id)} ${s.colour} ${!!s.colourSet} ${sizeOfLeg(p, s).size}`))].sort()]).toEqual([name, true, [...new Set(legs.map((s) => on.get(s.id)))].sort().map((k) => `${k} ${p.wireRows![k!]!.colour} false ${p.wireRows![k!]!.size}`)]);
    }
  });
  test("CP-02's panel wires with no size are the three of its RS-485, which is on no supply; every digital input's is its signal's", () => {
    const sizes = wireSizes(cp02);
    const on = wireRowsOf(cp02);
    const none = new Set(cp02.pages.flatMap((pg) => pg.segments.filter((s) => sizes.has(s.id) && !sizes.get(s.id)!.size && !on.has(s.id)).map((s) => s.conductor)));
    expect(none.size).toBe(3);
  });
  test("no size prints by itself: each that does was set by hand on that wire", () => {
    for (const p of [...examples.map(([, p]) => p), buildDb01(null).project])
      for (const pg of p.pages) {
        const labels = legLabels(p, pg, (s) => s.points);
        for (const s of pg.segments) if (labels.get(s.id)?.size) expect(s.ownSize, `${pg.number}`).toBeTruthy();
      }
  });
});
