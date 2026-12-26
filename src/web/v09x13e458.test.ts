import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E458 (ruled 25 Dec 2026, 17:01, on mock-up 13): *Place parts…* to N1's standard. Its list as the N1 windows':
// a search, then its filters as chips with counts in place of its drop-downs, its kinds headings with counts that fold,
// its columns named over its rows, and a part a line in the columns; placing as before. Found on 0.9.145: three
// drop-downs and a row of tag and label over chips.
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const place = web("PlacePartsDialog.svelte");
const list = web("GroupedList.svelte");

describe("v0.9 E458: Place parts to N1's standard", () => {
  test("a search, then All, Left to place, Placed and No device as chips with counts, Left to place to start; the order kept", () => {
    expect(place).toContain('let filter: "" | "left" | "placed" | "nodevice" = $state("left");');
    expect(place).toContain('{#each [["", `All ${counts.all}`], ["left", `Left to place ${counts.left}`], ["placed", `Placed ${counts.placed}`], ["nodevice", `No device ${counts.nodevice}`]] as [k, label] (k)}');
    expect(place).toContain("const noDevice = (c: GaCandidate) => !c.modules && c.part !== \"handle\" && !gaItemDevice(editor.project, asItem(c));");
    expect(place).not.toContain('aria-label="Kind"');
    expect(place).not.toContain('aria-label="Show">\n        <option');
    expect(place).toContain('<select bind:value={order} aria-label="Order">');
  });
  test("its columns named over the rows, kept while every kind is folded: tag and label, colour, cut-out or size, device", () => {
    expect(place).toContain('columns={["Tag · label", "Colour", view === "door-front" || view?.startsWith("side") ? "Cut-out" : "Size", "Device"]}');
    expect(list).toContain('{#if groups.length}\n    <!-- Its columns named (v0.9 E458)');
    expect(list).toContain("const template = $derived(`minmax(0, 1fr) ${widths.join(\" \")} auto`);");
    expect(/\.colhead,\n  \.item \{\n    display: grid;\n    grid-template-columns: var\(--cols\);/.test(list)).toBe(true);
  });
  test("a part a line: its tag bold, its label beside it, then a cell a column, no device in amber", () => {
    expect(list).toContain('<span class="what"><span class="name">{r.title}</span>{#if r.sub}<span class="m">{r.sub}</span>{/if}</span>');
    expect(list).toContain('{#each r.cells as c (c.key)}<span class="cell" class:unset={c.unset}');
    expect(place).toContain('{ key: "code", text: c.code ?? "–" },');
    expect(place).toContain('{ key: "size", text: cut ? `${cut} cut-out` : `${c.w} × ${c.h}` },');
  });
  test("its kinds headings with counts, folded as it opens (E469); placing as before", () => {
    expect(list).toContain('<button class="gname" onclick={() => fold(g.key)}>{g.label} <span class="gn">{g.rows.length}</span></button>');
    expect(list).toContain("const isFolded = (k: string) => !opened.includes(k);");
    expect(place).toContain("if (leftKeys.has(id)) return pick(c);");
    expect(place).toContain('{ text: "picked up", tone: "picked" }');
  });
});
