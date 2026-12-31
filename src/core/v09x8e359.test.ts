/** v0.9.x8 PR 2: the IO bar's badges in their IO colours, its spare numbers the warning (E359). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E359", () => {
  test("every kind's badge in its IO colour, along Needs, Have and Spare; the number coloured, never the badge", () => {
    const s = readFileSync("src/web/components/NeedsLine.svelte", "utf8");
    expect(s).toContain('{#each TYPES as t (t)}<span class="kv"><TypeBadge type={t} /> {n.needs[t]}</span>{/each}');
    // Amber below the spare wanted (v0.9 E710: nearing it too before), red where there aren't enough.
    expect(s).toContain('<span class="num" class:low={low(t)} title={hint(t)}>{n.spare[t]}</span>');
    expect(s).toMatch(/\.num\.low \{\s*color: var\(--warn\);/);
    expect(s).toMatch(/\.num\.short \{\s*color: var\(--error\);/);
    expect(s).not.toContain("class=\"pill");
  });
});
