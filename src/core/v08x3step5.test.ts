/** v0.8.x3 step 5: contacts numbered as the relays, contactors and timers in the field are (E75), the wire list by those marks (E83). */
import { describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun's 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { buildCp02 } from "../bench/cp02";
import { newProject, type Element, type Project } from "./model";
import { addElement, connect, linkContact } from "./ops";
import { renumber } from "./renumber";
import { endName } from "./schedules";
import { testSheets } from "./testsheets";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { contactTable, printedTerminal } from "./xref";

/** A coil of the given type with a normally open, a normally closed and a changeover contact, renumbered. */
function coilWithThree(type: "relay" | "contactor" | "timer", extra?: "instant") {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const k = addElement(p, pg, "coil", [20, 60], { params: type === "relay" ? {} : { type } });
  const kinds = ["no", "nc", "co", ...(extra ? ["no"] : [])];
  const cs = kinds.map((kind, i) => addElement(p, pg, "contact", [40 + 10 * i, 30], { params: { contact: kind, ...(extra && i === 3 ? { instant: true } : {}) } }));
  for (const c of cs) linkContact(p, c.id, k.id);
  renumber(p);
  return { p, k, cs };
}
/**
 * The names its terminals go by, in the wire list and Properties: no longer printed on the sheet (v0.8 E151), but
 * numbered as the device in the field is (E75).
 */
const printed = (p: Project, el: Element) =>
  localGeometry(el, "")
    .terminals.map((t) => printedTerminal(p, el, t.name) ?? t.name)
    .sort();

describe("v0.8 E75: contacts numbered by their coil's type", () => {
  test("a relay: every pole a changeover, 11/14, 21/22, 31/32/34", () => {
    const { p, k, cs } = coilWithThree("relay");
    // The table by pole and kind (v0.8 E154); the terminals named as before, but not drawn (E151).
    expect(contactTable(p, k).map((r) => r.slice(0, 2).join(" "))).toEqual(["/1 NO", "/2 NC", "/3 CO"]);
    expect(localGeometry(cs[0]!, elementTexts(cs[0]!, p)).prims.some((x) => x.t === "text" && /^\d\d$/.test(x.text))).toBe(false);
    expect(printed(p, cs[0]!)).toEqual(["11", "14"]);
    expect(printed(p, cs[1]!)).toEqual(["21", "22"]);
    expect(printed(p, cs[2]!)).toEqual(["31", "32", "34"]);
  });
  test("a contactor: dedicated contacts, as before, 13/14, 21/22, 31/32/34", () => {
    const { p, k, cs } = coilWithThree("contactor");
    expect(contactTable(p, k).map((r) => r.slice(0, 2).join(" "))).toEqual(["/1 NO", "/2 NC", "/3 CO"]);
    expect(printed(p, cs[0]!)).toEqual(["13", "14"]);
  });
  test("a timer: timed 15/18, 25/26, 35/36/38; an instantaneous one a relay's, 41/44", () => {
    const { p, k, cs } = coilWithThree("timer", "instant");
    expect(contactTable(p, k).map((r) => r.slice(0, 2).join(" "))).toEqual(["/1 NO", "/2 NC", "/3 CO", "/4 NO"]);
    expect(printed(p, cs[2]!)).toEqual(["35", "36", "38"]);
    expect(printed(p, cs[3]!)).toEqual(["41", "44"]);
  });
  test("the terminal names don't change: wires land on 13/14, 21/22 and 11/12/14 whatever is printed", () => {
    const { p, cs } = coilWithThree("relay");
    const pg = p.pages[0]!.id;
    const t = addElement(p, pg, "terminal", [80, 70]);
    expect(() => connect(p, pg, [cs[0]!.id, "13"], [t.id, "1"])).not.toThrow();
    expect(() => connect(p, pg, [cs[2]!.id, "12"], [t.id, "2"])).not.toThrow();
  });
});

describe("v0.8 E83: a contact's terminal is named in words by its printed mark", () => {
  test("endName reads the mark: a relay's normally open on pole 2 reads 21 and 24", () => {
    const { p, cs } = coilWithThree("relay");
    const no = cs[0]!;
    no.params.pole = 2;
    expect(endName(p, no, "13")).toMatch(/:21$/);
    expect(endName(p, no, "14")).toMatch(/:24$/);
  });
  test("CP-02's wire list names its contacts' ends by their terminals, the pole in the tag (E151)", () => {
    const p = buildCp02(null).project;
    const sheet = testSheets(p).find((x) => x.key === "wires")!;
    const contacts = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "contact" && e.links.length);
    expect(contacts.length).toBeGreaterThan(50);
    // Every contact end named in the list carries one of the contact's terminals, after its tag and pole.
    const byTag = new Map<string, Set<string>>();
    for (const c of contacts) {
      const tag = elementTexts(c, p).tag;
      const set = byTag.get(tag) ?? new Set<string>();
      for (const m of printed(p, c)) set.add(m);
      byTag.set(tag, set);
    }
    let named = 0;
    for (const r of sheet.rows) {
      for (const end of [r[2]!, r[3]!]) {
        const m = /^([RC]\d+-\d+[A-Z]?\/\d+):(\d\d)$/.exec(end);
        if (!m || !byTag.has(m[1]!)) continue;
        named++;
        expect(byTag.get(m[1]!)!.has(m[2]!)).toBe(true);
      }
    }
    expect(named).toBeGreaterThan(50);
  }, CP02_TIMEOUT);
});
