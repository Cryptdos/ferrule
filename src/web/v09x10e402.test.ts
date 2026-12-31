/** v0.9.x10 PR 4: the *Terminals* window's jumpers as lanes (v0.9 E402, ruled 17:23). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const table = readFileSync(new URL("./components/TermTable.svelte", import.meta.url), "utf8");
const rail = readFileSync(new URL("./components/TermRail.svelte", import.meta.url), "utf8");

describe("v0.9 E402: jumpers made in the window, as lanes", () => {
  test("J on picked rows makes one, on their level, through the one table of keys (R41)", () => {
    expect(table).toContain('else if (k === "j") jumper();');
    expect(win).toContain("addStripJumper(p, at().page, at().rail, strip, pickedBlocks.map((b) => b.id), level)");
    for (const id of ["strip-jumper", "strip-jumper-end", "strip-jumper-tooth", "strip-jumper-off"]) expect(KEYS.some((r) => r.id === id)).toBe(true);
    expect(KEYS.find((r) => r.id === "strip-jumper")!.key).toBe("J");
  });
  test("drawn a row at a time, in the Jumpers column of every row, so it scrolls and follows a dragged row", () => {
    expect(win).toContain("tableLanes(project, ps, rows");
    expect(win).toContain("lane={laneCell}");
    expect(table).toContain("{#if i >= 0}{@render lane(rows[i]!, i)}{/if}");
    // Every lane the jumper's red, as the rail draws it.
    expect(win).toContain("style:background={TERM_INK.jumper}");
    expect(rail).toContain("TERM_INK.jumper");
  });
  test("edited on its lane: an end dragged, the reason at the pointer where it stops; a dot clicked; Del", () => {
    expect(win).toContain("setJumperSpan(p, at().page, at().rail, strip, d.id, d.from, d.to)");
    expect(win).toContain("<strong>It stops here</strong><br />{laneDrag.why}");
    expect(win).toContain("toggleJumperTooth(p, at().page, at().rail, strip, c.jumper, r.block!)");
    expect(win).toContain("removeStripJumper(p, at().page, at().rail, strip, id)");
    expect(win).toContain("<button role=\"menuitem\" onclick={() => takeOffJumper(mo.j.id)}>Take it off<kbd>Del</kbd></button>");
    // Before the grid clears what's in the cells, or takes a row out.
    expect(table).toMatch(/\(k === "delete" \|\| k === "backspace"\) && lanePicked\) \{\s*offJumper\(\);/);
  });
  test("its channel where a side has two, and the other side only where every block has a slot (V13)", () => {
    expect(win).toContain("mo.channels > 1");
    expect(win).toContain("side: other, except: j.id");
    expect(win).toContain("setJumperSlot(p, at().page, at().rail, strip, id, slot)");
  });
});
