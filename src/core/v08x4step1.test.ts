/**
 * v0.8.x4 step 1: a colour set by hand is never overridden, and a wire's
 * colour reads *Auto* until one is (E92).
 */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject } from "./model";
import { addElement, autoColourOf, connect, deleteElements, setWireColour, setWireKind, updateDistribution, updateElement, wiresAlsoRecoloured } from "./ops";
import { controlBusbars } from "./testing";
import { parseProject } from "./validate";

/** A red rail feeding two coils through a contact: three *Auto* legs. */
function rig() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const { cct, ov } = controlBusbars(p, pg);
  const dist = String(cct.params.dist);
  updateDistribution(p, dist, { colour: "Rd" });
  const k = addElement(p, pg, "contact", [30, 30]);
  const a = addElement(p, pg, "coil", [30, 50]);
  const b = addElement(p, pg, "coil", [50, 50]);
  const feed = connect(p, pg, [cct.id, "30"], [k.id, "13"]);
  const one = connect(p, pg, [k.id, "14"], [a.id, "A1"]);
  const two = connect(p, pg, [k.id, "14"], [b.id, "A1"]);
  connect(p, pg, [a.id, "A2"], [ov.id, "30"]);
  connect(p, pg, [b.id, "A2"], [ov.id, "50"]);
  return { p, pg, cct, ov, dist, k, feed, one, two };
}

describe("v0.8 E92: Auto and set by hand", () => {
  test("a wire off a red rail is *Auto · Rd*; the rail goes orange and it follows; one set by hand stays", () => {
    const { p, pg, dist, feed, one, two } = rig();
    expect([feed, one, two].map((s) => s.colour)).toEqual(["Rd", "Rd", "Rd"]);
    expect([feed, one, two].every((s) => !s.colourSet)).toBe(true);
    expect(autoColourOf(p, pg, one.id)).toBe("Rd");
    setWireColour(p, pg, [two.id], "Bu");
    expect(two.colourSet).toBe(true);
    expect(autoColourOf(p, pg, two.id)).toBe("Rd");
    updateDistribution(p, dist, { colour: "Og" });
    expect([feed.colour, one.colour, two.colour]).toEqual(["Og", "Og", "Bu"]);
    updateDistribution(p, dist, { colour: "Rd" });
    expect([feed.colour, one.colour, two.colour]).toEqual(["Rd", "Rd", "Bu"]);
  });

  test("a rail with its own colour changed: its *Auto* legs follow, not one set by hand", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const rail = addElement(p, pg, "rail", [0, 10], { params: { length: 80, colour: "Bk" } });
    const k = addElement(p, pg, "contact", [30, 30]);
    const a = addElement(p, pg, "coil", [30, 50]);
    const b = addElement(p, pg, "coil", [50, 50]);
    const feed = connect(p, pg, [rail.id, "30"], [k.id, "13"]);
    const one = connect(p, pg, [k.id, "14"], [a.id, "A1"]);
    const two = connect(p, pg, [k.id, "14"], [b.id, "A1"]);
    setWireColour(p, pg, [one.id], "Bn");
    updateElement(p, pg, rail.id, { params: { colour: "Vt" } });
    expect([feed.colour, one.colour, two.colour]).toEqual(["Vt", "Bn", "Vt"]);
  });

  test("picking *Auto* gives a colour back; none set by hand stays none", () => {
    const { p, pg, dist, one } = rig();
    setWireColour(p, pg, [one.id], "");
    expect(one.colour).toBeUndefined();
    expect(one.colourSet).toBe(true);
    updateDistribution(p, dist, { colour: "Og" });
    expect(one.colour).toBeUndefined();
    setWireColour(p, pg, [one.id], null);
    expect(one.colourSet).toBeUndefined();
    expect(one.colour).toBe("Og");
  });

  test("*Kind* to *Field* and back keeps a colour set by hand; an *Auto* one goes with Field and comes back", () => {
    const { p, pg, feed, one } = rig();
    setWireKind(p, pg, [feed.id], { field: true });
    expect(feed.colour).toBeUndefined();
    setWireKind(p, pg, [feed.id], { field: false });
    expect(feed.colour).toBe("Rd");
    setWireColour(p, pg, [one.id], "Bu");
    setWireKind(p, pg, [one.id], { field: true });
    expect(one.colour).toBe("Bu");
    setWireKind(p, pg, [one.id], { field: null });
    expect(one.colour).toBe("Bu");
  });

  test("DR-28's question asks only about legs set by hand", () => {
    const { p, pg, feed, one, two } = rig();
    expect(wiresAlsoRecoloured(p, pg, feed.id)).toEqual([]);
    setWireColour(p, pg, [one.id, two.id], "Rd");
    expect(wiresAlsoRecoloured(p, pg, feed.id).sort()).toEqual([one.id, two.id].sort());
  });

  test("what an *Auto* leg took its colour from goes: it follows what's left", () => {
    const { p, pg, cct, feed, one } = rig();
    deleteElements(p, pg, [cct.id]);
    expect(p.pages[0]!.segments.includes(feed)).toBe(false);
    expect(one.colour).toBeUndefined();
  });

  test("saved and read back: set by hand and *Auto* kept; a 0.8.48 file is refused, naming the Ferrule it needs", () => {
    const { p, pg, one, two } = rig();
    setWireColour(p, pg, [two.id], "Bu");
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const segs = back.pages[0]!.segments;
    expect(segs.find((s) => s.id === two.id)!.colourSet).toBe(true);
    expect(segs.find((s) => s.id === one.id)!.colourSet).toBeUndefined();
    expect(segs.find((s) => s.id === one.id)!.colour).toBe("Rd");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(35);
    expect(() => parseProject({ ...JSON.parse(JSON.stringify(p)), version: 34, savedBy: "0.8.48" })).toThrow(/Ferrule 0\.8\.48/);
  });
});
