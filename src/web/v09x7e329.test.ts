/** v0.9 E329: a done step opens on a click, and its answer isn't cut short. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ICONS } from "./icons";

const steps = readFileSync(new URL("./components/Steps.svelte", import.meta.url), "utf8");

describe("E329: a done step's line", () => {
  test("a click anywhere opens it: no Change", () => {
    expect(steps.includes('<button class="line" onclick={() => (open = s.key)}')).toBe(true);
    expect(steps.includes(">Change<")).toBe(false);
    expect(steps.includes(".chg")).toBe(false);
  });
  test("Clear is an eraser with its hover hint, on the line while it's hovered, and at an open step's foot", () => {
    expect(ICONS).toHaveProperty("eraser");
    expect((steps.match(/<Icon name="eraser" \/>/g) ?? []).length).toBe(2);
    expect((steps.match(/aria-label="Clear"/g) ?? []).length).toBe(2);
    expect((steps.match(/title="Clear: empty it, still to set again/g) ?? []).length).toBe(2);
    expect(steps.includes(">Clear</button>")).toBe(false);
    expect(steps.includes(".lrow > .clear {\n    visibility: hidden;")).toBe(true);
    expect(steps.includes(".lrow:hover > .clear,")).toBe(true);
  });
  test("its answer gets the room and wraps, never cut", () => {
    const val = steps.slice(steps.indexOf("  .val {"), steps.indexOf("}", steps.indexOf("  .val {")));
    expect(val.includes("overflow-wrap: anywhere")).toBe(true);
    expect(val.includes("text-overflow: ellipsis")).toBe(false);
    expect(val.includes("white-space: nowrap")).toBe(false);
  });
});
