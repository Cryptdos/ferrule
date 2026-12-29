import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SUITS, SUITS_FIRST, SUIT_GROUPS, suitGroup, suitsGrouped } from "./ga";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web", f), "utf8");

describe("v0.9 E45: device kinds in order, under headings", () => {
  test("every kind under one of six headings, in the headings' order, alphabetical within each", () => {
    const g = suitsGrouped();
    expect(g.map((x) => x.group)).toEqual([...SUIT_GROUPS]);
    // Plant first of all, before the headings, since v0.9 E303.
    expect([...SUITS_FIRST, ...g.flatMap((x) => x.kinds.map((k) => k.key))].sort()).toEqual(SUITS.map((k) => k.key).sort());
    for (const x of g) expect(x.kinds.map((k) => k.label)).toEqual([...x.kinds.map((k) => k.label)].sort((a, b) => a.localeCompare(b)));
    expect(suitGroup("lamp")).toBe("On the door");
    // Only a distribution block since v0.9 E397: terminals and strip parts aren't devices now.
    expect(suitGroup("connBlock")).toBe("Terminals");
  });
  test("Suits and the Devices window's filter both list them so", () => {
    expect(web("components/DeviceProps.svelte")).toContain("{#each suitsGrouped() as g (g.group)}<optgroup label={g.group}>");
    expect(web("components/DevicesWindow.svelte")).toContain("{#each suitsGrouped(kindsHere.filter((k) => k), categoryLabel) as g (g.group)}<optgroup");
    expect(web("components/DeviceProps.svelte")).not.toContain("{#each SUITS as k (k.key)}<option");
  });
});

describe("v0.9 E46: a list's scroll area reads as one", () => {
  test("Design's lists and the Devices window's sit on a tint off their panel, from the palette's names (no new name)", () => {
    // Equipment's and Parts' on their one parent list since v0.9 E383.
    // Network has no list since v0.9 E648.
    for (const f of ["DesignList", "ControllerView"])
      expect(web(`components/${f}.svelte`)).toContain("background: color-mix(in srgb, var(--raised) 60%, var(--panel));");
    // The Devices window's on the parent list since v0.9 E415.
    expect(web("components/DevicesWindow.svelte")).toContain("<DesignList");
  });
});
