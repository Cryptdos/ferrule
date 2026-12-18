/** v0.8.x13 step 8: terminal strips built from terminal devices (E316a): a device a terminal, ends and markers, levels. */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject } from "./model";
import { addElement, addGaItem, addGaPage, addProjectDevice, deviceKeySuits, OpError, removeProjectDevice, setDevices, setStripSetup, updateProjectDevice } from "./ops";
import { SUITS, stripPartPieces, stripSize } from "./ga";
import { STRIP_PART_W, stripNames, stripTerminals } from "./strips";
import { deviceSays, kindColumns, parseProjectDevices } from "./devices";
import { parseProject } from "./validate";

function strip() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const ts = [0, 1, 2, 3, 4].map((i) => addElement(p, pg, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
  const earth = addElement(p, pg, "terminal", [60, 60], { params: { strip: "X1", function: "earth" } });
  const ga = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  const refs = [...ts, earth].map((e) => e.id);
  const it = addGaItem(p, ga.id, { kind: "device", x: 200, y: 100, w: 31.2, h: 45, refs, strip: "X1" });
  return { p, ts, earth, it, refs };
}

describe("E316a: a terminal strip from terminal devices", () => {
  test("the format moves on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(66);
  });

  test("three new things a device suits, each with only a width", () => {
    expect(SUITS.filter((s) => ["endPlate", "endClamp", "markerCarrier"].includes(s.key)).map((s) => s.label)).toEqual(["End plate", "End clamp", "Marker carrier"]);
    for (const k of ["terminal", "fuseTerminal", "disconnectTerminal", "earthTerminal"]) expect(deviceSays(k).terminal).toBe(true);
    expect(deviceSays("relay").terminal).toBe(false);
    expect(kindColumns("terminal", [])).toEqual(["levels", "conductor", "connection"]);
    expect(kindColumns("endClamp", [{ va: 3 }])).toEqual([]);
  });

  test("with no device, a strip is as long as it was: its terminals' built-in sizes", () => {
    const { p, refs } = strip();
    expect(stripSize(p, refs)).toEqual({ w: 31.2, h: 45 });
    expect(stripNames(p)).toEqual(["X1"]);
    expect(stripTerminals(p, "X1").map((e) => e.id)).toEqual(refs);
  });

  test("a device a terminal; a terminal takes only one that suits what it's drawn as", () => {
    const { p, ts, earth, it, refs } = strip();
    const feed = addProjectDevice(p, { name: "Feed-through 2.5", maker: "", part: "", kind: "terminal", w: 5.1, h: 60, d: 40 });
    const pe = addProjectDevice(p, { name: "Earth 2.5", maker: "", part: "", kind: "earthTerminal", w: 5.1, h: 60, d: 40 });
    expect(deviceKeySuits(p, `el:${ts[0]!.id}`)).toEqual(["terminal"]);
    expect(deviceKeySuits(p, `el:${earth.id}`)).toEqual(["earthTerminal"]);
    expect(() => setDevices(p, [`el:${earth.id}`], feed.id)).toThrow(/this device is for an ordinary terminal/);
    setDevices(p, [`el:${earth.id}`], pe.id);
    expect(earth.device).toBe(pe.id);
    // A strip given a device: the terminals it suits take it; the earth keeps its own.
    setDevices(p, ["strip:X1"], feed.id);
    expect(ts.map((t) => t.device)).toEqual(ts.map(() => feed.id));
    expect(earth.device).toBe(pe.id);
    // Layout's strip is the sum: six blocks of 5.1.
    expect(stripSize(p, refs).w).toBe(30.6);
    expect([it.w, it.h]).toEqual([30.6, 60]);
    // Kept on each terminal through a save.
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages[0]!.elements.find((e) => e.id === earth.id)!.device).toBe(pe.id);
  });

  test("a device of two levels takes two terminals that follow each other; one left over leaves a level spare", () => {
    const { p, ts, refs } = strip();
    const dbl = addProjectDevice(p, { name: "Double-level 2.5", maker: "", part: "", kind: "terminal", w: 5.2, h: 70, d: 50, levels: 2 });
    setDevices(p, ts.slice(0, 3).map((t) => `el:${t.id}`), dbl.id);
    const blocks = stripPartPieces(p, refs).filter((x) => x.kind === "block");
    expect(blocks.map((b) => [b.terminals.length, b.levels, b.spare])).toEqual([
      [2, 2, 0],
      [1, 2, 1],
      [1, 1, 0],
      [1, 1, 0],
      [1, 1, 0],
    ]);
    // Two blocks of 5.2, three plain at 5.2, an earth at 5.2: 26.0; its tallest 70.
    expect(stripSize(p, refs)).toEqual({ w: 26, h: 70 });
    // Levels changed on the device: the strip refits.
    updateProjectDevice(p, dbl.id, { levels: 3 });
    expect(stripPartPieces(p, refs).filter((x) => x.kind === "block")[0]!.terminals.length).toBe(3);
    expect(() => updateProjectDevice(p, dbl.id, { levels: 4 })).toThrow(OpError);
    updateProjectDevice(p, dbl.id, { levels: 1, conductor: 2.5 });
    expect(p.devices!.find((d) => d.id === dbl.id)!.levels).toBeUndefined();
    expect(p.devices!.find((d) => d.id === dbl.id)!.conductor).toBe(2.5);
  });

  test("ends and markers: ticks off to start; with no device a clamp or carrier is 8 mm, a plate 1.5", () => {
    const { p, ts, it, refs } = strip();
    expect(p.strips).toBeUndefined();
    setStripSetup(p, "X1", { clamps: "both", carrier: "left" });
    expect(stripPartPieces(p, refs).map((x) => x.kind)).toEqual(["clamp", "carrier", "block", "block", "block", "block", "block", "block", "clamp"]);
    expect(stripSize(p, refs).w).toBe(31.2 + 3 * STRIP_PART_W.clamp);
    expect(it.w).toBe(55.2);
    // An end plate where the profile changes, and closing the strip.
    const fused = addProjectDevice(p, { name: "Feed-through 4", maker: "", part: "", kind: "terminal", w: 6.2, h: 60, d: 40 });
    setDevices(p, [`el:${ts[3]!.id}`, `el:${ts[4]!.id}`], fused.id);
    setStripSetup(p, "X1", { plates: true });
    const kinds = stripPartPieces(p, refs).map((x) => x.kind);
    expect(kinds).toEqual(["clamp", "carrier", "block", "block", "block", "plate", "block", "block", "plate", "block", "plate", "clamp"]);
    // Each takes a device that suits it.
    const clamp = addProjectDevice(p, { name: "End clamp", maker: "", part: "", kind: "endClamp", w: 9.5, h: 45, d: 30 });
    expect(() => setStripSetup(p, "X1", { carrierDevice: clamp.id })).toThrow(/isn't a marker carrier/);
    setStripSetup(p, "X1", { clampDevice: clamp.id });
    expect(stripPartPieces(p, refs)[0]!.w).toBe(9.5);
    // Kept through a save; a device deleted leaves the tick without one.
    expect(parseProject(JSON.parse(JSON.stringify(p))).strips).toEqual({ X1: { clamps: "both", clampDevice: clamp.id, carrier: "left", plates: true } });
    removeProjectDevice(p, clamp.id);
    expect(p.strips!.X1).toEqual({ clamps: "both", carrier: "left", plates: true });
    // All off: nothing kept.
    setStripSetup(p, "X1", { clamps: null, carrier: null, plates: false });
    expect(p.strips).toBeUndefined();
    expect(() => setStripSetup(p, "X9", { clamps: "left" })).toThrow(/No terminal strip/);
  });

  test("a terminal device's levels and conductor size read from a file", () => {
    const [d] = parseProjectDevices([{ id: "d1", serial: "ABCDEFGH", name: "T", maker: "", part: "", kind: "terminal", w: 5.2, h: 70, d: 0, levels: 2, conductor: 2.5 }]);
    expect([d!.levels, d!.conductor]).toEqual([2, 2.5]);
    expect(parseProjectDevices([{ id: "d1", serial: "ABCDEFGH", name: "T", maker: "", part: "", kind: "terminal", w: 5.2, h: 70, d: 0, levels: 5 }])[0]!.levels).toBeUndefined();
  });
});
