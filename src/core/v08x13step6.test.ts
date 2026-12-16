/** v0.8.x13 step 6: the export and what it draws (E308, E309, E310, E311). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { platesToMake } from "./platemake";
import { cutoutLabel, ordinates, plateNote, textCentred, wordBlocks, CENTRE_ARM, PLATES_BOTTOM } from "./platesheet";
import { titleBlock } from "./titleblock";
import { TITLE_BLOCK_MM } from "./geometry";

const { project } = buildKs01(null);
const made = platesToMake(project);
const legendOf = (word: string) => made.find((p) => p.kind === "legend" && p.lines.some((l) => l.text === word))!;

describe("E308: a cut-out's Ø clear of its centre mark", () => {
  test("in a big hole, up and right of the mark, past its arms", () => {
    const at = cutoutLabel({ at: [30, 30], d: 30 }, 1, "Ø30");
    expect(at.leader).toBeUndefined();
    expect(at.x - 30).toBeGreaterThan(CENTRE_ARM);
    expect(30 - at.y).toBeGreaterThan(CENTRE_ARM);
  });
  test("in a small one drawn small, outside on a short leader from its edge", () => {
    const at = cutoutLabel({ at: [20, 20], d: 22.3 }, 1 / 5, "Ø22.3");
    expect(at.leader).toBeDefined();
    expect(at.x).toBeGreaterThan(20 / 5 + (22.3 / 5 / 2) * Math.SQRT1_2);
  });
});

describe("E309: a plate's words where the export says, and it says", () => {
  test("through a plate, the words midway between the hole's edge and the plate's, on every side", () => {
    for (const side of ["ABOVE", "BELOW", "LEFT", "RIGHT"]) {
      const p = legendOf(side);
      const c = p.cutouts[0]!;
      const r = c.d! / 2;
      const w = wordBlocks(p)[0]!;
      if (side === "ABOVE") expect(w.y).toBeCloseTo((c.at[1] - r) / 2, 1);
      if (side === "BELOW") expect(w.y).toBeCloseTo((c.at[1] + r + p.h) / 2, 1);
      if (side === "LEFT") expect(w.x).toBeCloseTo((c.at[0] - r) / 2, 1);
      if (side === "RIGHT") expect(w.x).toBeCloseTo((c.at[0] + r + p.w) / 2, 1);
    }
  });
  test("each block of words is dimensioned to its middle", () => {
    const p = legendOf("BELOW");
    const w = wordBlocks(p)[0]!;
    const o = ordinates(p);
    expect(o.xs).toContain(Math.round(w.x * 10) / 10);
    expect(o.ys).toContain(Math.round(w.y * 10) / 10);
  });
  test("words centred both ways carry no ticks; the note says so", () => {
    // NOT THROUGH's plate without v0.9 E27's symbol and size (its words then sit right of its symbol, not centred).
    const plain = structuredClone(project);
    for (const pg of plain.pages) for (const it of pg.gaItems ?? []) if (it.legendPlate?.symbol) it.legendPlate = { colour: it.legendPlate.colour, fixing: it.legendPlate.fixing };
    const p = platesToMake(plain).find((x) => x.kind === "legend" && x.lines.some((l) => l.text === "NOT THROUGH"))!;
    expect(textCentred(p)).toBe(true);
    expect(ordinates(p).ys.filter((y) => y > 0 && y < p.h).length).toBe(1);
    expect(plateNote(p)).toContain("text centred");
  });
});

describe("E310: a selector's words read level", () => {
  test("every selector's words, on the door and in the export, are level, its ticks along each position", () => {
    for (const p of made) for (const c of p.captions) expect(c.angle ?? 0).toBe(0);
  });
});

describe("E311, turned round by E385: the export's head has the set's details, with no title block at its foot", () => {
  test("plates run down to the border's margin, below where a title block would start", () => {
    expect(PLATES_BOTTOM).toBeGreaterThan(TITLE_BLOCK_MM.y);
    void titleBlock;
  });
});

describe("E310: two, three and four positions, level, clear of the switch and each other", () => {
  const { selectorPlate } = require("./ga") as typeof import("./ga");
  const { newProject } = require("./model") as typeof import("./model");
  const { addElement, addGaItem, addGaPage } = require("./ops") as typeof import("./ops");
  const plateFor = (params: Record<string, string | number>) => {
    const p = newProject("x");
    const ga = addGaPage(p, "Door", { scale: 5, enclosure: { w: 400, h: 500 }, view: "door-front" });
    const sel = addElement(p, p.pages[0]!.id, "selector", [10, 10], { label: "SPEED", params });
    const it = addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 22, refs: [sel.id] });
    return { sp: selectorPlate(p, p.pages.find((x) => x.id === ga.id)!, it, 4)!, it };
  };
  test("four: the outer two beside the switch, the inner two over it, none over another", () => {
    const { sp, it } = plateFor({ positions: "4", pos0: "OFF", pos1: "LOW", pos2: "MED", pos3: "HIGH" });
    const ys = sp.words.map((w) => w.at[1]);
    expect(sp.words.every((w) => w.angle === 0)).toBe(true);
    expect(ys[0]).toBeGreaterThan(ys[1]!);
    expect(ys[3]).toBeGreaterThan(ys[2]!);
    expect(sp.words[0]!.at[0]).toBeLessThan(it.x);
    expect(sp.words[3]!.at[0]).toBeGreaterThan(it.x + it.w);
  });
  test("words too long to sit beside each other go onto two lines before the plate grows", () => {
    const { sp } = plateFor({ positions: "3", pos0: "HAND CONTROL", pos1: "OFF", pos2: "AUTO CONTROL" });
    expect(sp.words.length).toBeGreaterThan(3);
    expect(sp.words.map((w) => w.text)).toContain("CONTROL");
  });
});
