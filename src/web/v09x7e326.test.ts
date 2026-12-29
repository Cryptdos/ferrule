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
  test("Parts: its rows' mark by markOf; no plain dot; no '● none yet'; a group's count amber, red only for an error", () => {
    const s = src("DevicesView.svelte");
    expect(s.includes("return markOf(rowLeft(r) ? 1 : 0,")).toBe(true);
    expect(s.includes('title="Check flags it"')).toBe(false);
    expect(s.includes(": \"● none yet\"")).toBe(false);
    // Its group's heading in the grid since v0.9 E473: its kind and count, what's left at its right, red only for an error.
    expect(s.includes('const right = gleft ? { right: { text: `${gleft} left`, level: g.rows.some((r) => flagOf(r) === "error") ? ("error" as const) : ("warning" as const) } } : {};')).toBe(true);
    expect(/\.ghead \.gright \{\s*float: right;\s*color: var\(--warn\);/.test(src("DataGrid.svelte"))).toBe(true);
  });
  test("Network: Check's marks on the concept's cards (its list's rows went with v0.9 E648); equipment's device marked till it's given", () => {
    const s = src("NetworkView.svelte");
    // Nothing left to set since v0.9 E637: Check's mark alone (its port, and its settings till E678, before it).
    expect(s).toContain("const flags = $derived(plantFlags(editor.project, editor.findings));");
    expect(s).toContain("flagged={cardFlag}");
    expect(s).not.toContain("function netLeft(");
    expect(src("NetTopo.svelte")).toContain('{#if flagged?.(n.item.id)}<span class="flag {flagged(n.item.id)}" title="Check has something on it"></span>{/if}');
    // In its Properties (v0.9 E652): a mark on its *Device* row till it's given.
    expect(src("NetProps.svelte")).toContain("after: devLink(it.device), ...(it.device ? {} : { warn: true }) },");
  });
});
