/** v0.9.x7 PR 6: a door loom in the build pack (E269), a line on the inventory, a line to tick and a box of guidance. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, piecesOf } from "./buildpack";
import { inventory } from "./inventory";
import type { GaItem, Page, Project } from "./model";
import { doorLooms, GUIDE, LOOM_GUIDE, loomGuide, TOGETHER, togetherList, togetherPages, type TogetherLine } from "./packend";
import { PACK_T } from "./packpages";
import { PLATES_BOTTOM } from "./platesheet";
import { textWidth } from "./textwidth";

const LOOM = "door loom fixed both sides of the hinge; the door opens fully without pulling it and shuts without pinching it";
const loomRows = (project: Project) => inventory(project).parts.filter((r) => /loom/i.test(r.what));
const together = (project: Project) => buildPack(project).filter((q) => q.together);
const lines = (project: Project): TogetherLine[] => together(project).flatMap((q) => q.together!.lines);
const door = (project: Project): Page => project.pages.find((x) => x.surface && x.ga?.view === "door-front")!;
const inside = (project: Project): Page => project.pages.find((x) => x.surface && x.ga?.view === "door-back")!;
/** The door's wired parts at its front, the handle and plates left where they are. */
const unwire = (pg: Page) => {
  pg.gaItems = (pg.gaItems ?? []).filter((it) => !(it.kind === "device" && it.part !== "handle" && (it.refs?.length || it.module)));
};

describe("v0.9 E269: a door loom, in the build pack", () => {
  test("KS-01: its one door has wired parts: one line on the inventory, one to tick, and the box once", () => {
    const { project } = buildKs01(null);
    expect(doorLooms(project)).toEqual(["Door"]);
    expect(loomRows(project)).toEqual([{ n: "1", what: "Door loom, type and size to suit", tags: "Door" }]);
    const ls = lines(project);
    expect(ls.filter((l) => l.t === "sub").map((l) => (l as { text: string }).text)).toEqual(["Into the enclosure", "Door loom", "Bonding"]);
    const rows = ls.filter((l) => l.t === "row" && /loom/i.test(l.what));
    expect(rows).toHaveLength(1);
    // As drafted, a door's line, with nothing to say it's N/A.
    expect(rows[0]).toMatchObject({ what: LOOM.charAt(0).toUpperCase() + LOOM.slice(1) });
    expect((rows[0] as { na?: true }).na).toBeUndefined();
    expect(ls.filter((l) => l.t === "guide")).toHaveLength(1);
  });

  test("two leaves with wired parts on one (CP-01): the leaf by name, one line, one tick, the box once", () => {
    const { project } = buildCp01(null);
    expect(piecesOf(project).filter((pc) => pc.kind === "door").map((pc) => pc.name)).toEqual(["Door: Leaf 1", "Door: Leaf 2"]);
    expect(doorLooms(project)).toEqual(["Door, leaf 1"]);
    expect(loomRows(project)).toEqual([{ n: "1", what: "Door loom, type and size to suit", tags: "Door, leaf 1" }]);
    const ls = lines(project);
    expect(ls.filter((l) => l.t === "row" && /loom/i.test(l.what)).map((l) => (l as { what: string }).what)).toEqual([`Door, leaf 1: ${LOOM}`]);
    expect(ls.filter((l) => l.t === "guide")).toHaveLength(1);
  });

  test("a wired part on each leaf: a loom each, counted on one line with both names; the box still once", () => {
    const { project } = buildCp01(null);
    const front = door(project);
    const leaf2 = piecesOf(project).find((pc) => pc.name === "Door: Leaf 2")!.cell!;
    const lamp = (front.gaItems ?? []).find((it) => it.kind === "device" && it.part !== "handle" && it.refs?.length)!;
    front.gaItems!.push({ ...lamp, id: "e269-l2", x: leaf2.x + 60, y: leaf2.y + 200 });
    expect(doorLooms(project)).toEqual(["Door, leaf 1", "Door, leaf 2"]);
    expect(loomRows(project)).toEqual([{ n: "2", what: "Door loom, type and size to suit", tags: "Door, leaf 1  Door, leaf 2" }]);
    const ls = lines(project);
    expect(ls.filter((l) => l.t === "sub").map((l) => (l as { text: string }).text)).toContain("Door looms");
    expect(ls.filter((l) => l.t === "row" && /loom/i.test(l.what))).toHaveLength(2);
    expect(ls.filter((l) => l.t === "guide")).toHaveLength(1);
  });

  test("a door with nothing wired on it has none: a handle, a plate and a generic part aren't wired", () => {
    // DB-01's door has none.
    const db = buildDb01(null).project;
    expect(doorLooms(db)).toEqual([]);
    expect(loomRows(db)).toEqual([]);
    expect(lines(db).some((l) => l.t === "guide" || (l.t === "sub" && /loom/i.test(l.text)))).toBe(false);
    // KS-01's door with its wired parts taken off: its isolator's handle, its plates and the generic part inside it are left.
    const { project } = buildKs01(null);
    unwire(door(project));
    const front = door(project).gaItems ?? [];
    expect(front.some((it) => it.part === "handle")).toBe(true);
    expect(front.some((it) => it.kind === "label")).toBe(true);
    expect((inside(project).gaItems ?? []).some((it) => it.kind === "device" && !it.refs?.length && !it.module)).toBe(true);
    expect(doorLooms(project)).toEqual([]);
    expect(loomRows(project)).toEqual([]);
  });

  test("a wired part inside the door counts for the leaf it's behind, mirrored as seen from inside", () => {
    const { project } = buildCp01(null);
    const front = door(project);
    const part = front.gaItems!.find((it) => it.kind === "device" && it.part !== "handle" && it.refs?.length)!;
    unwire(front);
    expect(doorLooms(project)).toEqual([]);
    // From inside, the front's leaf 1 (at the left) is at the right.
    const W = front.ga!.enclosure.w;
    const leaf1 = piecesOf(project).find((pc) => pc.name === "Door: Leaf 1")!.cell!;
    const back = project.pages.find((x) => x.ga?.view === "door-back" && x.ga.of === front.id)!;
    const at = (x: number): GaItem => ({ ...part, id: "e269-in", x, y: 100 });
    back.gaItems = [...(back.gaItems ?? []), at(W - leaf1.x - leaf1.w / 2 - part.w / 2)];
    expect(doorLooms(project)).toEqual(["Door, leaf 1"]);
    back.gaItems = [...back.gaItems.filter((it) => it.id !== "e269-in"), at(W - leaf1.w - 60 - part.w)];
    expect(doorLooms(project)).toEqual(["Door, leaf 2"]);
  });

  test("the box: its five points as drafted, each starting with what it's about, inside it and the page", () => {
    expect(LOOM_GUIDE.map(([lead]) => lead)).toEqual(["Spiral wrap:", "Braided sleeve:", "Flexible conduit:", "Size:", "Wire:"]);
    const size = LOOM_GUIDE.find(([l]) => l === "Size:")![1];
    expect(size).toContain("1.2 × √(number of wires) × a wire's outside diameter");
    // The rule of thumb's figures, in 3 mm wire, to the nearest mm.
    for (const [n, d] of [[10, 11], [20, 16], [30, 20], [50, 25]] as const) {
      expect(Math.round(1.2 * Math.sqrt(n) * 3)).toBe(d);
      expect(size).toMatch(new RegExp(`\\b${n}\\b[^,]*\\b${d}\\b`));
    }
    for (const top of [GUIDE.under, TOGETHER.pic.y]) {
      const box = loomGuide(top);
      expect(box.y).toBe(top);
      expect(box.y + box.h).toBeLessThanOrEqual(PLATES_BOTTOM);
      expect(box.lines.filter((l) => l.lead).map((l) => l.lead)).toEqual(LOOM_GUIDE.map(([l]) => l));
      for (const l of box.lines) {
        expect(l.y).toBeGreaterThan(box.y + GUIDE.head);
        expect(l.y).toBeLessThan(box.y + box.h);
        // Its lead in bold, a little wider than the measure.
        expect((l.lead ? textWidth(`${l.lead} `, PACK_T) * 1.08 : 0) + textWidth(l.text, PACK_T)).toBeLessThanOrEqual(GUIDE.r - GUIDE.x - 2 * GUIDE.pad);
      }
      // A figure stays on its line with its unit.
      for (const l of box.lines) expect(l.text).not.toMatch(/\d$/);
      expect(box.lines.map((l) => (l.lead ? `${l.lead} ${l.text}` : l.text)).join(" ")).toBe(LOOM_GUIDE.map(([a, b]) => `${a} ${b}`).join(" "));
    }
    // Under the picture on the first page, its foot at most 125 mm down: clear of it.
    expect(GUIDE.under).toBeGreaterThanOrEqual(TOGETHER.pic.y + TOGETHER.pic.h + 4);
  });

  test("on a page carried on, the box is at the top of the right, on the page the looms start on", () => {
    const pages = togetherPages({ into: Array.from({ length: 22 }, (_, i) => `Backplate ${i} in`), looms: ["Door, leaf 1: x", "Door, leaf 2: y"], bonds: [["Door", "the enclosure"]] });
    const on = pages.findIndex((q) => q.some((l) => l.t === "sub" && l.text === "Door looms"));
    expect(on).toBeGreaterThan(0);
    const guides = pages.flatMap((q, i) => q.filter((l) => l.t === "guide").map((l) => [i, l] as const));
    expect(guides).toHaveLength(1);
    expect(guides[0]![0]).toBe(on);
    expect((guides[0]![1] as { box: { y: number } }).box.y).toBe(TOGETHER.pic.y);
  });

  test("a line too long for its column goes on under itself, never past the page's foot", () => {
    const long = `Door C1:R2, the long name of a door: ${LOOM}; and more words than a line can hold, so it's carried on`;
    const pages = togetherPages({ into: ["Backplate in"], looms: [long], bonds: [["Door", "the enclosure"]] });
    const row = pages.flat().find((l) => l.t === "row" && l.what.startsWith("Door C1:R2")) as Extract<TogetherLine, { t: "row" }>;
    expect(row.more?.length).toBeGreaterThan(0);
    expect([row.what, ...row.more!].join(" ")).toBe(long);
    for (const w of [row.what, ...row.more!]) expect(textWidth(w, PACK_T)).toBeLessThanOrEqual(TOGETHER.r - TOGETHER.what);
    const next = pages.flat().filter((l) => l.t === "sub" || l.t === "row");
    const after = next[next.indexOf(row) + 1]!;
    expect(after.y - row.y).toBeGreaterThanOrEqual(TOGETHER.row + row.more!.length * PACK_T * 1.35 - 1e-9);
    for (const q of pages) for (const l of q) expect(l.y).toBeLessThanOrEqual(PLATES_BOTTOM);
  });

  test("Ferrule doesn't size it or draw it: not in 3D, on a layout or in the parts' models", () => {
    for (const f of ["src/core/panel3d.ts", "src/core/partmodels.ts", "src/web/components/GaLayer.svelte"]) expect(readFileSync(f, "utf8")).not.toMatch(/loom/i);
    // Its line has no maker: its type and size are the builder's.
    const { project } = buildKs01(null);
    expect(loomRows(project)[0]!.maker).toBeUndefined();
    // The list says what's done; the box alone says how to choose, with nothing in it to tick.
    const print = readFileSync("src/web/components/PackPrint.svelte", "utf8");
    const box = print.slice(print.indexOf('l.t === "guide"'), print.indexOf("{:else}", print.indexOf('l.t === "guide"')));
    expect(box).toContain("Choosing a door loom");
    expect(box).not.toContain('class="tick"');
  });
});
