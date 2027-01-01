/** v0.8.x8 step 6c: one Earth, an earth rail that looks like one, and earth bars on the layout (E149). */
import { sheetName } from "./panel";
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject, earthConnections } from "./checks";
import { netJoins } from "./conductors";
import { deviceRows } from "./devicerows";
import { earthBarHoles, viewTakes } from "./ga";
import { EARTH_DIST, FORMAT_VERSION, newProject, type Project } from "./model";
import { addEarthBar, addElement, addGaItem, addGaPage, addProjectDevice, addSupply, conductorsOf, connect, deleteGaItems, earthBarSize, setDevices, updateElement, updateGaItem } from "./ops";
import { billOfMaterials, endName } from "./schedules";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";
import { saveSheetTemplate } from "./templates";
import { parseProject } from "./validate";
import { earthConductors } from "./wires";
import { refreshConductors } from "./conductors";

const { project: ks, parts, ga } = buildKs01(null);
const copy = (q: Project) => parseProject(JSON.parse(JSON.stringify(q)));
const geo = (q: Project, id: string) => {
  const el = q.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!;
  return localGeometry(el, elementTexts(el, q));
};
const plate = (q: Project) => addGaPage(q, "Backplate", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });

describe("E149: the one Earth, built in", () => {
  test("every new project has it, on no supply, with nothing to set up", () => {
    const q = newProject("x");
    expect(q.distributions).toEqual([{ id: EARTH_DIST, supply: "", role: "pe", name: "E", colour: "GnYe" }]);
    expect(q.supplies).toEqual([]);
  });
  test("every file holds it: one without it gets it, and a file's own version of it is the built-in one", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(47);
    const raw = JSON.parse(JSON.stringify(newProject("x")));
    raw.distributions = [];
    expect(parseProject(raw).distributions.map((d) => d.id)).toEqual([EARTH_DIST]);
    raw.distributions = [{ id: EARTH_DIST, supply: "", role: "pe", name: "PE", colour: "Bk" }];
    expect(parseProject(raw).distributions).toEqual([{ id: EARTH_DIST, supply: "", role: "pe", name: "E", colour: "GnYe" }]);
  });
  test("a template carries no Earth; a rail on it stays on it", () => {
    const q = newProject("x");
    const pg = q.pages[0]!.id;
    addElement(q, pg, "rail", [10, 20], { params: { dist: EARTH_DIST, length: 20 } });
    const t = saveSheetTemplate(q, pg, "earth");
    expect(t.distributions ?? []).toEqual([]);
  });
});

describe("E149: an earth rail", () => {
  test("a rail on the Earth draws thin and dash-dot, the earth sign before its name, and no number", () => {
    const g = geo(ks, parts.earthRail!.id);
    const line = g.prims.find((x) => x.t === "line" && x.dash === "dashdot");
    expect(line).toBeTruthy();
    const supply = geo(ks, parts.feed24!.id);
    void supply;
    const texts = g.prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts).toEqual(["E"]);
    // The sign: a stem and three bars, left of the name.
    const nameAt = g.prims.find((x) => x.t === "text")!;
    const signLines = g.prims.filter((x) => x.t === "line" && !x.dash);
    expect(signLines).toHaveLength(4);
    expect(signLines.every((x) => x.t === "line" && x.pts.every((p) => p[0] < (nameAt.t === "text" ? nameAt.at[0] : 0)))).toBe(true);
  });
  test("drawn as a Feed: the earth sign and its name where the wire ends; Check asks for no rail for it", () => {
    const q = copy(ks);
    const pg = q.pages.find((x) => x.elements.some((e) => e.id === parts.earthRail!.id))!;
    const f = addElement(q, pg.id, "rail", [20, 80], { params: { dist: EARTH_DIST, drawsAs: "feed" } });
    const g = geo(q, f.id);
    expect(g.prims.flatMap((x) => (x.t === "text" ? [x.text] : []))).toEqual(["E"]);
    expect(g.prims.filter((x) => x.t === "line")).toHaveLength(4);
    expect(checkProject(q).some((m) => m.ids.includes(f.id) && /no rail drawn as a rail/.test(m.message))).toBe(false);
  });
  test("its wires are earth wires: numbers hidden by the rules, and the wire check says Earth", () => {
    expect(earthConductors(ks).has(ks.conductors.find((c) => c.terminals.some(([id]) => id === parts.earthRail!.id))!.id)).toBe(true);
    expect(endName(ks, parts.earthRail, "12")).toBe("Earth");
    const pe = ks.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "earth" && e.params.type !== "functional");
    if (pe) expect(endName(ks, pe, "E")).toBe("Earth");
  });
  test("every earth symbol (but a clean earth), earth terminal and earth block is on the Earth", () => {
    const q = newProject("x");
    const a = q.pages[0]!.id;
    const s = addSupply(q, { name: "Mains", voltage: 230, system: "1ph" });
    void conductorsOf(q, s.id);
    const k1 = addElement(q, a, "socket", [20, 20]);
    const e1 = addElement(q, a, "earth", [40, 40], { params: { type: "protective" } });
    const fe = addElement(q, a, "earth", [60, 40], { params: { type: "functional" } });
    const t = addElement(q, a, "terminal", [80, 40], { params: { function: "earth" } });
    const k2 = addElement(q, a, "socket", [100, 20]);
    connect(q, a, [k1.id, "E"], [e1.id, "E"]);
    connect(q, a, [k2.id, "E"], [fe.id, "E"]);
    connect(q, a, [k2.id, "L"], [t.id, "1"]);
    refreshConductors(q);
    const joins = netJoins(q);
    const onEarth = new Set(joins.flatMap((j) => [j.a[0], j.b[0]]));
    expect(onEarth.has(e1.id)).toBe(true);
    expect(onEarth.has(t.id)).toBe(true);
    expect(onEarth.has(fe.id)).toBe(false);
  });
  test("in KS-01: sheet 3's rail under the meters, both screens dropped onto it", () => {
    const pg = ks.pages.find((x) => x.elements.some((e) => e.id === parts.earthRail!.id))!;
    expect(pg.number).toBe(3);
    const drops = pg.segments.filter((s) => s.to[0] === parts.earthRail!.id || s.from[0] === parts.earthRail!.id);
    expect(drops).toHaveLength(2);
    expect(drops.every((s) => pg.elements.find((e) => e.id === s.from[0])?.symbol === "screen")).toBe(true);
  });
});

describe("E149: an earth bar on the layout", () => {
  test("starts as M5, 10 ways, so 270 × 15 mm (E254); no tag", () => {
    const q = newProject("x");
    const b = plate(q);
    const it = addEarthBar(q, b.id, [300, 400]);
    expect([it.kind, it.x, it.y, it.w, it.h]).toEqual(["earthbar", 165, 393, 270, 15]);
    expect(earthBarSize(it)).toEqual({ length: 270, width: 15, points: 10, hole: "M5" });
    expect(it.tag).toBeUndefined();
  });
  test("its thread and ways are picked in its Properties; its size follows (E254), whichever way it lies", () => {
    const q = newProject("x");
    const b = plate(q);
    const it = addEarthBar(q, b.id, [300, 400]);
    [it.w, it.h] = [it.h, it.w];
    updateGaItem(q, b.id, it.id, { points: 12, hole: "M6" });
    expect([it.w, it.h]).toEqual([20, 350]);
    expect(earthBarSize(it)).toEqual({ length: 350, width: 20, points: 12, hole: "M6" });
    expect(() => updateGaItem(q, b.id, it.id, { points: 1 })).toThrow();
  });
  test("drawn to size: its ways at the pitch, centred, a slot at each end (E254)", () => {
    const h = earthBarHoles({ id: "g", kind: "earthbar", x: 0, y: 0, w: 270, h: 15, points: 10, hole: "M5" });
    expect(h.d).toBe(5);
    expect(h.slots).toEqual([[18, 7.5], [252, 7.5]]);
    expect(h.points).toHaveLength(10);
    const gaps = h.points.slice(1).map((p, i) => Math.round((p[0] - h.points[i]![0]) * 1000) / 1000);
    expect(new Set(gaps)).toEqual(new Set([22]));
    expect(h.points[0]![0]).toBe(36);
    expect(h.points[9]![0]).toBe(234);
  });
  test("goes on a backplate only", () => {
    expect(viewTakes("backplate", "earthbar")).toBe(true);
    expect(viewTakes("door-front", "earthbar")).toBe(false);
    expect(viewTakes("door-back", "earthbar")).toBe(false);
    const q = newProject("x");
    const d = addGaPage(q, "Door", { scale: 5, enclosure: { w: 600, h: 800 }, view: "door-front" });
    expect(() => addEarthBar(q, d.id, [300, 400])).toThrow(/earth bar/);
  });
  test("a device for the bill of materials, picked in Design's Devices view; listed by its size without one", () => {
    const q = newProject("x");
    const b = plate(q);
    const it = addEarthBar(q, b.id, [300, 400]);
    const row = deviceRows(q).find((r) => r.key === `ebar:${it.id}`)!;
    expect([row.type, row.tag, row.suits]).toEqual(["Earth bar", "", ["earthBar"]]);
    expect(billOfMaterials(q).map((r) => r.item)).toContain("Earth bar M5, 10 ways, 270 × 15 mm");
    const dev = addProjectDevice(q, { name: "Earth bar, 20 way", maker: "Maker", part: "EB-20", kind: "earthBar", w: 450, h: 15, d: 5 });
    setDevices(q, [`ebar:${it.id}`], dev.id);
    expect(it.device).toBe(dev.id);
    expect(billOfMaterials(q).find((r) => r.part === "EB-20")?.item).toBe("Earth bar, 20 way");
    // It takes and draws nothing: no "has no device yet" for it.
    const r = copy(q);
    delete r.pages.find((x) => x.ga)!.gaItems![0]!.device;
    expect(checkProject(r).some((m) => /has no device yet/.test(m.message))).toBe(false);
  });
  test("saved and opened again with its thread, ways and device", () => {
    const q = newProject("x");
    const b = plate(q);
    const it = addEarthBar(q, b.id, [300, 400]);
    updateGaItem(q, b.id, it.id, { points: 8, hole: "M6" });
    const back = copy(q).pages.find((x) => x.id === b.id)!.gaItems![0]!;
    expect(back).toEqual(it);
  });
});

describe("E149: Check counts the earth connections against the bars' points (CK-84)", () => {
  const msgs = (q: Project) => checkProject(q).filter((m) => /earth connection/.test(m.message)).map((m) => `${m.level}: ${m.message}`);
  test("KS-01: 17 earth connections, bars of 3, 2 and 2 points (the last M4, v0.9 E343) and its pan's 24 holes: said, as info (E230)", () => {
    expect(earthConnections(ks)).toBe(17); // With sheet 47's earth across a pair of link ends (v0.9 E861), sheet 46's earth terminal (v0.9 E680), sheet 35's screen drained onto the earth rail (v0.8 E342), the pan's four circuits (v0.9 E153), the light on the top (v0.9 E222), the earth terminal of sheet 40's supply (v0.9 E244), sheet 45's bonded secondary's two earth wires (v0.9 E609) and its exhaust fan's E to the earth symbol (v0.9 E611; the two fans' loop, E to E, is on no earth by name).
    const pg = ks.pages.find((x) => x.gaItems?.some((it) => it.id === ga.earthBar1!.id))!;
    expect(msgs(ks)).toEqual([`info: ${sheetName(pg)}: 17 earth connections on the drawing; the layout's bars have 31 ways`]);
  });
  test("either bar alone is short; neither: no earth bar", () => {
    const q = copy(ks);
    // Its pan assembly has earth bars of its own (v0.9 E153): off, for the bars alone.
    for (const x of q.pages) if (x.gaItems) x.gaItems = x.gaItems.filter((it) => it.kind !== "assembly");
    const pg = q.pages.find((x) => x.gaItems?.some((it) => it.id === ga.earthBar1!.id))!;
    // The M4 bar (v0.9 E343) and the M5 taken off, the M6 alone.
    deleteGaItems(q, pg.id, [ga.earthBar2!.id, ga.earthBar3!.id]);
    expect(msgs(q)).toEqual([`warning: ${sheetName(pg)}: 17 earth connections on the drawing; the layout's bars have 3 ways: 14 short`]);
    deleteGaItems(q, pg.id, [ga.earthBar1!.id]);
    expect(msgs(q)).toEqual(["warning: Backplate C1: 17 earth connections and no earth bar on the layout"]); // the first backplate
  });
  test("with no backplate laid out, the count still said (E230)", () => {
    const q = copy(ks);
    for (const pg of q.pages) {
      pg.gaItems = (pg.gaItems ?? []).filter((it) => it.kind !== "earthbar" && it.kind !== "assembly");
      if (pg.ga?.view === "backplate") pg.ga.view = "door-back";
    }
    expect(msgs(q)).toEqual(["info: 17 earth connections on the drawing; no backplate laid out yet for its earth bars"]);
  });
  test("a wire counts once, though both its ends are on earth", () => {
    const q = newProject("x");
    const a = q.pages[0]!.id;
    const r = addElement(q, a, "rail", [10, 50], { params: { dist: EARTH_DIST, length: 30 } });
    const e = addElement(q, a, "earth", [20, 30]);
    const k = addElement(q, a, "socket", [30, 20]);
    connect(q, a, [e.id, "E"], [r.id, "10"]);
    connect(q, a, [k.id, "E"], [r.id, "20"]);
    expect(earthConnections(q)).toBe(2);
    updateElement(q, a, r.id, { params: { dist: "" } });
    expect(earthConnections(q)).toBe(1);
    void addGaItem;
  });
});
