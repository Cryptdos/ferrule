import { describe, expect, test } from "bun:test";
import { blockSwitchModel, rotaryModel } from "./partmodels";
import type { Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? flat(s.parts) : [s]));
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s.s] : []));
const groups = (ss: Solid[]) => ss.filter((s) => s.t === "group").map((s) => (s as { key: string }).key);

describe("v0.9 E360: a door isolator's body shows whether it's on", () => {
  test("worked from the door, a rotary's body has I and O by its coupling, and a pointer that turns with the handle", () => {
    const m = rotaryModel({ w: 60, h: 90, d: 70 }, 3, true);
    expect(words(m)).toEqual(expect.arrayContaining(["I", "O"]));
    expect(groups(m)).toEqual(["turn"]);
  });
  test("a block's the same: no paddle, its coupling's pointer turning, I and O by it", () => {
    const m = blockSwitchModel({ w: 140, h: 136, d: 96 }, 4, { amps: "125A", prints: "" }, false, true);
    expect(words(m)).toEqual(expect.arrayContaining(["I", "O"]));
    expect(groups(m)).toEqual(["turn"]);
    // No red paddle.
    expect(flat(m).some((s) => "c" in s && s.c === "#b51712")).toBe(false);
    // Worked on its own, its paddle as before.
    expect(flat(blockSwitchModel({ w: 140, h: 136, d: 96 }, 4, { amps: "125A", prints: "" })).some((s) => "c" in s && s.c === "#b51712")).toBe(true);
  });
});
