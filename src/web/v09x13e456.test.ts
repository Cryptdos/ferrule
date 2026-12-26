import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E456 (ruled 25 Dec 2026, 16:55, on mock-up 06): Panel's bar reads *Names*, *Guides*, then the views' menu as an
// icon with its ▾, its hover naming the view showing, its menu as E429 has it; no *Select* in Panel (S still works);
// Simulate's bar on a surface has the same icon by its *Names*. Found on 0.9.145: *Net ▾* as words after a gap, and
// *Select* and *Guides* after Align and distribute.
const web = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const ev = web("EditorView.svelte");

describe("v0.9 E456: the views' menu an icon by Names, with Guides; no Select in Panel", () => {
  test("in Panel, Names, then Guides, then the views' icon with its ▾, before Align and distribute", () => {
    const names = ev.indexOf('{#if bench === "ga"}\n        <!-- *Names* (v0.8 E381)');
    const guides = ev.indexOf('title="Guides: ', names);
    const views = ev.indexOf('<MenuButton icon="views" bare', names);
    const align = ev.indexOf("{#each ALIGN as a (a.how)}");
    expect(names).toBeGreaterThan(0);
    expect(guides).toBeGreaterThan(names);
    expect(views).toBeGreaterThan(guides);
    expect(align).toBeGreaterThan(views);
  });
  test("its hover names the view showing; its menu E429's; on a surface in Panel and in Simulate, by Simulate's Names", () => {
    expect(ev).toContain('label="The panel\'s view: {viewName}" title="{viewName}: the panel\'s view showing.');
    expect(ev).toContain("items={viewItems} onpick={viewPick} />");
    expect(ev).toContain('{#if editor.page.surface && (bench === "ga" || bench === "live")}');
    expect(ev.indexOf('<MenuButton icon="views" bare')).toBeGreaterThan(ev.indexOf('{#if bench === "live" && editor.page.surface}'));
  });
  test("an icon and its ▾ alone, drawn as the bar's icon buttons are", () => {
    const m = web("MenuButton.svelte");
    expect(m).toContain('{#if icon && bare}');
    expect(m).toContain('<Icon name={icon} size={18} /><span class="caret" aria-hidden="true">▾</span></button>');
    expect(readFileSync(new URL("./icons.ts", import.meta.url), "utf8")).toContain("views: '");
  });
  test("no Select in Panel: Draft and Annotate keep it, Annotate its Guides beside it", () => {
    expect(ev).toContain('{#if bench !== "live" && bench !== "design" && bench !== "ga"}');
    expect(ev).toContain('{#if bench === "annotate"}\n          <!-- Snap guides (v0.8 E178)');
  });
});
