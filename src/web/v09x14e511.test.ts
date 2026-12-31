import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { cellValue, tableCell, tableThings } from "../core/tablegrid";

// v0.9 E511: a device pasted into the Device column (as drafted). Found on 0.9.153: copying a device's name onto another
// part's Device cell said *Nothing pasted: no cell picked takes it*, the column skipped, though Fill down gave a device.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const ks = buildKs01(null).project;

describe("v0.9 E511: a device's name pasted into a Device cell", () => {
  test("the Table takes it in its Device column: by name, where it fits the part, as its drop-down offers it", () => {
    const tv = src("TableView.svelte");
    const paste = tv.slice(tv.indexOf("function paste("), tv.indexOf("/** A row's ↗ (ruled 16:47)"));
    expect(paste).not.toContain('c.key !== "device"');
    expect(paste).toContain('if (col === "device") return void devs.push({ id, name: word.trim() });');
    expect(paste).toContain("const o = none ? null : offers(d.id).find((x) => x.d.name.toLowerCase() === d.name.toLowerCase());");
    expect(paste).toContain("setDevices(p, keys, id ?? null);");
    // What doesn't fit is left, the toast saying how many and why.
    expect(paste).toContain("not taken: no device called");
    // One value into every cell picked: the picked columns it can set (found by the typecheck: E504 had taken them away).
    expect(paste).toContain("for (const c of settable) for (const id of ids) take(id, c.key, lines[0]![0]!);");
    expect(tv).toContain("const settable = $derived(cols.filter((c) => pick.cols.includes(c.key) && ids.some((id) => !!cellAt(id, c.key)?.edit)));");
  });
  test("every drop-down cell takes a pasted choice by its words", () => {
    const coil = tableThings(ks).find((t) => t.kind === "el" && t.el.symbol === "coil")!;
    const type = tableCell(ks, coil, "p:type");
    expect(cellValue(type, "Contactor (C)")).toBe("contactor");
    expect(cellValue(type, "contactor")).toBe("contactor");
    expect(cellValue(type, "Nonsense")).toBeNull();
  });
  test("Parts takes a pasted device in its Device cells the same way", () => {
    const parts = src("DevicesView.svelte");
    expect(parts).toContain("function onpaste(text: string, at: { row?: GRow; col: string }) {");
    expect(parts).toMatch(/<DataGrid bind:this=\{gridOf\}[^\n]*\{onpaste\}/);
  });
});
