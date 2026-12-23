/** v0.9 E327: a system's page and the controller's page as every other page. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E327: the system's and the controller's heads as every page's", () => {
  test("a system's page: tile, name, its summary, and ··· with Delete; its name in place; no Move up or down", () => {
    const page = src("PlantPage.svelte");
    expect(page).toContain('<span class="pt-tile"><Icon name="system" size={18} /></span>');
    expect(page).toContain('<span class="pt-sub">System · {its.length} plant</span>');
    // Its Delete asks what becomes of its plant since v0.9 E310.
    expect(page).toContain('<button role="menuitem" class="danger" title="With plant in it, it asks what becomes of its plant"');
    const props = src("DesignProps.svelte");
    expect(props).toContain("renameSystem(p, name, to)");
    for (const t of [">Move up</button>", ">Move down</button>", ">Delete system</button>"]) expect(props).not.toContain(t);
  });
  test("the controller's page: tile, tag, its summary, and ··· with Delete; its settings in place; no Prefix", () => {
    const view = src("ControllerView.svelte");
    // Its settings on its head's line since v0.9 E394: the panel's controller is its description's placeholder.
    expect(view).toContain('<span class="pt-sub hline"><ControllerProps {editor} part="head" id={c.id} /></span>');
    expect(src("ControllerProps.svelte")).toContain('placeholder="the panel\'s controller"');
    expect(view).toContain('<button role="menuitem" class="danger" onclick={() => ((modMenu = ""), deleteCtrl(c.id))}>Delete</button>');
    const props = src("ControllerProps.svelte");
    expect(props).not.toContain(">Delete controller</button");
    expect(props).not.toContain("Prefix");
    expect(props).toContain("updateController(p, ctrl.id, { description:");
  });
  test("a system has an icon of its own", () => {
    expect(readFileSync(new URL("./icons.ts", import.meta.url), "utf8")).toContain("  system: '<rect");
  });
});
