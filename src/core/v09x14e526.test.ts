import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { allNarrowings, narrowings } from "./narrow";
import type { ProjectDevice } from "./devices";

// v0.9 E526: Parts narrows by every setting a kind's devices have (as drafted). Found on 0.9.153: a relay was narrowed by
// the list's columns alone, its Voltage, Draw and Poles: not by AC or DC, its aux or its maker.
const relay = (o: Partial<ProjectDevice>): Partial<ProjectDevice> => ({ kind: "relay", name: "R", w: 16, h: 80, d: 60, takes: { v: 24, kind: "ac" }, va: 1, poles: 2, ...o });

describe("v0.9 E526: every setting that tells a kind's devices apart", () => {
  test("its columns first, then the rest under More: current flow, what its kind sets on its part, its maker, its mounting", () => {
    const all = allNarrowings("relay", [relay({})]);
    expect(all.filter((n) => !n.more).map((n) => n.label)).toEqual(["Voltage", "Draw", "Poles"]);
    const more = all.filter((n) => n.more).map((n) => n.key);
    expect(more).toContain("flow");
    expect(more).toContain("maker");
    expect(more).toContain("mounting");
  });
  test("a row only where the devices offered differ in it: AC or DC, a maker", () => {
    const devs = [relay({ maker: "Maker A" }), relay({ maker: "Maker B", takes: { v: 24, kind: "dc" } })];
    const keys = narrowings("relay", devs).map((n) => n.key);
    expect(keys).toContain("flow");
    expect(keys).toContain("maker");
    expect(keys).not.toContain("poles");
    const flow = narrowings("relay", devs).find((n) => n.key === "flow")!;
    expect(devs.map(flow.of)).toEqual(["AC", "DC"]);
  });
  test("Parts' card: More, folded, under the columns' rows", () => {
    const card = readFileSync(new URL("../web/components/PartDevice.svelte", import.meta.url), "utf8");
    expect(card).toContain('{showMore ? "▾" : "▸"} More <span class="mn">{moreNarrows.length}</span></button>');
    expect(card).toContain("let showMore = $state(false);");
  });
});
