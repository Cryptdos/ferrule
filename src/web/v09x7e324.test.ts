/** v0.9 E324: + Equipment ▾, a menu button. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { EQUIPMENT_KINDS, addEquipment } from "../core/equipment";

const src = (f: string) => readFileSync(new URL(`components/${f}`, import.meta.url), "utf8");

describe("E324: + Equipment ▾, a menu button", () => {
  test("a menu button at the list's head, not a list box; its eight kinds in order", () => {
    const v = src("NetworkView.svelte");
    expect(v).toContain('label="+ Equipment ▾"');
    expect(v).not.toContain('<option value="">+ Add equipment</option>');
    expect(v).toContain("items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label }))}");
    expect(EQUIPMENT_KINDS.map((k) => k.label)).toEqual(["Switch", "Gateway", "Level converter", "Serial converter", "Pulse converter", "DALI converter", "Media converter", "Patch point"]);
  });
  test("a kind picked adds one with a generic description (E290) and opens its set-up", () => {
    const v = src("NetworkView.svelte");
    expect(v).toContain("onpick={(k) => { let id = \"\"; editor.apply((p) => void (id = addEquipment(p, k as EquipmentKind).id)); if (id) ((equipPick = id), (setUp = true)); }}");
    const p = newProject("t");
    addEquipment(p, "gateway");
    addEquipment(p, "gateway");
    expect(addEquipment(p, "gateway").description).toBe("Gateway 3");
  });
  test("the menu button closes as every menu does and opens leftward near the window's edge", () => {
    const m = src("MenuButton.svelte");
    expect(m).toContain("use:dismiss={{ isOpen: () => open, close: () => (open = false) }}");
    expect(m).toContain("Math.min(r.left, window.innerWidth - WIDE - 8)");
    expect(m).toContain('aria-haspopup="menu"');
  });
});
