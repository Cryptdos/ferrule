/** v0.9.x14 PR 6: the plug points said plainly (v0.9 E543, as drafted). Found on 0.9.153: *upper 2 before · 1 after · …*. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { TERM_STACKS, plugLevelWords, plugWords } from "./termrules";

const w = readFileSync(new URL("../web/components/PanelWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E543: the plug points said plainly", () => {
  test("a level's in words: a plain level's count, a switch's before and after it, none", () => {
    expect(plugLevelWords({ middle: 2 })).toBe("2");
    expect(plugLevelWords({ before: 2, after: 1 })).toBe("2 before its switch, 1 after");
    expect(plugLevelWords({ before: 1 })).toBe("1 before its switch");
    expect(plugLevelWords({ after: 1 })).toBe("1 after its switch");
    expect(plugLevelWords({})).toBe("none");
    expect(plugLevelWords(undefined)).toBe("none");
  });
  test("a single level's on one line; several under Jumper and test plug slots, a level a line, upper first", () => {
    expect(plugWords([{ middle: 3 }])).toEqual({ head: "Jumper and test plug slots: 3", lines: [] });
    expect(plugWords([{ before: 3, after: 1 }])).toEqual({ head: "Jumper and test plug slots: 3 before its switch, 1 after", lines: [] });
    expect(plugWords([{ before: 2, after: 1 }, { middle: 2 }, {}])).toEqual({ head: "Jumper and test plug slots", lines: ["Upper: 2 before its switch, 1 after", "Middle: 2", "Lower: none"] });
    expect(plugWords([{ middle: 3 }, { middle: 2 }])).toEqual({ head: "Jumper and test plug slots", lines: ["Upper: 3", "Lower: 2"] });
    // The disconnect / feed-through / earth stack, push-in, as the entry has it.
    const st = TERM_STACKS.find((s) => s.levels.join("/") === "disconnect/feed/earth")!;
    expect(plugWords(st.plugs.push!).lines).toEqual(["Upper: 2 before its switch, 1 after", "Middle: 2", "Lower: none"]);
  });
  test("each stack's tile shows its head, then its lines", () => {
    expect(w).not.toContain("plugText(");
    expect(w).toContain("const plugsOf = (st: TermStack, c: TermConnection) => plugWords(st.plugs[c] ?? []);");
    expect(w).toContain('<span class="plugs">{plugs.head}</span>');
    expect(w).toContain('{#each plugs.lines as line (line)}<span class="plugs lv">{line}</span>{/each}');
  });
});
