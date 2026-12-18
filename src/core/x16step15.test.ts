import { sheetCount, sheetsOf, surfacesOf } from "./panel";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { railRow } from "./ga";
import { updateGaItem } from "./ops";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E379: a DIN rail and trunking are pulled from either end", () => {
  test("a handle at each end of a rail or trunking; pulled from its start, its far end stays", () => {
    const canvas = src("components/Canvas.svelte");
    expect(canvas).toContain("const startHandleAt = (it: Pick<GaItem, \"kind\" | \"upright\">");
    expect(canvas).toContain("{#if st}<rect class=\"handle\"");
    expect(canvas).toContain("return { ...it, x: at0[0] + size[0] - w, w };");
    expect(canvas).toContain("return { ...it, y: at0[1] + size[1] - h, h };");
  });
  test("a rail lengthened from its left end: what's on it stays where it is", () => {
    const { project: p } = buildKs01(null);
    const plate = surfacesOf(p).find((pg) => pg.title === "Backplate")!;
    const rail = plate.gaItems!.find((it) => it.kind === "rail" && it.x === 510 && it.y === 250)!;
    const before = railRow(plate, rail).map((d) => [d.id, d.x, d.y]);
    expect(before.length).toBeGreaterThan(2);
    const end = rail.x + rail.w;
    updateGaItem(p, plate.id, rail.id, { x: 505, w: end - 505 });
    expect([rail.x, rail.x + rail.w]).toEqual([505, end]);
    expect(railRow(plate, rail).map((d) => [d.id, d.x, d.y])).toEqual(before);
  });
});

describe("E381: a layout shows names in place of tags, by a toggle", () => {
  test("*Names* on Layout's bar, beside Guides; kept for the project on this computer", () => {
    const view = src("components/EditorView.svelte");
    // An icon by Symbols since v0.9 E16.
    expect(view).toContain('<button class="icon" class:active={editor.gaNames}');
    expect(view).toContain("localStorage.setItem(namesKey(), ed.gaNames ? \"1\" : \"0\")");
  });
  test("on screen only: the canvas passes it, print doesn't", () => {
    expect(src("components/Canvas.svelte")).toContain("gaNames={editor.gaNames && !!page.ga}");
    expect(src("components/PrintView.svelte")).not.toContain("gaNames");
  });
  test("a device reads its legend, else its label, else its tag; a door device as it is", () => {
    const layer = src("components/GaLayer.svelte");
    expect(layer).toContain("if (names && !doorDevicePart(project, it)) {");
    expect(layer).toContain("const nm = own || resolveFields(els[0]!.label ?? \"\", project)");
  });
});
