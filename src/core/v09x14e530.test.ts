import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { addPointPin, updatePin } from "./ops";
import { terminalLabel } from "./terminals";

// v0.9 E530 (as drafted): a terminal named in place in the point's card, the same value as its Id box in the terminals
// table; + New terminal adds one with its name box open. Found on 0.9.153: its name was read only there.
const card = readFileSync(new URL("../web/components/PointTerminals.svelte", import.meta.url), "utf8");
const table = readFileSync(new URL("../web/components/TerminalsBody.svelte", import.meta.url), "utf8");

describe("v0.9 E530: a terminal named in place in the point's card", () => {
  test("a new terminal named from the card: the terminals table reads the same, the point keeps it", () => {
    const { project } = buildKs01(null);
    const it = project.plant.find((p) => p.tag === "T14-19")!;
    const pt = it.points!.find((q) => q.pins.length)!;
    const n = addPointPin(project, it.id, pt.name);
    expect(terminalLabel(it, n)).toBe(n);
    // What the card's box sets is what the table's Id box sets: `updatePin`'s id.
    updatePin(project, it.id, n, { id: "SIG2" });
    expect(it.pins?.[n]?.id).toBe("SIG2");
    expect(terminalLabel(it, n)).toBe("SIG2");
    expect(it.points!.find((q) => q.name === pt.name)!.pins).toContain(n);
    expect(table).toContain('<td><input value={item.pins?.[t]?.id ?? ""} onchange={(e) => pin(t, { id: e.currentTarget.value })} /></td>');
  });
  test("a click on its name opens its box; Enter or a click away keeps it, Esc leaves it and the fly-out open", () => {
    expect(card).toContain('<button type="button" class="pin tick" title="Its name: click to type over it (its Id in the terminals table)" onclick={() => (naming = t)}>{terminalName(t, point.name)}</button>');
    // Its ids offered by context since v0.9 E611 (a list for the box).
    expect(card).toContain('<input class="tname" bind:this={nameBox} list="ids-{item.id}-{t}" value={item.pins?.[t]?.id ?? ""} placeholder={t} aria-label="{terminalName(t, point.name)}\'s name" use:grab onkeydown={(e) => nameKey(e, t)} onblur={(e) => keepName(t, e.currentTarget.value)} />');
    expect(card).toContain('if (v.trim() !== (item.pins?.[t]?.id ?? "")) editor.apply((p) => updatePin(p, item.id, t, { id: v }));');
    // Esc taken (the fly-out closes on an Esc nothing else took: its handler passes over one prevented).
    expect(card).toMatch(/e\.key === "Escape"\) \{[^}]*e\.preventDefault\(\);\s*naming = null;/);
    expect(readFileSync(new URL("../web/components/Flyout.svelte", import.meta.url), "utf8")).toContain('if (e.key !== "Escape" || e.defaultPrevented) return;');
  });
  test("+ New terminal adds one with its name box open", () => {
    expect(card).toContain("if (editor.apply((p) => void (n = addPointPin(p, item.id, point.name))) && n) naming = n;");
  });
});
