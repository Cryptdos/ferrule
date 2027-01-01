/** v0.9 E228: several wires changed together. */
import { describe, expect, test } from "bun:test";
import { checkProject } from "./checks";
import { newProject } from "./model";
import { addElement, connect, setWireColour, setWires } from "./ops";
import { changeWireColour, wireColourToAuto } from "../web/colourask";
import type { Editor } from "../web/editor.svelte";

/** Three wires between terminals, the first in two legs through a third terminal. */
function rig() {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const t = [0, 1, 2, 3, 4, 5].map((i) => addElement(p, pg.id, "terminal", [20 + 10 * i, i % 2 ? 60 : 30]));
  const a = connect(p, pg.id, [t[0]!.id, "2"], [t[1]!.id, "1"]);
  const b = connect(p, pg.id, [t[0]!.id, "2"], [t[2]!.id, "1"]);
  const c = connect(p, pg.id, [t[3]!.id, "2"], [t[4]!.id, "1"]);
  const cable = (s: typeof a) => p.conductors.find((x) => x.id === s.conductor)!.cable;
  return { p, pg, a, b, c, cable };
}
/** What colourask reads and does of the editor. */
const editorOf = (p: ReturnType<typeof rig>["p"]) => {
  const e = { project: p, steps: 0, ask: null as Editor["ask"], apply: (fn: (x: typeof p) => void) => (fn(p), e.steps++, true) };
  return e;
};

describe("v0.9 E228: several wires together", () => {
  test("a cable is the whole wire's, one picked by two of its legs set once; a size each length's (v0.9 E928)", () => {
    const { p, pg, a, b, c, cable } = rig();
    expect(a.conductor).toBe(b.conductor);
    setWires(p, pg.id, [a.id, b.id, c.id], { size: "1.5" });
    setWires(p, pg.id, [a.id, c.id], { cable: "Cat6" });
    expect([a, b, c].map((x) => [x.ownSize, cable(x)])).toEqual([["1.5", "Cat6"], ["1.5", "Cat6"], ["1.5", "Cat6"]]);
    setWires(p, pg.id, [a.id, b.id, c.id], { size: "" });
    expect([a, b, c].map((x) => x.ownSize)).toEqual([undefined, undefined, undefined]);
  });

  test("a colour on all of them is one step, and Check's line for each with none goes", () => {
    const { p, pg, a, b, c } = rig();
    const none = () => checkProject(p).filter((f) => /has no colour/.test(f.message)).length;
    expect(none()).toBeGreaterThan(0);
    const e = editorOf(p);
    changeWireColour(e as unknown as Editor, pg.id, [a.id, b.id, c.id], "Bk");
    expect([a, b, c].map((s) => [s.colour, s.colourSet])).toEqual([["Bk", true], ["Bk", true], ["Bk", true]]);
    expect([e.steps, e.ask, none()]).toEqual([1, null, 0]);
    wireColourToAuto(e as unknown as Editor, pg.id, [a.id, b.id, c.id]);
    expect([a, b, c].some((s) => s.colourSet)).toBe(false);
  });

  test("a colour asks what it asks of one wire, once for them all, and not of one that's picked", () => {
    const { p, pg, a, b, c } = rig();
    const more = connect(p, pg.id, a.to, [addElement(p, pg.id, "terminal", [100, 30]).id, "1"]);
    setWireColour(p, pg.id, [a.id, b.id, c.id, more.id], "Rd");
    const e = editorOf(p);
    changeWireColour(e as unknown as Editor, pg.id, [a.id, b.id, c.id], "Bu");
    expect(e.ask!.text).toBe("Change the 1 connected wire that is Rd as well?");
    expect(e.ask!.answers.map((x) => x.label)).toEqual(["All of them", "Just these"]);
    e.ask!.answers[1]!.run();
    expect([a, b, c, more].map((s) => s.colour)).toEqual(["Bu", "Bu", "Bu", "Rd"]);
    // Every wire that would be asked about picked too: nothing to ask.
    e.ask = null;
    changeWireColour(e as unknown as Editor, pg.id, [a.id, b.id, more.id], "Vt");
    expect([e.ask, a.colour, more.colour]).toEqual([null, "Vt", "Vt"]);
  });
});
