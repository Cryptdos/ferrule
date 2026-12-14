/** v0.8.x16 step 5: a wire's colour prints once (E360). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, connect, setWireColour, splitSegment } from "./ops";
import { conductor } from "./testing";
import { legLabels, routeOf } from "./wires";
import { renumber } from "./renumber";

const coloured = (p: ReturnType<typeof newProject>) => [...legLabels(p, p.pages[0]!).entries()].filter(([, l]) => l.colour);

describe("E360: a wire's colour prints once, not on every leg after a split", () => {
  test("a rail, three drops and a tee: drops in the rail's colour print none; one set apart prints once, not on each leg past its tee", () => {
    const p = newProject("E360");
    const pg = p.pages[0]!.id;
    const d = conductor(p, "L", "line", { colour: "Bn" });
    const rail = addElement(p, pg, "rail", [4, 6], { params: { dist: d.id, length: 80 } });
    const lamps = [20, 40, 60].map((x) => addElement(p, pg, "lamp", [x, 40]));
    const drops = lamps.map((l) => connect(p, pg, [rail.id, String(l.pos[0])], [l.id, "+V"]));
    expect(drops.every((s) => s.colour === "Bn")).toBe(true);
    renumber(p);
    expect(coloured(p)).toEqual([]);
    // The third drop set grey by hand, then split by a tee on to a fourth lamp: grey prints once.
    setWireColour(p, pg, [drops[2]!.id], "Gy");
    const r = routeOf(p.pages[0]!, drops[2]!);
    const mid = [Math.round((r[0]![0] + r[1]![0]) / 2), Math.round((r[0]![1] + r[1]![1]) / 2)] as [number, number];
    const j = splitSegment(p, pg, drops[2]!.id, mid);
    const four = addElement(p, pg, "lamp", [70, 40]);
    connect(p, pg, [j.id, "j"], [four.id, "+V"]);
    renumber(p);
    expect(coloured(p).map(([, l]) => l.colour)).toEqual(["Gy"]);
  });

  test("past a contact, the colour of the wire before says nothing new; the rail says it", () => {
    const p = newProject("E360");
    const pg = p.pages[0]!.id;
    const d = conductor(p, "24V", "line", { colour: "Og" });
    const rail = addElement(p, pg, "rail", [4, 6], { params: { dist: d.id, length: 80 } });
    const k = addElement(p, pg, "contact", [20, 20]);
    const h = addElement(p, pg, "lamp", [20, 40]);
    connect(p, pg, [rail.id, "20"], [k.id, "13"]);
    const past = connect(p, pg, [k.id, "14"], [h.id, "+V"]);
    expect(past.colour).toBe("Og");
    renumber(p);
    expect(coloured(p)).toEqual([]);
  });

  test("where its feed can't be told, it still prints once, on the leg its number prints on", () => {
    const p = newProject("E360");
    const pg = p.pages[0]!.id;
    const a = addElement(p, pg, "coil", [10, 10]);
    const b = addElement(p, pg, "coil", [70, 10]);
    const c = addElement(p, pg, "lamp", [40, 40]);
    const ab = connect(p, pg, [a.id, "A2"], [b.id, "A2"]);
    setWireColour(p, pg, [ab.id], "Rd");
    const j = splitSegment(p, pg, ab.id, [40, routeOf(p.pages[0]!, ab)[0]![1]]);
    connect(p, pg, [j.id, "j"], [c.id, "+V"]);
    renumber(p);
    expect(coloured(p).map(([, l]) => [l.colour, !!l.number])).toEqual([["Rd", true]]);
  });
});
