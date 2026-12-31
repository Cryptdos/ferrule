/** v0.9.x14 PR 6: Terminal blocks a page of its own in the Panel window (v0.9 E540, as drafted). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("./components/PanelWindow.svelte", import.meta.url), "utf8");
const page = (key: string) => {
  const at = w.indexOf(`{:else if picked === "${key}"}`);
  const next = w.indexOf("{:else", at + 10);
  return w.slice(at, next);
};

describe("v0.9 E540: Terminal blocks a page of its own", () => {
  test("in the window's list after Rules of thumb, its line the entry's", () => {
    const rules = w.indexOf('{ v: "rules", name: "Rules of thumb"');
    const terms = w.indexOf('{ v: "terms", name: "Terminal blocks", sub: "The figures strips are laid out to, and the common stacks" },');
    expect(rules).toBeGreaterThan(0);
    expect(terms).toBeGreaterThan(rules);
    expect(w.indexOf('{ v: "data"')).toBeGreaterThan(terms);
  });
  test("its card moved there whole; Rules of thumb keeps its rules and the generic sizes", () => {
    expect(page("terms")).toContain("<strong>Terminal blocks</strong>");
    expect(page("terms")).toContain("TERM_STACKS.filter");
    // Its figures between blocks a property list since v0.9 E855.
    expect(page("terms")).toContain("rows={termFigureRows(editor.project)}");
    expect(page("rules")).not.toContain("<strong>Terminal blocks</strong>");
    expect(page("rules")).toContain("<strong>Generic sizes</strong>");
  });
});
