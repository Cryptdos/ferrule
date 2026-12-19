/** v0.9.x5 step 6: jumpers (E175 blocks of the same levels only, E176 each terminal said and no device needed, E177 the line goes to each). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { checkProject } from "./checks";
import { jumperMarks, jumperProblem, jumperTags, suggestJumpers } from "./jumpers";
import { newProject, type Element, type Project } from "./model";
import { addElement, addJumper, addProjectDevice, addSupply, connect, setDevices, setStripSetup } from "./ops";
import { refreshConductors } from "./conductors";
import { billOfMaterials } from "./schedules";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
/** A strip X1 with terminals at these places on one sheet, joined along their top where `wired`. */
function strip(at: [number, number][], wired = false): { p: Project; pg: string; t: Element[]; give: (levels: number, w: number, h: number, ...k: number[]) => string } {
  const p = newProject("t");
  const pg = p.pages.find((x) => !x.surface)!.id;
  addSupply(p, { name: "24V", kind: "dc", volts: 24 } as never);
  const t = at.map(([x, y]) => addElement(p, pg, "terminal", [x, y], { params: { strip: "X1" } }));
  if (wired) for (let i = 1; i < t.length; i++) connect(p, pg, [t[i - 1]!.id, "1"], [t[i]!.id, "1"]);
  refreshConductors(p);
  const give = (levels: number, w: number, h: number, ...k: number[]) => {
    const d = addProjectDevice(p, { name: `${levels}-level ${w}`, maker: "", part: "", kind: "terminal", w, h, d: 45, levels });
    setDevices(p, k.map((i) => `el:${t[i]!.id}`), d.id);
    return d.id;
  };
  return { p, pg, t, give };
}
const line = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [20 + 6 * i, 40]);

describe("v0.9 E175: a jumper joins blocks of the same number of levels only", () => {
  test("a single-level terminal beside a double: refused on any level, saying which is on what, and not offered", () => {
    const { p, t, give } = strip(line(5), true);
    give(1, 5.1, 60, 0, 1);
    give(2, 5.1, 70, 2, 3);
    give(1, 5.1, 60, 4);
    const ids = (...k: number[]) => k.map((i) => t[i]!.id);
    const tag = (i: number) => jumperTags(p, [t[i]!.id]);
    for (const pair of [ids(1, 2), ids(1, 3)]) {
      const r = jumperProblem(p, pair) as { problem: string };
      expect(r.problem).toContain(`${tag(1)} is on a single-level block`);
      expect(r.problem).toContain("is on a double-level block: a jumper goes across blocks of the same number of levels only");
      expect(() => addJumper(p, pair)).toThrow(/same number of levels/);
    }
    expect(suggestJumpers(p, "X1")).toEqual([ids(0, 1)]);
  });
  test("one on the drawing already is an error in Check, its terminals picked", () => {
    const { p, t, give } = strip(line(3), true);
    give(1, 5.1, 60, 0, 1, 2);
    addJumper(p, [t[0]!.id, t[1]!.id]);
    expect(checkProject(p).filter((f) => f.message.startsWith("Jumper"))).toEqual([]);
    give(2, 5.1, 70, 1, 2);
    const f = checkProject(p).find((x) => x.message.startsWith("Jumper"))!;
    expect(f.level).toBe("error");
    expect(f.message).toMatch(/^Jumper, 2 way \(\S+, \S+\): .* single-level .* double-level /);
    expect(f.ids).toEqual([t[0]!.id, t[1]!.id]);
  });
  test("the same levels and another size: a warning, and not offered", () => {
    const { p, t, give } = strip(line(2), true);
    give(1, 5.1, 60, 0);
    give(1, 8.2, 66, 1);
    expect(suggestJumpers(p, "X1")).toEqual([]);
    addJumper(p, t.map((e) => e.id));
    const f = checkProject(p).find((x) => x.message.startsWith("Jumper"))!;
    expect(f.level).toBe("warning");
    expect(f.message).toContain("5.1 × 60 mm (1-level 5.1)");
    expect(f.message).toContain("so an ordinary jumper won't fit across them");
  });
});

describe("v0.9 E176: a jumper says each terminal it joins, and needs no device", () => {
  const ks = buildKs01(null).project;
  test("each terminal named, in the strip window, Properties, Check and the pack", () => {
    const w = read("StripWindow.svelte");
    expect(w).toContain("const runText = (ids: string[]) => jumperTags(editor.project, ids);");
    expect(read("Props.svelte")).toContain("On a jumper: {jumperName(jmp)}: {jumperTags(editor.project, jmp.terminals)}");
    const x5 = buildPack(ks).filter((q) => q.strip?.name === "X5").flatMap((q) => q.strip!.lines);
    expect(x5.find((l) => l.jumper)!.what).toMatch(/^Jumper, 3 way: into \S+, \S+, \S+$/);
  });
  test("a jumper, an end plate, an end clamp and a marker carrier with no device are what they are, on the bill and the pick list", () => {
    const items = billOfMaterials(ks).map((r) => r.item);
    expect(items).toContain("Jumper, 3 way");
    expect(items.some((i) => i.startsWith("Marker carrier"))).toBe(true);
    expect(items.some((i) => /^(Jumper|Marker carrier|End).*no device/.test(i))).toBe(false);
    const pick = buildPack(ks).flatMap((q) => q.strip?.pick ?? []).map((x) => x.what);
    expect(pick.some((x) => /^(Jumper|Marker carrier|End).*no device/.test(x))).toBe(false);
    // A terminal with none still says so: it's a device, and Check counts it.
    expect(pick.some((x) => x === "Terminal (no device picked)")).toBe(true);
  });
  test("Check doesn't count an end clamp, an end plate or a marker carrier with no device", () => {
    const { p, t, give } = strip(line(3));
    give(1, 5.1, 60, 0, 1, 2);
    addElement(p, p.pages[0]!.id, "lamp", [20, 60]);
    const said = () => checkProject(p).find((f) => /no device yet/.test(f.message))!.message;
    const before = said();
    setStripSetup(p, "X1", { clamps: "both", carrier: "left", plates: true });
    expect(said()).toBe(before);
    expect(t.length).toBe(3);
  });
});

describe("v0.9 E177: a jumper on a sheet goes to each of its terminals", () => {
  /** Points along a path, close together. */
  const along = (path: readonly (readonly number[])[]) => path.slice(1).flatMap((q, i) => Array.from({ length: 41 }, (_, k) => [path[i]![0]! + ((q[0]! - path[i]![0]!) * k) / 40, path[i]![1]! + ((q[1]! - path[i]![1]!) * k) / 40] as const));
  const clear = (path: readonly (readonly number[])[], e: Element) => along(path).every(([x, y]) => Math.abs(x - e.pos[0]) >= 0.85 || Math.abs(y - e.pos[1]) >= 1.85);
  test("at one height with nothing between: one line, as it was", () => {
    const { p, t } = strip(line(3));
    addJumper(p, t.map((e) => e.id));
    expect(jumperMarks(p, p.pages[0]!)[0]!.path).toEqual([[20, 38.7], [32, 38.7]]);
  });
  test("one drawn lower: the line steps to its dot, under the wires", () => {
    const { p, t } = strip([[20, 40], [26, 46], [32, 40]]);
    addJumper(p, t.map((e) => e.id));
    const [m] = jumperMarks(p, p.pages[0]!);
    expect(m!.dots).toEqual([[20, 39], [26, 45], [32, 39]]);
    // Just above each one's dot as it passes it.
    for (const [x, y] of m!.dots) expect(along(m!.path).some(([a, b]) => Math.abs(a - x) < 0.2 && Math.abs(b - (y - 0.3)) < 0.01)).toBe(true);
    // Turning between its terminals, never down a wire.
    for (const [x] of m!.path.slice(1, -1)) expect(t.every((e) => Math.abs(e.pos[0] - x!) > 1 || m!.dots.some((d) => d[0] === x))).toBe(true);
  });
  test("past one it doesn't join: over it, clear of it", () => {
    // Two double-level blocks: the upper levels joined, the lower ones not.
    const { p, t, give } = strip([[20, 40], [26, 40], [32, 40], [38, 40]]);
    give(2, 5.1, 70, 0, 1, 2, 3);
    addJumper(p, [t[0]!.id, t[2]!.id]);
    const [m] = jumperMarks(p, p.pages[0]!);
    expect(clear(m!.path, t[1]!)).toBe(true);
    expect(Math.min(...m!.path.map((q) => q[1]))).toBeLessThan(38.2);
    expect(m!.path[0]).toEqual([20, 38.7]);
    expect(m!.path.at(-1)).toEqual([32, 38.7]);
  });
  test("KS-01's X7: over the lower level beside its first dot, and down to its second", () => {
    const { project: ks } = buildKs01(null);
    const pg = ks.pages.find((x) => x.title === "Fields, a second sheet")!;
    const x7 = pg.elements.filter((e) => e.params.strip === "X7");
    const m = jumperMarks(ks, pg).find((x) => x.dots.length === 2)!;
    expect(m.dots).toEqual([[14, 29], [34, 37]]);
    for (const e of x7.filter((_, i) => i % 2)) expect(clear(m.path, e)).toBe(true);
    // Its second upper level has its 24 V through the jumper alone, so nothing's said of it.
    expect(checkProject(ks).filter((f) => f.ids.some((id) => x7.some((e) => e.id === id)) && f.level !== "info")).toEqual([]);
  });
  test("going on to another sheet, it's open at that end", () => {
    const { p, t, pg } = strip(line(2));
    const two = structuredClone(p.pages.find((x) => x.id === pg)!);
    p.pages.splice(1, 0, { ...two, id: "pg2", number: 2, elements: [], segments: [] });
    const far = addElement(p, "pg2", "terminal", [20, 40], { params: { strip: "X1" } });
    refreshConductors(p);
    addJumper(p, [...t.map((e) => e.id), far.id]);
    expect(jumperMarks(p, p.pages[0]!)[0]!.path.at(-1)).toEqual([27, 38.7]);
    expect(jumperMarks(p, p.pages[1]!)[0]!.path).toEqual([[19, 38.7], [20, 38.7]]);
  });
});
