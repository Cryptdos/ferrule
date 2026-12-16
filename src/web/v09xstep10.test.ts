import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const bar = src("EditorView.svelte");
const designBar = bar.slice(bar.indexOf('<div class="viewtabs" role="tablist" aria-label="Design view">'), bar.indexOf("{:else}", bar.indexOf('<div class="viewtabs"')));

describe("v0.9 E42: Design's bar, its buttons in their usual place", () => {
  test("from the left after the views: Check, Schedules, Devices, Place as sheet, Export PDF; nothing pushed right", () => {
    expect(designBar).not.toContain('<span class="grow"></span>');
    const at = (s: string) => designBar.indexOf(s);
    const order = ['label="Check"', 'label="Schedules"', 'label="Devices"', ">Place as sheet</button>", ">Export PDF</button>"].map(at);
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  test("Place as sheet and Export PDF are enabled where the view has something to place: Network's diagram", () => {
    expect(designBar).toContain('{@const canPlace = editor.designView === "network" && !!editor.project.networks?.length}');
    expect(bar).not.toContain("{#snippet networkPageActions()}");
  });
});

describe("v0.9 E43: Devices is a window, from Design's bar", () => {
  test("Parts' Devices tab goes; the bar's and Parts' list head's Devices open the window", () => {
    expect(src("DesignView.svelte")).not.toContain("partsShow");
    expect(src("DesignView.svelte")).not.toContain('role="tablist" aria-label="Parts or devices"');
    expect(designBar).toContain('onclick={() => toggle("devices")}');
    expect(bar).toContain("onclick={() => (editor.open.devices = true)}");
    expect(readFileSync(join(import.meta.dir, "editor.svelte.ts"), "utf8")).not.toContain("showPartsDevices");
  });
  test("R12 reworded", () => {
    const rules = readFileSync(join(import.meta.dir, "../../docs/rules.md"), "utf8");
    expect(rules).toContain("*Reworded by v0.9 E43, 15 Dec 2026");
    expect(rules).toContain("the Devices window opened (in Design from its bar or Parts' list head, as from any workbench)");
  });
});
