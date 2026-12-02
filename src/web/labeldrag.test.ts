/** v0.8 E42 and E46: a label goes anywhere when dragged and Ctrl snaps it; a contact table is dragged once its coil is selected. */
import { describe, expect, test } from "bun:test";
import { labelDrag, tableRelease } from "./labeldrag";

describe("v0.8 E42: a label is dragged freely, and Ctrl snaps it", () => {
  test("with nothing held it goes where it's dropped, to the hundredth", () => {
    expect(labelDrag(false, [10.337, 4.12], [8, 3])).toEqual([2.34, 1.12]);
  });
  test("with Ctrl held, half-unit steps", () => {
    expect(labelDrag(true, [10.337, 4.12], [8, 3])).toEqual([2.5, 1]);
  });
});

describe("v0.8 E46: a coil's contact table is dragged only once its coil is selected", () => {
  test("its coil not selected: a drag moves nothing and does nothing", () => {
    expect(tableRelease({ movable: false, moved: true, delta: [0, 0], row: 1 })).toBe("none");
  });
  test("its coil selected: it moves", () => {
    expect(tableRelease({ movable: true, moved: true, delta: [1.23, 0], row: 1 })).toBe("move");
  });
  test("a click on a row goes to its contact, selected or not; a click elsewhere on the table does nothing (v0.8 E63)", () => {
    expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row: 2 })).toBe("row");
    expect(tableRelease({ movable: true, moved: false, delta: [0, 0], row: 0 })).toBe("row");
    expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row: -1 })).toBe("none");
    expect(tableRelease({ movable: true, moved: false, delta: [0, 0], row: -1 })).toBe("none");
  });
});
