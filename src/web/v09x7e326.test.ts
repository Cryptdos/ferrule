/** v0.9 E326: Check's mark the same on every list's rows. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { markOf } from "./checkdots";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E326: one mark, on Parts' and Network's rows too", () => {
  test("a part with no device is 1, amber; a finding in its colour; ! where Check is all that's left", () => {
    expect(markOf(1, ["No device yet"])).toEqual({ text: "1", level: "warning", said: "No device yet" });
    expect(markOf(1, ["No device yet"], { level: "error", said: "Its coil isn't driven" })?.level).toBe("error");
    expect(markOf(0, [], { level: "warning", said: "x" })?.text).toBe("!");
    expect(markOf(0, [])).toBeUndefined();
  });
  test("Parts: its rows' mark by markOf; no plain dot; no '● none yet'", () => {
    const s = src("DevicesView.svelte");
    expect(s.includes("return markOf(rowLeft(r) ? 1 : 0,")).toBe(true);
    expect(s.includes('title="Check flags it"')).toBe(false);
    expect(s.includes(": \"● none yet\"")).toBe(false);
    expect(/\.ghead \.gright \{\s*float: right;\s*color: var\(--warn\);/.test(src("DataGrid.svelte"))).toBe(true);
  });
  test("Network: Check's marks on the concept's cards (its list's rows went with v0.9 E648), and on its grid's cells", () => {
    const s = src("NetworkView.svelte");
    // Nothing left to set since v0.9 E637: Check's mark alone (its port, and its settings till E678, before it).
    expect(s).toContain("const flags = $derived(plantFlags(editor.project, editor.findings));");
    expect(s).toContain("flagged={cardFlag}");
    expect(s).not.toContain("function netLeft(");
    expect(src("NetTopo.svelte")).toContain('{#if flagged?.(n.item.id)}<span class="flag {flagged(n.item.id)}" title="Check has something on it"></span>{/if}');
    // On its row's cells in the network's grid (v0.9 E792), as Equipment's are.
    expect(src("NetSheet.svelte")).toContain("netDots(project, r, against.get(r.id), found.get(r.id))");
  });
});
