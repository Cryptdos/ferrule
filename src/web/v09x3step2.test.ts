import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { BENCH_KEYS, SIMULATE_KEY, sheetForBench } from "./benches";
import { KEYS } from "./keys";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
// Sheets 1 and 2 schematic, 3 and 4 layout sheets, 5 schematic, then the panel's surfaces (v0.9 E119).
const pages = [{ id: "s1" }, { id: "s2" }, { id: "g3", ga: {} }, { id: "p4", ga: {} }, { id: "s5" }, { id: "g6", ga: {}, surface: true }, { id: "g7", ga: {}, surface: true }];

describe("v0.9 E77: Alt and a number go to a workbench; none greyed, each going to its last sheet", () => {
  test("the keys follow the bar: Design, Draft, Annotate, Panel; 5 turns Simulate on and off (v0.9 E204); the sixth is Verify's, to come", () => {
    expect(BENCH_KEYS).toEqual(["design", "draft", "annotate", "ga"]);
    expect(SIMULATE_KEY).toBe(5);
    expect((KEYS as readonly { id: string; key: string }[]).find((k) => k.id === "bench-key")?.key).toBe("Alt+1 to 6");
  });
  test("a workbench that works on the open sheet stays on it", () => {
    expect(sheetForBench("draft", pages, "s2", {})).toBeNull();
    expect(sheetForBench("ga", pages, "g6", {})).toBeNull();
    expect(sheetForBench("annotate", pages, "g3", {})).toBeNull();
    expect(sheetForBench("design", pages, "g3", {})).toBeNull();
  });
  test("one that doesn't goes to the last sheet worked on in it this session", () => {
    expect(sheetForBench("draft", pages, "g6", { draft: "s1" })).toBe("s1");
    expect(sheetForBench("ga", pages, "s1", { ga: "g7" })).toBe("g7");
  });
  test("else to the nearest of its kind by number, the lower where two are as near", () => {
    expect(sheetForBench("draft", pages, "g6", {})).toBe("s5");
    expect(sheetForBench("draft", pages, "g3", {})).toBe("s2");
    expect(sheetForBench("draft", pages, "p4", {})).toBe("s5");
    expect(sheetForBench("ga", pages, "g3", {})).toBe("g6");
    expect(sheetForBench("annotate", pages, "g6", {})).toBe("s5");
    // A last sheet since deleted is passed over.
    expect(sheetForBench("ga", pages, "s5", { ga: "gone" })).toBe("g6");
  });
  test("with none of its kind it says so and stays", () => {
    expect(sheetForBench("ga", [{ id: "s1" }, { id: "s2" }], "s1", {})).toBe(false);
  });
  test("no workbench button is greyed but Annotate while Simulate's on (v0.9 E204); each says its key; Alt and a digit is read by its key's code", () => {
    const ev = src("./components/EditorView.svelte");
    const bar = ev.slice(ev.indexOf('<div class="workbench"'), ev.indexOf("</div>", ev.indexOf('<div class="workbench"')));
    expect(bar.match(/disabled=\{[^}]*\}/g)).toEqual(["disabled={editor.simulating}"]);
    for (let i = 1; i <= 4; i++) expect(bar).toContain(`(Alt+${i})`);
    expect(ev).toContain("if (n === SIMULATE_KEY) toggleSimulate();");
    expect(ev).toContain("/^Digit[1-6]$/.test(e.code)");
  });
});
