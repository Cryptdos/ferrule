/** v0.8.x13 step 10: a marker schedule for terminal strips (E317), from the rail since v0.9 E397. */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, layStrip, setStripSettings } from "./ops";
import { groupMarkers, terminalMarkerRows, terminalMarkers, wireMarkers } from "./schedules";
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
    expect(terminalMarkers(p)).toEqual([{ strip: "X1", markers: ["1", "2", "3"].map((text) => ({ text, where: expect.any(String) })), carriers: 0, on: "" }]);
    // Laid on its rail the other way round: the order they're fitted.
    const { plate, rail } = withRail(p);
    layStrip(p, plate, rail, "X1", [...ts].reverse().map((t) => t.id));
    expect(terminalMarkers(p)[0]!.markers.map((m) => m.text)).toEqual(["3", "2", "1"]);
    setStripSettings(p, "X1", { group: true });
    expect(terminalMarkers(p)[0]).toMatchObject({ carriers: 2, on: "its end brackets" });
    // In the export after the wires', in the same form: the strip's own first, then its terminals'.
    const rows = terminalMarkerRows(terminalMarkers(p));
    expect(rows.map((r) => `${r.what}:${r.text}`)).toEqual(["strip:X1", "strip:X1", "terminal:3", "terminal:2", "terminal:1"]);
    expect(groupMarkers(rows).find((g) => g.text === "X1")).toEqual({ text: "X1", what: "Strip", count: 2 });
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

  test("KS-01's X5: its eleven in the order they're fitted; X7's name on both its brackets", () => {
    const { project: p } = buildKs01(null);
    const x5 = terminalMarkers(p).find((s) => s.strip === "X5")!;
    expect(x5.carriers).toBe(0);
    expect(x5.markers.length).toBe(11);
    const els = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.params.strip === "X5");
    expect(x5.markers.map((m) => m.text)).toEqual(els.sort((a, b) => a.pos[0] - b.pos[0]).map((e) => displayTag(e, p)));
    expect(terminalMarkers(p).find((s) => s.strip === "X7")!.carriers).toBe(2);
    // The wires' come first in the export.
    const all = [...wireMarkers(p), ...terminalMarkerRows(terminalMarkers(p))];
    expect(all.findIndex((r) => r.what === "terminal")).toBeGreaterThan(all.map((r) => r.what).lastIndexOf("wire"));
  });
});
