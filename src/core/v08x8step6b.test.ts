/** v0.8.x8 step 6b: a rail can be drawn as a Feed (E143). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { type Project } from "./model";
import { updateElement } from "./ops";
import { pointRef } from "./points";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { testSheets } from "./testsheets";
import { parseProject } from "./validate";
import * as sim from "./sim";

const { project: p, parts, plant, sheets } = buildKs01(null);
const copy = (q: Project) => parseProject(JSON.parse(JSON.stringify(q)));
const geo = (q: Project, id: string) => {
  const el = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!;
  return localGeometry(el, elementTexts(el, q));
};

describe("E143: a feed", () => {
  test("draws no rail line: its conductor's name and number over one point a wire ends at", () => {
    const g = geo(p, parts.feed24!.id);
    expect(g.prims.some((x) => x.t === "line" && x.pts.length === 2 && x.pts[0]![1] === 0 && x.pts[1]![1] === 0)).toBe(false);
    expect(g.terminals.map((t) => [t.name, t.at])).toEqual([["0", [0, 0]]]);
    const ts = g.prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(ts).toContain("24V");
    expect(ts).toContain("3");
  });
  test("feeds of one supply side by side: one bracket, the supply's name over it, on the first", () => {
    const first = geo(p, parts.feed24!.id).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    const second = geo(p, parts.feed0!.id).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(first).toContain("CONTROLS");
    expect(second).not.toContain("CONTROLS");
    // Dragged apart, they stand alone.
    const q = copy(p);
    const pg = q.pages.find((x) => x.id === sheets.feeds!.id)!.id;
    const el = q.pages.flatMap((x) => x.elements).find((e) => e.id === parts.feed0!.id)!;
    el.pos = [60, 26];
    void pg;
    expect(geo(q, parts.feed24!.id).prims.some((x) => x.t === "text" && x.text === "CONTROLS")).toBe(false);
  });
  test("the same part: Simulate feeds the router; the wire check lists its wires as drops onto 24V and 0V", () => {
    const c = sim.compile(p);
    expect(sim.initialState(c).energised[pointRef(plant.router!.id, "Power")]).toBe(true);
    const rows = testSheets(p).find((x) => x.key === "wires")!.rows;
    const tag = plant.router!.tag;
    expect(rows.some((r) => r[1] === "3" && r[3] === `${tag}:1`)).toBe(true);
    expect(rows.some((r) => r[1] === "4" && r[3] === `${tag}:2`)).toBe(true);
  });
  test("switched back to Rail it's a line again, its wire still on it", () => {
    const q = copy(p);
    const pg = q.pages.find((x) => x.id === sheets.feeds!.id)!;
    updateElement(q, pg.id, parts.feed24!.id, { params: { drawsAs: "rail" } });
    const g = geo(q, parts.feed24!.id);
    expect(g.prims.some((x) => x.t === "line" && x.pts.length === 2)).toBe(true);
    expect(pg.segments.some((s) => s.from[0] === parts.feed24!.id || s.to[0] === parts.feed24!.id)).toBe(true);
  });
  test("Check warns on a feed whose conductor has no rail drawn as a rail anywhere (CK-83)", () => {
    expect(checkProject(p).some((f) => /has no rail drawn as a rail/.test(f.message))).toBe(false);
    const q = copy(p);
    const dist = parts.feed0!.params.dist;
    for (const pg of q.pages) pg.elements = pg.elements.filter((e) => !(e.symbol === "rail" && e.params.dist === dist && e.params.drawsAs !== "feed"));
    // One for each 0V feed: sheet 11 has three since v0.8 E233's cases.
    const zeroFeeds = q.pages.flatMap((pg) => pg.elements).filter((e) => e.params.drawsAs === "feed" && e.params.dist === dist).length;
    expect(checkProject(q).filter((f) => /the feed 0V has no rail drawn as a rail on any sheet/.test(f.message)).length).toBe(zeroFeeds);
  });
});
