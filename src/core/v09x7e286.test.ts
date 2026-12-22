/** v0.9.x7 PR 6: the second device label, on the trunking above to start, and drawn (v0.9 E286). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { deviceLabels, secondLabels } from "./devicelabels";
import { layoutRules, panelPlates } from "./ga";
import { newProject, type Project } from "./model";
import { addGaDevice, addGaItem, ensurePanel, setLayoutRules, setPanelSize } from "./ops";
import { railDrawn } from "./packpages";
import { panel3d } from "./panel3d";
import { textWidth } from "./textwidth";

/** A plate with two rows, a run over each; an upright run past the lower row's end, and a short run across to its right. */
function plate() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 800, h: 1000, d: 300 });
  const pg = panelPlates(p)[0]!;
  const runA = addGaItem(p, pg.id, { kind: "trunking", x: 20, y: 20, w: 300, h: 60 });
  const runB = addGaItem(p, pg.id, { kind: "trunking", x: 20, y: 300, w: 300, h: 60 });
  const up = addGaItem(p, pg.id, { kind: "trunking", x: 400, y: 380, w: 40, h: 400, upright: true });
  const runC = addGaItem(p, pg.id, { kind: "trunking", x: 600, y: 380, w: 160, h: 40 });
  const part = (tag: string, x: number, y: number, w = 40, h = 80) => addGaDevice(p, pg.id, { name: "Part", tag, x, y, w, h });
  return { p, pg, runA, runB, runC, up, part };
}

describe("v0.9 E286: the second device label, on the trunking above it, and drawn", () => {
  test("on the trunking to start, turning round E253's backplate; the backplate and None stay", () => {
    const { p } = plate();
    expect(layoutRules(p).secondLabel).toBe("trunking");
    const win = readFileSync("src/web/components/PanelWindow.svelte", "utf8");
    expect(win).toContain('<option value="trunking">On the trunking above it</option><option value="backplate">On the backplate above it</option><option value="none">None</option>');
  });
  test("a run labels what's below it, never above, even between two rows: the nearer above, where its middle is", () => {
    const { p, pg, runA, runB, part } = plate();
    const top = part("A1", 100, 120);
    const between = part("A2", 200, 200);
    const under = part("A3", 100, 400);
    // Its middle past the run's end: not under it.
    const past = part("A4", 330, 400);
    const at = (id: string) => secondLabels(p, pg).placed.find((l) => l.id === id);
    expect([at(top.id)?.run, at(between.id)?.run, at(under.id)?.run]).toEqual([runA.id, runA.id, runB.id]);
    expect(at(past.id)).toBeUndefined();
    expect(secondLabels(p, pg).none).toContain(past.id);
    // Centred over its device, near the lid's edge toward it.
    const l = at(under.id)!;
    expect([l.x + l.w / 2, l.y + l.h, l.up]).toEqual([120, 360 - 1.5, false]);
  });
  test("an upright run labels what's to its right, never its left, and only where there's no run above; turned along its lid", () => {
    const { p, pg, up, runC, part } = plate();
    const right = part("B1", 460, 500, 60, 90);
    const left = part("B2", 330, 600, 40, 80);
    const at = (id: string) => secondLabels(p, pg).placed.find((l) => l.id === id);
    expect(at(right.id)).toMatchObject({ run: up.id, up: true });
    // Its middle level with the device's, near the lid's edge toward it.
    const l = at(right.id)!;
    expect([l.y + l.h / 2, l.x + l.w]).toEqual([545, 440 - 1.5]);
    expect(at(left.id)).toBeUndefined();
    // One a device: a run above it wins over the upright one to its left.
    const both = part("B3", 620, 450, 40, 60);
    expect(at(both.id)).toMatchObject({ run: runC.id, up: false });
  });
  test("a run labels only the device next to it: one under another under a run has none, or the upright's beside it", () => {
    const { p, pg, runA, runC, up, part } = plate();
    const upper = part("D1", 100, 120);
    const lower = part("D2", 100, 210);
    const at = (id: string) => secondLabels(p, pg).placed.find((l) => l.id === id);
    expect(at(upper.id)?.run).toBe(runA.id);
    expect(at(lower.id)).toBeUndefined();
    expect(secondLabels(p, pg).none).toContain(lower.id);
    // Under one under runC, with the upright to its left and nothing between: it falls to the upright.
    const first = part("D3", 600, 450, 40, 60);
    const second = part("D4", 600, 520, 40, 60);
    expect(at(first.id)?.run).toBe(runC.id);
    expect(at(second.id)).toMatchObject({ run: up.id, up: true });
    expect(at(second.id)!.y + at(second.id)!.h / 2).toBe(550);
  });
  test("an upright run labels only the device beside it: the rest of a row with no run above have none, listed so", () => {
    const { p, pg, up, part } = plate();
    // A row along a rail at the upright's right, below runC's end, so with no run above any of them.
    const row = ["C1", "C2", "C3"].map((tag, i) => part(tag, 445 + i * 45, 650, 40, 80));
    const { placed, none } = secondLabels(p, pg);
    expect(placed.filter((l) => l.run === up.id).map((l) => l.tag)).toEqual(["C1"]);
    expect(none).toEqual(expect.arrayContaining([row[1]!.id, row[2]!.id]));
    // No two labels on one spot.
    for (const [i, a] of placed.entries()) for (const b of placed.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    // Nor on the fixtures'.
    for (const proj of [buildKs01(null).project, p]) {
      for (const page of proj.pages.filter((x) => x.surface)) {
        const ls = secondLabels(proj, page).placed;
        for (const [i, a] of ls.entries()) for (const b of ls.slice(i + 1)) expect(a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01).toBe(false);
      }
    }
  });
  test("no wider than its device, its tag fitted; on the backplate above it where Second label says so; None, none", () => {
    const { p, pg, part } = plate();
    const narrow = part("LONGTAG-123", 100, 400, 18, 80);
    const l = secondLabels(p, pg).placed.find((x) => x.id === narrow.id)!;
    expect(l.w).toBe(18);
    expect(textWidth(l.tag, l.mm)).toBeLessThanOrEqual(18);
    setLayoutRules(p, { secondLabel: "backplate" });
    const b = secondLabels(p, pg).placed.find((x) => x.id === narrow.id)!;
    expect([b.run, b.y + b.h, b.w]).toEqual([undefined, 398, 18]);
    setLayoutRules(p, { secondLabel: "none" });
    expect(secondLabels(p, pg)).toEqual({ placed: [], none: [] });
  });
  test("one with no run is listed so in Device labels, for the builder's judgement, and has none on its rail's picture", () => {
    const { project: p } = buildKs01(null);
    const labels = deviceLabels(p);
    expect(labels.filter((l) => l.where.endsWith("; second label: no run to put it on")).map((l) => l.tag)).toContain("R8-8");
    const alone = buildPack(p).flatMap((q) => (q.rail ? railDrawn(q.rail).parts : [])).filter((b) => b.part.alone);
    expect(alone.length).toBeGreaterThan(0);
    expect(alone.every((b) => !b.second)).toBe(true);
  });
  test("KS-01: drawn on the layout, on the lid of the run above, and in 3D on it", () => {
    const { project: p } = buildKs01(null);
    const c2 = panelPlates(p)[1]!;
    const placed = secondLabels(p, c2).placed;
    expect(placed.length).toBeGreaterThan(0);
    const v = panel3d(p)!;
    const tag2 = v.blocks.filter((b) => b.id.endsWith("#tag2"));
    expect(tag2.length).toBe(p.pages.filter((x) => x.surface).reduce((a, pg) => a + secondLabels(p, pg).placed.length, 0));
    // On a backplate's run: on its lid, as far out as the run is deep.
    const one = tag2.find((b) => b.id === `${placed[0]!.id}#tag2`)!;
    const run = v.blocks.find((b) => b.id === placed[0]!.run)!;
    expect(one.z[0]).toBeCloseTo(run.z[1], 6);
    expect(readFileSync("src/web/components/GaLayer.svelte", "utf8")).toContain('{#each secondLabels(project, page).placed as l (l.id + "tag2")}');
  });
});
