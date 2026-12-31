/** v0.9 E880: a contact takes its relay's next free pole as it's linked, and two on one pole is an error. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { newProject } from "./model";
import { addElement, connect, linkContact, updateElement } from "./ops";
import { clipOf, pasteClip } from "./copy";
import { renumber } from "./renumber";
import { contactTable } from "./xref";
import { controlBusbars } from "./testing";

function relay(type?: string) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const bars = controlBusbars(p, pg);
  const coil = addElement(p, pg, "coil", [20, 60], type ? { params: { type } } : {});
  const contact = (x: number, kind = "no", y = 30) => {
    const c = addElement(p, pg, "contact", [x, y], { params: { contact: kind } });
    linkContact(p, c.id, coil.id);
    return c;
  };
  const at = (id: string) => p.pages[0]!.elements.find((e) => e.id === id)!.params.pole;
  const said = () => checkProject(p).filter((f) => f.level === "error" && /pole \/\d is used by/.test(f.message)).map((f) => f.message);
  return { p, pg, coil, contact, at, said, ...bars };
}

describe("v0.9 E880: the next free pole, as it's linked", () => {
  test("a contact takes it there and then, normally closed or not, with no Renumber", () => {
    const { p, pg, coil, contact, at } = relay();
    const [a, b, c] = [contact(20), contact(30, "nc"), contact(40)];
    expect([a, b, c].map((x) => at(x.id))).toEqual([1, 2, 3]);
    // One let go frees its pole, and it's on none itself.
    linkContact(p, b.id, null);
    expect(at(b.id)).toBeUndefined();
    expect(at(contact(50, "nc").id)).toBe(2);
    // One set by hand is passed over.
    updateElement(p, pg, a.id, { params: { pole: 4, poleByHand: true } });
    expect([at(contact(60).id), at(contact(70).id)]).toEqual([1, 5]);
    // Picked again, it's where it was.
    linkContact(p, a.id, coil.id);
    expect(at(a.id)).toBe(4);
  });
  test("a switch's go on from the poles on it", () => {
    const { p, pg } = relay();
    const s = addElement(p, pg, "selector", [70, 20], { params: { positions: "2", poles: 2 } });
    const c = addElement(p, pg, "contact", [80, 20]);
    linkContact(p, c.id, s.id);
    expect(p.pages[0]!.elements.find((e) => e.id === c.id)!.params.pole).toBe(3);
  });
  test("a contactor's go on from the auxiliaries on its symbol, linked and renumbered", () => {
    const { p, pg, coil, contact, at } = relay("contactor");
    const main = addElement(p, pg, "isolator", [70, 20], { params: { function: "contactor", poles: 3, aux: "no" } });
    linkContact(p, main.id, coil.id);
    const taken = contactTable(p, coil).filter((r) => r[1] === "NO").map((r) => r[0]);
    const c = contact(30);
    if (taken.length) expect(taken).not.toContain(`/${at(c.id)}`);
    renumber(p);
    if (taken.length) expect(taken).not.toContain(`/${at(c.id)}`);
  });
  test("copied, each takes the next after those there", () => {
    const { p, pg, contact, at } = relay();
    const a = contact(20);
    contact(30);
    const page = p.pages[0]!;
    const { ids } = pasteClip(p, pg, clipOf(p, page, [a.id]), [20, 0]);
    const copy = page.elements.find((e) => ids.includes(e.id))!;
    if (copy.links.length) expect(at(copy.id)).toBe(3);
    else expect(at(copy.id)).toBeUndefined();
  });
});

describe("v0.9 E880: two contacts on one pole", () => {
  test("on different wires, an error naming both", () => {
    const { p, pg, contact, cct, said } = relay();
    const [a, b] = [contact(20), contact(30, "nc")];
    connect(p, pg, [cct.id, "20"], [a.id, "13"]);
    expect(said()).toEqual([]);
    updateElement(p, pg, b.id, { params: { pole: 1, poleByHand: true } });
    expect(said()).toHaveLength(1);
    // Said from the start, before the second's wired: it's what he'd put there, and Check said nothing.
    expect(said()[0]).toMatch(/\/1 is used by two contacts, at 1-\d+ and 1-\d+, with their commons not on one wire yet: a pole has one common$/);
    const other = addElement(p, pg, "rail", [40, 60], { params: { length: 20 } });
    connect(p, pg, [other.id, "0"], [b.id, "21"]);
    expect(said()).toHaveLength(1);
    expect(said()[0]).toMatch(/, with their commons on different wires: a pole has one common$/);
  });
  test("a changeover drawn as its two contacts, commons on one wire, is as it's meant, and is one of the relay's poles", () => {
    const { p, pg, coil, contact, cct, said } = relay();
    const [a, b] = [contact(20), contact(30, "nc")];
    updateElement(p, pg, b.id, { params: { pole: 1, poleByHand: true } });
    connect(p, pg, [cct.id, "20"], [a.id, "13"]);
    connect(p, pg, [cct.id, "30"], [b.id, "21"]);
    expect(said()).toEqual([]);
    p.devices = [{ id: "d1", name: "Relay 1CO", kind: "coil", w: 20, h: 60, poles: 1 } as never];
    p.pages[0]!.elements.find((e) => e.id === coil.id)!.device = "d1";
    const poles = () => checkProject(p).filter((f) => /uses \d+ poles and its device/.test(f.message));
    expect(poles()).toEqual([]);
    contact(40);
    expect(poles()[0]?.message).toContain("uses 2 poles and its device, Relay 1CO, has 1");
  });
  test("two of the same kind on one pole is an error whatever they're wired to; a contactor's are each their own", () => {
    for (const type of ["relay", "contactor"]) {
      const { p, pg, contact, cct, said } = relay(type);
      const [a, b] = [contact(20), contact(30, type === "relay" ? "no" : "nc")];
      updateElement(p, pg, b.id, { params: { pole: 1, poleByHand: true } });
      connect(p, pg, [cct.id, "20"], [a.id, "13"]);
      connect(p, pg, [cct.id, "30"], [b.id, type === "relay" ? "13" : "21"]);
      expect(said()[0]).toMatch(/\/1 is used by two contacts, at .*: give one a pole of its own$/);
    }
  });
});
