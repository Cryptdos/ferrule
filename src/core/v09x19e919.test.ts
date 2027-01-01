import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { surfaceName } from "./ga";
import { addGaItem, lengthAsLaid, takeStripOff } from "./ops";
import { newStripStart, placedStrips } from "./strips";
import { railToLayOn, railView, stripLines } from "./termtable";
import { newProject, type Project } from "./model";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const win = src("components/TerminalsWindow.svelte");

/** Where a strip on no rail would be offered, in words. */
const offered = (p: Project, strip: string, mm = lengthAsLaid(p, strip, newStripStart(p, strip))) => {
  const to = railToLayOn(p, mm);
  const pg = p.pages.find((x) => x.id === to?.page);
  const rail = pg?.gaItems!.find((i) => i.id === to!.rail);
  return pg && rail ? { where: railView(p, pg, rail).name, room: Math.max(0, ...railView(p, pg, rail).free.map((f) => f.to - f.from)), surface: surfaceName(p, pg) } : null;
};

describe("v0.9 E919: Terminals… opens on a list of every strip", () => {
  test("KS-01's 24: where each is, its blocks, its terminals on them, and the 8 with some to place", () => {
    const { project: p } = buildKs01(null);
    const all = stripLines(p);
    expect(all).toHaveLength(24);
    const by = new Map(all.map((l) => [l.strip, l]));
    expect(by.get("X0")).toMatchObject({ where: ["Backplate C2, Rail 3"], blocks: 28, drawn: 32, placed: 28 });
    expect(by.get("X14")).toMatchObject({ where: ["Wall C1|C2: right face, Rail 1"], blocks: 5, drawn: 5, placed: 5 });
    // One whose blocks have no number of Draft's, and one on no rail yet.
    expect(by.get("X30")).toMatchObject({ where: ["Backplate C1, Rail 1"], blocks: 8, drawn: 0, placed: 0 });
    expect(by.get("X12")).toEqual({ strip: "X12", where: [], kept: false, blocks: 0, drawn: 7, placed: 0 });
    expect(all.filter((l) => l.placed < l.drawn).map((l) => `${l.strip} ${l.drawn - l.placed}`)).toEqual(["X0 4", "X12 7", "X13 15", "X16 5", "X35 9", "X36 3", "X37 4", "X38 2"]);
  });
  test("CP-01's 7, every terminal on a block", () => {
    const all = stripLines(buildCp01(null).project);
    expect(all.map((l) => `${l.strip} ${l.where.join()} ${l.placed}/${l.drawn}`)).toHaveLength(7);
    for (const l of all) expect([l.strip, l.where.length, l.placed]).toEqual([l.strip, 1, l.drawn]);
  });
  test("one taken off its rail says so, its blocks kept, its terminals all to place", () => {
    const { project: p } = buildKs01(null);
    const x5 = placedStrips(p).find((q) => q.rs.strip === "X5")!;
    takeStripOff(p, x5.page.id, x5.rail.id, "X5");
    expect(stripLines(p).find((l) => l.strip === "X5")).toEqual({ strip: "X5", where: [], kept: true, blocks: 0, drawn: 11, placed: 0 });
  });
});

describe("v0.9 E919: one on no rail is offered a rail with room for it", () => {
  test("one with strips on it that it fits; else an empty one, a backplate's first; else the longest stretch there is", () => {
    const { project: p } = buildKs01(null);
    // X12, 55 mm: rail 11, with X25 on it and 76.9 mm free after it.
    expect(offered(p, "X12")).toMatchObject({ where: "Rail 11 · Backplate C2" });
    // X13, 111 mm: no rail with a strip on it has that free, so an empty one.
    const x13 = offered(p, "X13")!;
    expect(x13.room).toBeGreaterThanOrEqual(lengthAsLaid(p, "X13", newStripStart(p, "X13")));
    const c2 = p.pages.find((x) => x.surface && surfaceName(p, x) === "Backplate C2")!;
    addGaItem(p, c2.id, { kind: "rail", x: 60, y: 905, w: 180, h: 35 });
    expect(offered(p, "X13")).toMatchObject({ surface: "Backplate C2", room: 180 });
    // 400 mm: none has it, so the longest stretch.
    const most = Math.max(...p.pages.filter((x) => x.surface).flatMap((pg) => (pg.gaItems ?? []).filter((i) => i.kind === "rail").flatMap((r) => railView(p, pg, r).free.map((f) => f.to - f.from))));
    expect(offered(p, "X13", 2000)!.room).toBe(most);
  });
  test("none where the panel has no rail", () => expect(railToLayOn(newProject("t"), 50)).toBeNull());
});

describe("v0.9 E919: the window (read as source)", () => {
  test("no rail picked, the list; a press or Enter opens one; back to it from a strip", () => {
    expect(src("components/EditorView.svelte")).toContain('const rail = pickedRail ?? (fromStrip ? items.find((it) => it.id === fromStrip[1]) : undefined);');
    for (const c of ["Strip", "Where", "Blocks", "Terminals on them", "Still to do"]) expect(win).toContain(`label: "${c}"`);
    expect(win).toContain('onopen={(r) => editor.openStrips("", "", r.id)}');
    expect(win).toContain("‹ All strips</button>");
    const grid = src("components/DataGrid.svelte");
    expect(grid).toContain('onclick={onopen ? (e) => held(e, "grid-range") || held(e, "grid-add") || opens(l) : undefined}');
    expect(grid).toContain('if (onopen && nav[at.i]?.kind === "row") return opens(nav[at.i]!);');
  });
  test("a strip by its name alone goes to its rail, or has its form open on one with room", () => {
    const ed = src("editor.svelte.ts");
    expect(ed).toContain("this.stripsOn = on ? { ...on, strip, ...(line!.at ? {} : { lay: true }) } : { page, rail, strip };");
    expect(win).toContain("if (!on?.lay) return;");
  });
});
