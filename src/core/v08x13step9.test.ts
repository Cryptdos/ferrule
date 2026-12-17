/** v0.8.x13 step 9: a terminal strip's window, Layout's drawing, the bill of materials, Check (E316b). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, addProjectDevice, setDevices, setStripSetup, updateElement } from "./ops";
import { bareTerminalSize, stripSize } from "./ga";
import { stripBom, stripPieces, stripRows } from "./strips";
import { billOfMaterials } from "./schedules";
import { checkProject, groupOf, stripChecks } from "./checks";
import { deviceRows, rowHasDevice, rowsUsing } from "./devicerows";
import { displayTag } from "./tags";

describe("E316b: KS-01's X5", () => {
  const { project: p } = buildKs01(null);
  const pieces = stripPieces(p, "X5", (el) => bareTerminalSize(p, el));
  test("listed as it's built: clamp, carrier, a run of feed-throughs, plates where the profile changes, two blocks of two, earths, clamp", () => {
    const rows = stripRows(pieces, (el) => displayTag(el, p), () => 25);
    expect(rows.map((r) => `${r.kind}:${r.device?.name ?? r.what}:${r.ids.length}`)).toEqual([
      "clamp:End clamp:0",
      "carrier:Marker carrier:0",
      "block:Feed-through 2.5 mm²:5",
      "plate:End plate:0",
      "block:Double-level 2.5 mm²:2",
      "block:Double-level 2.5 mm²:2",
      "plate:End plate:0",
      "block:Earth 2.5 mm²:2",
      "plate:End plate:0",
      "clamp:End clamp:0",
    ]);
    expect(rows[4]!.label).toContain(" over ");
  });
  test("its length is the sum; Layout's strip on sheet 13 is placed at it", () => {
    // 2 × 9.5 + 8 + 5 × 5.1 + 3 × 1.5 + 2 × 5.1 + 2 × 5.1 = 77.4; tallest the double-level's 69.5.
    // Sheet 13 shows the backplate behind the door, a surface of the panel (v0.9 E1).
    const it = p.pages.find((pg) => pg.surface && pg.title === "Backplate: C1 R1")!.gaItems!.find((i) => i.strip === "X5")!;
    expect(stripSize(p, it.refs!)).toEqual({ w: 77.4, h: 69.5 });
    expect(it.w).toBeCloseTo(77.4, 0);
    expect(it.h).toBe(69.5);
  });
  test("the bill of materials counts each: a double-level once a block, plates, clamps, the carrier with no device", () => {
    const bom = billOfMaterials(p).filter((r) => r.tags.split(" ").includes("X5"));
    expect(Object.fromEntries(bom.map((r) => [r.item, r.quantity]))).toEqual({
      // Each named with its connection where its device says one (v0.9 E74).
      "Feed-through 2.5 mm², push-in": 5,
      "Double-level 2.5 mm²": 2,
      "Earth 2.5 mm², screw": 2,
      "End clamp": 2,
      "End plate": 3,
      "Marker carrier (no device picked)": 1,
      // Its jumper over the first three (v0.9 E75), with no device.
      "Jumper, 3 way (no device picked)": 1,
    });
    expect(stripBom(pieces).reduce((a, l) => a + l.n, 0)).toBe(15);
  });
  test("its row in Devices is done, uses every device it's built of, and its carrier with none is counted by Check", () => {
    const row = deviceRows(p).find((r) => r.key === "strip:X5")!;
    expect(rowHasDevice(row)).toBe(true);
    expect(row.uses!.length).toBe(5);
    const clamp = p.devices!.find((d) => d.name === "End clamp")!;
    expect(rowsUsing(deviceRows(p), clamp.id).map((r) => r.tag)).toEqual(["X5"]);
    const count = () => Number(/^(\d+) of/.exec(checkProject(p).find((x) => /no device yet/.test(x.message))!.message)![1]);
    const before = count();
    setStripSetup(p, "X5", { carrierDevice: addProjectDevice(p, { name: "Carrier", maker: "", part: "", d: 0, kind: "markerCarrier", w: 8, h: 40 }).id });
    expect(count()).toBe(before - 1);
  });
});

describe("E316b: Check", () => {
  function strip() {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const ts = [0, 1, 2].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
    const dbl = addProjectDevice(p, { name: "Double-level", maker: "", part: "", kind: "terminal", w: 5.2, h: 70, d: 50, levels: 2 });
    return { p, pg, ts, dbl };
  }
  test("a level left spare", () => {
    const { p, ts, dbl } = strip();
    setDevices(p, ts.map((t) => `el:${t.id}`), dbl.id);
    // Its device saying no connection is a finding of its own (v0.9 E74, CK-119).
    const f = stripChecks(p).filter((x) => !/doesn't say its connection/.test(x.message));
    expect(f.length).toBe(1);
    expect(f[0]!.message).toMatch(/^Strip X1: terminal .* leaves a level spare on its device, Double-level \(2 levels\)/);
    expect(f[0]!.ids).toEqual([ts[2]!.id]);
    expect(groupOf(f[0]!)).toBe("Devices");
  });
  test("a device that no longer suits what the terminal is drawn as", () => {
    const { p, pg, ts, dbl } = strip();
    setDevices(p, ts.slice(0, 2).map((t) => `el:${t.id}`), dbl.id);
    updateElement(p, pg, ts[0]!.id, { params: { strip: "X1", function: "fuse" } });
    const f = stripChecks(p).find((x) => /is a fused terminal/.test(x.message))!;
    expect(f.message).toContain("its device, Double-level, is a terminal");
    expect(groupOf(f)).toBe("Devices");
  });
  test("ends and markers ticked with no device are counted with the things that have none", () => {
    const { p, ts, dbl } = strip();
    setDevices(p, ts.map((t) => `el:${t.id}`), dbl.id);
    const ga = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    addGaItem(p, ga.id, { kind: "device", x: 100, y: 100, w: 10, h: 70, refs: ts.map((t) => t.id), strip: "X1" });
    setStripSetup(p, "X1", { clamps: "both", plates: true });
    const f = checkProject(p).find((x) => /no device yet/.test(x.message))!;
    expect(f.message).toMatch(/^3 of \d+ things have no device yet \(X1 end clamp, X1 end plate, X1 end clamp\)/);
  });
});

describe("E316b: the window and Layout", () => {
  const src = (f: string) => require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../web", f), "utf8") as string;
  test("a strip's Terminals… in Layout and its row in Devices open the window; there's no Link column and no Add", () => {
    expect(src("components/GaProps.svelte")).toContain("editor.openStrip(stripName)");
    expect(src("components/DevicesView.svelte")).toContain("editor.openStrip(r.key.slice(6))");
    const w = src("components/StripWindow.svelte");
    expect(w).toContain("Change device to…");
    expect(w).not.toContain("<th>Link</th>");
    expect(w).not.toMatch(/Add (before|after)/);
  });
  test("Layout draws a strip's pieces at their widths", () => {
    expect(src("components/GaLayer.svelte")).toContain("stripPartPieces(project, it.refs ?? [])");
  });
});
