/** v0.8.x3 step 8: a wire numbered from where it's fed (E34), by E19's feed. */
import { describe, expect, test } from "bun:test";
import { feeds } from "./feed";
import { newProject, type Element, type Project } from "./model";
import { addElement, addPage, addPlant, addSupply, connect, linkContact, pairLinkEnds, placePlantView } from "./ops";
import { renumber } from "./renumber";

/** A DC supply's Incoming supply on a sheet, its +V and 0V to wire from. */
function dc(p: Project, pageId: string, at: [number, number]) {
  const s = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24V" }, { name: "0V" }] });
  return addElement(p, pageId, "supply", at, { params: { supply: s.id } });
}
const numberOf = (p: Project, el: Element, t: string) => p.conductors.find((c) => c.terminals.some(([id, x]) => id === el.id && x === t))?.number;

describe("E34: a wire takes its number from where it's fed", () => {
  test("the case raised: fed from F2-7's outgoing terminal on sheet 2, on to a contact on sheet 1 through a link pair, it reads 2-7 on both sheets", () => {
    const p = newProject("t");
    const one = p.pages[0]!;
    const two = addPage(p, "Two");
    const inc = dc(p, two.id, [4, 6]);
    // The fuse in column 7 of sheet 2.
    const f = addElement(p, two.id, "fuse", [12, 20]);
    connect(p, two.id, [inc.id, "+V"], [f.id, "1"]);
    const out = addElement(p, two.id, "link", [12, 40], { label: "TO K1" });
    connect(p, two.id, [f.id, "2"], [out.id, "1"]);
    // On sheet 1, column 22: a contact and its coil, back to 0V through another link pair.
    const into = addElement(p, one.id, "link", [42, 10], { label: "FROM F2" });
    pairLinkEnds(p, out.id, into.id);
    const k = addElement(p, one.id, "coil", [60, 40]);
    const kc = addElement(p, one.id, "contact", [42, 24]);
    linkContact(p, kc.id, k.id);
    connect(p, one.id, [into.id, "1"], [kc.id, "13"]);
    connect(p, one.id, [kc.id, "14"], [k.id, "A1"]);
    const back = addElement(p, one.id, "link", [60, 60], { label: "TO 0V" });
    connect(p, one.id, [k.id, "A2"], [back.id, "1"]);
    const ret = addElement(p, two.id, "link", [30, 60], { label: "FROM K1" });
    pairLinkEnds(p, back.id, ret.id);
    connect(p, two.id, [ret.id, "1"], [inc.id, "0V"]);
    renumber(p);
    expect(numberOf(p, f, "2")).toBe("2-7");
    expect(numberOf(p, kc, "13")).toBe("2-7");
    expect(feeds(p).get(p.conductors.find((c) => c.number === "2-7")!.id)).toMatchObject({ el: f, terminal: "2" });
  });

  test("an interlocked coil: the wire between the interlock and the coil is numbered from the interlock, every part closed", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const inc = dc(p, pg.id, [4, 6]);
    const k1 = addElement(p, pg.id, "coil", [40, 16]);
    const k2 = addElement(p, pg.id, "coil", [90, 60]);
    // K2's normally closed contact in column 11, K1's coil drawn higher (today's rule would number from it).
    const il = addElement(p, pg.id, "contact", [20, 30], { params: { contact: "nc" } });
    linkContact(p, il.id, k2.id);
    connect(p, pg.id, [inc.id, "+V"], [il.id, "21"]);
    connect(p, pg.id, [il.id, "22"], [k1.id, "A1"]);
    connect(p, pg.id, [k1.id, "A2"], [inc.id, "0V"]);
    connect(p, pg.id, [inc.id, "+V"], [k2.id, "A1"]);
    connect(p, pg.id, [k2.id, "A2"], [inc.id, "0V"]);
    renumber(p);
    expect(numberOf(p, k1, "A1")).toBe("1-11");
  });

  test("a start button beside its holding contact: the nearer the rail; tied, the one drawn first (higher, then further left)", () => {
    const build = (pbAt: [number, number], holdAt: [number, number]) => {
      const p = newProject("t");
      const pg = p.pages[0]!;
      const inc = dc(p, pg.id, [4, 6]);
      const stop = addElement(p, pg.id, "pushbutton", [70, 14], { params: { pole1: "nc" } });
      const start = addElement(p, pg.id, "pushbutton", pbAt);
      const k = addElement(p, pg.id, "coil", [100, 60]);
      const hold = addElement(p, pg.id, "contact", holdAt);
      linkContact(p, hold.id, k.id);
      connect(p, pg.id, [inc.id, "+V"], [stop.id, "11"]);
      connect(p, pg.id, [stop.id, "12"], [start.id, "13"]);
      connect(p, pg.id, [stop.id, "12"], [hold.id, "13"]);
      connect(p, pg.id, [start.id, "14"], [k.id, "A1"]);
      connect(p, pg.id, [hold.id, "14"], [k.id, "A1"]);
      connect(p, pg.id, [k.id, "A2"], [inc.id, "0V"]);
      renumber(p);
      return { p, k };
    };
    // Level, the button further left (column 21 against 31): from the button.
    const a = build([40, 30], [60, 30]);
    expect(numberOf(a.p, a.k, "A1")).toBe("1-21");
    // The holding contact drawn higher: from it.
    const b = build([40, 30], [60, 24]);
    expect(numberOf(b.p, b.k, "A1")).toBe("1-31");
  });

  test("the nearer feed wins over the one drawn first", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const inc = dc(p, pg.id, [4, 6]);
    // Two ways to K's coil: through two contacts from column 11 (higher), or through one from column 41.
    const a1 = addElement(p, pg.id, "contact", [20, 14]);
    const a2 = addElement(p, pg.id, "contact", [20, 24]);
    const b1 = addElement(p, pg.id, "contact", [80, 30]);
    const k = addElement(p, pg.id, "coil", [100, 60]);
    connect(p, pg.id, [inc.id, "+V"], [a1.id, "13"]);
    connect(p, pg.id, [a1.id, "14"], [a2.id, "13"]);
    connect(p, pg.id, [inc.id, "+V"], [b1.id, "13"]);
    connect(p, pg.id, [a2.id, "14"], [k.id, "A1"]);
    connect(p, pg.id, [b1.id, "14"], [k.id, "A1"]);
    connect(p, pg.id, [k.id, "A2"], [inc.id, "0V"]);
    renumber(p);
    expect(numberOf(p, k, "A1")).toBe("1-41");
  });

  test("a wire with no feed (a volt-free contact to a plant's input, a return) keeps today's rule", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const inc = dc(p, pg.id, [4, 6]);
    const sw = addPlant(p, "", "Door switch", ["1", "2"], { prefix: "B", points: [{ name: "Open", form: "contact", pins: ["1", "2"], roles: { "1": "common", "2": "no" } }] });
    const plc = addPlant(p, "", "Unit", ["1", "2"], { prefix: "U", points: [{ name: "Door", form: "dry-in", pins: ["1", "2"] }] });
    const vs = placePlantView(p, pg.id, sw.id, [80, 40]);
    const vu = placePlantView(p, pg.id, plc.id, [20, 60]);
    connect(p, pg.id, [vs.id, "1"], [vu.id, "1"]);
    connect(p, pg.id, [vs.id, "2"], [vu.id, "2"]);
    const lamp = addElement(p, pg.id, "lamp", [120, 50]);
    connect(p, pg.id, [inc.id, "+V"], [lamp.id, "+V"]);
    connect(p, pg.id, [lamp.id, "-V"], [inc.id, "0V"]);
    renumber(p);
    const signal = p.conductors.find((c) => c.terminals.some(([id, t]) => id === vs.id && t === "1"))!;
    expect(feeds(p).has(signal.id)).toBe(false);
    // Its end on the earliest sheet, then the highest: the switch's, in column 41.
    expect(signal.number).toBe("1-41");
  });

  test("a locked number stays as typed", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const inc = dc(p, pg.id, [4, 6]);
    const f = addElement(p, pg.id, "fuse", [12, 20]);
    const k = addElement(p, pg.id, "coil", [80, 60]);
    connect(p, pg.id, [inc.id, "+V"], [f.id, "1"]);
    connect(p, pg.id, [f.id, "2"], [k.id, "A1"]);
    connect(p, pg.id, [k.id, "A2"], [inc.id, "0V"]);
    const c = p.conductors.find((x) => x.terminals.some(([id, t]) => id === f.id && t === "2"))!;
    c.number = "MINE";
    c.locked = true;
    renumber(p);
    expect(numberOf(p, f, "2")).toBe("MINE");
  });

  test("terminals and supplies still come first", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    const inc = dc(p, pg.id, [4, 6]);
    const f = addElement(p, pg.id, "fuse", [12, 20]);
    const x = addElement(p, pg.id, "terminal", [60, 40]);
    const k = addElement(p, pg.id, "coil", [80, 60]);
    connect(p, pg.id, [inc.id, "+V"], [f.id, "1"]);
    connect(p, pg.id, [f.id, "2"], [x.id, "1"]);
    connect(p, pg.id, [x.id, "2"], [k.id, "A1"]);
    connect(p, pg.id, [k.id, "A2"], [inc.id, "0V"]);
    renumber(p);
    expect(numberOf(p, f, "2")).toBe(x.tag);
  });
});
