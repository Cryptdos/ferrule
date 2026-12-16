import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E67: back to the controller's overview from a module", () => {
  const c = read("components/ControllerView.svelte");
  test("an Overview row heads the controller's modules and picks nothing, so the overview shows without its settings", () => {
    expect(c).toContain('<div class="mrow ov" role="button" tabindex="-1" class:picked={overview} onclick={() => (editor.designPick = { plant: [] })}');
    expect(c).toContain("<strong>Overview</strong>");
    expect(c).toContain("const overview = $derived(!editor.designPick.plant.length && editor.designPick.controller === undefined);");
    // Under the controller's own row, before its modules.
    const crow = c.indexOf('<button class="crow"');
    const ov = c.indexOf('<div class="mrow ov"');
    const mrow = c.indexOf('<div class="mrow" data-module');
    expect(crow).toBeGreaterThan(0);
    expect(ov).toBeGreaterThan(crow);
    expect(mrow).toBeGreaterThan(ov);
  });
  test("the open module's row or rail tile, clicked again, goes back to the overview", () => {
    expect(c).toContain("editor.designPick = modulePicked(id) ? { plant: [] } : { plant: [id] };");
    expect(c).toContain("onclick={() => openModule(m.id)}");
    expect(c).toContain("onclick={() => (m ? openModule(m.id) : (editor.designPick = { plant: [], controller: c.id, slot: i }))}");
  });
  test("the controller's own row still opens its settings over the overview", () => {
    expect(c).toContain("onclick={() => ((editor.designPick = { plant: [], controller: c.id }), (ctrlSetUp = true))}");
  });
  test("Overview is a name R40 gives", () => {
    expect(readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8")).toContain("Controller's ***Overview*** (v0.9 E67)");
  });
});
