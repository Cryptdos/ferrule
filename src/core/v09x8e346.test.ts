/**
 * v0.9 E346: initials at the end of each step of the build pack, one box at the right of its *Tick when done*, no date.
 * **Turned round by v0.9 E578** (ruled 27 Dec 2026, 08:43): *Initial when done* in the head's top right corner of every
 * page a builder works through, its box and *All steps completed as stated* under it; no tick box, still no date.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
const head = readFileSync(new URL("../web/components/ExportHead.svelte", import.meta.url), "utf8");

describe("v0.9 E346: initials, turned round by v0.9 E578", () => {
  test("one box, in the head, no date; none on the rows, which keep their ticks alone", () => {
    expect(head).toContain(">Initial when done</text>");
    expect(head).toContain(">All steps completed as stated</text>");
    expect(head).not.toMatch(/Date<\/text>/);
    expect(print).not.toContain(">Initials</text>");
    expect(print).toContain("initial={!!pg.step || !!pg.inventory}");
  });
});
