/** v0.9.x7 PR 7: end plates where the terminals side by side differ in size, each removable (E344). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { bareTerminalSize } from "./ga";
import { suggestJumpers } from "./jumpers";
import { setStripPlate, setStripSetup } from "./ops";
import { plateAfter, stripBom, stripExtent, stripPieces, stripPlatesOff, type StripPiece } from "./strips";
import { displayTag } from "./tags";
import { parseProject } from "./validate";
import type { Project } from "./model";

const pieces = (p: Project): StripPiece[] => stripPieces(p, "X5", (el) => bareTerminalSize(p, el));
/** The strip as a line: each block by its first terminal, a plate as |. */
const said = (p: Project): string =>
  pieces(p)
    .flatMap((x) => (x.kind === "block" ? [displayTag(x.terminals[0]!, p)] : x.kind === "plate" ? ["|"] : []))
    .join(" ");
const plates = (p: Project) => stripBom(pieces(p)).find((l) => l.device?.name === "End plate")?.n ?? 0;

describe("v0.9 E344: end plates where the profile changes", () => {
  test("a plate after a block whose next differs from it in width or height, and after the last", () => {
    expect(plateAfter({ w: 5.1, h: 60 }, { w: 5.1, h: 60 })).toBe(false);
    expect(plateAfter({ w: 5.1, h: 60 }, { w: 5.1, h: 69.5 })).toBe(true);
    expect(plateAfter({ w: 5.1, h: 60 }, { w: 6.2, h: 60 })).toBe(true);
    expect(plateAfter({ w: 5.1, h: 60 }, null)).toBe(true);
  });

  test("KS-01's X5: none between its grey and its blue feed-throughs, the same size; one where the size changes, and at its end", () => {
    const { project: p } = buildKs01(null);
    expect(said(p)).toBe("25-37 25-40 25-42 25-45 25-48 | 25-51 25-56 | 25-62 25-64 |");
    // Two feed-through devices, the grey and the blue, side by side, one size.
    const blocks = pieces(p).filter((x) => x.kind === "block");
    expect([blocks[2]!.device!.name, blocks[3]!.device!.name, blocks[2]!.w === blocks[3]!.w && blocks[2]!.h === blocks[3]!.h]).toEqual(["Feed-through 2.5 mm²", "Feed-through 2.5 mm², neutral", true]);
    // Each plate knows the block it follows.
    expect(pieces(p).filter((x) => x.kind === "plate").map((x) => displayTag(blocks.find((b) => b.terminals[0]!.id === x.after)!.terminals[0]!, p))).toEqual(["25-48", "25-56", "25-64"]);
    expect(plates(p)).toBe(3);
    // No plate between the grey and the blue, so the jumper's still offered across them.
    expect(suggestJumpers(p, "X5").some((o) => o.length >= 2)).toBe(true);
  });

  test("one taken off stays off, listed to put back, and comes off the bill and the strip's length; put back, it's there again", () => {
    const { project: p } = buildKs01(null);
    const before = stripExtent(pieces(p)).w;
    const after = pieces(p).find((x) => x.kind === "plate" && x.after && displayTag(pieces(p).find((b) => b.terminals[0]?.id === x.after)!.terminals[0]!, p) === "25-56")!.after!;
    setStripPlate(p, "X5", after, false);
    expect(said(p)).toBe("25-37 25-40 25-42 25-45 25-48 | 25-51 25-56 25-62 25-64 |");
    expect(plates(p)).toBe(2);
    expect(stripExtent(pieces(p)).w).toBeCloseTo(before - 1.5, 5);
    const off = stripPlatesOff(p, "X5", pieces(p));
    expect(off.map((o) => o.key)).toEqual([after]);
    expect(pieces(p)[off[0]!.after]!.terminals[0]!.id).toBe(after);
    // Kept in the file, and through *End plates* turned off and on again.
    expect(parseProject(JSON.parse(JSON.stringify(p))).strips!.X5!.platesOff).toEqual([after]);
    setStripSetup(p, "X5", { plates: false });
    expect(said(p)).toBe("25-37 25-40 25-42 25-45 25-48 25-51 25-56 25-62 25-64");
    expect(stripPlatesOff(p, "X5", pieces(p))).toEqual([]);
    setStripSetup(p, "X5", { plates: true });
    expect(plates(p)).toBe(2);
    setStripPlate(p, "X5", after, true);
    expect(plates(p)).toBe(3);
    expect(p.strips!.X5!.platesOff).toBeUndefined();
  });

  test("one taken off where its neighbours come to be the same size isn't listed: no plate would go there", () => {
    const { project: p } = buildKs01(null);
    const first = pieces(p).find((x) => x.kind === "plate")!.after!;
    setStripPlate(p, "X5", first, false);
    expect(stripPlatesOff(p, "X5", pieces(p))).toHaveLength(1);
    // The blue feed-throughs' device given the double-levels' height: 25-48 and 25-51 one size.
    const blue = p.devices!.find((d) => d.name === "Feed-through 2.5 mm², neutral")!;
    blue.h = 69.5;
    expect(stripPlatesOff(p, "X5", pieces(p))).toEqual([]);
  });

  test("the window: a plate's × takes that one off; one taken off is greyed in the list with *Put back*", () => {
    const w = readFileSync("src/web/components/StripWindow.svelte", "utf8");
    expect(w).toContain('if (r.kind === "plate") return r.after ? editor.apply((p) => setStripPlate(p, name, r.after!, false)) : set({ plates: null });');
    expect(w).toContain("stripPlatesOff(editor.project, name, pieces)");
    expect(w).toMatch(/<tr class="part off">[\s\S]*?End plate, taken off[\s\S]*?setStripPlate\(p, name, key, true\)[\s\S]*?>Put back<\/button>/);
    // The jumpers' strip is the one built, its blocks at their sizes, so its plates are the strip's.
    expect(readFileSync("src/core/jumpers.ts", "utf8")).toContain("stripPieces(project, strip, (el) => bareTerminalSize(project, el))");
  });
});
