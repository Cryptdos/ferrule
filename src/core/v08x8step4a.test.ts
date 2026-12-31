/** v0.8.x8 step 4a: no terminal markings on parts, a contact's pole in its tag, a lamp's C, S and T (E151); a coil's table by pole (E154). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Element } from "./model";
import { addElement, linkContact, updateElement } from "./ops";
import { renumber } from "./renumber";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { testSheets } from "./testsheets";
import { contactTable, contactTablePrims, printedTerminal } from "./xref";

const { project: p, parts } = buildKs01(null);
const drawn = (e: Element) => localGeometry(e, elementTexts(e, p)).prims;
const wireEnds = testSheets(p).find((x) => x.key === "wires")!.rows.flatMap((r) => [r[2]!, r[3]!]);

describe("E151: parts don't print their terminal markings", () => {
  test("no part on any schematic sheet of KS-01 draws a terminal's mark, but strips, plant views and supplies", () => {
    let parts = 0;
    for (const pg of p.pages)
      for (const e of pg.elements) {
        if (["plant-view", "connector-block", "supply", "terminal"].includes(e.symbol)) continue;
        parts++;
        expect(drawn(e).some((x) => x.t === "text" && x.role === "term")).toBe(false);
      }
    expect(parts).toBeGreaterThan(100);
    // Still drawn: a plant view's terminal numbers and names.
    const view = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "plant-view")!;
    expect(drawn(view).some((x) => x.t === "text" && x.role === "term")).toBe(true);
  });
  test("a contact's tag says its pole after a slash; the coil's doesn't; nor does a contact with no coil", () => {
    const coil = parts.relay!.tag;
    expect(elementTexts(parts.relayNc!, p).tag).toBe(`${coil}/2`);
    expect(elementTexts(parts.relay!, p).tag).toBe(coil);
    expect(elementTexts(parts.chain!, p).tag).not.toContain("/");
  });
  test("the wire list keeps every terminal: a contact's after its tag and pole, a coil's after its tag, a lamp's as C or S", () => {
    const coil = parts.relay!.tag;
    expect(wireEnds).toContain(`${coil}/2:22`);
    expect(wireEnds).toContain(`${coil}:A1`);
    expect(wireEnds.some((x) => /^P8-\d+:S$/.test(x))).toBe(true);
    expect(wireEnds.some((x) => /^P8-\d+:C$/.test(x))).toBe(true);
    expect(wireEnds.some((x) => /:(\+V|-V|LT)$/.test(x))).toBe(false);
  });
  test("a lamp's terminals are named C, S and T; kept as they are in the file", () => {
    const lamp = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "lamp" && e.params.testPin === true)!;
    expect(localGeometry(lamp, "").terminals.map((t) => printedTerminal(p, lamp, t.name))).toEqual(expect.arrayContaining(["C", "S", "T"]));
  });
  test("a pole set by hand is kept by Renumber, and the tag and terminals follow it", () => {
    const q = newProject("t");
    const pg = q.pages[0]!.id;
    const k = addElement(q, pg, "coil", [20, 60]);
    const a = addElement(q, pg, "contact", [40, 30]);
    const b = addElement(q, pg, "contact", [60, 30], { params: { contact: "nc" } });
    linkContact(q, a.id, k.id);
    linkContact(q, b.id, k.id);
    renumber(q);
    expect(elementTexts(a, q).tag).toBe(`${k.tag}/1`);
    // The panel found wired to pole 6: one edit, as Properties makes it.
    updateElement(q, pg, a.id, { params: { pole: 6, poleByHand: true } });
    renumber(q);
    expect(elementTexts(a, q).tag).toBe(`${k.tag}/6`);
    expect(printedTerminal(q, a, "13")).toBe("61");
    expect(printedTerminal(q, a, "14")).toBe("64");
    expect(elementTexts(b, q).tag).toBe(`${k.tag}/1`);
  });
});

describe("E154: a coil's table names poles, not terminals", () => {
  test("rows in pole order, each its pole, kind and place; a spare pole where the device says its poles", () => {
    // Its pole 1 twice: the case of two contacts on one pole (v0.9 E880).
    expect(contactTable(p, parts.relay!).map((r) => `${r[0]} ${r[1]}`.trim())).toEqual(["/1 NO", "/1 NC", "/2 NC", "/3 CO", "/4"]);
    expect(contactTable(p, parts.relay!)[4]![2]).toBe("SPARE");
    // A coil with no device lists the contacts drawn.
    // Its two main contacts first (v0.8 E362, E369, KS-01 sheet 8), then its contacts.
    expect(contactTable(p, parts.contactor!).map((r) => r[0] || r[1])).toEqual(["Main", "Main", "/1", "/2", "/3"]);
    // A contactor's main contacts first; its main poles counted among its device's.
    expect(contactTable(p, parts.runCoil!).map((r) => `${r[0]} ${r[1]} ${r[2]}`.trim().replace(/\s+/g, " "))).toEqual([
      expect.stringMatching(/^Main 1-\d+$/),
      "/1 SPARE",
    ]);
  });
  test("its text all 1.8 mm, no terminal numbers; the coil's tag over it", () => {
    const prims = contactTablePrims(contactTable(p, parts.relay!), [0, 0], parts.relay!.tag);
    const texts = prims.filter((x) => x.t === "text");
    expect(new Set(texts.map((x) => (x.t === "text" ? x.size : 0))).size).toBe(1);
    expect(texts.some((x) => x.t === "text" && /^\d\d-\d\d/.test(x.text))).toBe(false);
    expect(texts[0]!.t === "text" && texts[0]!.text).toBe(parts.relay!.tag);
  });
});
