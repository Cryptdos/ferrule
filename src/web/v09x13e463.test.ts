import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E463 (ruled 25 Dec 2026, 16:59, on mock-up 10: "by sheet, good idea"): Check's findings by kind or by sheet in a list
// at its left, with counts, as the Table's are; a pick there filters the findings, which its kind chips did.
const dlg = readFileSync(new URL("./components/ChecksDialog.svelte", import.meta.url), "utf8");

describe("v0.9 E463: Check with the left list the Table has", () => {
  test("a list at its left, By kind or By sheet, each with its count, All first", () => {
    expect(dlg).toContain('<button class="pt-chip" class:on={by === "kind"} role="radio" aria-checked={by === "kind"} onclick={() => ((by = "kind"), (only = ""))}>By kind</button>');
    expect(dlg).toContain('>By sheet</button>');
    expect(dlg).toContain('<button class="srow" class:picked={!only} onclick={() => (only = "")}><span class="name">All</span><span class="n">{leveled.length}</span></button>');
    expect(dlg).toContain("grid-template-columns: 220px minmax(0, 1fr);");
  });
  test("by sheet: each sheet with something found, in sheet order, its number and title; what's about no one sheet last", () => {
    expect(dlg).toContain("const nums = [...new Set(leveled.map(sheetOf))].sort((a, b) => (a || Infinity) - (b || Infinity));");
    expect(dlg).toContain('name: n ? `${n}${pg?.title ? ` ${pg.title}` : ""}` : "No one sheet"');
  });
  test("a pick there shows its findings alone; All, every kind or sheet under its heading, folded as it opens", () => {
    expect(dlg).toContain("const findings = $derived(only ? leveled.filter((f) => keyOf(f) === only) : leveled);");
    // Under their levels since v0.9 E518: one picked, its findings alone, no names under the levels; All, each named.
    expect(dlg).toContain('const subs = only\n        ? [{ key: "", name: "", list: listed }]\n        : side.map(');
    expect(dlg).toContain("{#each sub.list as f, i (i)}{@render row(f)}{/each}");
    expect(dlg).not.toContain("kchip");
    expect(dlg).not.toContain("pickedKind");
  });
});
