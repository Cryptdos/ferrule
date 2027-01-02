import { readFileSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { stripSteps, type StripLine } from "./buildpack";
import { clone, type Project } from "./model";
import { setStripSettings } from "./ops";
import { placedStrips } from "./strips";

// v0.9 E910 (ruled 1 Jan 2027, 07:44): the fitting list says which side its markers go on once over it, and each block's
// marker in its own column: *none* for a block without one; a block of levels has each level's in full by the row that
// says which level it goes on. Found on a print of the pack: every block took a second row to say its marker again.
const ks = buildKs01(null).project as Project;
const steps = (p: Project, s: string) => stripSteps(p, placedStrips(p).find((q) => q.rs.strip === s)!);
const lines = (s: string, p = ks) => steps(p, s).flatMap((q) => q.lines);
const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E910: a strip's list says its markers' side once", () => {
  test("over the list, by its strip's setting, with which way it's built; on no line", () => {
    expect(steps(ks, "X5")[0]!.say).toBe("Fit these, left to right, each marker in on the field side");
    expect(steps(ks, "X30")[0]!.say).toBe("Fit these, left to right, each marker in on both sides");
    const p = clone(ks);
    setStripSettings(p, "X5", { markers: "panel" });
    expect(steps(p, "X5")[0]!.say).toBe("Fit these, left to right, each marker in on the panel side");
    for (const ps of placedStrips(ks)) for (const st of stripSteps(ks, ps)) for (const l of st.lines.filter((q) => !q.jumper)) expect(l.do.join(" ")).not.toMatch(/marker.* in on|No marker/i);
    expect(pp).toContain("y={PLATES_TOP}>{st.say}</text>");
  });
  test("a block of one level: its marker in its column, its part alone in one row", () => {
    const l = lines("X5").find((q) => q.marker === "25-37")!;
    expect([l.rows, l.unmarked, l.levels]).toEqual([["Push-in, feed-through, 2.5 mm², grey"], undefined, undefined]);
  });
  test("one with its markers off: none there", () => {
    const off = lines("X5").filter((l) => l.unmarked);
    expect(off).toHaveLength(1);
    expect(off[0]!.part).toStartWith("Screw, earth");
    expect(off[0]!.do).toEqual([]);
    expect(pp).toMatch(/\{#if l\.unmarked\}<text class="cell quiet"[^>]*>none<\/text>/);
    // A plate, a bracket and a jumper take none, so nothing's said of one.
    expect(lines("X5").filter((l) => l.jumper || /plate|bracket/.test(l.part)).every((l) => !l.unmarked)).toBe(true);
  });
  test("a block of levels: each level's marker by the row that says which level, the lower first", () => {
    const at = (l: StripLine) => l.levels!.map((q) => [q.marker, l.rows[q.row]]);
    const l = lines("X5").find((q) => q.marker === "25-53 / 25-51")!;
    expect(at(l)).toEqual([["25-53", "on the lower, feed-through"], ["25-51", "on the upper, feed-through"]]);
    expect(l.rows[0]).toBe(l.part);
    // By its rows however its part wraps, and where it's clipped on is said first.
    for (const ps of placedStrips(ks)) for (const st of stripSteps(ks, ps)) for (const q of st.lines.filter((x) => x.levels)) for (const v of q.levels!) expect(q.rows[v.row]).toMatch(/^(Blank marker )?on the (lower|middle|upper), [a-z]/);
  });
  // v0.9 E946, ruled 2 Jan 2027, 06:35: "we have push in, fused / feed through -- where I think fused - upper comes first,
  // then in the sub rows we have 'on the lower' then 'on the upper'": what each level is, by its row.
  test("what each level is, by its row: a block's name says its levels upper first, its rows the lower first", () => {
    const fused = ["X19", "X6", "X7", "X22", "X24"].flatMap((q) => lines(q)).filter((l) => l.levels && / \/ /.test(l.part));
    expect(fused.length).toBeGreaterThan(3);
    for (const l of fused) {
      const upperFirst = /, ([a-z -]+(?: \/ [a-z -]+)+?)(?: with PE foot)?(?:,|$)/.exec(l.part)![1]!.split(" / ");
      const rows = l.levels!.map((v) => l.rows[v.row]!.replace(/^(Blank marker )?on the (lower|middle|upper), /, ""));
      // A PE foot is a level with no name of its own in the block's.
      expect([l.part, rows.filter((r) => r !== "earth")]).toEqual([l.part, [...upperFirst].reverse().filter((r) => r !== "earth")]);
    }
  });
  test("a level with no number has a blank one, said; a block with none at all, *Blank marker* once", () => {
    const p = clone(ks);
    const ps = placedStrips(p).find((q) => q.rs.strip === "X5")!;
    const b = ps.rs.pieces.find((q) => q.kind === "block" && q.levels.length === 2)!;
    if (b.kind !== "block") throw new Error("no block of two levels");
    delete b.levels[1]!.on;
    const l = lines("X5", p).find((q) => q.levels?.some((v) => !v.marker))!;
    expect(l.levels!.map((q) => [q.marker, l.rows[q.row]])).toEqual([["", "Blank marker on the lower, feed-through"], ["25-51", "on the upper, feed-through"]]);
    for (const q of b.levels) delete q.on;
    expect(lines("X5", p).filter((q) => q.do.includes("Blank marker on each level"))).toHaveLength(1);
    expect(lines("X30").filter((q) => q.do.includes("Blank marker")).every((q) => !q.levels && q.marker === "")).toBe(true);
  });
});
