import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { type PanelDataRow } from "./annotations";
import { clone, newProject, type Project, type TermBlock } from "./model";
import { addStripPiece, placeNumbers, setPanelData } from "./ops";
import { ownNumbers } from "./ownnumbers.testkit";
import { panelRows } from "./panelrows";
import { panelValueChoices, setPanelCell } from "./panelgrid";
import { inLevelOrder, upperFirst } from "./panelsays";
import { levelOrder, levelPlace, placedStrips, stripBlocks } from "./strips";
import { stripNumbers } from "./termnums";
import { tableRows } from "./termtable";

/**
 * v0.9 E947 (ruled 2 Jan 2027, 06:36): "should we have a panel data table option for which way terminals are addressed? low
 * first, or upper first? … with the current as default".
 */
const ks = ownNumbers(buildKs01(null).project);
const set = (p: Project, value: string, patch: Partial<PanelDataRow> = {}) => {
  const rows = setPanelCell(p, panelRows(p), "termLevels", "value", value);
  setPanelData(p, rows.map((r) => (r.key === "termLevels" ? { ...r, ...patch } : r)));
};
const placed = (p: Project, name: string) => placedStrips(p).find((q) => q.rs.strip === name)!;
/** A block of two plain levels at X0's foot, and two of X0's numbers put on it, the first where a run starts. */
const twoOn = (p: Project) => {
  const ps = placed(p, "X0");
  const b = addStripPiece(p, ps.page.id, ps.rail.id, "X0", "default", ps.rs.pieces.at(-1)!.id) as TermBlock;
  stripBlocks(placed(p, "X0").rs).find((x) => x.id === b.id)!.levels = [{ fn: "feed" }, { fn: "feed" }];
  const ids = ["16-21", "16-22"].map((t) => stripNumbers(p, "X0").find((n) => n.tag === t)!.id);
  const first = levelOrder(p, 2)[0]!;
  placeNumbers(p, ps.page.id, ps.rail.id, "X0", { block: b.id, level: first }, ids);
  const block = () => stripBlocks(placed(p, "X0").rs).find((x) => x.id === b.id)!;
  return { b, ids, block };
};

describe("v0.9 E947: which of a block's levels takes the lower number", () => {
  test("a row of the panel's data, the lower first to start; unticked, so nothing's printed till it's wanted, as KS-01's is", () => {
    const p = clone(ks);
    const row = panelRows(newProject("t")).find((r) => r.key === "termLevels")!;
    expect([row.name, row.value, row.panel, row.build]).toEqual(["Terminal levels", "Lower first", false, false]);
    expect(panelRows(p).find((r) => r.key === "termLevels")).toMatchObject({ value: "Lower first", panel: false, build: true });
    expect(panelValueChoices(p, row)).toEqual(["Lower first", "Upper first"]);
    expect(upperFirst(p)).toBe(false);
    set(p, "upper first", { panel: true });
    expect([upperFirst(p), panelRows(p).find((r) => r.key === "termLevels")]).toMatchObject([true, { value: "Upper first", panel: true }]);
    expect(() => set(p, "middle")).toThrow("Terminal levels is Lower first or Upper first");
    set(p, "");
    expect(upperFirst(p)).toBe(false);
  });
  test("numbers go on a block that way from then on; one that's placed keeps its own", () => {
    const p = clone(ks);
    const low = twoOn(p);
    expect(low.block().levels.map((l) => l.on)).toEqual([low.ids[1], low.ids[0]]);
    set(p, "Upper first");
    expect(low.block().levels.map((l) => l.on)).toEqual([low.ids[1], low.ids[0]]);
    const q = clone(ks);
    set(q, "Upper first");
    const up = twoOn(q);
    expect(up.block().levels.map((l) => l.on)).toEqual([up.ids[0], up.ids[1]]);
  });
  test("and its levels are listed that way: in the strip's table, by their places, and by what's read off them", () => {
    const p = clone(ks);
    const { b } = twoOn(p);
    const rows = () => tableRows(p, placed(p, "X0")).filter((r) => r.block === b.id && r.kind === "level").map((r) => [r.no!.split(".")[1], r.what.split(" · ")[0]]);
    expect(rows()).toEqual([["1", "Lower"], ["2", "Upper"]]);
    set(p, "Upper first");
    expect(rows()).toEqual([["1", "Upper"], ["2", "Lower"]]);
    expect([levelOrder(p, 3), [0, 1, 2].map((n) => levelPlace(p, 3, n)), inLevelOrder(p, ["u", "m", "l"])]).toEqual([[0, 1, 2], [1, 2, 3], ["u", "m", "l"]]);
  });
  test("the build pack's too: each level's row, its marker to pick up, and its number over the strip's picture", () => {
    const p = clone(ks);
    const { b } = twoOn(p);
    const said = () => {
      const steps = buildPack(p).filter((q) => /strip X0$/.test(q.title.replace(" (continued)", ""))).map((q) => q.strip!);
      const l = steps.flatMap((s) => s.lines).find((x) => x.marker.includes("16-21"))!;
      const pic = steps[0]!.pic.find((x) => x.callout?.includes("16-21"))!;
      return [l.marker, l.levels!.map((x) => x.marker), l.do.filter((d) => /^on the/.test(d)), pic.callout];
    };
    expect(said()).toEqual(["16-21 / 16-22", ["16-21", "16-22"], ["on the lower, feed-through", "on the upper, feed-through"], "16-21 / 16-22"]);
    set(p, "Upper first");
    // Placed before, so they're the same blocks' numbers, read from the top.
    expect(said()).toEqual(["16-22 / 16-21", ["16-22", "16-21"], ["on the upper, feed-through", "on the lower, feed-through"], "16-22 / 16-21"]);
    expect(b.kind).toBe("block");
  });
});
