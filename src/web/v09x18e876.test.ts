import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const markup = (s: string) => s.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style>[\s\S]*<\/style>/, "");

describe("v0.9 E876: the Devices window has one bar, opens taller, and its page starts at the top", () => {
  const win = markup(src("DevicesWindow.svelte"));
  test("its tabs lead the grid's own bar, with nothing over it: Project and Library, the filters, then Group by", () => {
    const shell = win.slice(win.indexOf('<GridShell store="devices"'), win.indexOf("</GridShell>"));
    const lead = shell.slice(shell.indexOf("{#snippet lead()}"), shell.indexOf("{#snippet tools()}"));
    expect([...lead.matchAll(/role="tab"[^\n]*>(\w+) <span class="n">/g)].map((m) => m[1])).toEqual(["Project", "Library"]);
    const tools = shell.slice(shell.indexOf("{#snippet tools()}"), shell.indexOf("{#snippet grid()}"));
    expect(tools).toContain("+ Device from {partFor.tag || partFor.what}");
    expect(tools).toContain("<GroupBy ");
    expect(win.match(/role="tablist"/g)).toHaveLength(1);
    const bar = markup(src("GridShell.svelte"));
    expect(bar.indexOf("{@render lead?.()}")).toBeGreaterThan(bar.indexOf('<div class="bar"'));
    expect(bar.indexOf("{@render lead?.()}")).toBeLessThan(bar.indexOf("{#each tests as t"));
  });
  test("it opens at most of the screen's height; one dragged keeps its own, as any window does", () => {
    expect(win).toContain("width={1440} vh={94} ");
    expect(src("DevicesWindow.svelte")).not.toContain("min(76vh, 800px)");
  });
  test("a device's page and several's: what it is and its buttons on one line, no kind over it", () => {
    for (const f of ["DeviceProps.svelte", "DevicesMany.svelte"]) {
      const m = markup(src(f));
      const top = m.slice(m.indexOf('<div class="dtop">'), m.indexOf('<div class="quiet">'));
      expect(top).toContain('<div class="dname">');
      expect(top).toContain('{#if actions}<div class="acts">{@render actions()}</div>{/if}');
      expect(m).not.toContain("dkind");
    }
    // Its kind is *Suits*, the first line of its list.
    expect(src("DeviceProps.svelte")).toContain('add({ id: "kind", category: c, label: "Suits"');
  });
});

describe("v0.9 E873: a device's Used by goes to the plant's row", () => {
  const s = src("UsedBy.svelte");
  test("plant by its tag to its row in Design, and by where it's drawn to its sheet; the window folds either way", () => {
    expect(s).toContain("onclick={() => (editor.goToPlant(plant), fold())} title=\"Go to its row in Design, where it's set up\"");
    expect(s).toContain("{#if at}<button type=\"button\" class=\"link at\" onclick={() => goTo(at.id)} title=\"Go to it on its sheet\">{at.place}</button>{/if}");
  });
  test("any other part goes to where it's drawn, as it did", () => {
    expect(s).toContain('title={at ? "Go to it on the drawing" : "Not drawn yet"}');
    expect(s).toContain('kind === "el" || kind === "ebar" || kind === "asm"');
  });
});
