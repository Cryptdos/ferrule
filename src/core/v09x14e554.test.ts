import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips } from "./strips";
import { stripSteps } from "./buildpack";
import { noteCallouts } from "./stripnums";
import { textWidth } from "./textwidth";

// v0.9 E554 (as drafted): a block's note for the builder in the pack under the strip, on a leader from the block, as the
// callouts under it are drawn (v0.9 E492), in blue; the step's list of notes (v0.9 E484) as before.
const ks = buildKs01(null).project as Project;
const step = (name: string) => stripSteps(ks, placedStrips(ks).find((q) => q.rs.strip === name)!)[0]!;
// On two blocks since v0.9 E577 (*… from these four*, on one block of four, before).
const RING = "Door and panel 24 V rings: run them from these two blocks";
const room = { left: 30, right: 287 };

describe("v0.9 E554: the builder's note in the pack under its block", () => {
  test("KS-01's X21: its ring blocks carry their terminals' note, in the strip's picture, shared by the two; nothing else does", () => {
    const st = step("X21");
    const noted = st.pic.filter((q) => q.note);
    expect(noted).toHaveLength(2);
    expect(noted.every((q) => q.note === RING && q.kinds.length > 0)).toBe(true);
    expect(st.pic.filter((q) => !q.kinds.length).every((q) => !q.note)).toBe(true);
    // The step's list says it as before, once on its block's line (v0.9 E484).
    expect(st.lines.filter((l) => l.what.includes(`Note: ${RING}`)).length).toBeGreaterThan(0);
    // A strip with no notes has none in its picture.
    expect(step("X19").pic.some((q) => q.note)).toBe(false);
  });

  test("neighbours with the same note share it: one note, a leader from each block, on the row nearest the strip", () => {
    const pics = [{ w: 5 }, { w: 5, note: RING }, { w: 5, note: RING }, { w: 5, note: RING }, { w: 5, note: RING }, { w: 2 }];
    const xs = pics.map((_, i) => 40 + i * 6);
    const laid = noteCallouts(pics, xs, 1, room, 2, textWidth);
    expect(laid.items).toHaveLength(1);
    const c = laid.items[0]!;
    expect(c.text).toBe(RING);
    expect(c.from).toHaveLength(4);
    expect(c.row).toBe(0);
    expect(c.anchor).toBe("start");
    // Its words start past its last leader.
    expect(c.x).toBeGreaterThan(Math.max(...c.from));
    expect(laid.rows).toBe(1);
  });

  test("two notes that would touch take two rows, and no leader crosses another's words", () => {
    const pics = [0, 1, 2].map((i) => ({ w: 5, note: ["Check the earth link", "", "Torque to 0.6 Nm"][i] }));
    const xs = [100, 105, 110];
    const laid = noteCallouts(pics, xs, 1, room, 2, textWidth);
    expect(laid.items.map((c) => c.text)).toEqual(["Check the earth link", "Torque to 0.6 Nm"]);
    const [a, b] = laid.items;
    expect(a!.row).not.toBe(b!.row);
    // The deeper one's leader runs past the shallower one's row: it must be clear of its words.
    const deep = a!.row > b!.row ? a! : b!;
    const shallow = deep === a ? b! : a!;
    const lo = shallow.anchor === "start" ? shallow.x : shallow.x - shallow.len;
    const hi = lo + shallow.len;
    expect(deep.from.every((x) => x < lo || x > hi)).toBe(true);
  });

  test("far apart, two notes share a row", () => {
    const pics = [{ w: 5, note: "Here" }, { w: 5 }, { w: 5, note: "There" }];
    const laid = noteCallouts(pics, [40, 45, 200], 1, room, 2, textWidth);
    expect(laid.items.map((c) => c.row)).toEqual([0, 0]);
  });

  test("near the picture's right end a note runs left of its leader; longer than the picture, it's cut short with …", () => {
    const long = "A note for the builder long enough to run off the strip's picture where it starts";
    const near = noteCallouts([{ w: 5, note: long }], [280], 1, room, 2, textWidth).items[0]!;
    expect(near.anchor).toBe("end");
    expect(near.x - near.len).toBeGreaterThanOrEqual(room.left);
    const tight = noteCallouts([{ w: 5, note: long }], [60], 1, { left: 50, right: 90 }, 2, textWidth).items[0]!;
    expect(tight.text.endsWith("…")).toBe(true);
    expect(tight.len).toBeLessThanOrEqual(40);
  });

  test("its leader keeps off the block's numbers under the strip (v0.9 E492)", () => {
    const c = noteCallouts([{ w: 6, note: "Note" }], [100], 1, room, 2, textWidth, () => [103]).items[0]!;
    expect(Math.abs(c.from[0]! - 103)).toBeGreaterThanOrEqual(1.3);
  });

  test("the pack draws them under its numbers, in blue, out from dashed leaders", () => {
    const pack = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    // Laid out in the core with the rest of its picture since v0.9 E571.
    expect(pack).toContain("{@const nu = lay.nu}");
    expect(pack).toContain('<g class="sp-note {at}">');
    expect(pack).toMatch(/\.sp-nwords \{\s*font-family: inherit;\s*fill: #1f5fa8;/);
    expect(pack).toMatch(/\.sp-nleader \{\s*stroke: #1f5fa8;[^}]*stroke-dasharray/);
  });
});
