import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DONE, INITIALS, PACK_T, doneRows, doneTall } from "./packpages";
import { textWidth } from "./textwidth";

const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E346: initials at the end of each step of the build pack", () => {
  test("one Initials box at the right of each Tick when done, no date; its lines keep clear of it", () => {
    const at = print.indexOf("Tick when done</text>");
    const block = print.slice(at, print.indexOf("{/if}", at));
    expect(block).toContain(">Initials</text>");
    expect(block).not.toMatch(/Date/);
    const lines = Array.from({ length: 12 }, (_, i) => `Every part held, the right way up ${i}`);
    for (const l of doneRows(lines)) expect(l.x + DONE.box + textWidth(l.text, PACK_T)).toBeLessThanOrEqual(DONE.w - INITIALS.w - 6 + 0.01);
    expect(doneTall(["One"])).toBeGreaterThanOrEqual(DONE.head + INITIALS.h);
  });
  test("none on the rows: the rows keep their ticks alone", () => {
    expect((print.match(/>Initials<\/text>/g) ?? []).length).toBe(1);
  });
});
