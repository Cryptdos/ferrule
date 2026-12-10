/** v0.8.x11 step 7a: Equipment edited in place; a plant's terminals on its page; its heading's three buttons (E292, E277, E278, E279). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const view = web("components/DesignView.svelte");
const page = web("components/PlantPage.svelte");
const props = web("components/DesignProps.svelte");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));

describe("E292: Equipment has no Properties column", () => {
  test("two columns, the list and the page; nothing at the side", () => {
    expect(view).toContain("grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);");
    expect(view).not.toContain("<DesignProps");
    expect(view).not.toContain("<DeviceProps");
  });
  test("a plant's settings are a block under its name; a point's a strip at the page's foot; a system's on its page", () => {
    const m = markup(page);
    expect(m).toContain('<div class="block"><DesignProps {editor} part="plant" /></div>');
    expect(m).toContain('<div class="sbody"><DesignProps {editor} part="point" /></div>');
    expect(m).toContain('<div class="block"><DesignProps {editor} part="system" /></div>');
    // The strip after the scrolled page, so the table above it doesn't move.
    expect(m.indexOf('<div class="strip"')).toBeGreaterThan(m.indexOf('<div class="scroll">'));
    expect(m).toContain('title="Close (Esc)" onclick={closePoint}>✕</button>');
  });
  test("Esc closes the strip first, its plant still picked", () => {
    const ev = web("components/EditorView.svelte");
    expect(ev).toContain("if (editor.designPick.point && editor.designPick.plant.length) editor.designPick = { plant: editor.designPick.plant };");
  });
  test("the plant block starts with its device, and has no Properties chrome or buttons of its own", () => {
    const m = markup(props);
    expect(m.indexOf("<label>Device")).toBeLessThan(m.indexOf("<label>Tag"));
    expect(m).not.toContain('<span class="title">Properties</span>');
    for (const t of ["Delete plant</button>", ">Duplicate ×n…</button>", ">Save as template…</button>", "editor.openTerminals(plant.id)"]) expect(m).not.toContain(t);
  });
});

describe("E278: Duplicate, Save as template and Delete, once, on the heading", () => {
  test("in that order, for one plant and for several", () => {
    const m = markup(page);
    const heads = m.split('<div class="phead">').slice(1, 3);
    for (const h of heads) {
      const a = h.indexOf(">Duplicate ×n…</button>");
      const b = h.indexOf(">Save as template…</button>");
      const c = h.indexOf(">Delete</button>");
      expect(a).toBeGreaterThan(0);
      expect(b).toBeGreaterThan(a);
      expect(c).toBeGreaterThan(b);
    }
    expect(m.split(">Duplicate ×n…</button>").length - 1).toBe(2);
  });
});

describe("E277: a plant's terminals on its page, under its points", () => {
  test("its table, the Terminals window's own, under Points; *Terminals…* gone for a plant", () => {
    const m = markup(page);
    expect(m.indexOf("<TerminalsBody {editor} id={plant.id} />")).toBeGreaterThan(m.indexOf("<DesignTable {editor} only={[plant.id]} />"));
    expect(m).not.toContain("Terminals…");
    const pt = web("components/PointTerminals.svelte");
    expect(pt).toContain("{#if item.module}");
    expect(web("components/TerminalsDialog.svelte")).toContain("<TerminalsBody {editor} id={item.id} />");
  });
  test("not with several picked or a system", () => {
    const m = markup(page);
    const several = m.slice(m.indexOf("{:else if many.length > 1}"), m.indexOf("{:else if pick.system}"));
    expect(several).not.toContain("TerminalsBody");
  });
});

describe("E279: with no device, the Devices window; no *Set on its device*", () => {
  test("the block's quiet line and a supply point's note", () => {
    const m = markup(props);
    expect(m).toContain('{#if plantDev}<button class="link" onclick={() => editor.goToDevice(plantDev.id)}');
    expect(m).toContain('{:else}<button class="link" onclick={() => editor.openDevices([])}');
    expect(m).not.toContain("editor.showDevice(");
    expect(m).toContain("{#if pdev} Set on its device.");
  });
  test("a part's page with no device", () => {
    expect(web("components/PartPage.svelte")).toContain("onclick={() => editor.openDevices([])}");
  });
});
