/** v0.9 E303: Plant at the top of a device's Suits. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { suitsFirst, suitsGrouped } from "./ga";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("E303: Anything, then Plant, then the rest in their order", () => {
  test("Plant first, under no heading; the headings as they were, Plant not among them", () => {
    expect(suitsFirst().map((k) => k.key)).toEqual(["plant"]);
    expect(suitsGrouped().flatMap((g) => g.kinds.map((k) => k.key))).not.toContain("plant");
    expect(suitsFirst(["relay"])).toEqual([]);
  });
  test("Suits lists Anything, then Plant, then the headings; the Devices window's filter follows", () => {
    const props = web("DeviceProps.svelte");
    const a = props.indexOf('<option value="">Anything</option>');
    const b = props.indexOf("{#each suitsFirst() as k (k.key)}");
    const c = props.indexOf("{#each suitsGrouped() as g (g.group)}");
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(web("DevicesWindow.svelte")).toContain("{#each suitsFirst(kindsHere.filter((k) => k), categoryLabel) as k (k.key)}");
  });
});
