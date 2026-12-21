/** v0.9 E293: Check gives an error for a supply shorted to its return through contacts. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addElement, connect } from "./ops";
import { conductorsOnWires } from "./supplies";
import { displayTag } from "./tags";
import { contactShorts } from "./shorts";
import type { Element, Project } from "./model";

const ks = buildKs01(null).project;
const shorted = (p: Project) => checkProject(p).filter((f) => / is shorted to /.test(f.message));

/** Sheet 1's relay contact on the 24 V line (K1-52 as KS-01 draws it), and the sheet's 0 V rail. */
function sheetOne() {
  const p = structuredClone(ks);
  const pg = p.pages.find((x) => x.number === 1)!;
  const contact = pg.elements.find((e) => e.symbol === "contact" && e.params.contact !== "co" && e.params.contact !== "nc" && /-52$/.test(displayTag(e, p)))!;
  const on = conductorsOnWires(p);
  const condOf = new Map<string, string>();
  for (const c of p.conductors) for (const [id, t] of c.terminals) condOf.set(`${id}:${t}`, c.id);
  const isReturn = (el: Element) => {
    const d = p.distributions.find((x) => x.id === el.params.dist);
    return !!d && d.role === "dc0" && d.name === "0V";
  };
  // The 0 V rail along the sheet's foot, under the 24 V one the contact is fed from.
  const rail = pg.elements.find((e) => e.symbol === "rail" && isReturn(e) && e.pos[1] === 58)!;
  return { p, pg, contact, rail, on, condOf };
}

describe("v0.9 E293: a supply shorted to its return through contacts", () => {
  test("KS-01 as drawn has none", () => {
    expect(shorted(structuredClone(ks))).toEqual([]);
  });
  test("a relay's switched output wired straight to 0V: an error naming the supply, the return and what closes it", () => {
    const { p, pg, contact, rail } = sheetOne();
    expect(contact && rail).toBeTruthy();
    connect(p, pg.id, [contact.id, "14"], [rail.id, String(contact.pos[0] - rail.pos[0])]);
    const f = shorted(p);
    expect(f.map((x) => x.level)).toEqual(["error"]);
    expect(f[0]!.message).toBe(`24V is shorted to 0V when ${displayTag(contact, p)} makes (sheet 1)`);
    expect(f[0]!.pageId).toBe(pg.id);
    expect(f[0]!.ids).toContain(contact.id);
  });
  test("a contact closed at rest across them: shorted at rest", () => {
    const { p, pg, rail, contact } = sheetOne();
    // A normally closed contact worked by hand, from the 24 V line straight to 0V.
    const nc = addElement(p, pg.id, "contact", [contact.pos[0] + 8, contact.pos[1]], { params: { contact: "nc" } });
    const fed = p.conductors.find((c) => c.terminals.some(([id, t]) => id === contact.id && t === "13"))!;
    const [elId, t] = fed.terminals.find(([id]) => id !== contact.id)!;
    connect(p, pg.id, [elId, t], [nc.id, "21"]);
    connect(p, pg.id, [nc.id, "22"], [rail.id, String(nc.pos[0] - rail.pos[0])]);
    expect(shorted(p).map((x) => x.message)).toEqual(["24V is shorted to 0V at rest, through closed contacts (sheet 1)"]);
  });
  test("a relay's normally open and normally closed contacts in one path never close together: no short", () => {
    const { p, pg, rail, contact } = sheetOne();
    // The relay's own normally closed contact, after its normally open one, on to 0V: it can never be made with it.
    const coil = p.pages.flatMap((x) => x.elements).find((e) => contact.links.includes(e.id) && e.symbol === "coil")!;
    const nc = addElement(p, pg.id, "contact", [contact.pos[0] + 8, contact.pos[1] + 10], { params: { contact: "nc" } });
    nc.links = [coil.id];
    coil.links = [...coil.links, nc.id];
    connect(p, pg.id, [contact.id, "14"], [nc.id, "21"]);
    connect(p, pg.id, [nc.id, "22"], [rail.id, String(nc.pos[0] - rail.pos[0])]);
    expect(shorted(p)).toEqual([]);
  });
});
