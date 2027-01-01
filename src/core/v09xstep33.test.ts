import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { depthOf, enclosureBoxes } from "./ga";
import { FORMAT_VERSION } from "./model";
import { setTrunkingDepth } from "./ops";
import { GUESS_DEPTH, PROUD, panel3d } from "./panel3d";
import { USUAL_DEPTH } from "./partmodels";
import { cutList } from "./schedules";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// v0.9 E18: the panel in 3D, in blocks, to look at.
describe("v0.9 E18: the panel in 3D, in blocks", () => {
  const { project: ks } = buildKs01(null);
  const plate = ks.pages.find((p) => p.surface && p.title === "Backplate C2")!;
  const m = panel3d(ks, plate)!;
  test("the enclosure at its depth; each part a block of its size on its surface, its depth or a stand-in, dashed", () => {
    expect([m.w, m.h, m.d, m.depthSet]).toEqual([900, 1040, 250, true]);
    for (const b of m.blocks) {
      expect(b.x[1]).toBeGreaterThan(b.x[0]);
      expect(b.y[1]).toBeGreaterThan(b.y[0]);
      expect(b.z[1]).toBeGreaterThan(b.z[0]);
    }
    // A backplate part with its device's depth, from the plate out; one with none at the stand-in, guessed.
    const known = m.blocks.find((b) => !b.door && b.kind === "device" && !b.guessed)!;
    expect([m.off, known.z[0]]).toEqual([51, 51]);
    // One with a model stands at its kind's usual depth (v0.9 E154); a box at the one stand-in.
    // A strip, by its name: its blocks are its rail's since v0.9 E397, put in after the plate's parts; known since v0.9
    // E453, its tallest block's top from their anatomy, where it stood at its kind's usual depth, guessed.
    const strip = m.blocks.find((b) => !b.door && b.kind === "device" && b.name.endsWith(": Terminal strip"))!;
    expect(strip.guessed).toBeUndefined();
    expect(strip.z[0]).toBe(m.off);
    expect(strip.z[1] - strip.z[0]).not.toBe(USUAL_DEPTH.strip!);
    expect(strip.z[1] - strip.z[0]).toBeGreaterThan(30);
    expect(GUESS_DEPTH.device).toBe(40);
    // Trunking at its depth where one's set (the runs under PAN1's 60, v0.9 E934), else at the stand-in, dashed.
    const runs = m.blocks.filter((b) => b.kind === "trunking" && b.z[0] === m.off);
    const deep = new Map(ks.pages.flatMap((x) => (x.gaItems ?? []).map((it) => [it.id, it.depth] as const)));
    expect(new Set(runs.map((b) => !!b.guessed))).toEqual(new Set([true, false]));
    for (const b of runs) expect([b.name, b.guessed, b.z[1]]).toEqual([b.name, deep.get(b.id) ? undefined : true, m.off + (deep.get(b.id) ?? GUESS_DEPTH.trunking)]);
  });
  test("the door's parts behind its face; the fan on the right side, against its wall", () => {
    const door = m.blocks.filter((b) => b.door);
    expect(door.length).toBeGreaterThan(0);
    for (const b of door.filter((x) => x.kind === "device")) expect(b.z[1]).toBeGreaterThanOrEqual(m.d);
    expect(m.door).toMatchObject({ w: 900, h: 1040, hinge: "left" });
    const fan = m.blocks.find((b) => b.name.startsWith("M29-33"))!;
    expect(fan.x).toEqual([900 - 80, 900]);
  });
  test("the isolator's handle on the door's face, its shaft back to its body on the plate", () => {
    const handle = m.blocks.find((b) => b.kind === "handle")!;
    // From the door's face, its sheet 2 mm thick (v0.9 E127): KS-01's is a lever.
    expect(handle.z).toEqual([m.d + 2, m.d + 2 + PROUD.lever]);
    const shaft = m.blocks.find((b) => b.kind === "shaft")!;
    expect(shaft.z[1]).toBe(m.d + 2);
    expect(shaft.guessed).toBeUndefined();
    const cx = (handle.x[0] + handle.x[1]) / 2;
    expect((shaft.x[0] + shaft.x[1]) / 2).toBeCloseTo(cx, 5);
  });
  test("a panel always has its depth (v0.9 E85): CP-01's is its own, never a stand-in", () => {
    const c = panel3d(buildCp01(null).project)!;
    expect([c.depthSet, c.d]).toEqual([true, 300]);
  });
  test("trunking's depth, set beside its width: the cut list's 40 × 60, the 3D block, the clash; kept in the file", () => {
    const p = structuredClone(ks);
    const pl = p.pages.find((x) => x.id === plate.id)!;
    const run = pl.gaItems!.find((it) => it.kind === "trunking" && !it.upright)!;
    setTrunkingDepth(p, pl.id, run.id, 60);
    expect(depthOf(p, run)).toBe(60);
    expect(cutList(p).totals.some((r) => r.section === "Trunking 40 wide × 60 deep")).toBe(true);
    expect(panel3d(p, pl)!.blocks.find((b) => b.id === run.id)!.guessed).toBeUndefined();
    expect(enclosureBoxes(p, pl)!.backplate.some((b) => b.it.id === run.id)).toBe(true);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === pl.id)!.gaItems!.find((it) => it.id === run.id)!.depth).toBe(60);
    setTrunkingDepth(p, pl.id, run.id, null);
    expect(depthOf(p, run)).toBeNull();
    expect(() => setTrunkingDepth(p, pl.id, run.id, -5)).toThrow();
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(91);
  });
  test("3D… on Layout's bar; three.js loaded only when it opens, or as its button's pointed at (v0.9 E883); walls by a slider, the door shut or open", () => {
    expect(src("web/components/EditorView.svelte")).toContain(">3D…</button>");
    const w = src("web/components/Panel3dWindow.svelte");
    expect(src("web/scene3d.ts")).toContain('import("three")');
    expect(w).toContain('type="range" min="0" max="1"');
    expect(w).toContain(">Door open</button>");
    // A trunking's *Depth* row (v0.9 E414: the grid's).
    expect(src("web/components/GaProps.svelte")).toContain('return setTrunkingDepth(p, pid, it.id, value === "" ? null : n);');
  });
});
