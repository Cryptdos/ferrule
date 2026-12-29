/** v0.9 E324: + Equipment ▾, a menu button. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { EQUIPMENT_KINDS, addEquipment } from "../core/equipment";

const src = (f: string) => readFileSync(new URL(`components/${f}`, import.meta.url), "utf8");

describe("E324: + Equipment ▾, a menu button", () => {
  test("a menu button on To add, under its search (v0.9 E648; the list's head before), not a list box; its kinds in order", () => {
    const v = src("NetAddWindow.svelte");
    expect(v).toContain('label="+ Equipment ▾"');
    expect(v).not.toContain('<option value="">+ Add equipment</option>');
    expect(v.indexOf('type="search"')).toBeLessThan(v.indexOf('label="+ Equipment ▾"'));
    // Three kinds, each with its icon, since v0.9 E662 (eight before it).
    expect(v).toContain("items={EQUIPMENT_KINDS.map((k) => ({ key: k.value, label: k.label, icon: k.icon }))}");
    expect(EQUIPMENT_KINDS.map((k) => k.label)).toEqual(["Switch", "Converter", "Patch point"]);
  });
  test("a kind picked adds one with a generic description (E290), on To add till it's dragged onto a network (v0.9 E648)", () => {
    const v = src("NetAddWindow.svelte");
    expect(v).toContain("onpick={(k) => addEq(k as EquipmentKind)} />");
    expect(v).toContain("editor.apply((p) => void addEquipment(p, k));");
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
