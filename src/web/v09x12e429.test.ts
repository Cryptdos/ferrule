/** v0.9 E429: the panel's views in one menu, *Arrange as net* under *Net* (ruled 25 Dec 2026, 09:21). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PANEL_VIEWS } from "../core/panelview";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("v0.9 E429: Net, Door, Backplate and Field under one drop-down, Arrange as net a subheading of Net", () => {
  const ev = src("EditorView.svelte");
  test("one menu button naming the view showing, in place of four buttons side by side", () => {
    expect(ev).not.toContain('aria-label="View of the panel"');
    // An icon with its ▾ since v0.9 E456, its hover naming the view showing.
    expect(ev).toContain('<MenuButton icon="views" bare label="The panel\'s view: {viewName}" title="{viewName}: the panel\'s view showing.');
    expect(ev).toContain('const viewName = $derived(PANEL_VIEWS.find((v) => v.view === editor.panelView)?.name ?? "View");');
    // In Panel and in Simulate, as the four were.
    expect(ev).toContain('{#if editor.page.surface && (bench === "ga" || bench === "live")}');
    expect(PANEL_VIEWS.map((v) => v.name)).toEqual(["Net", "Door", "Backplate", "Field"]);
  });
  test("its menu: the four, the one showing ticked; Arrange as net indented under Net, in Panel alone, offered on Net alone", () => {
    expect(ev).toContain("{ key: v.view, label: v.name, hint: v.title, checked: editor.panelView === v.view },");
    expect(ev).toContain('...(v.view === "net" && bench === "ga"');
    expect(ev).toContain('{ key: "arrange", label: "Arrange as net", hint: ARRANGE_HINT, indent: true, off: editor.panelView === "net" ? undefined : "On Net alone, where the surfaces are laid out: pick Net first" }');
    expect(ev).toContain('if (key === "arrange") editor.apply((p) => arrangeAsNet(p));');
    expect(ev).toContain("else editor.showPanelView(key as PanelView);");
    // No button of its own now.
    expect(ev).not.toContain(">Arrange as net</button>");
  });
  test("a menu's items can be ticked, indented under the one before, or greyed with why, a click on one doing nothing", () => {
    const m = src("MenuButton.svelte");
    for (const f of ["checked?: boolean;", "indent?: boolean;", "off?: string;"]) expect(m).toContain(f);
    expect(m).toContain("const ticks = $derived(items.some((it) => it.checked !== undefined));");
    expect(m).toContain('{#if ticks}<span class="tick">{it.checked ? "✓" : ""}</span>{/if}');
    expect(m).toContain('title={it.off ?? it.hint ?? ""} onclick={() => !it.off && pick(it.key)}');
    expect(m).toContain('role={it.checked !== undefined ? "menuitemradio" : "menuitem"}');
    expect(m).toContain(".item.indent {");
  });
});
