import { describe, expect, test } from "bun:test";
import { benchList, keyFor, partKeys } from "./partkeys";

describe("keys 1 to 6 pick a part (v0.6 E20)", () => {
  test("they start as the first six in each workbench's list, top down", () => {
    const names = (bench: "draft" | "annotate" | "layout") => partKeys(bench).map((k) => benchList(bench).find((x) => x.key === k)!.name);
    expect(names("draft")).toEqual(["Contact", "Push button", "Selector", "Isolator / MCB / contactor", "Fuse", "Coil"]);
    expect(names("annotate").slice(0, 2)).toEqual(["Section", "Revision cloud"]);
    expect(names("layout")).toEqual(["DIN rail", "Trunking", "Dimension", "Label plate", "Device (no schematic part)", "Detail"]);
  });
  test("a key set in Settings picks what it's set to; one set to something not in the list keeps its default", () => {
    const set = { draft: ["lamp", "", "nothing-like-this"] };
    const keys = partKeys("draft", set);
    expect(keys[0]).toBe("lamp");
    expect(keys[1]).toBe(partKeys("draft")[1]);
    expect(keys[2]).toBe(partKeys("draft")[2]);
    expect(keyFor("draft", "lamp", set)).toBe(1);
    expect(keyFor("draft", "lamp")).toBeNull();
  });
});
