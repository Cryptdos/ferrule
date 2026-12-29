/** v0.8.x16 step 21b: E348's lists, pages and fly-outs on every Design view; Check's dot on a list's things. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { elementFlags, plantFlags } from "./checkdots";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E348: the fly-out", () => {
  const fly = src("Flyout.svelte");
  test("beside the page at 1460 px and wider, over its right in a narrower window, shadowed", () => {
    expect(fly).toContain("const FLYOUT_BESIDE = 1460;");
    expect(markup(fly)).toContain('class:over={w < FLYOUT_BESIDE}');
    expect(fly).toMatch(/\.fly\.over \{[^}]*position: absolute;[^}]*box-shadow:/);
  });
  test("its head an icon tile, its title and a line; tabs where it has them", () => {
    const m = markup(fly);
    expect(m).toContain('<span class="tile"><Icon name={icon} size={16} /></span>');
    expect(m).toContain('{#if tabs}<div class="ftabs">{@render tabs()}</div>{/if}');
  });
  test("Esc closes it, after a window over Design and never from a select", () => {
    expect(fly).toContain(`if (document.querySelector('.window[role="dialog"]:not(.away)')) return;`);
    // A box that takes its own Esc says so (v0.9 E617): the description's, while it's typed over.
    expect(fly).toContain('if (t && (t.tagName === "SELECT" || t.isContentEditable || t.closest("[data-own-esc]"))) return;');
    expect(fly).toContain("e.stopImmediatePropagation();");
  });
  test("every view opens its settings in it, and PointPanel has gone", () => {
    // Parts has none since v0.9 E473: a part's device is set at its right. Network's in a window since v0.9 E652.
    for (const f of ["PlantPage.svelte", "ControllerView.svelte"]) expect(markup(src(f))).toContain("<Flyout");
    expect(markup(src("NetworkView.svelte"))).not.toContain("<Flyout");
    expect(markup(src("NetworkView.svelte"))).toContain('<Modal title="Properties" store="network-props" width={400}');
    expect(markup(src("PartPage.svelte"))).not.toContain("<Flyout");
    expect(() => src("PointPanel.svelte")).toThrow();
  });
});

describe("E348: each view a list, a page and its fly-out", () => {
  test("Equipment: a row each, its tag, Check's dot, what it is and its badges; chips to filter", () => {
    const m = markup(src("PlantList.svelte"));
    // Its chips the parent list's to draw since v0.9 E383, their words its own.
    for (const c of ['{ key: "", label: "All" }', "`To draw ${counts.notdrawn}`", "`Unallocated ${counts.unallocated}`", "`Check ${counts.check}`", "`No device ${counts.nodevice}`"]) expect(m).toContain(c);
  });
  test("Parts: chips; a part's device in its Set up", () => {
    const m = markup(src("DevicesView.svelte"));
    for (const c of ['{ key: "", label: "All" }', "`No device ${counts.nodevice}`", "`Not placed ${counts.notplaced}`"]) expect(m).toContain(c);
    // Its device is edited in the Devices window, not on a second tab here (v0.9 E334).
    expect(markup(src("PartPage.svelte"))).not.toContain("<DeviceProps");
  });
  test("Controller: Unallocated one row until something's in it, then its modules in rail order with how full each is", () => {
    const m = markup(src("ControllerView.svelte"));
    expect(m).toContain('<div class="urow" class:some={left.length > 0}');
    expect(m).toContain('<span class="dim fill">{fill(m)}</span>');
    // The rail stays on top of the page; the picked module's channels a table under its head.
    expect(m.indexOf('<div class="rail"')).toBeLessThan(m.indexOf('<div class="phead {ioKind(m)}">'));
    expect(m.indexOf('<div class="phead {ioKind(m)}">')).toBeLessThan(m.indexOf('<table class="chans">'));
    for (const h of ["<th>Channel</th>", "<th>Type</th>", "<th>Point</th>", "<th>Output</th>", "<th>Max</th>"]) expect(m).toContain(h);
    // An output set on the channel against its module's: amber.
    expect(m).toContain('<span class="pill" class:amber={odd}>');
  });
  test("Network: no list, no cards under the picture, no fly-out (v0.9 E648, E650 and E652): the concept, To add over its left", () => {
    const m = markup(src("NetworkView.svelte"));
    expect(m).not.toContain(" Networks · {nets.length}");
    expect(m).not.toContain(" Network equipment · {equipment.length}");
    expect(m).not.toContain("<strong>Devices on it</strong>");
    for (const t of [">Set up</button>", ">Devices <span", ">Sets <span", "<Flyout"]) expect(m).not.toContain(t);
    expect(m.indexOf("<NetAddWindow ")).toBeGreaterThan(0);
    expect(m.indexOf("<NetAddWindow ")).toBeLessThan(m.indexOf("<NetTopo "));
  });
  test("R49 is reworded", () => {
    expect(rules).toContain("(E292, ruled 10 Dec 2026; reworded by E320 and E321, 11 Dec 2026, and by E348, 12 Dec 2026). Every Design view is a list, a page and its fly-out.");
    expect(rules).toContain("*Reworded by E348, 14 Dec 2026 (v0.8.x16): every view a list, a page and its fly-out; no strip under the rail.*");
  });
});

describe("E348: Check's dot on a list's things", () => {
  const { project: p } = buildKs01(null);
  const findings = checkProject(p);
  test("a plant or module flagged by a finding about it in Design or on one of its views, by its worst", () => {
    const flags = plantFlags(p, findings);
    expect(flags.size).toBeGreaterThan(0);
    for (const [id, f] of flags) {
      expect(p.plant.some((x) => x.id === id)).toBe(true);
      expect(f.n).toBeGreaterThan(0);
      if (f.level === "warning") expect(findings.some((x) => x.level === "error" && x.design?.plant === id)).toBe(false);
    }
    // Info is never flagged.
    expect(plantFlags(p, findings.filter((f) => f.level === "info")).size).toBe(0);
  });
  test("a drawn part by a finding that picks it", () => {
    const parts = elementFlags(findings);
    for (const [id] of parts) expect(findings.some((f) => f.level !== "info" && f.ids?.includes(id))).toBe(true);
  });
});
