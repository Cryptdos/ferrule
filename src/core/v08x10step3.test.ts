/**
 * v0.8.x10 step 3: a plant view's side terminals keep their gap to the bottom (E245); its *Text width* with *Down*
 * wraps into columns (E248); a feed under a plant's terminals is straight (E250); *Generic* read from the device (E247).
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, newProject } from "./model";
import { addPlant, addProjectDevice, placePlantView, setDevices, updateElement } from "./ops";
import { isFeed, localGeometry, terminalPoint, viewLayout } from "./symbols";
import { elementTexts } from "./tags";
import { makerModel } from "./modules";
import { routeOf } from "./wires";

const { project: ks } = buildKs01(null);

describe("E245: a plant view's side terminals keep the gap to the bottom the first keeps to the top", () => {
  test("KS-01 sheet 11's router fed from the side: its lowest terminal's box clear of the bottom edge", () => {
    const v = ks.pages[10]!.elements.find((e) => e.params.pdesc === "Panel router, fed from the side")!;
    const L = viewLayout(v);
    const ys = L.terms.filter((t) => t.side === "left").map((t) => t.at[1]);
    const box = 2;
    expect(Math.min(...ys) - box / 2 - L.top).toBeCloseTo(L.bottom - (Math.max(...ys) + box / 2));
    expect(L.bottom - (Math.max(...ys) + box / 2)).toBeGreaterThan(0.5);
  });
});

describe("E250: a feed under a plant's terminals", () => {
  test("KS-01 sheet 11: every wire from a feed to a router is straight", () => {
    const pg = ks.pages[10]!;
    const feedWires = pg.segments.filter((s) => [s.from, s.to].some(([id]) => isFeed(pg.elements.find((e) => e.id === id)!)));
    expect(feedWires.length).toBeGreaterThanOrEqual(6);
    for (const s of feedWires) expect(routeOf(pg, s)).toHaveLength(2);
  });
  test("a view whose terminals have all gone to other sides keeps them on whole units", () => {
    const v = ks.pages[10]!.elements.find((e) => e.params.pdesc === "Panel router, fed from below")!;
    for (const t of viewLayout(v!).terms) expect(Number.isInteger(terminalPoint(v!, t.id)![0])).toBe(true);
  });
});

describe("E247: Generic read from the device", () => {
  test("no device, or a device with no maker and no model: Generic; else its maker and model", () => {
    const p = newProject("t");
    const it = addPlant(p, "", "Sensor", ["1", "2"]);
    expect(makerModel(p, it)).toBe("Generic");
    const bare = addProjectDevice(p, { name: "A sensor", maker: "", part: "", kind: "plant", w: 1, h: 1, d: 0 });
    setDevices(p, [`plant:${it.id}`], bare.id);
    expect(makerModel(p, it)).toBe("Generic");
    const named = addProjectDevice(p, { name: "Duct sensor", maker: "Maker B", part: "TS-1", kind: "plant", w: 1, h: 1, d: 0 });
    setDevices(p, [`plant:${it.id}`], named.id);
    expect(makerModel(p, it)).toBe("Maker B TS-1");
  });
  test("the file holds no Generic tick; the format moves on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(53);
    expect(ks.plant.some((x) => "generic" in x)).toBe(false);
  });
});

describe("E248: a plant view's Text width with its text Down", () => {
  test("a long description wraps into columns side by side, each up the page", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const it = addPlant(p, "", "Return air duct temperature sensor for the air handling unit", ["1", "2"]);
    const v = placePlantView(p, pg, it.id, [30, 30]);
    updateElement(p, pg, v.id, { params: { ptext: "down" } });
    const cols = () => localGeometry(v, elementTexts(v, p)).prims.filter((q) => q.t === "text" && q.vertical).length;
    const one = cols();
    updateElement(p, pg, v.id, { params: { ptext: "down", labelWidth: 12 } });
    expect(cols()).toBeGreaterThan(one);
  });
});
