import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addController, addModule } from "./controllers";
import { notDrawn } from "./design";
import { AREA_UNITS } from "./geometry";
import { newProject, type Element } from "./model";
import { channelRuns, runOf } from "./modules";
import { addPage, deleteElements, duplicateElements, placePlantView, setViewChannels, viewToPlace } from "./ops";
import { viewLeastWidth } from "./symbols";

/** v0.9 E227: a controller or module view lands with every channel not drawn yet, and isn't placed once they all are. */
const uio = (channels = 16) => {
  const p = newProject("E227");
  addPage(p);
  const m = addModule(p, addController(p, "C").id, { type: "uio", channels, pattern: { ids: "IO", group: "IO#", roles: { IO: "input" } } });
  return { p, pg: p.pages[0]!.id, pg2: p.pages[1]!.id, m };
};
const has = (m: ReturnType<typeof uio>["m"], v: Element) => {
  const r = runOf(v)!;
  return channelRuns(m, Array.from({ length: r.count }, (_, i) => r.first + i));
};
const el = (p: ReturnType<typeof newProject>, id: string) => p.pages.flatMap((x) => x.elements).find((e) => e.id === id)!;

describe("v0.9 E227: drawn full and dialled back", () => {
  test("a 16-way lands with 16; dialled back to 8, the next has IO9–IO16 with nothing to set; then there's none to place, and it says where they are", () => {
    const { p, pg, pg2, m } = uio();
    expect(notDrawn(p, m)).toBe("not drawn");
    const a = placePlantView(p, pg, m.id, [10, 20]);
    expect(has(m, a)).toBe("IO1–IO16");
    expect(notDrawn(p, m)).toBe("");
    setViewChannels(p, pg, a.id, 8);
    expect(notDrawn(p, m)).toBe("IO9–IO16 not drawn");
    const b = placePlantView(p, pg2, m.id, [10, 20]);
    expect(has(m, b)).toBe("IO9–IO16");
    expect(a.pos).toEqual([10, 20]);

    const refused = /is all drawn: IO1–IO8 on 1-\d+, IO9–IO16 on 2-\d+\. Lower a view's Channels to free some/;
    expect(() => placePlantView(p, pg, m.id, [60, 60])).toThrow(refused);
    expect(() => viewToPlace(p, pg, m.id)).toThrow(refused);
    expect(duplicateElements(p, pg, [a.id], [4, 0])).toEqual([]);

    // The channels in the middle: up to the next view's first.
    setViewChannels(p, pg, a.id, 4);
    const [c] = duplicateElements(p, pg, [a.id], [0, 30]);
    expect(has(m, el(p, c!))).toBe("IO5–IO8");
    expect(has(m, a)).toBe("IO1–IO4");
    expect(has(m, b)).toBe("IO9–IO16");
  });

  test("a view that isn't wanted is deleted, and its channels are free; none has no channels", () => {
    const { p, pg, pg2, m } = uio();
    const a = placePlantView(p, pg, m.id, [10, 20], 8);
    const b = placePlantView(p, pg2, m.id, [10, 20]);
    for (const n of [0, -1, Number.NaN]) expect(() => setViewChannels(p, pg, a.id, n)).toThrow(/at least one channel/);
    expect(() => placePlantView(p, pg, m.id, [10, 60], 0)).toThrow(/at least one channel|all drawn/);
    deleteElements(p, pg2, [b.id]);
    expect(notDrawn(p, m)).toBe("IO9–IO16 not drawn");
  });

  test("copied with others, they're copied and it's left out", () => {
    const { p, pg, m } = uio(8);
    const a = placePlantView(p, pg, m.id, [10, 20]);
    const b = placePlantView(p, pg, addModule(p, p.controllers![0]!.id, { type: "di", channels: 8, pattern: { ids: "DI", group: "DI#" } }).id, [10, 60], 4);
    const out = duplicateElements(p, pg, [a.id, b.id], [0, 4]);
    expect(out).toHaveLength(1);
    expect(runOf(el(p, out[0]!))).toEqual({ first: 4, count: 4 });
  });

  test("what follows the pointer is what lands", () => {
    const { p, pg, m } = uio();
    const before = JSON.stringify(p);
    const held = viewToPlace(p, pg, m.id);
    expect(JSON.stringify(p)).toBe(before);
    expect(placePlantView(p, pg, m.id, [10, 10]).params).toEqual(held);
    setViewChannels(p, pg, p.pages[0]!.elements[0]!.id, 6);
    const next = viewToPlace(p, pg, m.id);
    expect(placePlantView(p, pg, m.id, [10, 60]).params).toEqual(next);
    expect(next).toMatchObject({ first: 6, count: 10 });
  });

  test("a view already at the top left of the sheet is the first, whatever its id", () => {
    const { p, pg, m } = uio();
    const first = placePlantView(p, pg, m.id, [10, 10]);
    setViewChannels(p, pg, first.id, 6);
    first.id = "zzzz";
    expect(viewToPlace(p, pg, m.id).ptitle).toContain("IO7–16");
  });

  test("wider than the sheet: as many as fit, from the first, and the rest on the next", () => {
    const { p, pg, pg2, m } = uio(40);
    const a = placePlantView(p, pg, m.id, [10, 20]);
    const n = runOf(a)!.count;
    expect(n).toBeGreaterThan(16);
    expect(n).toBeLessThan(40);
    expect(viewLeastWidth(a)).toBeLessThanOrEqual(AREA_UNITS.w - 6);
    setViewChannels(p, pg, a.id, n + 1);
    expect(viewLeastWidth(a)).toBeGreaterThan(AREA_UNITS.w - 6);
    setViewChannels(p, pg, a.id, n);
    expect(runOf(placePlantView(p, pg2, m.id, [10, 20]))!.first).toBe(n);
  });

  test("Channels starts at 1, and To draw counts a module with a channel on no sheet as left", () => {
    const web = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
    expect(web("Props")).not.toContain("None: blank");
    expect(web("ToDrawView")).toContain("lists.modules.filter((x) => x.left)");
  });
});
