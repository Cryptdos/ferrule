import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E67: back to the controller's overview from a module", () => {
  const c = read("components/ControllerView.svelte");
  // v0.9 E312: the Overview row became the one way to the controller's page, its settings with every module's channels.
  test("Controller: set-up and channels heads the controller's modules and opens its page (v0.9 E312; Overview before)", () => {
    expect(c).toContain('<div class="mrow ov" role="button" tabindex="-1" class:picked={ctrlPage} onclick={() => (editor.designPick = { plant: [], controller: c.id })}');
    expect(c).toContain("<strong>Controller: set-up and channels</strong>");
    expect(c).toContain("const ctrlPage = $derived(!editor.designPick.plant.length && editor.designPick.slot === undefined);");
    // Under the controller's header, before its modules.
    const crow = c.indexOf('<div class="crow ghead"');
    const ov = c.indexOf('<div class="mrow ov"');
    const mrow = c.indexOf('<div class="mrow" data-module');
    expect(crow).toBeGreaterThan(0);
    expect(ov).toBeGreaterThan(crow);
    expect(mrow).toBeGreaterThan(ov);
  });
  test("the open module's row or rail tile, clicked again, goes back to the controller's page", () => {
    expect(c).toContain("editor.designPick = modulePicked(id) ? { plant: [] } : { plant: [id] };");
    expect(c).toContain("onclick={() => openModule(m.id)}");
    expect(c).toContain("onclick={() => (m ? openModule(m.id) : (editor.designPick = { plant: [], controller: c.id, slot: i }))}");
  });
  test("the controller's header folds it, and is no button to its page (v0.9 E312)", () => {
    expect(c).toContain("onclick={onHead(() => foldCtrl(c.id))}");
    expect(c).not.toContain("ctrlSetUp");
  });
  test("its name is one R40 gives", () => {
    expect(readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8")).toContain("***Controller: set-up and channels*** in its place (v0.9 E312)");
  });
});
