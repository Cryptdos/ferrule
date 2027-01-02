/** v0.7 step 5: the project's records (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { REVISION_STATUSES, newProject } from "./model";
import { addElement, addRevision, connect, setConductorCable, setWires, updateDistribution, updateRevision } from "./ops";
import { renumber } from "./renumber";
import { setNumberingLock } from "./locks";
import { checkProject } from "./checks";
import { addPlant, linkContact, moveElements, placePlantView, setConductorNumber, setConductorReleased, updateElement, updatePlant } from "./ops";
import { legLabels, legWire, wireTexts } from "./wires";
import { cableSchedule, namedCables, wireMarkers } from "./schedules";
import { controlBusbars } from "./testing";
import { titleBlock } from "./titleblock";
import { PANEL_DATA_ROWS, panelData, revisionRows } from "./annotations";
import { localGeometry, requireSymbol } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

function sheet() {
  const p = newProject("t");
  return { p, pg: p.pages[0]!.id };
}
const texts = (el: Parameters<typeof localGeometry>[0], p: ReturnType<typeof sheet>["p"]) =>
  localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));

describe("v0.7 step 5: E31, a revision has a status", () => {
  test("one of five since v0.9 E377; the latest's is the title block's filled dot, each row has its description", () => {
    expect(REVISION_STATUSES).toEqual(["Provisional", "For approval", "Issued for construction", "As built", "As fitted"]);
    const { p } = sheet();
    updateRevision(p, 0, { status: "For approval", date: "01/01/27", drawnBy: "AB" });
    addRevision(p, { status: "Issued for construction", date: "02/01/27", drawnBy: "AB", description: "Built" });
    const tb = titleBlock(p, p.pages[0]!);
    expect(tb.status.dots.filter((d) => d.filled).map((d) => d.status)).toEqual(["Issued for construction"]);
    expect(tb.revisions.rows).toEqual([
      ["A", "01/01/27", "AB", "First issue"],
      ["B", "02/01/27", "AB", "Built"],
    ]);
    expect(tb.revisions.cols.map((c) => c.label)).toEqual(["Issue", "Date", "Drawn", "Description"]);
    expect(tb.revisions.x + tb.revisions.cols.reduce((s, c) => s + c.w, 0)).toBeCloseTo(tb.w);
    expect(tb.revisions.headH + 5 * tb.revisions.rowH).toBeCloseTo(tb.h);
    // Not typed: no status but the five.
    expect(() => updateRevision(p, 1, { status: "For tender" as never })).toThrow(/one of/);
  });

  test("the revision list has it as a column; no revisions, no dot filled", () => {
    const { p, pg } = sheet();
    updateRevision(p, 0, { status: "As built" });
    expect(revisionRows(p)[0]).toEqual(["A", "", "First issue", "", "As built"]);
    const el = addElement(p, pg, "revtable", [10, 10]);
    expect(texts(el, p)).toEqual(expect.arrayContaining(["STATUS", "As built"]));
    p.revisions = [];
    expect(titleBlock(p, p.pages[0]!).status.dots.some((d) => d.filled)).toBe(false);
  });
});

describe("v0.7 step 5: E34, a Panel data table", () => {
  test("a table in Annotate under Tables: every row there, those marked ticked to start", () => {
    const def = requireSymbol("paneldata");
    expect([def.name, def.group, def.bench]).toEqual(["Panel data", "Tables", "annotate"]);
    // 24, and 16 build rows (v0.8 E150), none ticked; and *Mounting frame* among them since v0.9 E457, *Backplate stands
    // off* since v0.9 E488; *Spare fuses* since v0.9 E943; *Terminal levels* and *Device labels* since E947 and E950.
    expect(PANEL_DATA_ROWS).toHaveLength(45);
    expect(PANEL_DATA_ROWS.filter((r) => r.on).map((r) => r.name)).toEqual([
      "Manufacturer",
      "Type or identification number",
      "Built to",
      "Rated voltage (Un)",
      "Rated frequency",
      "Rated operational voltage of circuits (Ue)",
      "Rated current of the assembly (InA)",
      "Rated short-time withstand current (Icw)",
      "Short-circuit protective device",
      "Degree of protection",
      "Enclosure",
    ]);
    const { p, pg } = sheet();
    const el = addElement(p, pg, "paneldata", [10, 10]);
    const drawn = texts(el, p);
    expect(drawn[0]).toBe("PANEL DATA");
    expect(drawn).toContain("Manufacturer");
    expect(drawn).not.toContain("Weight");
    // Nothing is filled in: no values at all.
    expect(drawn).toHaveLength(1 + 11);
  });

  test("a row ticked draws with its typed value; unticked, it isn't drawn", () => {
    const { p, pg } = sheet();
    // The rows are the project's since v0.9 E14; one value a row, ticked for a Panel data table, since v0.9 E537.
    p.panelData = JSON.stringify({ un: { panel: true, value: "400 V 3PH+N" }, earthing: { panel: true, value: "TN-S" }, maker: { panel: false } });
    const el = addElement(p, pg, "paneldata", [10, 10]);
    const drawn = texts(el, p);
    expect(drawn).toEqual(expect.arrayContaining(["Rated voltage (Un)", "400 V 3PH+N", "Earthing system", "TN-S"]));
    expect(drawn).not.toContain("Manufacturer");
    expect(panelData(p).find((r) => r.key === "un")).toMatchObject({ panel: true, value: "400 V 3PH+N" });
    // A table's rows keep their order whatever's ticked.
    const order = drawn.filter((t) => PANEL_DATA_ROWS.some((r) => r.name === t));
    expect(order).toEqual(PANEL_DATA_ROWS.filter((r) => panelData(p).find((x) => x.key === r.key)!.panel).map((r) => r.name));
  });
});

describe("v0.7 step 5: E33, wire sizes", () => {
  /** CCT and 0 V rails with a coil between them, on its own two wires. */
  const circuit = () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const k = addElement(p, pg, "coil", [40, 45]);
    const a = connect(p, pg, [cct.id, "40"], [k.id, "A1"]);
    const b = connect(p, pg, [k.id, "A2"], [ov.id, "40"]);
    renumber(p);
    return { p, pg, cct, ov, k, a, b, page: p.pages[0]! };
  };

  test("a supply's conductor has a size; its wires have it without being told and print nothing", () => {
    const { p, cct, a, page } = circuit();
    updateDistribution(p, cct.params.dist as string, { size: "1.0 mm²" });
    expect(p.distributions.find((d) => d.id === cct.params.dist)!.size).toBe("1.0");
    expect(legWire(p, page, a)).toMatchObject({ size: "1.0", printed: "" });
    expect(legLabels(p, page).get(a.id)!.size).toBeUndefined();
    // Its supply's size given as its own is no size of its own.
    setWires(p, page.id, [a.id], { size: "1.0" });
    expect(a.ownSize).toBeUndefined();
  });

  test("a wire given its own size prints it at the end of its label, after its colour, at the colour's size", () => {
    const { p, cct, a, page } = circuit();
    updateDistribution(p, cct.params.dist as string, { size: "1.0", colour: "Bn" });
    setWires(p, page.id, [a.id], { size: "6.0" });
    // Printed with its unit (ruled 30 Nov 2026).
    expect(legWire(p, page, a)).toMatchObject({ size: "6.0", printed: "6.0mm²" });
    const label = legLabels(p, page).get(a.id)!;
    expect(label.size).toBe("6.0mm²");
    const t = wireTexts([[0, 0], [0, 40]], label);
    expect(t.map((x): (string | undefined)[] => [x.text, x.role, x.size])).toEqual([
      ...(label.number ? [[label.number, "number", "tag"]] : []),
      ...(label.colour ? [[label.colour, "colour", "detail"]] : []),
      ["6.0mm²", "size", "detail"],
    ]);
    // Kept through Renumber and a file.
    renumber(p);
    expect(page.segments.find((s) => s.id === a.id)!.ownSize).toBe("6.0");
    expect(parseProject(JSON.parse(JSON.stringify(p))).pages[0]!.segments.find((s) => s.id === a.id)!.ownSize).toBe("6.0");
  });

  test("a wire on no supply has no size unless given one", () => {
    const { p, pg } = sheet();
    const k1 = addElement(p, pg, "coil", [40, 45]);
    const s1 = addElement(p, pg, "pushbutton", [40, 25]);
    const w = connect(p, pg, [s1.id, "14"], [k1.id, "A1"]);
    renumber(p);
    const page = p.pages.find((x) => x.segments.includes(w))!;
    expect(legWire(p, page, w)).toMatchObject({ size: "", printed: "" });
    setWires(p, page.id, [w.id], { size: "0.75" });
    expect(legWire(p, page, w)).toMatchObject({ size: "0.75", printed: "0.75mm²" });
  });

  test("a Wire sizes table: each supply's conductor with its tag, name, colour and size, rows added by hand (v0.8 E38), Unless marked on the wire", () => {
    const { p, pg, cct } = circuit();
    updateDistribution(p, cct.params.dist as string, { size: "1.0", colour: "Og" });
    const el = addElement(p, pg, "wiresizes", [10, 10], { sizeRows: [{ name: "Signals", colour: "Pk", size: "0.75" }, { name: "Earth", colour: "GnYe", size: "2.5" }] });
    expect([requireSymbol("wiresizes").name, requireSymbol("wiresizes").group]).toEqual(["Wire sizes", "Tables"]);
    const drawn = texts(el, p);
    const d = p.distributions.find((x) => x.id === cct.params.dist)!;
    const supply = p.supplies.find((s) => s.id === d.supply)!;
    expect(drawn).toEqual(expect.arrayContaining(["WIRE SIZES", "SUPPLY", "COLOUR", "SIZE", `${d.tag} ${supply.name} ${d.name}`, "Og", "1.0mm²", "Signals", "Pk", "0.75mm²", "Earth", "Gn/Ye", "2.5mm²", "UNLESS MARKED ON THE WIRE"]));
    // It keeps itself up to date.
    updateDistribution(p, d.id, { size: "1.5" });
    expect(texts(el, p)).toContain("1.5mm²");
  });

  test("size is a column on the markers and cables schedules", () => {
    const { p, cct, a } = circuit();
    updateDistribution(p, cct.params.dist as string, { size: "1.0" });
    const mine = wireMarkers(p).filter((m) => m.wire === p.conductors.find((c) => c.id === a.conductor)!.number);
    // The panel's wires; the supply coming in is a field core, its size its own to be given (v0.9 E687), never the panel's.
    expect([...new Set(mine.map((m) => `${m.what === "wire" ? "wire" : "core"} ${m.size}`))].sort()).toEqual(["core ", "wire 1.0"]);
    expect(cableSchedule(p)).toEqual([]);
    // A wire given a cable is listed with its size.
    setConductorCable(p, a.conductor, "2-core screened");
    expect(namedCables(p)[0]!.cores.map((k) => k.size)).toEqual(["1.0"]);
  });
});

describe("v0.7 step 5: E27, Lock numbering", () => {
  /** A coil, a contact, a terminal and a wire through it, numbered. */
  const drawn = () => {
    const { p, pg } = sheet();
    const { cct, ov } = controlBusbars(p, pg, 10, 80);
    const s1 = addElement(p, pg, "pushbutton", [30, 25]);
    const k = addElement(p, pg, "coil", [30, 60]);
    const x = addElement(p, pg, "terminal", [30, 45]);
    const c = addElement(p, pg, "contact", [60, 40]);
    linkContact(p, c.id, k.id);
    connect(p, pg, [cct.id, "30"], [s1.id, "13"]);
    const w = connect(p, pg, [s1.id, "14"], [x.id, "1"]);
    connect(p, pg, [x.id, "2"], [k.id, "A1"]);
    connect(p, pg, [k.id, "A2"], [ov.id, "30"]);
    renumber(p);
    const wire = () => p.conductors.find((cc) => cc.id === p.pages[0]!.segments.find((s) => s.id === w.id)!.conductor)!;
    return { p, pg, s1, k, x, c, w, wire };
  };

  test("off in a new project; on, it notes the latest issue; every tag, terminal number and wire number is kept through Renumber", () => {
    const { p, pg, s1, k, x, wire } = drawn();
    expect(p.numberingLock).toBeUndefined();
    addRevision(p, {});
    setNumberingLock(p, true);
    expect(p.numberingLock).toEqual({ at: "B" });
    const before = { s1: s1.tag, k: k.tag, x: x.tag, w: wire().number };
    // Everything moves to another column: by position each would be renumbered.
    moveElements(p, pg, [s1.id, k.id, x.id], [10, 0]);
    renumber(p);
    expect({ s1: s1.tag, k: k.tag, x: x.tag, w: wire().number }).toEqual(before);
    // Off again: numbered by where they are.
    setNumberingLock(p, false);
    renumber(p);
    expect(s1.tag).not.toBe(before.s1);
  });

  test("it sits over the per-item locks and changes none: turned off, one locked by hand is still locked", () => {
    const { p, pg, s1, k } = drawn();
    updateElement(p, pg, s1.id, { params: { locked: true } });
    setNumberingLock(p, true);
    setNumberingLock(p, false);
    expect(s1.params.locked).toBe(true);
    moveElements(p, pg, [s1.id, k.id], [10, 0]);
    const was = s1.tag;
    renumber(p);
    expect(s1.tag).toBe(was);
  });

  test("released in its Properties it can be renumbered; the release is kept until the lock goes off", () => {
    const { p, pg, s1, wire } = drawn();
    setNumberingLock(p, true);
    updateElement(p, pg, s1.id, { params: { released: true } });
    setConductorReleased(p, wire().id, true);
    expect(wire().released).toBe(true);
    const was = s1.tag;
    moveElements(p, pg, [s1.id], [10, 0]);
    renumber(p);
    expect(s1.tag).not.toBe(was);
    expect(s1.params.released).toBe(true);
    setNumberingLock(p, false);
    expect(s1.params.released).toBeUndefined();
    expect(wire().released).toBeUndefined();
    // With the lock off there's nothing to release.
    setConductorReleased(p, wire().id, true);
    expect(wire().released).toBeUndefined();
  });

  test("added while it's on: numbered by position, never taking a number a kept item holds (the next free letter)", () => {
    const { p, pg, s1 } = drawn();
    setNumberingLock(p, true);
    // s1 is moved away from its column; a new button put where it was would take its tag.
    const col = s1.pos[0];
    moveElements(p, pg, [s1.id], [20, 0]);
    const s2 = addElement(p, pg, "pushbutton", [col, 25]);
    renumber(p);
    // The next free letter, as two parts at one place have always been told apart (A first).
    expect(s2.tag).toBe(`${s1.tag}A`);
  });

  test("plant: a tag Renumber gave it is kept; released, it follows its view", () => {
    const { p, pg } = sheet();
    const fan = addPlant(p, "", "Supply fan", ["1", "2"], { prefix: "G" });
    const v = placePlantView(p, pg, fan.id, [20, 30]);
    renumber(p);
    const was = fan.tag;
    setNumberingLock(p, true);
    moveElements(p, pg, [v.id], [30, 0]);
    renumber(p);
    expect(fan.tag).toBe(was);
    updatePlant(p, fan.id, { released: true });
    renumber(p);
    expect(fan.tag).not.toBe(was);
  });

  test("Check says where the locks stand, as info; what's been added since is still open (v0.9 E929)", () => {
    const { p, pg, s1, k, wire } = drawn();
    const info = () => checkProject(p).filter((f) => f.level === "info").map((f) => f.message);
    // Off: the ones locked by hand, with Show stepping through them.
    updateElement(p, pg, s1.id, { params: { locked: true } });
    setConductorNumber(p, wire().id, wire().number, true);
    expect(info()).toContain("2 items have a fixed tag or a locked number");
    expect(checkProject(p).find((f) => /fixed tag/.test(f.message))!.step).toBe(true);
    // On: that it is, what's released and what's added since.
    addRevision(p, {});
    addRevision(p, {});
    setNumberingLock(p, true);
    updateElement(p, pg, k.id, { params: { released: true } });
    addElement(p, pg, "lamp", [100, 60]);
    expect(info()).toEqual(expect.arrayContaining(["Numbering is locked (at issue C)", "1 item is released"]));
    expect(checkProject(p).filter((f) => f.level === "warning").map((f) => f.message)).toContain("Sheet 1: 1 item added since isn't numbered yet: press Renumber");
    expect(info().some((m) => /fixed tag/.test(m))).toBe(false);
    // Either way: a kept tag that no longer says where its part is.
    const tag = s1.tag;
    moveElements(p, pg, [s1.id], [20, 0]);
    expect(info().find((m) => m.startsWith("1 kept tag no longer says where its part is"))).toContain(`${tag} (now at 1-`);
  });

  test("it's kept in the file", () => {
    const { p } = drawn();
    setNumberingLock(p, true);
    expect(parseProject(JSON.parse(JSON.stringify(p))).numberingLock).toEqual({ at: "A" });
  });
});
