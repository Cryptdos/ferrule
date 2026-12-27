/** v0.8.x13 step 17: a plant's terminals folded at its page's foot (E320); a point opens in a panel from the right (E321). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));
const page = src("PlantPage.svelte");
const foot = src("TermFoot.svelte");
const ctrl = src("ControllerView.svelte");
const props = src("DesignProps.svelte");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E320: a plant's terminals fold away at the foot of its page", () => {
  test("one line at the foot, after the scrolled page: Terminals, how many, as its device's or not, each id a chip", () => {
    const m = markup(page);
    // Its line and table are `TermFoot`, a module's too, since v0.9 E136.
    expect(m.indexOf("<TermFoot ")).toBeGreaterThan(m.indexOf('<div class="scroll">'));
    expect(foot).toContain('<span class="tk">Terminals</span>');
    expect(foot).toContain('<span class="chip">{t}</span>');
    // How they stand is worked out for the foot since v0.9 E395, a module's the same.
    const ops = readFileSync(new URL("../core/ops.ts", import.meta.url), "utf8");
    expect(ops).toContain(`" · the same as its device's"`);
    expect(ops).toContain(`" · not as its device's"`);
    expect(foot).toContain("const line = $derived(terminalsLine(editor.project, item));");
    // No table always open under the points any more.
    expect(m).not.toContain('<div class="terms">');
  });
  test("a click opens the table upward, over the points, and folds it again; it starts folded", () => {
    expect(markup(page)).toContain("onclick={() => foot?.toggle()}");
    expect(foot).toContain('{#if shown}\n    <div class="tpanel" role="region" aria-label="Terminals"><TerminalsBody {editor} id={item.id} /></div>');
    expect(foot).toMatch(/\.tpanel \{[^}]*position: absolute;[^}]*bottom: 100%;/);
  });
  test("it opens by itself where its terminals differ from its device's, or a point has none", () => {
    // Worked out in the foot since v0.9 E395, for a plant and a module alike.
    const ops = readFileSync(new URL("../core/ops.ts", import.meta.url), "utf8");
    expect(ops).toContain("return { said, warn: differs || pointBare, auto: differs || pointBare };");
    expect(ops).toContain("(item.points ?? []).some((q) => q.form !== \"none\" && !q.pins.length)");
    expect(foot).toContain("hand?.id === item.id ? hand.open : line.auto");
  });
  test("the settings as steps since v0.8 E348 (E320's one row of boxes before); Power's points only with Power from the panel", () => {
    const setup = src("PlantSetUp.svelte");
    // Its device on its page's Device card since v0.9 E531.
    for (const l of ['label: "Tag"', 'label: "System"', 'label: "Connects by"', 'label: "Mark"', 'label: "Power"', 'label: "Information"']) expect(setup).toContain(l);
    expect(setup.indexOf('{:else if k === "power"}')).toBeLessThan(setup.indexOf('{#if plant.power === "panel"}'));
  });
});

describe("E321, turned round by E348: a point opens in the fly-out", () => {
  const fly = src("Flyout.svelte");
  test("beside the page where there's room, over it where there isn't; ✕ and Esc close it", () => {
    expect(fly).toContain("const FLYOUT_BESIDE = 1460;");
    expect(fly).toMatch(/\.fly\.over \{[^}]*position: absolute;[^}]*right: 0;[^}]*bottom: 0;/);
    // Closing gives the keyboard back to what opened it since v0.9 E338.
    expect(markup(fly)).toContain('<button class="x" title="Close (Esc)" onclick={close}>✕</button>');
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

