import { describe, expect, test } from "bun:test";
import { barBench, keyFor, partKeys, setSlot } from "./partkeys";

describe("keys 1 to 6 pick a part (v0.6 E20) from the hotbar (v0.9 E76)", () => {
  test("each workbench's bar is empty to start", () => {
    for (const b of ["draft", "annotate", "layout"] as const) expect(partKeys(b)).toEqual(["", "", "", "", "", ""]);
  });
  test("a square set picks what it's set to; one naming something not in the list is empty", () => {
    const set = { draft: ["lamp", "", "nothing-like-this"] };
    const keys = partKeys("draft", set);
    expect(keys.slice(0, 3)).toEqual(["lamp", "", ""]);
    expect(keyFor("draft", "lamp", set)).toBe(1);
    expect(keyFor("draft", "lamp")).toBeNull();
  });
});

describe("v0.9 E76: the hotbar set by dragging", () => {
  test("a part dropped on a square sets it; on a full square, replaces it", () => {
    let bar = setSlot({}, "draft", 0, "coil");
    expect(partKeys("draft", bar)[0]).toBe("coil");
    bar = setSlot(bar, "draft", 0, "lamp");
    expect(partKeys("draft", bar)[0]).toBe("lamp");
  });
  test("a part is on the bar once: dropped on another square, it moves", () => {
    let bar = setSlot({}, "layout", 0, "ga-rail");
    bar = setSlot(bar, "layout", 3, "ga-rail");
    expect(partKeys("layout", bar)).toEqual(["", "", "", "ga-rail", "", ""]);
  });
  test("dragged off the bar, a square is cleared; each workbench has its own bar", () => {
    let bar = setSlot(setSlot({}, "draft", 1, "coil"), "annotate", 1, "tool:cloud");
    bar = setSlot(bar, "draft", 1, "");
    expect(partKeys("draft", bar)[1]).toBe("");
    expect(partKeys("annotate", bar)[1]).toBe("tool:cloud");
  });
  test("the bar shown follows the workbench: none in Design or Simulate", () => {
    expect([barBench("draft"), barBench("annotate"), barBench("ga"), barBench("design"), barBench("simulate")]).toEqual(["draft", "annotate", "layout", null, null]);
  });
});
