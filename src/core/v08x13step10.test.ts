/** v0.8.x13 step 10: a marker schedule for terminal strips (E317). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addElement, addProjectDevice, setDevices, setStripSetup } from "./ops";
import { groupMarkers, terminalMarkerRows, terminalMarkers, wireMarkers } from "./schedules";
import { displayTag } from "./tags";

describe("E317: terminal markers", () => {
  test("a row a strip, its markers in the order they're fitted; without a carrier, just its terminals'", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1, 2].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
    ts.forEach((t, i) => (t.tag = String(i + 1)));
    expect(terminalMarkers(p)).toEqual([{ strip: "X1", markers: ["1", "2", "3"].map((text) => ({ text, where: expect.any(String) })), carriers: 0, on: "" }]);
    setStripSetup(p, "X1", { carrier: "both" });
    expect(terminalMarkers(p)[0]!.carriers).toBe(2);
    // In the export after the wires', in the same form: the strip's own first, then its terminals'.
    const rows = terminalMarkerRows(terminalMarkers(p));
    expect(rows.map((r) => `${r.what}:${r.text}`)).toEqual(["strip:X1", "strip:X1", "terminal:1", "terminal:2", "terminal:3"]);
    expect(groupMarkers(rows).find((g) => g.text === "X1")).toEqual({ text: "X1", what: "Strip", count: 2 });
  });

  test("a two-level block's markers are both listed, upper then lower", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
    ts.forEach((t, i) => (t.tag = String(i + 6)));
    const dbl = addProjectDevice(p, { name: "Double", maker: "", part: "", kind: "terminal", w: 5.2, h: 70, d: 0, levels: 2 });
    setDevices(p, ts.map((t) => `el:${t.id}`), dbl.id);
    expect(terminalMarkers(p)[0]!.markers.map((m) => m.text)).toEqual(["6", "7"]);
  });

  test("KS-01's X5: its carrier's marker, then its eleven in the order they're fitted", () => {
    const { project: p } = buildKs01(null);
    const x5 = terminalMarkers(p).find((s) => s.strip === "X5")!;
    expect(x5.carriers).toBe(1);
    expect(x5.markers.length).toBe(11);
    const els = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.params.strip === "X5");
    expect(x5.markers.map((m) => m.text)).toEqual(els.sort((a, b) => a.pos[0] - b.pos[0]).map((e) => displayTag(e, p)));
    // The wires' come first in the export.
    const all = [...wireMarkers(p), ...terminalMarkerRows(terminalMarkers(p))];
    expect(all.findIndex((r) => r.what === "terminal")).toBeGreaterThan(all.map((r) => r.what).lastIndexOf("wire"));
  });
});
