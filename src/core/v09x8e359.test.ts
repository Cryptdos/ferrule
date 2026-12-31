/** v0.9.x8 PR 2: the IO bar's badges in their IO colours, its spare numbers the warning (E359). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { spareLevel } from "./design";

describe("v0.9 E359", () => {
  test("a spare number: plain at or above the spare wanted, amber below it (v0.9 E710: amber nearing it, red past it, before)", () => {
    expect(spareLevel({ spare: 20, have: 32, below: false }, 20)).toBe("");
    expect(spareLevel({ spare: 7, have: 32, below: false }, 20)).toBe("");
    expect(spareLevel({ spare: 5, have: 32, below: true }, 20)).toBe("near");
    // Nothing wanted: no warning, whatever's spare.
    expect(spareLevel({ spare: 0, have: 32, below: false }, undefined)).toBe("");
  });
  test("every kind's badge in its IO colour, along Needs, Have and Spare; the number coloured, never the badge", () => {
    const s = readFileSync("src/web/components/NeedsLine.svelte", "utf8");
    expect(s).toContain('{#each TYPES as t (t)}<span class="kv"><TypeBadge type={t} /> {n.needs[t]}</span>{/each}');
    expect(s).toContain('<span class="num {level(t)}" title={hint(t)}>{n.spare[t]}</span>');
    expect(s).toMatch(/\.num\.near \{\s*color: var\(--warn\);/);
    expect(s).toMatch(/\.num\.past \{\s*color: var\(--error\);/);
    expect(s).not.toContain("class=\"pill");
  });
});
