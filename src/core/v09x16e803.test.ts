/** v0.9 E803: a wire on a block or rail is that supply's: its colour, over a signal's carried back to it through a contact. */
import { describe, expect, test } from "bun:test";
import { autoColourOfLeg } from "./legcolours";
import { newProject, type Segment } from "./model";
import { addElement, connect, setWireColour, updateElement } from "./ops";
import { conductor } from "./testing";

/** A pink signal from a push button's one side out through a contact, and back onto a rail. */
function loop(onSupply: boolean) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const zero = conductor(p, "0V", "dc0", { colour: "Wh" });
  const rail = addElement(p, pg, "rail", [4, 60], { params: { ...(onSupply ? { dist: zero.id } : {}), length: 60 } });
  const lamp = addElement(p, pg, "lamp", [10, 10]);
  const contact = addElement(p, pg, "contact", [30, 30]);
  const [a, b] = ["13", "14"];
  const signal = connect(p, pg, [lamp.id, "-V"], [contact.id, a!]);
  setWireColour(p, pg, [signal.id], "Pk");
  const back = connect(p, pg, [contact.id, b!], [rail.id, "26"]);
  const seg = (id: string): Segment => p.pages[0]!.segments.find((s) => s.id === id)!;
  return { p, pg, zero, rail, signal: () => seg(signal.id), back: () => seg(back.id) };
}

describe("v0.9 E803: a wire on a rail takes the rail's colour", () => {
  test("drawn onto 0 V, the way back is 0 V's, not the signal's that went out", () => {
    const { p, signal, back } = loop(true);
    expect(signal().colour).toBe("Pk");
    expect(back().colour).toBe("Wh");
    expect(back().colourSet).toBeUndefined();
    expect(autoColourOfLeg(p, back().id)).toBe("Wh");
  });
  test("drawn before the rail had its supply, it follows when it's given one; the signal keeps its own", () => {
    const { p, pg, zero, rail, signal, back } = loop(false);
    // On a rail of nothing's, the signal's colour is carried through the contact, as a wire out and back is one colour.
    expect(back().colour).toBe("Pk");
    updateElement(p, pg, rail.id, { params: { dist: zero.id } });
    expect(back().colour).toBe("Wh");
    expect(signal().colour).toBe("Pk");
  });
  test("one set by hand on the rail is left alone", () => {
    const { p, pg, zero, rail, back } = loop(false);
    setWireColour(p, pg, [back().id], "Bu");
    updateElement(p, pg, rail.id, { params: { dist: zero.id } });
    expect(back().colour).toBe("Bu");
  });
});
