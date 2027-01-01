import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { billOfMaterials } from "./schedules";
import { pushIn } from "./pushin.testkit";

// v0.9 E565 (as drafted): a block's line in the bill reads its full name, *Push-in, feed-through, 4 mm², beige*, its colour
// always said, beige too, with no *Terminal block* words and no code; the code is the terminal blocks schedule's (E564).
const ks = pushIn(buildKs01(null).project) as Project;
const bill = billOfMaterials(ks);
const blocks = bill.filter((r) => /^(Push-in|Screw), /.test(r.item));

describe("v0.9 E565: the bill names a terminal block in full, its colour said, without its code", () => {
  test("each block's line its full name, as its In full and the pack say it", () => {
    expect(blocks.map((r) => r.item)).toEqual(
      expect.arrayContaining([
        "Push-in, feed-through, 2.5 mm², beige",
        "Push-in, feed-through, 4 mm², beige",
        "Push-in, fused, 2.5 mm², black",
        "Push-in, earth, 2.5 mm², green and yellow",
        "Push-in, feed-through, 4 connections, 2.5 mm², beige",
        "Screw, disconnect / feed-through with PE foot, 4 mm², beige",
        // X33's two-level fused block, beige since v0.9 E561.
        "Screw, fused / feed-through, 4 mm², beige",
        "Push-in, feed-through, 2.5 mm², grey",
      ]),
    );
  });

  test("its colour always said, beige too; no Terminal block words, no code, anywhere on the bill", () => {
    expect(blocks.length).toBeGreaterThan(10);
    for (const r of blocks) expect(r.item).toMatch(/, (beige|black|grey|blue|green and yellow|[a-z ]+)$/);
    expect(blocks.filter((r) => r.item.endsWith(", beige")).length).toBeGreaterThan(5);
    for (const r of bill) expect(r.item).not.toMatch(/Terminal block|[PS]-\dL-\dC-/);
  });

  test("alike blocks still one line, counted, the strip's name in its tags", () => {
    const feed = bill.filter((r) => r.item === "Push-in, feed-through, 2.5 mm², beige");
    expect(feed.length).toBeGreaterThan(0);
    for (const r of feed) expect(r.quantity).toBeGreaterThan(0);
    expect(feed.some((r) => /X\d+/.test(r.tags))).toBe(true);
  });
});
