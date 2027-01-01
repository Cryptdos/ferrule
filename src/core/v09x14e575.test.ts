import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import type { Project } from "./model";
import { billOfMaterials, terminalBlockSchedule } from "./schedules";
import { pushIn } from "./pushin.testkit";

// v0.9 E575 (ruled 27 Dec 2026, 08:43, as last drafted): an end plate named by the block it closes, the one before it, in
// that block's words, its width not said: its fitting line *End plate for screw, feed-through / feed-through, 2.5 mm²,
// beige*; in the pick list a sub-item under its block's line, *1 × End plate, for it*; on the bill and the terminal blocks
// schedule a line a kind of block it closes. Found on a print of the pack: *1 × End plate, 1.5 mm*, saying nothing of
// which plate to get.
const ks = pushIn(buildKs01(null).project) as Project;
const step = (s: string) => buildPack(ks).find((pg) => pg.strip?.name === s)!.strip!;

describe("v0.9 E575: an end plate named by the block it closes", () => {
  test("its fitting line names its block, the one before it: X33's and X22's", () => {
    const x33 = step("X33").lines.filter((l) => /^End plate/.test(l.what)).map((l) => l.what.split(":")[0]);
    expect(x33).toContain("End plate for screw, feed-through / feed-through, 2.5 mm², beige");
    expect(x33).toContain("End plate for screw, disconnect / feed-through with PE foot, 4 mm², beige");
    expect(step("X22").lines.find((l) => /^End plate/.test(l.what))!.what.startsWith("End plate for push-in, fused / feed-through, 2.5 mm², beige")).toBe(true);
    expect(step("X33").lines.some((l) => /End plate, 1\.5 mm/.test(l.what))).toBe(false);
  });
  test("in the pick list a sub-item under its block's line, no line by its width", () => {
    const pick = step("X22").pick!;
    const at = pick.findIndex((r) => r.what === "Push-in, fused / feed-through, 2.5 mm², beige");
    // Under its markers (v0.9 E579), the last of its sub-items.
    const subs = (i: number) => pick.slice(i + 1, i + 1 + pick.slice(i + 1).findIndex((r) => !r.sub));
    expect(subs(at).at(-1)).toMatchObject({ n: 1, what: "End plate, for it", sub: true });
    // Its N blocks are closed by the partition plate, not an end plate: none under them.
    expect(subs(0).some((r) => r.what === "End plate, for it")).toBe(false);
    for (const s of ["X22", "X33", "X5"]) expect(step(s).pick!.some((r) => /^End plate,? \d|End plate, 1\.5/.test(r.what))).toBe(false);
  });
  test("on the bill and the terminal blocks schedule, a line a kind of block it closes", () => {
    const bill = billOfMaterials(ks).filter((r) => /End plate/.test(r.item));
    expect(bill.some((r) => r.item === "End plate for screw, feed-through / feed-through, 2.5 mm², beige")).toBe(true);
    expect(bill.find((r) => r.item === "End plate for push-in, feed-through, 2.5 mm², beige" && r.sheet === "Backplate C2")!.quantity).toBe(5); // X21's four blocks of two connections since v0.9 E584, one more.
    expect(bill.some((r) => /^End plate, /.test(r.item))).toBe(false);
    expect(terminalBlockSchedule(ks).some((r) => r.words === "End plate for push-in, fused / feed-through, 2.5 mm², beige")).toBe(true);
  });
});
