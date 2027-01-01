import { surfacesOf } from "./panel";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { doorLegendText, syncDetailFrames } from "./ga";
import { FORMAT_VERSION } from "./model";
import { moveGaItems, updateGaItem } from "./ops";
import { platesToMake as allPlates, plateTooBig } from "./platemake";
import { plateNote } from "./platesheet";
import { fitPlateText, plateFitNote } from "./plates";
import { textWidth } from "./textwidth";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const ks = () => {
  const { project: p, parts } = buildKs01(null);
  const sheet = surfacesOf(p).find((pg) => pg.title === "Door")!;
  const plate = (text: string) => sheet.gaItems!.find((it) => it.kind === "label" && it.text === text)!;
  return { p, parts, sheet, plate };
};

describe("E372: a label plate's tag is given, not typed", () => {
  test("Properties shows it, with no box to type in", () => {
    const ga = src("components/GaProps.svelte");
    // Read only, □ given when it's placed (v0.9 E414: the grid's), never a box.
    expect(ga).toContain('add({ id: "plateTag", category: c, label: "Tag", value: plateTag(it), editor: { kind: "read" }, from: "when it\'s placed"');
    expect(ga).not.toContain("<input value={plateTag(one)} readonly />");
  });
  test("a plate deleted, the next made takes a new number; two with one tag are said", () => {
    const { p, sheet } = ks();
    const top = p.plateTags!;
    const nos = sheet.gaItems!.filter((it) => it.kind === "label").map((it) => it.plateNo!);
    expect(new Set(nos).size).toBe(nos.length);
    expect(Math.max(...nos)).toBeLessThanOrEqual(top);
    const [a, b] = sheet.gaItems!.filter((it) => it.kind === "label");
    b!.plateNo = a!.plateNo;
    expect(checkProject(p).map((f) => f.message)).toContain(`Label plates: 2 have the tag LP${a!.plateNo} (sheets ${sheet.number})`);
  });
});

describe("E373: text that won't fit wraps at a space, and says so where it still won't", () => {
  test("a line too wide wraps at its spaces; a typed break is kept", () => {
    const f = fitPlateText(["BUS ENERGISED", "TWO"], [5, 5], { w: 30, h: 40 }, textWidth);
    expect(f.lines).toEqual(["BUS", "ENERGISED", "TWO"]);
    expect(f.fits).toBe(true);
  });
  test("one word too long: drawn as it is, and said with what would fit", () => {
    const f = fitPlateText(["UNINTERRUPTIBLE"], [5], { w: 30, h: 20 }, textWidth);
    expect(f.lines).toEqual(["UNINTERRUPTIBLE"]);
    expect(f.fits).toBe(false);
    expect(plateFitNote(f, 5, { w: 30, h: 20 })).toMatch(/^Too big for the plate: [\d.]+ mm wide, the plate has [\d.]+ \(it fits at [\d.]+ mm, or on a plate \d+ mm wide\)$/);
  });
  test("KS-01: BUS ENERGISED fits on two lines; UNINTERRUPTIBLE doesn't, in Properties, Check and the export", () => {
    const { p, sheet, plate } = ks();
    expect(plateTooBig(p, sheet, plate("BUS ENERGISED"))).toBe("");
    const big = plate("UNINTERRUPTIBLE");
    expect(plateTooBig(p, sheet, big)).toMatch(/^Too big for the plate/);
    expect(checkProject(p).some((f) => f.ids?.includes(big.id) && /words are too big for its plate/.test(f.message))).toBe(true);
    const made = allPlates(p).find((x) => x.item === big.id)!;
    expect(plateNote(made)).toMatch(/TOO BIG FOR THE PLATE/);
    expect(allPlates(p).find((x) => x.item === plate("BUS ENERGISED").id)!.lines.map((l) => l.text)).toEqual(["BUS", "ENERGISED"]);
  });
  test("no plate with text is drawn with none: the layout draws its words, amber where they won't fit", () => {
    // One drawing of a plate, for its surface and for a sheet it's shown on, since v0.9 E926.
    expect(src("components/GaLayer.svelte")).toContain('k={u(1)} part="words" />');
    expect(src("components/PlateFace.svelte")).toContain("class:overfit={!words.fitted.fits}");
  });
});

describe("E374: a label plate's text heights change what's drawn", () => {
  test("each line at its height, to scale: 3, 5 and 8 mm, the second half that", () => {
    const { p, sheet } = ks();
    const plates = sheet.gaItems!.filter((it) => it.kind === "label" && it.text === "FIRST LINE\nSECOND");
    expect(plates.map((x) => [x.textMm, x.text2Mm])).toEqual([[3, 1.5], [5, 2.5], [8, 4]]);
    const made = plates.map((pl) => allPlates(p).find((x) => x.item === pl.id)!.lines.map((l) => l.mm));
    expect(made).toEqual([[3, 1.5], [5, 2.5], [8, 4]]);
    // On the layout, to scale: no smallest height in their place.
    expect(src("components/PlateFace.svelte")).toContain("const sizes = fitted.sizes.map(u);");
  });
});

describe("E375: a part's legend can read differently from its label", () => {
  test("typed, the door reads it; empty, its label", () => {
    const { p, parts } = ks();
    const l = parts.availLamp!;
    expect(l.label).toBe("POS2 SUPPLY AVAILABLE");
    expect(doorLegendText(p, l)).toBe("AVAILABLE");
    expect(doorLegendText(p, { ...l, params: { ...l.params, legend: "" } })).toBe("POS2 SUPPLY AVAILABLE");
  });
  test("Properties has *Legend* under *Label* for a lamp, a push button and a selector", () => {
    const props = src("components/Props.svelte");
    // A lamp in a push button has none of its own (v0.9 E156). Its row under Label's (v0.9 E414: the grid's).
    const at = (s: string) => props.indexOf(s);
    expect(props).toContain('if ((el.symbol === "lamp" && !master) || el.symbol === "pushbutton" || el.symbol === "selector")');
    expect(props).toContain('add({ id: "legend", category: c, label: "Legend",');
    expect(at('add({ id: "label", category: c, label: "Label"')).toBeLessThan(at('add({ id: "legend", category: c, label: "Legend",'));
  });
});

describe("E376: a detail made on an item follows it", () => {
  test("KS-01: WIDENED made wider after its detail: the detail round it, and its frame wider", () => {
    const { p, sheet, plate } = ks();
    const pl = plate("WIDENED");
    const det = sheet.gaItems!.find((it) => it.kind === "detail" && it.around === pl.id)!;
    expect(det.w).toBe(pl.w + 10);
    const frame = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.kind === "frame" && it.detail === det.id)!;
    expect(frame.w).toBe((pl.w + 10) / 2);
    // Moved, it follows.
    moveGaItems(p, sheet.id, [pl.id], [20, 0]);
    syncDetailFrames(p);
    expect(det.x).toBe(pl.x - 5);
  });
  test("dragged or sized by hand, it's its own again; it's kept in the file", () => {
    const { p, sheet, plate } = ks();
    const pl = plate("WIDENED");
    const det = sheet.gaItems!.find((it) => it.kind === "detail" && it.around === pl.id)!;
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((pg) => pg.id === sheet.id)!.gaItems!.find((it) => it.id === det.id)!.around).toBe(pl.id);
    updateGaItem(p, sheet.id, det.id, { w: det.w + 20 });
    expect(det.around).toBeUndefined();
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(75);
  });
});
