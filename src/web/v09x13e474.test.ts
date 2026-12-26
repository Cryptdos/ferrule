import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E474 (ruled 25 Dec 2026, 16:58, on mock-up 09): *Go to it on the drawing* an ↗ icon button in the head of Parts'
// right section, greyed with *Not drawn* where the part isn't drawn. Found on 0.9.145: a *···* held it alone (E57).
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const page = web("PartPage.svelte");

describe("v0.9 E474: Go to it on the drawing an arrow button", () => {
  test("an ↗ icon button straight to it on its sheet; no ··· and no menu", () => {
    expect(page).toContain('<button class="icon" aria-label="Go to it on the drawing" title={at ? "Go to it on the drawing" : "Not drawn"} disabled={!at} onclick={() => at && editor.goTo(at)}><Icon name="goTo" /></button>');
    expect(page).not.toContain('<Icon name="more" />');
    expect(page).not.toContain('role="menu"');
  });
  test("its icon an arrow up and to the right, in the one set", () => {
    const icons = readFileSync(new URL("./icons.ts", import.meta.url), "utf8");
    expect(icons).toContain(`goTo: '<path d="M7 17L17 7M9 7h8v8"/>',`);
  });
  test("the other ···s that hold one thing hold Delete, kept there (P5): the controller's, a system's and a supply's", () => {
    expect(web("ControllerView.svelte")).toContain('title="More: Delete" aria-haspopup="menu"><Icon name="more" />');
    expect(web("PlantPage.svelte")).toContain('<button class="icon" aria-label="More" title="Delete" onclick={() => (sysMenu = !sysMenu)}><Icon name="more" /></button>');
    expect(web("SuppliesDialog.svelte")).toContain('<button class="icon" aria-label="More" title="Delete supply" onclick={() => (menu = !menu)}><Icon name="more" /></button>');
  });
});
