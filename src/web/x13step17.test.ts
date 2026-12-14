/** v0.8.x13 step 17: a plant's terminals folded at its page's foot (E320); a point opens in a panel from the right (E321). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));
const page = src("PlantPage.svelte");
const ctrl = src("ControllerView.svelte");
const props = src("DesignProps.svelte");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E320: a plant's terminals fold away at the foot of its page", () => {
  test("one line at the foot, after the scrolled page: Terminals, how many, as its device's or not, each id a chip", () => {
    const m = markup(page);
    expect(m.indexOf('<div class="tfoot"')).toBeGreaterThan(m.indexOf('<div class="scroll">'));
    expect(m).toContain('<span class="tk">Terminals</span>');
    expect(m).toContain('<span class="chip">{t}</span>');
    expect(page).toContain(`" · the same as its device's"`);
    expect(page).toContain(`" · not as its device's"`);
    // No table always open under the points any more.
    expect(m).not.toContain('<div class="terms">');
  });
  test("a click opens the table upward, over the points, and folds it again; it starts folded", () => {
    const m = markup(page);
    expect(m).toContain("onclick={() => (termsHand = { id: plant.id, open: !termsOpen })}");
    expect(m).toContain('{#if termsOpen}\n        <div class="tpanel" role="region" aria-label="Terminals"><TerminalsBody {editor} id={plant.id} /></div>');
    expect(page).toMatch(/\.tpanel \{[^}]*position: absolute;[^}]*bottom: 100%;/);
  });
  test("it opens by itself where its terminals differ from its device's, or a point has none", () => {
    expect(page).toContain("const termsAuto = $derived(differs || pointBare);");
    expect(page).toContain("(plant.points ?? []).some((q) => q.form !== \"none\" && !q.pins.length)");
    expect(page).toContain("termsHand?.id === plant.id ? termsHand.open : termsAuto");
  });
  test("the settings one row of boxes, its device's line under it; Power's points only with Power from the panel", () => {
    const m = markup(props);
    const row = m.indexOf('<div class="prow">');
    const quiet = m.indexOf('<p class="quiet">');
    expect(row).toBeGreaterThan(0);
    expect(quiet).toBeGreaterThan(row);
    for (const l of ["<label>Device", "<label>Tag", "<label>System", "<label>Connects by", ">Mark", ">Power", ">Information"]) {
      const i = m.indexOf(l, row);
      expect(i).toBeGreaterThan(row);
      expect(i).toBeLessThan(quiet);
    }
    expect(m.indexOf('{#if plant.power === "panel"}')).toBeGreaterThan(quiet);
  });
});

describe("E321, turned round by E348: a point opens in the fly-out", () => {
  const fly = src("Flyout.svelte");
  test("beside the page where there's room, over it where there isn't; ✕ and Esc close it", () => {
    expect(fly).toContain("const FLYOUT_BESIDE = 1460;");
    expect(fly).toMatch(/\.fly\.over \{[^}]*position: absolute;[^}]*right: 0;[^}]*bottom: 0;/);
    expect(markup(fly)).toContain('<button class="x" title="Close (Esc)" onclick={onclose}>✕</button>');
    expect(fly).toContain('window.addEventListener("keydown", key, true);');
    expect(page).toMatch(/\.prow \{[^}]*position: relative;[^}]*display: flex;/);
    expect(markup(page)).toContain("<Flyout");
    expect(markup(page)).not.toContain("<PointPanel");
  });
  test("the same in Controller for a channel; no strip under the rail", () => {
    const m = markup(ctrl);
    expect(m).toContain("<Flyout");
    expect(m).not.toContain("<PointPanel");
    expect(m).not.toContain('<div class="mstrip">');
    expect(m).toContain('<ControllerProps {editor} part="strip" />');
  });
  test("R49 says so", () => {
    expect(rules).toContain("Every Design view is a list, a page and its fly-out.");
    expect(rules).toContain("A plant's terminals stay a line at its page's foot that folds open.");
    expect(rules).toContain("not in a strip under the rail");
  });
});

