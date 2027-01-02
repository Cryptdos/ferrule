import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { setStripTurned } from "./ops";
import { panel3d, turnedBits } from "./panel3d";
import type { StripBit } from "./partmodels";
import { placedStrips, type PlacedStrip } from "./strips";
import { stripFieldSide, stripUp } from "./termdraw";
import { applyPlacedStripRow, placedStripRows } from "./termpage";
import { parseProject } from "./validate";
import { railFrame } from "../web/railframe";

// v0.9 E479: a strip's field side faces either way (ruled 18:30, turning round E413's B, where every strip was field side
// up). Set on the strip (*Field side*): an upright strip's left or right, a level one's top or bottom. Its blocks turn
// end for end with it, its markers with them, and its FIELD arrow points to it; its first block stays at the rail's start.
// Two upright strips back to back read F P | P F. In the layout, the 3D and the pack.
const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const ks = () => buildKs01(null).project;
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("v0.9 E479: a strip's field side either way", () => {
  test("its up is its field side, either way round: up or down a level rail, right or left on an upright one", () => {
    expect(stripUp(false)).toBe("up");
    expect(stripUp(true)).toBe("right");
    expect(stripUp(false, true)).toBe("down");
    expect(stripUp(true, true)).toBe("left");
    expect(stripFieldSide(true, true)).toBe("left");
  });

  test("Field side in its Properties: Top or Bottom on a level rail, Right or Left on an upright one; nothing along the rail moves", () => {
    const p = ks();
    const x0 = strip(p, "X0");
    const row = placedStripRows(p, x0).find((r) => r.id === "p.field")!;
    expect(row).toMatchObject({ category: "The strip", label: "Field side", value: "Top", from: "here" });
    expect(row.editor).toMatchObject({ kind: "select", options: [{ value: "Top", label: "Top" }, { value: "Bottom", label: "Bottom" }] });
    const at = x0.rs.at;
    const pieces = x0.rs.pieces.map((q) => q.id);
    applyPlacedStripRow(p, x0.page.id, x0.rail.id, "X0", "p.field", "Bottom");
    const turned = strip(p, "X0");
    expect(turned.rs.turned).toBe(true);
    expect(turned.rs.at).toBe(at);
    expect(turned.rs.pieces.map((q) => q.id)).toEqual(pieces);
    expect(placedStripRows(p, turned).find((r) => r.id === "p.field")!.value).toBe("Bottom");
    applyPlacedStripRow(p, x0.page.id, x0.rail.id, "X0", "p.field", "Top");
    expect(strip(p, "X0").rs.turned).toBeUndefined();
    expect(() => applyPlacedStripRow(p, x0.page.id, x0.rail.id, "X0", "p.field", "Sideways")).toThrow("Its field side is Top or Bottom on a level rail, Left or Right on an upright one");
    // An upright one: Right or Left.
    const x14 = strip(p, "X14");
    const up = placedStripRows(p, x14).find((r) => r.id === "p.field")!;
    expect(up.value).toBe("Left");
    expect(up.editor).toMatchObject({ options: [{ value: "Right" }, { value: "Left" }] });
    expect(up.why).toContain("F P | P F");
  });

  test("kept through a save and an open; only a true turned is", () => {
    const p = ks();
    const x14 = strip(p, "X14");
    const opened = parseProject(JSON.parse(JSON.stringify(p)));
    expect(strip(opened, "X14").rs.turned).toBe(true);
    expect(strip(opened, "X20").rs.turned).toBeUndefined();
    const raw = JSON.parse(JSON.stringify(p));
    for (const pg of raw.pages) for (const it of pg.gaItems ?? []) for (const rs of it.strips ?? []) if (rs.strip === "X14") rs.turned = "yes";
    expect(strip(parseProject(raw), "X14").rs.turned).toBeUndefined();
    setStripTurned(p, x14.page.id, x14.rail.id, "X14", false);
    expect(strip(p, "X14").rs.turned).toBeUndefined();
  });

  test("KS-01's case: X14 and X20 upright, back to back on the wall's right face, F P | P F, X14 turned; detail J of them", () => {
    const p = ks();
    const [a, b] = [strip(p, "X14"), strip(p, "X20")];
    expect(a.page.ga?.wall?.face).toBe("right");
    expect(b.page.id).toBe(a.page.id);
    expect([a.upright, b.upright]).toEqual([true, true]);
    // Back to back: X14 at the left, its field side at its left; X20 at the right, its field side at its right.
    expect(a.x + a.w).toBeLessThan(b.x);
    expect(stripUp(a.upright, !!a.rs.turned)).toBe("left");
    expect(stripUp(b.upright, !!b.rs.turned)).toBe("right");
    const det = (a.page.gaItems ?? []).find((i) => i.kind === "detail" && i.text === "F P | P F")!;
    expect(det.letter).toBe("J");
    const frame = p.pages.flatMap((pg) => (pg.gaItems ?? []).map((i) => ({ pg, i }))).find((x) => x.i.kind === "frame" && x.i.detail === det.id)!;
    expect(frame.pg.title).toBe("Details");
    expect(frame.i.zoom).toBe(0.5);
  });

  test("3D: a turned strip's model built the other way along and turned round, so its first block stays at the rail's start", () => {
    const bits: StripBit[] = [
      { kind: "clamp", w: 8, h: 40, levels: 1, type: "plain", says: "" },
      { kind: "block", w: 5, h: 45, levels: 1, type: "plain", says: "1", jump: [{ level: 0, first: true, last: false }] },
      { kind: "block", w: 5, h: 45, levels: 1, type: "plain", says: "2", jump: [{ level: 0, first: false, last: true }] },
      { kind: "plate", w: 1.5, h: 45, levels: 1, type: "plain", says: "" },
    ];
    const t = turnedBits(bits);
    expect(t.map((q) => q.kind)).toEqual(["plate", "block", "block", "clamp"]);
    expect(t.map((q) => q.says)).toEqual(["", "2", "1", ""]);
    expect(t[1]!.jump).toEqual([{ level: 0, first: true, last: false }]);
    expect(t[2]!.jump).toEqual([{ level: 0, first: false, last: true }]);
    // KS-01: X14 and X20 on the one wall, the same box across it, framed the other way round: X20's top (its field side)
    // to the wall's back, at the layout's right, X14's to its front, at its left.
    const p = ks();
    const m = panel3d(p)!;
    const by = (n: string) => m.blocks.find((q) => q.id === `strip:${strip(p, n).rail.id}:${n}`)!;
    const [a, b] = [by("X14"), by("X20")];
    const neg = (w: readonly number[]): number[] => w.map((k) => -k + 0);
    expect([...a.frame!.v]).toEqual(neg(b.frame!.v));
    expect([...a.frame!.u]).toEqual(neg(b.frame!.u));
    // A level one turned: its foot up the rail, the model's down pointing up the surface.
    const x0 = strip(p, "X0");
    const down = m.blocks.find((q) => q.id === `strip:${x0.rail.id}:X0`)!.frame!.v;
    setStripTurned(p, x0.page.id, x0.rail.id, "X0", true);
    const up = panel3d(p)!.blocks.find((q) => q.id === `strip:${x0.rail.id}:X0`)!.frame!.v;
    expect(up).toEqual(down.map((k) => -k + 0) as typeof up);
    // Its box on the backplate the same either way: nothing along the rail moves.
    const box = (mm: NonNullable<ReturnType<typeof panel3d>>) => mm.blocks.find((q) => q.id === `strip:${x0.rail.id}:X0`)!;
    expect([box(panel3d(p)!).x, box(panel3d(p)!).y]).toEqual([box(m).x, box(m).y]);
  });

  test("the 3D arrow at a rail framed from the Terminals window points to the field side of the strip it's on", () => {
    const p = ks();
    const m = panel3d(p)!;
    const view = (n: string) => {
      const s = strip(p, n);
      return { rail: s.rail, upright: s.upright, strips: placedStrips(p).filter((q) => q.rail.id === s.rail.id) };
    };
    // Read from each strip's own model: on the wall's right face, X20's field side to the panel's back (the layout's
    // right), X14's to its front.
    expect(railFrame(m, view("X20"), "X20")!.arrow.way).toEqual([0, 0, -1]);
    expect(railFrame(m, view("X14"), "X14")!.arrow.way).toEqual([0, 0, 1]);
    expect(railFrame(m, view("X14"))!.arrow.way).toEqual([0, 0, 1]);
    // On the backplate as before (E403): up a level rail, just before its start on the plate's face; turned, down.
    const f0 = railFrame(m, view("X0"), "X0")!;
    expect(f0.arrow.way).toEqual([0, -1, 0]);
    expect(f0.arrow.at).toEqual([f0.box.x[0] - 12, (f0.box.y[0] + f0.box.y[1]) / 2, f0.box.z[1]]);
    const x0 = strip(p, "X0");
    setStripTurned(p, x0.page.id, x0.rail.id, "X0", true);
    const t0 = railFrame(panel3d(p)!, view("X0"), "X0")!;
    expect(t0.arrow.way).toEqual([0, 1, 0]);
    expect(t0.arrow.at).toEqual(f0.arrow.at);
    expect(web("components/TermRail3d.svelte")).toContain("const f = railFrame(model, view, strip);");
    expect(web("components/Panel3dWindow.svelte")).toContain("const fr = fo ? railFrame(model, fo.view, fo.f.strip) : null;");
  });

  test("the build pack: a turned strip's picture turned, its tag pointing down; its arrow on the surface at its field side", () => {
    const p = ks();
    expect(stripSteps(p, strip(p, "X14"))[0]!.turned).toBe(true);
    expect(stripSteps(p, strip(p, "X20"))[0]!.turned).toBeUndefined();
    const pack = web("components/PackPrint.svelte");
    expect(pack).toContain("transform=\"translate({x} {py + band.h / 2}) scale({sp.k}){st.turned ? ` rotate(180 ${q.w / 2} 0)` : ''}\"");
    expect(pack).toContain("{@const s1 = st.turned ? -1 : 1}");
    expect(pack).toContain("{#if st.turned}\n          <!-- Turned (v0.9 E479): pointing down to its field side");
    expect(web("components/PackPiece.svelte")).toContain("rotate({{ up: 0, right: 90, down: 180, left: 270 }[it.top ?? 'up']})");
    const bp = readFileSync(new URL("./buildpack.ts", import.meta.url), "utf8");
    expect(bp).toContain("const up = stripUp(ps.upright, !!ps.rs.turned);");
  });

  test("the layout: each piece end for end where it is, what's across it mirrored, the tag pointing to its field side", () => {
    const g = web("components/GaLayer.svelte");
    expect(g).toContain("{@const turn = !!ps?.rs.turned}");
    expect(g).toContain('${turn ? ` rotate(180 ${p.w / 2} 0)` : ""}');
    // A level's fuse or knife is its face's since v0.9 E558, turned with it: the line's marks (`m.at`) went.
    expect(g).not.toContain("y={cy + s1 * m.at - m.len / 2}");
    expect(g).toContain("const field = stripFieldSide(up, turned);");
    expect(g).toContain('field === "left"');
    // Down the last of the four since v0.9 E581 (every strip has a field side, none left with none).
    expect(g).toContain("${(x0 + x1) / 2},${y1 + b.pt}");
    // The window still draws every strip field side up (V6).
    expect(web("components/TermRail.svelte")).not.toContain("turned");
  });
});
