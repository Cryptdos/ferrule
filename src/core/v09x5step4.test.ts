/** v0.9.x5 step 4: the plates' steps show their holes (E169), and a small part is numbered from outside (E170). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, placeNumbers, PACK_NO_R, type PackItem, type PackPage } from "./buildpack";
import type { Project } from "./model";
import { plateHoles } from "./plates";

const p = buildKs01(null).project;
const cp = buildCp02(null).project;
const pages = buildPack(p);
const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E169: the label plate steps show their holes; a plate with none says Adhesive", () => {
  const steps = pages.filter((q) => q.fit && q.items.some((it) => it.heavy && it.kind === "label"));
  const item = (q: Project, id: string) => q.pages.flatMap((x) => x.gaItems ?? []).find((it) => it.id === id)!;
  test("each plate's holes drawn where they're marked, its line saying what's in them; one with none dashed", () => {
    let stuck = 0;
    for (const q of steps)
      q.items.filter((it) => it.heavy && it.kind === "label").forEach((it) => {
        const inside = q.of === "Door: inside";
        const hs = plateHoles(item(p, it.id), inside);
        expect((it.holes ?? []).length).toBe(hs.at.length);
        expect(!!it.stuck).toBe(hs.at.length === 0);
        // On its line, or once over them where it's most of the piece's (v0.9 E905).
        const own = /^Label plate [^,]* mm(?:, (.*))?$/.exec(q.fit!.lines.find((l) => l.line.row.id === it.id)!.line.row.what)![1];
        const fixed = own ?? q.fit!.held!.replace(/^Each plate (with )?/, "");
        if (it.stuck) {
          stuck++;
          expect(fixed).toMatch(/^adhesive/);
        } else if (hs.d === 3.2) expect(fixed).toBe(`${hs.at.length} × push rivet Ø3.2`);
        else expect(fixed).toBe(`${hs.at.length} fixings to suit Ø${hs.d}`);
        for (const [x, y] of it.holes ?? []) expect(x > it.x && x < it.x + it.w && y > it.y && y < it.y + it.h).toBe(true);
      });
    expect(stuck).toBeGreaterThan(2);
    expect(steps.some((q) => q.fit!.lines.some((l) => l.line.row.what.includes("Ø4")))).toBe(true);
  });
  test("drawn: the holes as circles, a stuck-on plate dashed", () => {
    expect(print).toContain("{#each it.holes ?? [] as h, i (i)}");
    expect(print).toContain("stroke-dasharray={it.stuck ?");
  });
  test("nothing in a step's box is cut short: a long name goes on two lines", () => {
    for (const { line } of pages.flatMap((q) => q.fit?.lines ?? [])) {
      expect(line.what.join(" ")).toBe(line.row.what);
      expect(line.words.join(" ")).toBe([line.row.tag, line.row.words].filter(Boolean).join(" · "));
    }
    expect(pages.flatMap((q) => q.fit?.lines ?? []).some((l) => l.line.what.length > 1)).toBe(true);
    expect(print).not.toContain("clip(v, ");
  });
});

/** Every number on a page, in page mm, with its part and what it's placed as. */
const scale = (q: PackPage) => Math.min(131 / q.area!.w, 152 / q.area!.h);
const gap = (pt: [number, number], it: PackItem, k: number) => Math.hypot(Math.max(it.x * k - pt[0], 0, pt[0] - (it.x + it.w) * k), Math.max(it.y * k - pt[1], 0, pt[1] - (it.y + it.h) * k));

describe("v0.9 E170: a small part is numbered from outside, with an arrow", () => {
  test("on every fitting step of KS-01 and CP-02: no number over another, over a small part, or over a hole or a fixing", () => {
    let beside = 0;
    for (const q of [...pages, ...buildPack(cp)].filter((x) => x.area && x.items.some((it) => it.no !== undefined))) {
      const k = scale(q);
      const nos = placeNumbers(q.items, k, q.area!);
      const numbered = q.items.filter((it) => it.no !== undefined);
      expect(nos.size).toBe(numbered.length);
      const at = numbered.map((it) => nos.get(it.id)!.at.map((v) => v * k) as [number, number]);
      numbered.forEach((it, i) => {
        const n = nos.get(it.id)!;
        const small = Math.min(it.w, it.h) * k < 2 * PACK_NO_R + 0.4;
        if (n.arrow) {
          beside++;
          // Clear of every part of the step, its arrow ending at its own part's edge.
          for (const o of q.items.filter((x) => x.heavy)) expect(gap(at[i]!, o, k)).toBeGreaterThanOrEqual(PACK_NO_R);
          expect(gap(n.arrow.to.map((v) => v * k) as [number, number], it, k)).toBeLessThan(0.3);
        } else {
          expect(small).toBe(false);
          for (const m of [...(it.holes ?? []), ...(it.fixings ?? [])]) expect(Math.hypot(m[0] * k - at[i]![0], m[1] * k - at[i]![1])).toBeGreaterThan(PACK_NO_R);
        }
        at.forEach((o, j) => j !== i && expect(Math.hypot(o[0] - at[i]![0], o[1] - at[i]![1])).toBeGreaterThanOrEqual(2 * PACK_NO_R));
      });
    }
    expect(beside).toBeGreaterThan(40);
  });
  test("a small plate beside it to the right, as the sketch has it; a big one over its middle", () => {
    const item = (id: string, x: number, y: number, w: number, h: number, no: number): PackItem => ({ id, kind: "label", x, y, w, h, heavy: true, no });
    const nos = placeNumbers([item("big", 0, 0, 240, 60, 1), item("small", 0, 100, 40, 12, 2)], 0.15, { w: 600, h: 800 });
    expect(nos.get("big")).toEqual({ at: [120, 30] });
    const s = nos.get("small")!;
    expect(s.at[0]).toBeGreaterThan(40 + PACK_NO_R / 0.15);
    expect(s.at[1]).toBeCloseTo(106, 5);
    expect(s.arrow!.to[0]).toBeLessThan(s.arrow!.from[0]);
  });
  test("drawn over everything, with its line and its head", () => {
    expect(print).toContain("placeNumbers(pg.items, f.k, pg.area, pg.runs ?");
    expect(print).toContain('<line class="noline"');
  });
});
