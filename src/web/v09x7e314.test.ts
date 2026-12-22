/** v0.9 E314: Duplicate by ranges, every copy shown (the window). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const s = readFileSync(new URL("./components/DuplicateDialog.svelte", import.meta.url), "utf8");

describe("E314: the Duplicate window, by ranges", () => {
  test("the tag's parts as chips, a click changing or counting one; ranges with their count and ✕; + Range", () => {
    expect(s).toContain('<div class="k">Its tag</div>');
    expect(s).toContain("click a part to change or count it");
    expect(s).toContain('<button class="chip counts"');
    expect(s).toContain('<button class="chip changed"');
    expect(s).toContain('title="Remove this range"');
    expect(s).toContain(">+ Range</button>");
    expect(s).toContain("Change <b>{base[i]}</b> to");
    expect(s).toContain("Count <b>{base[r.count.at]}</b> from");
  });
  test("every copy shown, in two or three columns when long, each row's icons with their hints", () => {
    expect(s).not.toContain("slice(0, 12)");
    expect(s).toContain("columns: 3 260px;");
    expect(s).toContain('title="Edit this copy\'s tag"');
    expect(s).toContain("`Split it into ${l.split[0]} and ${l.split[1]}`");
    expect(s).toContain("`Add the next letter below it: ${nextFree(c, at)}`");
    expect(s).toContain('title="Drop it: not on site"');
    expect(s).toContain('"already in the project · skipped"');
    expect(s).toContain("dropped: not on site · click to put back");
  });
  test("its foot: what it makes, skipped and dropped; Create, blue, as one apply; Put copies in", () => {
    expect(s).toContain("skipped, already in the project");
    expect(s).toContain("Create {made * rows.length} plant</button>");
    expect(s).toContain("duplicateAsTagged(p, rows.map((x) => x.id), toMake.map");
    expect(s).toContain('<div class="k">Put copies in</div>');
    expect(s).toContain("Leave their tags blank, for Renumber");
  });
});
