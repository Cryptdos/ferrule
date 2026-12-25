/** v0.9.x5 step 8: the pan assembly (E185 ways odd on the left, even on the right; E186 shown from the start, and on the 3D model; E208 its ways and lines on its busbar's cover). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { updateDistribution } from "./ops";
import { PAN_COVER, PAN_START, barHole, barSaid, lineAt, numberAt, panOf, panParts, panSize, panWays, type PanSpec } from "./pan";
import { panel3d } from "./panel3d";
import { PAN_COLOURS, panModel } from "./partmodels";
import { displayTag, elementTexts } from "./tags";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const parts = (o: Partial<PanSpec> = {}) => {
  const s = { ...PAN_START, ...o };
  const z = panSize(s);
  return { s, z, p: panParts(s, z.w, z.h) };
};

describe("v0.9 E185: a pan's ways are numbered odd on the left, even on the right", () => {
  test("1 at the top left, 2 at the top right, to the last, on boards of any size", () => {
    for (const ways of [1, 2, 7, 8, 12]) {
      const { p } = parts({ ways });
      const first = p.poles.filter((q) => q.line === 0);
      expect(first.map((q) => q.way)).toEqual(Array.from({ length: ways }, (_, i) => i + 1));
      for (const q of first) {
        expect(q.side).toBe(q.way % 2 ? "left" : "right");
        expect(q.y).toBe(first[0]!.y + Math.floor((q.way - 1) / 2) * 54);
      }
    }
  });
  test("the bars' holes don't move: 1L1 is 1 and 2TP 4; 1 to 12 on the left bar, 13 to 24 on the right", () => {
    const { s } = parts();
    expect([barHole(s, 1, 0), barHole(s, 1, 2), barHole(s, 2, 0), barHole(s, 5, 0)]).toEqual([1, 3, 4, 13]);
    // A way's side isn't its bar: 2 is on the right, its hole on the left one.
    expect(barSaid(s, barHole(s, 2, 0))).toBe("N and E: left bar, hole 4");
    expect(barSaid(s, 12)).toBe("N and E: left bar, hole 12");
    expect(barSaid(s, 13)).toBe("N and E: right bar, hole 13");
  });
  test("one bar, none, or bars unlike each other: each said as it is", () => {
    expect(barSaid({ ...PAN_START, nBars: 1, eBars: 1, nHoles: 24, eHoles: 24 }, 13)).toBe("N and E: hole 13");
    expect(barSaid({ ...PAN_START, nBars: 1, nHoles: 24 }, 13)).toBe("N: hole 13; E: right bar, hole 13");
    expect(barSaid({ ...PAN_START, nBars: 0 }, 4)).toBe("E: left bar, hole 4");
    expect(barSaid(PAN_START, 30)).toBe("N and E: hole 30, past the end of its bars");
  });
  test("Properties says a breaker's bar and hole", () => {
    // Its row, *On*, its bar and hole its why (v0.9 E414: the grid's).
    expect(read("web/components/Props.svelte")).toContain('add({ id: "panOn", category: c, label: "On", value: `${panName(on.asm)} at ${on.name}`, editor: { kind: "read" }, why: `${barSaid(panOf(proj, on.asm), on.hole)}.` });');
  });
  test("KS-01's PAN1: 2TP on the right, 5TP on the left, third down", () => {
    const { project: p, ga } = buildKs01(null);
    const plate = p.pages.find((x) => x.gaItems?.some((it) => it.id === ga.pan!.id))!;
    const at = (name: string) => {
      const [id] = [...panWays(p)].find(([, w]) => w.name === name)!;
      const it = plate.gaItems!.find((x) => x.refs?.includes(id))!;
      return { x: it.x + it.w / 2 - ga.pan!.x, y: it.y + it.h / 2 - ga.pan!.y };
    };
    const mid = ga.pan!.w / 2;
    expect(at("1L1").x).toBeLessThan(mid);
    expect(at("2TP").x).toBeGreaterThan(mid);
    expect(at("5TP").x).toBeLessThan(mid);
    expect(at("5TP").y).toBeGreaterThan(at("2TP").y + 100);
  });
});

describe("v0.9 E186: pan ways shown from the start, and on the 3D model", () => {
  test("on in a new project, kept either way by a save; one that hadn't it stays without", () => {
    const p = newProject("t");
    expect(p.showPanWays).toBe(true);
    const back = (q: object) => parseProject(JSON.parse(JSON.stringify(q)));
    expect(back(p).showPanWays).toBe(true);
    const { showPanWays: _, ...off } = p;
    expect(back(off).showPanWays).toBeUndefined();
    const { project: ks } = buildKs01(null);
    const [id, w] = [...panWays(ks)][0]!;
    const el = ks.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!;
    expect(elementTexts(el, ks).tag).toBe(`${displayTag(el, ks)} · ${w.name}`);
    expect(read("core/pan.ts")).toContain("Odds down the left, evens down the right");
  });
  test("a project with no pan is asked nothing: a placed pan with no device is as one starts", () => {
    expect(panOf(newProject("t"), { device: undefined } as never)).toEqual(PAN_START);
  });
});

describe("v0.9 E208: a pan's ways and lines are on its busbar's cover", () => {
  const words = (o: Partial<PanSpec> = {}) => {
    const { s, z, p } = parts(o);
    const m = panModel({ w: z.w, h: z.h, d: 36 }, s, p);
    return { s, p, m, texts: m.flatMap((x) => (x.t === "text" ? [x] : [])) };
  };
  test("between the ways, over the busbar: the ways come up to it either side", () => {
    const { p } = parts();
    expect([p.cover.w, p.cover.x + p.cover.w / 2]).toEqual([PAN_COVER, p.bus.x + p.bus.w / 2]);
    expect(p.cover.w).toBeGreaterThan(p.bus.w);
    for (const q of p.poles) expect(q.side === "left" ? q.x + q.w : q.x).toBe(q.side === "left" ? p.cover.x : p.cover.x + p.cover.w);
  });
  test("each way's number each side of its middle, level with its way; each pole's line at its edge by the way", () => {
    const { s, p, texts } = words();
    const c = p.cover;
    const numbers = texts.filter((t) => /^\d/.test(t.s));
    expect(numbers.map((t) => t.s)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    for (const t of numbers) {
      const way = Number(t.s);
      const q = p.poles.find((x) => x.way === way && x.line === 0)!;
      expect(t.at).toEqual(numberAt(s, c, q));
      expect(t.at[0] < c.x + c.w / 2).toBe(way % 2 === 1);
      expect(t.at[1]).toBe(q.y + 27);
    }
    const lines = texts.filter((t) => t.s.startsWith("L"));
    expect(lines.length).toBe(24);
    for (const [i, t] of lines.entries()) expect([t.s, t.at]).toEqual([`L${p.poles[i]!.line + 1}`, lineAt(c, p.poles[i]!)]);
    // All of it on the cover, so nothing on a way is over it (the neutral bars' N discs aside, v0.9 E371).
    for (const t of texts.filter((x) => x.s !== "N")) expect(t.at[0] > c.x && t.at[0] < c.x + c.w && t.at[1] > c.y && t.at[1] < c.y + c.h).toBe(true);
  });
  test("a board of single-pole ways has its numbers and no lines", () => {
    expect(words({ poles: 1, ways: 12 }).texts.map((t) => t.s).filter((t) => t !== "N")).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)));
  });
  test("its lines are in the colours of what feeds it, or brown, black and grey where nothing says", () => {
    const tags = (k: ReturnType<typeof buildKs01>) => {
      const b = panel3d(k.project)!.blocks.find((x) => x.kind === "assembly")!;
      const at = lineAt(panParts(PAN_START, k.ga.pan!.w, k.ga.pan!.h).cover, parts().p.poles[0]!)[0];
      return b.model!.flatMap((x) => (x.t === "box" && x.z[0] === 48 && Math.abs((x.x[0] + x.x[1]) / 2 - at) < 0.01 ? [x.c] : [])).slice(0, 3);
    };
    const k = buildKs01(null);
    expect(tags(k)).toEqual([...PAN_COLOURS]);
    // The old colours, red, yellow and blue, on what its ways come off.
    ["Rd", "Ye", "Bu"].forEach((colour, i) => updateDistribution(k.project, k.project.distributions.find((d) => d.name === `PAN_L${i + 1}`)!.id, { colour }));
    expect(tags(k)).toEqual(["#b5271d", "#e2b41e", "#2b62b8"]);
  });
  test("the layout has the same, without the colours; too small for them on paper, the numbers go beside the ways", () => {
    const layer = read("web/components/GaLayer.svelte");
    expect(layer).toContain('<rect class="cover" {...at(pp.cover)} />');
    expect(layer).toContain("{@const inside = !!screen || wr >= SMALLEST}");
    expect(layer).toContain("{#if s.poles === 3 && (screen ? ls >= 5 * screen : lr >= SMALLEST)}");
  });
});
