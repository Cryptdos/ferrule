/** v0.9 E333: a piece of equipment's set-up as steps. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const v = readFileSync(new URL("components/NetworkView.svelte", import.meta.url), "utf8");
const m = v.slice(v.indexOf("</script>"), v.indexOf("<style>"));

describe("E333: a piece of equipment's set-up as steps", () => {
  test("no set-up of its own (v0.9 E651, the board's): its description in place on its card, its kind its icon, its device under its name", () => {
    const topo = readFileSync(new URL("components/NetTopo.svelte", import.meta.url), "utf8");
    expect(topo).toContain('contenteditable={naming === n.item.id ? "plaintext-only" : "false"}');
    expect(topo).toContain('<span class="kindico" title="{equipmentLabel(n.item.equipment!)}: its kind, chosen as it\'s added"');
    expect(topo).toContain('<button class="devline" class:none={!n.item.device}');
    expect(v).not.toContain("eqSteps");
    expect(m).not.toContain("<Steps ");
  });
  test("its kind chosen as it's added, read in its Properties; its device picked from its card's line, given at once", () => {
    const props = readFileSync(new URL("components/NetProps.svelte", import.meta.url), "utf8");
    expect(props).toContain('label: "Kind", value: it.equipment ?? "", shown: EQUIPMENT_KINDS.find((k) => k.value === kindShown(it.equipment))?.label ?? "", editor: { kind: "read" }');
    const topo = readFileSync(new URL("components/NetTopo.svelte", import.meta.url), "utf8");
    expect(topo).toContain("onclick={() => setDevice(n.item.id, d.id)}>{d.name}</button>");
  });
  test("deleted from its card's ✕ where it's on no sheet and in no panel; a description never left empty (E290)", () => {
    const topo = readFileSync(new URL("components/NetTopo.svelte", import.meta.url), "utf8");
    expect(topo).toContain('<button class="cardx" title="Delete {boxName(n.item)}: it\'s on no sheet and in no panel"');
    expect(topo).toContain('if (!v) return void editor.flash("Network equipment needs a description: Network names it by it");');
    expect(m).not.toContain('remove={{ label: "Delete equipment"');
  });
});
