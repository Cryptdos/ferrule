/** v0.9 E879: a list of more than a dozen opens with a box to type in. */
import { describe, expect, test } from "bun:test";
import { LONG_LIST, isLongList, type GridOption } from "./grid";

describe("v0.9 E879: a long list", () => {
  const options = (n: number): GridOption[] => Array.from({ length: n }, (_, i) => ({ value: `${i}`, label: `R${i}` }));
  test("more than a dozen choices, a colour's or not, open with a box to type in", () => {
    expect(isLongList({ kind: "select", options: options(LONG_LIST) })).toBe(false);
    expect(isLongList({ kind: "select", options: options(LONG_LIST + 1) })).toBe(true);
    expect(isLongList({ kind: "colour", options: options(LONG_LIST + 1) })).toBe(true);
    expect(isLongList({ kind: "choices", options: options(LONG_LIST + 1) })).toBe(false);
  });
});
