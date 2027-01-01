import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { addController, addModule } from "./controllers";
import { addSystem, allocate, setPlantDesign } from "./design";
import { newProject, type Element, type Page, type Project } from "./model";
import { addElement, addPlant, connect, moveElements, placePlantView, setBoundary } from "./ops";
import { routePage } from "./routing";
import { localGeometry, spareChannels, terminalPoint, textBounds } from "./symbols";

/** v0.9 E250: wires keep off a module's channel names when a rail's under it. */
await AvoidLib.load();
const avoid = AvoidLib.getInstance();

/** A controller over its strip, its strip's terminals a little to the side of its own, a 0 V rail along between them. */
function controller(railY: number | null, off: number) {
  const p = newProject("E250");
  const pg = p.pages[0]!;
  setBoundary(p, pg.id, 56);
  const m = addModule(p, addController(p, "Controller").id, { type: "uio", channels: 12, pattern: { ids: "IO C", group: "IO#", roles: { IO: "input", C: "common" } } });
  const system = addSystem(p, "AHU-01");
  for (const [i, n] of ["AHU-01", "EF-01", "SF-01", "P-01", "B-01", "T-01"].entries()) {
    const it = addPlant(p, n, "Plant", ["1", "2", "3", "4"], { points: [{ name: "Fault", form: "contact", pins: ["1", "2"] }, { name: "Enable", form: "contact", pins: ["3", "4"] }] });
    setPlantDesign(p, it.id, { system });
    allocate(p, it.id, "Fault", { module: m.id, point: `IO${2 * i + 1}` });
    allocate(p, it.id, "Enable", { module: m.id, point: `IO${2 * i + 2}` });
  }
  const view = placePlantView(p, pg.id, m.id, [12, 14]);
  for (const q of m.points!) {
    const k = addElement(p, pg.id, "terminal", [terminalPoint(view, q.pins[0]!)![0] + off, 56], { params: { strip: "X1" } });
    connect(p, pg.id, [view.id, q.pins[0]!], [k.id, "1"]);
  }
  if (railY !== null) {
    const rail = addElement(p, pg.id, "rail", [4, railY], { params: { length: 140 } });
    for (const c of new Set(m.points!.map((q) => q.pins[1]!))) connect(p, pg.id, [view.id, c], [rail.id, String(terminalPoint(view, c)![0] - 4)]);
  }
  routePage(avoid, pg);
  return { p, pg, view };
}
/** The wires through a module view's channels' names, its own name's wire beside it and not through it. */
function throughNames(pg: Page, view: Element): string[] {
  const wired = new Set(pg.segments.flatMap((s) => [s.from, s.to].filter((r) => r[0] === view.id).map((r) => r[1])));
  const g = localGeometry(view, { tag: "", spare: spareChannels(view, wired) });
  // One with no wire of its own, to its terminal's line and past it.
  const bare = (x: number) => g.terminals.some((q) => Math.abs(q.at[0] - x) < 0.7 && !wired.has(q.name));
  const names = g.prims.flatMap((q) => (q.t === "text" && q.vertical && q.text ? [{ text: q.text, ...textBounds(q) }] : [])).map((b) => ({ ...b, w: bare(b.x + b.w) ? b.w + 0.6 : b.w })).map((b) => ({ ...b, x: view.pos[0] + b.x, y: view.pos[1] + b.y }));
  const out: string[] = [];
  for (const s of pg.segments)
    for (let i = 1; i < s.points.length; i++) {
      const [a, b] = [s.points[i - 1]!, s.points[i]!];
      for (const n of names) {
        const over = Math.max(a[0], b[0]) > n.x - 0.1 && Math.min(a[0], b[0]) < n.x + n.w - 0.2 && Math.max(a[1], b[1]) > n.y + 0.1 && Math.min(a[1], b[1]) < n.y + n.h - 0.1;
        if (over) out.push(`${s.id} through ${n.text}`);
      }
    }
  return out;
}
const routes = (pg: Page) => JSON.stringify(pg.segments.map((s) => s.points));
const nudged = (p: Project, pg: Page, id: string) => {
  const was = routes(pg);
  moveElements(p, pg.id, [id], [0, -1]);
  routePage(avoid, pg);
  moveElements(p, pg.id, [id], [0, 1]);
  routePage(avoid, pg);
  return was === routes(pg);
};

describe("v0.9 E250: wires keep off a module's channel names", () => {
  for (const railY of [null, 26, 30, 36, 44])
    for (const off of [0, 2, 6, -3])
      test(`${railY === null ? "no rail" : `a rail ${railY - 14} under it`}, its strip ${off} across: none through a name, and nudged up and back, as it was`, () => {
        const { p, pg, view } = controller(railY, off);
        expect(throughNames(pg, view)).toEqual([]);
        expect(nudged(p, pg, view.id)).toBe(true);
        expect(throughNames(pg, view)).toEqual([]);
      });

  test("a wire that only crosses the rail turns as near as it can to where it would without it", () => {
    const turns = (r: number | null) => controller(r, 6).pg.segments.filter((s) => s.points.length > 2).map((s) => s.points[1]![1]);
    const without = turns(null);
    for (const r of [26, 30, 36, 44]) {
      const now = turns(r);
      expect(now.every((y) => y !== r)).toBe(true);
      // All but the first, which turns under the rail to go round the commons' wires onto it.
      expect(now.slice(1)).toEqual(without.slice(1));
    }
  });

  // CP-02 keeps a few, where there's no way clear. Sheet 26: the wire to K13-43/2 ends on the line of the common's, which runs
  // straight through it. Sheet 29: its contacts stand up among the names, and the way under those is through their tags (sheet 30
  // had one till its link ends went straight under their terminals, v0.9 E861).
  for (const [name, p, kept] of [["CP-01", buildCp01(avoid).project, {}], ["CP-02", buildCp02(avoid).project, { 26: 1, 29: 3 }]] as [string, Project, Record<number, number>][])
    test(`${name}'s module sheets, each module nudged up and back: as it was, and no wire through a name`, () => {
      let seen = 0;
      const left: Record<number, number> = {};
      for (const pg of p.pages)
        for (const el of pg.elements.filter((e) => e.symbol === "plant-view" && e.params.pmod)) {
          seen++;
          routePage(avoid, pg);
          const n = new Set(throughNames(pg, el).map((x) => x.split(" ")[0])).size;
          if (n) left[pg.number] = n;
          expect([pg.number, nudged(p, pg, el.id)]).toEqual([pg.number, true]);
        }
      expect(left).toEqual(kept);
      expect(seen).toBeGreaterThan(3);
    }, 120000);
});
