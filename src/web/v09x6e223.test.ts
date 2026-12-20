/** v0.9 E223: a number box takes what's typed, and puts it right once it's left. */
import { describe, expect, test } from "bun:test";
import { asLeft, asTyped } from "./numberbox";

/** A number typed a key at a time over what the box holds: what it's set to, key by key, and once it's left. */
function type(text: string, range: { min?: number; max?: number }, was: number) {
  let v = was;
  const on = [...text].map((_, i) => (v = asTyped(text.slice(0, i + 1), range) ?? v));
  return { on, left: asLeft(text, range) ?? v };
}

describe("v0.9 E223: a number box takes what's typed", () => {
  const length = { min: 2, max: 150 };
  test("a rail's Length, 2 to 150: 135, 11 and 10 are what's typed", () => {
    expect(type("135", length, 60)).toEqual({ on: [60, 13, 135], left: 135 });
    expect(type("11", length, 60)).toEqual({ on: [60, 11], left: 11 });
    expect(type("10", length, 60)).toEqual({ on: [60, 10], left: 10 });
  });
  test("under the least or over the most changes nothing till it's left, then it's the least or the most", () => {
    expect(type("1", length, 60)).toEqual({ on: [60], left: 2 });
    expect(type("900", length, 60)).toEqual({ on: [9, 90, 90], left: 150 });
    expect(type("9", { min: 1, max: 4 }, 3)).toEqual({ on: [3], left: 4 });
  });
  test("a box emptied changes nothing, and shows what it held once it's left", () => {
    expect([asTyped("", length), asLeft("", length), asTyped(" ", length)]).toEqual([null, null, null]);
  });
  test("a part of a number, or one that isn't whole, waits; with no least or most, any whole number is taken", () => {
    expect([asTyped("12.5", length), asLeft("12.5", length), asTyped("-", {}), asTyped("-3", {}), asLeft("-3", {})]).toEqual([null, 13, null, -3, -3]);
  });
});
