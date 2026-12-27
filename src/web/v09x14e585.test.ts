import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E585 (found 27 Dec 2026, 11:20, on 0.9.160, retaking the README's picture of Design; ruled 11:20): a plant's page
// showed no points unless the list's *No system* was open. Since v0.9 E469 a table folds a group unless it's been opened,
// and a plant's own points (its page, several picked, a system's) are one group keyed "", the key the list's No system
// has, with no heading to open it. A plant's own points never fold; only the list's groups do.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E585: a plant's own points never fold", () => {
  test("a table of a plant's own points folds nothing; the list's groups still fold as E469 has them", () => {
    const t = src("DesignTable.svelte");
    expect(t).toContain("const folded = (name: string) => !only && !editor.designOpened.includes(name);");
    // No heading over them to fold them by: one group, unnamed.
    expect(t).toContain("const onlyUnnamed = $derived(!!only || (groups.length === 1 && !groups[0]!.name));");
    expect(t).toContain("{#if !onlyUnnamed}");
  });
  test("each place a plant's own points are shown: its page, several picked, a system's", () => {
    const page = src("PlantPage.svelte");
    for (const w of ["<DesignTable {editor} only={[plant.id]} bare />", "<DesignTable {editor} only={many.map((p) => p.id)} />", "<DesignTable {editor} only={its.map((p) => p.id)} />"]) expect(page).toContain(w);
  });
});
