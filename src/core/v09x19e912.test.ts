import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

/** v0.9 E912: the pack's plain faults, found going over every pack page by page on 1 Jan 2027. */
const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E912: the datum", () => {
  // "datum triangle facing the wrong way?" (1 Jan 2027, 19:17): it touched its corner with a point.
  test("its square corner on the datum, its edges in line with the piece's, drawn once for every page and key that has it", () => {
    expect(print).toContain('points="{x},{y} {right ? x + size : x - size},{y} {x},{y - size}"');
    expect(print.match(/class="datum"/g)!.length).toBe(1);
    expect(print.match(/\{@render datumAt\(/g)!.length).toBe(2);
    expect(print.match(/\{@render datumOf\(/g)!.length).toBe(4);
  });
});
