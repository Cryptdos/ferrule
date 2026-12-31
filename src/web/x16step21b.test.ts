/** v0.8.x16 step 21b: E348's lists, pages and fly-outs on every Design view; Check's dot on a list's things. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { elementFlags, plantFlags } from "./checkdots";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");

describe("E348: each view a list, a page and its fly-out", () => {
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
