import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E592 (ruled 19:47, B): the Devices window's head without wasted space. Found on 0.9.160: a row for its fold
// button alone, and its chips on two lines at the window's width. Now the fold button on the search row after *Every
// kind*, and the six chips' names shortened so they fit one line, each with its count (R40).
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const list = src("DesignList.svelte");
const win = src("DevicesWindow.svelte");

describe("v0.9 E592: the Devices window's head", () => {
  test("the fold button on the search row, after what follows the search; the head's row gone where it held nothing else", () => {
    expect(list).toContain("{#if !foldOnSearch || head || tools || (sorts?.length && prefs && onsort)}");
    expect(list).toContain("{#if find}{@render find()}{/if}\n    {#if foldOnSearch}{@render foldAll()}{/if}");
    expect(list).toContain("{#if !foldOnSearch}{@render foldAll()}{/if}");
    expect(win).toContain("          foldOnSearch\n");
  });
  test("its chips All, Used, Not used, Warning, Not set and Differs, each with its count, on one line", () => {
    for (const w of ['{ v: "used", label: "Used"', '{ v: "unused", label: "Not used"', '{ v: "warn", label: "Warning"', '{ v: "unset", label: "Not set"', '{ v: "differs", label: "Differs"']) expect(win).toContain(w);
    expect(win).not.toContain("br: true },\n          ...(libReady");
    expect(win).toContain('const chips = $derived([{ key: "", label: `All ${ofKind.length}`, br: true }, ...FILTERS.map((f) => ({ key: f.v, label: `${f.label} ${ofKind.filter((l) => passesWith(l, f.v)).length}`');
  });
  test("each saying what it shows on hover, the short names being short", () => {
    expect(win).toContain('{ v: "warn", label: "Warning", title: "With Check\'s mark: something its kind reads is left unset" }');
    expect(win).toContain('...("title" in f && f.title ? { title: f.title } : {})');
  });
  test("Parts and Equipment keep their heads", () => {
    expect(src("DevicesView.svelte")).not.toContain("foldOnSearch");
    expect(src("PlantList.svelte")).not.toContain("foldOnSearch");
  });
});
