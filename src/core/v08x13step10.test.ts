/** v0.8.x13 step 10: a marker schedule for terminal strips (E317), from the rail since v0.9 E397, its own since v0.9 E482. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, layStrip, setStripSettings } from "./ops";
import { terminalMarkerCount, terminalMarkers } from "./schedules";
import { displayTag } from "./tags";

/** A backplate with a rail, for strips laid on it. */
function withRail(p: ReturnType<typeof newProject>) {
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  return { plate, rail: rail.id };
}

describe("E317: terminal markers", () => {
  test("a row a strip, its markers in the order they're fitted; on no rail yet, in Draft's order; its name on its brackets where it shows it (v0.9 E405)", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1, 2].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
    ts.forEach((t, i) => (t.tag = String(i + 1)));
    expect(terminalMarkers(p)).toEqual([{ strip: "X1", markers: ["1", "2", "3"].map((text) => ({ text, where: expect.any(String) })), carriers: 0, on: "", ends: 1 }]);
    // Laid on its rail the other way round: the order they're fitted.
    const { plate, rail } = withRail(p);
    layStrip(p, plate, rail, "X1", [...ts].reverse().map((t) => t.id));
    expect(terminalMarkers(p)[0]!.markers.map((m) => m.text)).toEqual(["3", "2", "1"]);
    setStripSettings(p, "X1", { group: true });
    expect(terminalMarkers(p)[0]).toMatchObject({ carriers: 2, on: "its end brackets" });
    // Counted together, the strip's own and its terminals' (v0.9 E482, a schedule of their own: no longer in the wires').
    expect(terminalMarkerCount(terminalMarkers(p))).toBe(5);
  });

  test("a two-level block's markers are both listed, upper then lower", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
    ts.forEach((t, i) => (t.tag = String(i + 6)));
    const { plate, rail } = withRail(p);
    layStrip(p, plate, rail, "X1", ts.map((t) => t.id), { levels: [2] });
    expect(terminalMarkers(p)[0]!.markers.map((m) => m.text)).toEqual(["6", "7"]);
  });

  // Ten since v0.9 E915: its first earth's block has none (v0.9 E449), its last's given one.
  test("KS-01's X5: its ten in the order they're fitted; X7's name on both its brackets", () => {
    const { project: p } = buildKs01(null);
    const x5 = terminalMarkers(p).find((s) => s.strip === "X5")!;
    expect(x5.carriers).toBe(0);
    expect(x5.markers.length).toBe(10);
    const els = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.params.strip === "X5");
    const along = els.sort((a, b) => a.pos[0] - b.pos[0]);
    const first = along.findIndex((e) => e.params.function === "earth");
    expect(x5.markers.map((m) => m.text)).toEqual(along.filter((_, i) => i !== first).map((e) => displayTag(e, p)));
    expect(terminalMarkers(p).find((s) => s.strip === "X7")!.carriers).toBe(2);
  });
});
