/** v0.9 E328: a fly-out titled by its kind and its name. */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("./components/", import.meta.url);
const all = readdirSync(dir).filter((f) => f.endsWith(".svelte")).map((f) => [f, readFileSync(new URL(f, dir), "utf8")] as const);

describe("E328: every fly-out titled with its kind and its name", () => {
  test("Plant, Point, Module, Part, Network, Equipment, Channel; none Set up: any more", () => {
    const titles = all.flatMap(([, s]) => [...s.matchAll(/<Flyout\s+title="([^"]+)"/g)].map((m) => m[1]!));
    for (const t of ["Plant: {plantLabel(fly)}", "Point: {point.name}", "Module: {plantLabel(shown)}", "Channel: {picked.point.name}"])
      expect(titles).toContain(t);
    // Network's, *Network: …* and *Equipment: …*, went with v0.9 E648 (no list, no fly-outs): what's clicked on the
    // concept is set up in its *Properties*, a window (v0.9 E652).
    expect(titles.filter((t) => t.startsWith("Network:") || t.startsWith("Equipment:"))).toEqual([]);
    // A part's device is picked on its page since v0.9 E473 (its card, its kind's devices narrowed by its drawing): its
    // *Set up…* fly-out, *Part: …*, went with it.
    expect(titles.filter((t) => t.startsWith("Part:"))).toEqual([]);
    // Several parts' device is set in what they share, on their Picked page (v0.9 E383, F24): no fly-out of its own.
    expect(titles).not.toContain("Parts: {editor.deviceTicks.length} picked");
    expect(titles.filter((t) => t.startsWith("Set up:") || t.startsWith("Set device:"))).toEqual([]);
    // Things done, not set up, keep theirs.
    expect(titles).toContain("New plant");
    expect(titles).toContain("Save as template");
  });
});
