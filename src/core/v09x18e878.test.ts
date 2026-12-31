/** v0.9 E878: what works a contact is its first setting, and it or *Operated by* greys the other. */
import { describe, expect, test } from "bun:test";
import type { GridOption } from "./grid";
import { newProject } from "./model";
import { addElement, linkContact } from "./ops";
import { workedRows } from "./partpage";

const said = (rows: ReturnType<typeof workedRows>) => rows.map((r) => [r.label, r.shown ?? r.value, r.off ? "greyed" : r.from ?? ""]);

describe("v0.9 E878: a contact's Driven by", () => {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const coil = addElement(p, pg, "coil", [20, 60], {});
  coil.tag = "R1-20";
  const coils: GridOption[] = [{ value: coil.id, label: "R1-20" }];

  test("with neither it's the first, to be picked", () => {
    const c = addElement(p, pg, "contact", [20, 30], {});
    expect(said(workedRows(p, c, coils, "General"))).toEqual([["Driven by", "", ""]]);
  });

  test("driven by a relay: a link to it, its pole, and Operated by greyed, saying why", () => {
    const c = addElement(p, pg, "contact", [30, 30], {});
    linkContact(p, c.id, coil.id);
    const rows = workedRows(p, c, coils, "General");
    expect(said(rows)).toEqual([["Driven by", coil.id, "here"], ["Its coil", "R1-20", ""], ["Pole", "1", "its coil"], ["Operated by", "Nothing", "greyed"]]);
    expect(rows.at(-1)!.off).toBe("It's driven by R1-20: a contact has one or the other. Set Driven by to Not linked first");
    expect(rows.every((r) => r.category === "General")).toBe(true);
  });

  test("a switch that works by itself has Driven by greyed", () => {
    const c = addElement(p, pg, "contact", [40, 30], { params: { operatedBy: "pressure" } });
    const rows = workedRows(p, c, coils, "General");
    expect(said(rows)).toEqual([["Driven by", "Not linked", "greyed"]]);
    expect(rows[0]!.off).toBe("It's a pressure switch, which works by itself: a contact has one or the other. Set Operated by to Nothing first");
  });

  test("a contactor's main contacts have their coil and a link to it, and nothing of a contact's own", () => {
    const q = addElement(p, pg, "isolator", [60, 30], { params: { function: "contactor" } });
    linkContact(p, q.id, coil.id);
    expect(workedRows(p, q, coils, "Contacts").map((r) => r.label)).toEqual(["Driven by coil", "Its coil"]);
  });
});
