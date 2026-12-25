import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { doorDeviceLayout, legendLines } from "./ga";
import { platesToMake } from "./platemake";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");

describe("v0.9 E27: every legend plate has a label plate's features", () => {
  const { project: p } = buildKs01(null);
  const page = p.pages.find((x) => (x.gaItems ?? []).some((i) => i.legendPlate?.symbol))!;
  const it = page.gaItems!.find((i) => i.legendPlate?.symbol)!;

  test("KS-01's NOT THROUGH lamp's plate: a warning symbol and 6 mm words, kept in the file", () => {
    expect(it.legendPlate).toMatchObject({ symbol: "warning", textMm: 6, colour: "yellow", fixing: "2" });
    const back = parseProject(JSON.parse(JSON.stringify(p))).pages.find((x) => x.id === page.id)!.gaItems!.find((i) => i.id === it.id)!;
    expect(back.legendPlate).toMatchObject({ symbol: "warning", textMm: 6 });
  });

  test("its box grows for its symbol and its larger words; the second line at its own height", () => {
    const plain = doorDeviceLayout({ ...it, legendPlate: undefined }, ["NOT THROUGH"], 5).legend;
    const own = doorDeviceLayout(it, ["NOT THROUGH"], 6).legend;
    expect(own.w).toBeGreaterThan(plain.w);
    expect(own.h).toBeGreaterThan(plain.h);
    const two = doorDeviceLayout({ ...it, legendPlate: { textMm: 5, text2Mm: 3 } }, ["A", "B"], 5).legend;
    const same = doorDeviceLayout({ ...it, legendPlate: { textMm: 5 } }, ["A", "B"], 5).legend;
    expect(two.h).toBeLessThan(same.h);
    expect(legendLines("NOT THROUGH", it.w, 6).length).toBeGreaterThan(0);
  });

  test("the label plates export reads it as a label plate: its symbol, its words at their height", () => {
    const mk = platesToMake(p).find((x) => x.item === it.id)!;
    expect(mk.symbol?.value).toBe("warning");
    expect(mk.lines[0]!.mm).toBe(6);
  });
});

describe("v0.9 E28: a legend from its part's schematic label; a label isn't changed on the layout", () => {
  test("a door device's legend words follow its label until typed over, with Back to its label; no label typed on a layout", () => {
    const s = web("GaProps.svelte");
    // Rows of the grid (v0.9 E414): *Legend*'s *Words*, held, and *Back to its label*, an action in place.
    expect(s).toContain('add({ id: "legendWords", category: c, label: "Words", value: typed, editor: { kind: "held" }');
    expect(s).toContain('value: "Back to its label", editor: { kind: "link", to: "legendBack", act: true }');
    expect(s).not.toContain("Label (instead of its tag)");
    expect(web("GaLayer.svelte")).toContain('if (it.text && !(it.kind === "device" && (it.refs?.length || it.module)))');
  });
});
