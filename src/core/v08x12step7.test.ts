/** v0.8.x12 step 7: what's on a plate: every plate to make, its cut-outs and captions (E4). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { cutoutsText, engravingText, heightsText, platesToMake } from "./platemake";

const ks = buildKs01(null);
const made = platesToMake(ks.project);
const find = (tag: string) => made.find((x) => x.tag === tag)!;

describe("E4: every plate that exists", () => {
  test("every label plate on every sheet, by tag, then the legend plates by their device's tag", () => {
    const labels = made.filter((x) => x.kind === "label");
    const n = ks.project.pages.flatMap((p) => (p.gaItems ?? []).filter((x) => x.kind === "label")).length;
    expect(labels.length).toBe(n);
    const tags = labels.map((x) => Number(x.tag.slice(2)));
    expect(tags).toEqual([...tags].sort((a, b) => a - b));
    expect(made.indexOf(made.find((x) => x.kind === "legend")!)).toBe(labels.length);
  });
  test("a lamp's legend on no plate is a plate of its own, at 4 mm with 3 mm clear: white, adhesive", () => {
    const running = made.find((x) => x.kind === "legend" && x.lines.some((l) => l.text === "RUNNING"))!;
    expect(running.tag).toMatch(/ legend$/);
    expect([running.colour.name, running.fixing, running.lines[0]!.mm]).toEqual(["White, black text", "Adhesive", 4]);
    expect(running.h).toBeCloseTo(4 + 6, 0);
  });
  test("a selector on no plate has its own, round its cut-out; one on a plate has none", () => {
    const mode = made.find((x) => x.kind === "legend" && x.captions.some((c) => c.text === "MODE"))!;
    expect(mode.cutouts).toHaveLength(1);
    expect(mode.captions.map((c) => c.text)).toEqual(["HAND", "OFF", "AUTO", "MODE"]);
    expect(made.some((x) => x.kind === "legend" && x.captions.some((c) => c.text === "INHIBIT"))).toBe(false);
    expect(made.some((x) => x.kind === "legend" && x.captions.some((c) => c.text === "FANS"))).toBe(false);
  });
  test("where it goes: door front, inside the door", () => {
    expect(made.find((x) => x.lines.some((l) => l.text.startsWith("RATED")))!.where).toBe("inside the door");
    expect(made.find((x) => x.lines.some((l) => l.text === "PHASES"))!.where).toBe("door front");
  });
});

describe("E4: on a plate, its devices' cut-outs and captions", () => {
  const filters = made.find((x) => x.lines.some((l) => l.text === "FILTERS"))!;
  test("FILTERS: three lamps and the selector, 4 cut-outs from its top left corner", () => {
    // PRE FILTER's device gives 30 mm (v0.8 E297).
    expect(cutoutsText(filters)).toBe("1 × Ø30, 3 × Ø22.3");
    for (const c of filters.cutouts) {
      expect(c.at[0]).toBeGreaterThan(0);
      expect(c.at[0]).toBeLessThan(filters.w);
      expect(c.at[1]).toBeGreaterThan(0);
      expect(c.at[1]).toBeLessThan(filters.h);
    }
    // The first lamp's hole: 684 + 15 from the plate's 660, less its 30 mm device's growth about its middle (E189,
    // v0.8 E297); 188 + 15 from its 140.
    expect(filters.cutouts[0]!.at[1]).toBe(63);
  });
  test("captions where the legends sit: above the top two, below the bottom one; the selector's words", () => {
    const cap = (t: string) => filters.captions.find((c) => c.text === t)!;
    const pre = filters.cutouts[0]!.at;
    expect(cap("PRE FILTER").at[1]).toBeLessThan(pre[1]);
    expect(cap("HEPA FILTER").at[1]).toBeGreaterThan(filters.cutouts[2]!.at[1]);
    expect(filters.captions.map((c) => c.text)).toEqual(expect.arrayContaining(["OFF", "ON", "FANS"]));
    expect(engravingText(filters)).toBe("FILTERS; captions PRE FILTER, BAG FILTER, HEPA FILTER, OFF, ON, FANS");
    expect(heightsText(filters)).toBe("6; captions 5");
  });
  test("a detail made round a plate is titled with its tag", () => {
    const detail = ks.sheets.plates.gaItems!.find((x) => x.kind === "detail" && x.letter === "F")!;
    expect(detail.text).toBe(filters.tag);
  });
  test("the danger plate's schedule: its symbol, its lines, its holes", () => {
    const danger = made.find((x) => x.lines[0]?.text === "DANGER 400 V")!;
    expect(engravingText(danger)).toBe("Symbol: electricity. DANGER 400 V / ISOLATE BEFORE OPENING");
    expect(heightsText(danger)).toBe("10; 7");
    expect([danger.fixing, cutoutsText(danger)]).toEqual(["2 holes", "none"]);
    expect(find(danger.tag).w).toBe(240);
  });
});
