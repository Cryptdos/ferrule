/** v0.9.x7 PR 6: a label plate's text split above and below its cut-out (v0.9 E287). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { plateCutBand } from "./ga";
import { newProject, TEXT_PLACES, type Project } from "./model";
import { addElement, addGaItem, addPage, ensurePanel, setPanelSize, updateGaItem } from "./ops";
import { platesToMake } from "./platemake";
import { fitPlateWords, plateLinesLayout, splitWords } from "./plates";
import { panel3d } from "./panel3d";
import { parseProject } from "./validate";
import { textWidth } from "./textwidth";

/** A door with a lamp on a plate of its own under it, its text split. */
function door() {
  const p: Project = newProject("t");
  ensurePanel(p);
  setPanelSize(p, { w: 600, h: 800, d: 250 });
  const sheet = addPage(p, "Lamps");
  const lamp = addElement(p, sheet.id, "lamp", [20, 20], { label: "RUN" });
  const front = p.pages.find((x) => x.ga?.view === "door-front")!;
  const pl = addGaItem(p, front.id, { kind: "label", x: 100, y: 100, w: 60, h: 80, text: "PUMP\n\nRUNNING", textMm: 5 });
  updateGaItem(p, front.id, pl.id, { textAt: "split" });
  addGaItem(p, front.id, { kind: "device", x: 119, y: 129, w: 22, h: 22, refs: [lamp.id] });
  return { p, front, pl };
}

describe("v0.9 E287: a label plate's text split above and below its cut-out", () => {
  test("Split, one more place: a blank line marks it, or its first line goes above; the blank line isn't engraved", () => {
    expect(TEXT_PLACES).toContain("split");
    expect(splitWords(["PUMP", "", "RUNNING"])).toEqual({ above: ["PUMP"], below: ["RUNNING"] });
    expect(splitWords(["ONE", "TWO", "", "THREE"])).toEqual({ above: ["ONE", "TWO"], below: ["THREE"] });
    expect(splitWords(["FIRST", "SECOND", "THIRD"])).toEqual({ above: ["FIRST"], below: ["SECOND", "THIRD"] });
    const f = fitPlateWords({ textAt: "split", textMm: 5 }, ["ONE", "TWO", "", "THREE"], { w: 60, h: 80 }, textWidth);
    expect([f.lines, f.above]).toEqual([["ONE", "TWO", "THREE"], 2]);
  });
  test("above its cut-out and below it, each midway between the cut-out's edge and the plate's; with none, at its top and its foot", () => {
    const box = { x: 0, y: 0, w: 60, h: 80 };
    const cut = plateLinesLayout("split", box, [5, 5], 2.5, { above: 1, band: { top: 30, bottom: 50 } });
    expect(cut.ys).toEqual([15, 65]);
    expect(cut.anchor).toBe("middle");
    const bare = plateLinesLayout("split", box, [5, 5], 2.5, { above: 1, band: null });
    expect(bare.ys).toEqual([5, 75]);
  });
  test("the cut-out's band from what goes through the plate; in 3D and as made, the words split round it", () => {
    const { p, front, pl } = door();
    expect(plateCutBand(p, front, pl)).toEqual({ top: 40 - 11.15, bottom: 40 + 11.15 });
    const made = platesToMake(p).find((m) => m.lines.some((l) => l.text === "PUMP"))!;
    const [pump, run] = ["PUMP", "RUNNING"].map((t) => made.lines.find((l) => l.text === t)!);
    expect(pump.at[1]).toBeLessThan(28.85);
    expect(run.at[1]).toBeGreaterThan(51.15);
    expect(made.lines.some((l) => l.text === "")).toBe(false);
    const v = panel3d(p)!;
    const block = v.blocks.find((b) => b.id === pl.id)!;
    const words = block.model!.filter((s) => s.t === "text").map((s) => (s as { s: string }).s);
    expect(words).toContain("PUMP");
    expect(words).toContain("RUNNING");
  });
  test("kept by a save; Properties has Split with its help dot", () => {
    const { p, front, pl } = door();
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === front.id)!.gaItems!.find((x) => x.id === pl.id)!.textAt).toBe("split");
    const g = readFileSync("src/web/components/GaProps.svelte", "utf8");
    // Beside the plate's nine places in its *Text position* row (v0.9 E414: held in the grid), its help the row's why.
    expect(g).toContain('<button class="split" class:on={it.textAt === "split"} onclick={() => editor.apply((p) => updateGaItem(p, ip.id, it.id, { textAt: "split" }))}>Split</button>');
    expect(g).toContain("A blank line in its text marks where it's split");
  });
  test("KS-01: LP31, CAUTION at its top and TWO SUPPLIES at its foot, with no cut-out", () => {
    const { project: p } = buildKs01(null);
    const made = platesToMake(p).find((m) => m.lines.some((l) => l.text === "CAUTION"))!;
    const [a, b] = ["CAUTION", "TWO SUPPLIES"].map((t) => made.lines.find((l) => l.text === t)!);
    expect(a.at[1]).toBeLessThan(15);
    expect(b.at[1]).toBeGreaterThan(15);
  });
});
