import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { tableRelease } from "./labeldrag";

const canvas = readFileSync(new URL("./components/Canvas.svelte", import.meta.url), "utf8");
const keys = readFileSync(new URL("./keys.ts", import.meta.url), "utf8");

describe("v0.9 E362: a coil's contact table, one click on a row goes to its contact", () => {
  test("a click on a row goes; off its rows, or a drag with the coil not picked, nothing; picked, it's dragged", () => {
    expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row: 1 })).toBe("go");
    expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row: -1 })).toBe("none");
    expect(tableRelease({ movable: false, moved: true, delta: [0, 0], row: 1 })).toBe("none");
    expect(tableRelease({ movable: true, moved: true, delta: [2, 0], row: 1 })).toBe("move");
  });
  test("the click picks nothing; Simulate's click goes too; the double click's gone; the key list says click", () => {
    expect(canvas).toContain('} else if (done === "go") {');
    expect(canvas).not.toContain('done === "select"');
    expect((canvas.match(/goToRow\(/g) ?? []).length).toBe(3);
    expect(keys).toContain('key: "Click a row of its table"');
    expect(keys).not.toContain("dbl-table");
  });
});
