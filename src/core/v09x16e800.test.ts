/** v0.9 E800: the network's sheets placed from the window the modules' are, by sheet and title. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { clone } from "./model";
import { netSheetParts, placeNetworkSheets, usualNetSheet } from "./network";

const ks = buildKs01(null).project;
const cp = buildCp01(null).project;
const sheets = (p: typeof ks) => p.pages.filter((x) => !x.surface);
const src = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E800: Place sheets for the network", () => {
  test("a row a sheet the Draft takes, with the networks on it and the sheet it's on already", () => {
    const parts = netSheetParts(ks);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.map((p) => p.title)).toEqual(parts.map((p) => `Network diagram ${p.part} of ${parts.length}`));
    expect(new Set(parts.flatMap((p) => p.nets))).toEqual(new Set(ks.networks!.map((n) => n.name)));
    expect(parts[0]!.on).toHaveLength(1);
    expect(parts[1]!.on).toEqual([]);
    expect(netSheetParts(cp).map((p) => p.title)).toEqual(["Network diagram"]);
  });
  test("they go after the diagram's last sheet, or at the set's end where it has none", () => {
    expect(usualNetSheet(ks)).toBe(netSheetParts(ks)[0]!.on[0]! + 1);
    const none = clone(cp);
    for (const pg of none.pages) pg.elements = pg.elements.filter((e) => e.symbol !== "netmap");
    expect(usualNetSheet(none)).toBe(sheets(none).length + 1);
  });
  test("those taken, from the sheet asked for, with their titles; the rest move down", () => {
    const p = clone(ks);
    const was = sheets(p).map((x) => x.id);
    const parts = netSheetParts(p).slice(1);
    const made = placeNetworkSheets(p, parts.map((r, i) => ({ ...r, title: `Networks ${i + 2}` })), 3);
    expect(sheets(p).map((x) => x.id)).toEqual([...was.slice(0, 2), ...made.map((x) => x.id), ...was.slice(2)]);
    expect(made.map((x) => x.title)).toEqual(parts.map((_, i) => `Networks ${i + 2}`));
    expect(made.map((x) => Number(x.elements[0]!.params.part))).toEqual(parts.map((r) => r.part));
    expect(sheets(p).map((x) => x.number)).toEqual(sheets(p).map((_, i) => i + 1));
  });
  test("both windows are the one frame: where they start, what moves down, the picked sheet as it'd be", () => {
    for (const f of ["PlaceSheets.svelte", "PlaceNetSheets.svelte"]) {
      expect(src(f)).toContain("<PlaceFrame ");
      expect(src(f)).not.toContain("<Modal");
    }
    expect(src("PlaceFrame.svelte")).toContain("Start at sheet <input");
  });
});
