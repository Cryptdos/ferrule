import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E434 (ruled 16:51, on mock-up 02): a plant view's *Groups* in the grid's style, each group's *Side* the grid's
// own drop-down rather than a plain one in a table of its own.
const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");

describe("v0.9 E434: a plant view's Groups in the grid's style", () => {
  test("each group a row of the grid, indented under Groups, its side a drop-down of the grid's, the view's side first", () => {
    expect(props).toContain('add({ id: `group:${g}`, category: c, label: g, value: sd.groups[g] ?? sd.view, editor: { kind: "select", options: [sd.view,');
    expect(props).toContain("indent: true, why: `The side ${g} faces: any side, in any mix`");
  });
  test("set as the table set it, one group at a time; the table and its plain drop-downs are gone", () => {
    expect(props).toContain('if (id.startsWith("group:")) {');
    expect(props).toContain("setGroupSide(p, editor.pageId, el.id, g, value as ViewSide)");
    expect(props).not.toContain('<table class="groups">');
    expect(props).not.toContain("table.groups");
  });
});
