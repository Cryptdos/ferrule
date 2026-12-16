import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { depthOf, enclosureBoxes } from "./ga";
import { FORMAT_VERSION } from "./model";
import { setTrunkingDepth } from "./ops";
import { GUESS_DEPTH, panel3d } from "./panel3d";
import { cutList } from "./schedules";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

// v0.9 E18: the panel in 3D, in blocks, to look at.
describe("v0.9 E18: the panel in 3D, in blocks", () => {
  const { project: ks } = buildKs01(null);
  const plate = ks.pages.find((p) => p.surface && p.ga?.view === "backplate")!;
  const m = panel3d(ks, plate)!;
  test("the enclosure at its depth; each part a block of its size on its surface, its depth or a stand-in, dashed", () => {
    expect([m.w, m.h, m.d, m.depthSet]).toEqual([400, 500, 250, true]);
    for (const b of m.blocks) {
      expect(b.x[1]).toBeGreaterThan(b.x[0]);
      expect(b.y[1]).toBeGreaterThan(b.y[0]);
      expect(b.z[1]).toBeGreaterThan(b.z[0]);
    }
    // A backplate part with its device's depth, from the plate out; one with none at the stand-in, guessed.
    const known = m.blocks.find((b) => !b.door && b.kind === "device" && !b.guessed)!;
    expect(known.z[0]).toBe(0);
    const guessed = m.blocks.find((b) => !b.door && b.kind === "device" && b.guessed)!;
    expect(guessed.z).toEqual([0, GUESS_DEPTH.device]);
    expect(m.blocks.filter((b) => b.kind === "trunking").every((b) => b.guessed && b.z[1] === GUESS_DEPTH.trunking)).toBe(true);
  });
  test("the door's parts behind its face; the fan on the right side, against its wall", () => {
    const door = m.blocks.filter((b) => b.door);
    expect(door.length).toBeGreaterThan(0);
    for (const b of door.filter((x) => x.kind === "device")) expect(b.z[1]).toBeGreaterThanOrEqual(m.d);
    expect(m.door).toMatchObject({ w: 400, h: 500, hinge: "left" });
    const fan = m.blocks.find((b) => b.name.startsWith("M29-33"))!;
    expect(fan.x).toEqual([400 - 80, 400]);
  });
  test("the isolator's handle on the door's face, its shaft back to its body on the plate", () => {
    const handle = m.blocks.find((b) => b.kind === "handle")!;
    expect(handle.z).toEqual([m.d, m.d + 25]);
    const shaft = m.blocks.find((b) => b.kind === "shaft")!;
    expect(shaft.z[1]).toBe(m.d);
    expect(shaft.guessed).toBeUndefined();
    const cx = (handle.x[0] + handle.x[1]) / 2;
    expect((shaft.x[0] + shaft.x[1]) / 2).toBeCloseTo(cx, 5);
  });
  test("no depth set: the enclosure at a stand-in, said so", () => {
    const { project: cp } = buildCp01(null);
    const p = cp.pages.find((x) => x.surface && x.ga?.view === "backplate")!;
    const c = panel3d(cp, p)!;
    expect(c.depthSet).toBe(false);
    expect(c.d).toBe(GUESS_DEPTH.enclosure);
  });
  test("trunking's depth, set beside its width: the cut list's 40 × 60, the 3D block, the clash; kept in the file", () => {
    const p = structuredClone(ks);
    const pl = p.pages.find((x) => x.id === plate.id)!;
    const run = pl.gaItems!.find((it) => it.kind === "trunking" && !it.upright)!;
    setTrunkingDepth(p, pl.id, run.id, 60);
    expect(depthOf(p, run)).toBe(60);
    expect(cutList(p).totals.some((r) => r.section === "Trunking 40 × 60")).toBe(true);
    expect(panel3d(p, pl)!.blocks.find((b) => b.id === run.id)!.guessed).toBeUndefined();
    expect(enclosureBoxes(p, pl)!.backplate.some((b) => b.it.id === run.id)).toBe(true);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.find((x) => x.id === pl.id)!.gaItems!.find((it) => it.id === run.id)!.depth).toBe(60);
    setTrunkingDepth(p, pl.id, run.id, null);
    expect(depthOf(p, run)).toBeNull();
    expect(() => setTrunkingDepth(p, pl.id, run.id, -5)).toThrow();
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(91);
  });
  test("3D… on Layout's bar; three.js loaded only when it opens; walls by a slider, the door shut or open", () => {
    expect(src("web/components/EditorView.svelte")).toContain(">3D…</button>");
    const w = src("web/components/Panel3dWindow.svelte");
    expect(w).toContain('await import("three")');
    expect(w).toContain('type="range" min="0" max="1"');
    expect(w).toContain(">Door open</button>");
    expect(src("web/components/GaProps.svelte")).toContain("setTrunkingDepth(p, ip.id, one.id");
  });
});
