/** v0.8.x16 step 8: a Text moves freely (E357); a wire deleted leaves its link end (E367); NO to NC keeps its wires (E366). */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { newProject } from "./model";
import { addElement, addPage, connect, deleteSegments, moveElements, pairLinkEnds, updateElement } from "./ops";
import { renumber } from "./renumber";

describe("E357: a Text moves freely, as a label does", () => {
  test("by itself, to a hundredth; with a symbol, in whole units", () => {
    const p = newProject("E357");
    const pg = p.pages[0]!.id;
    const t = addElement(p, pg, "text", [20, 20], { label: "LOCAL CONTROLS SUPPLY" });
    const k = addElement(p, pg, "coil", [40, 40]);
    moveElements(p, pg, [t.id], [0.37, -0.5]);
    expect(t.pos).toEqual([20.37, 19.5]);
    moveElements(p, pg, [t.id, k.id], [0.37, 1.6]);
    expect(k.pos).toEqual([40, 42]);
    expect(t.pos).toEqual([20.37, 21.5]);
  });
});

describe("E367: deleting a wire leaves its link end", () => {
  test("still there, named and paired; Check says it has no wire; a new wire drawn to it joins the other sheet again", () => {
    const p = newProject("E367");
    const pg = p.pages[0]!.id;
    const pg2 = addPage(p, "Two").id;
    const h1 = addElement(p, pg, "lamp", [20, 20]);
    const out = addElement(p, pg, "link", [50, 30], { label: "TO TWO" });
    const inn = addElement(p, pg2, "link", [20, 20], { rot: 180 });
    const h2 = addElement(p, pg2, "lamp", [20, 40]);
    const w1 = connect(p, pg, [h1.id, "+V"], [out.id, "1"]);
    connect(p, pg2, [inn.id, "1"], [h2.id, "+V"]);
    pairLinkEnds(p, out.id, inn.id);
    deleteSegments(p, pg, [w1.id]);
    const kept = p.pages[0]!.elements.find((e) => e.id === out.id)!;
    expect([kept.label, kept.links]).toEqual(["TO TWO", [inn.id]]);
    expect(checkProject(p).map((f) => f.message)).toContain("Sheet 1: a link end has no wire");
    connect(p, pg, [h1.id, "+V"], [out.id, "1"]);
    renumber(p);
    const num = (id: string, t: string) => p.conductors.find((c) => c.terminals.some(([e, n]) => e === id && n === t))!.number;
    expect(num(h2.id, "+V")).toBe(num(h1.id, "+V"));
  });
});

describe("E366: changing a contact between NO and NC keeps its wires", () => {
  test("a contact wired both sides set to NC and back: both wires on it, their numbers as they were", () => {
    const p = newProject("E366");
    const pg = p.pages[0]!.id;
    const h = addElement(p, pg, "lamp", [20, 40]);
    const k = addElement(p, pg, "contact", [20, 20]);
    const top = addElement(p, pg, "lamp", [20, 4]);
    connect(p, pg, [top.id, "-V"], [k.id, "13"]);
    connect(p, pg, [k.id, "14"], [h.id, "+V"]);
    renumber(p);
    const numbers = () => p.pages[0]!.segments.map((s) => p.conductors.find((c) => c.id === s.conductor)!.number).sort();
    const was = numbers();
    updateElement(p, pg, k.id, { params: { contact: "nc" } });
    expect(p.pages[0]!.segments.filter((s) => s.from[0] === k.id || s.to[0] === k.id).length).toBe(2);
    expect(numbers()).toEqual(was);
    updateElement(p, pg, k.id, { params: { contact: "no" } });
    expect(p.pages[0]!.segments.filter((s) => s.from[0] === k.id || s.to[0] === k.id).map((s) => (s.from[0] === k.id ? s.from[1] : s.to[1])).sort()).toEqual(["13", "14"]);
  });

  test("a terminal that's gone: its wire is left with a free end where it was, not deleted", () => {
    const p = newProject("E366");
    const pg = p.pages[0]!.id;
    const q = addElement(p, pg, "isolator", [20, 20], { params: { poles: 3 } });
    const h = addElement(p, pg, "lamp", [40, 50]);
    const w = connect(p, pg, [q.id, "6"], [h.id, "+V"]);
    updateElement(p, pg, q.id, { params: { poles: 2 } });
    const kept = p.pages[0]!.segments.find((s) => s.id === w.id)!;
    expect(kept).toBeDefined();
    expect(p.pages[0]!.elements.some((e) => e.symbol === "link" && (kept.from[0] === e.id || kept.to[0] === e.id))).toBe(true);
  });
});
