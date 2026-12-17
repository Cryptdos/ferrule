/** v0.8.x8 step 9b: a fused terminal has a rating, read against its load (E167, turning round E107). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";

await AvoidLib.load();
import { newProject } from "./model";
import { addElement, addGaItem, addGaPage, addProjectDevice, setDevices } from "./ops";
import { deviceSays } from "./devices";
import { billOfMaterials } from "./schedules";
import { compile, initialState } from "./sim";
import { deviceFigureLines, deviceOver, supplyLoads } from "./supplyload";
import { getSymbol, localGeometry, typedAmps } from "./symbols";
import { elementTexts } from "./tags";

const texts = (p: ReturnType<typeof newProject>, el: ReturnType<typeof addElement>) => localGeometry(el, elementTexts(el, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));

describe("E167: a fused terminal's rating", () => {
  test("a typed rating's amps: its first number, mA where it says so", () => {
    expect(typedAmps("2A")).toBe(2);
    expect(typedAmps("2 A T")).toBe(2);
    expect(typedAmps("500mA")).toBe(0.5);
    expect(typedAmps("")).toBeUndefined();
    expect(typedAmps("fuse")).toBeUndefined();
  });
  test("the Rating box: on a fused terminal only (the switched fuse folded in, v0.9 E78); greyed From its device where its strip's device says one", () => {
    const def = getSymbol("terminal")!.params.find((x) => x.key === "rating")!;
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const plain = addElement(p, pg, "terminal", [10, 10]);
    const fused = addElement(p, pg, "terminal", [20, 10], { params: { function: "fuse", strip: "X9" } });
    const sw = addElement(p, pg, "terminal", [30, 10], { params: { function: "fuse" } });
    const hide = def.hideOff as (el: typeof plain) => boolean;
    expect([hide(plain), hide(fused), hide(sw)]).toEqual([true, false, false]);
    expect(def.when!(fused, p)).toBe(true);
    const d = addProjectDevice(p, { name: "Fuse terminal 4 A", maker: "", part: "", kind: "fuseTerminal", w: 8, h: 60, d: 40, ratedA: 4 });
    setDevices(p, ["strip:X9"], d.id);
    expect(def.when!(fused, p)).toBe(false);
    expect(def.fixed).toBe("From its device");
    // Its device says a rated current in Devices, as a fuse's does.
    expect(deviceSays("fuseTerminal").rated).toBe(true);
    // Printed with it: its device's, else typed.
    expect(texts(p, fused).some((t) => /^4 A/.test(t))).toBe(true);
    sw.params.rating = "2A";
    expect(texts(p, sw)).toContain("2A");
  });
  test("Simulate reads its load against it: of 2 A, amber past it; with none, its load and no warning", () => {
    const { project: p, parts } = buildKs01(AvoidLib.getInstance());
    const xf = parts.fusedTerminal!;
    const dev = () => {
      const c = compile(p);
      return supplyLoads(p, c, initialState(c)).devices.find((x) => x.id === xf.id)!;
    };
    expect(dev().ratedA).toBe(2);
    expect(deviceFigureLines(dev(), "A")[0]).toMatch(/ of 2 A$/);
    expect(deviceOver(dev()).max).toBe(false);
    xf.params.rating = "10mA";
    expect(dev().ratedA).toBe(0.01);
    expect(deviceOver(dev())).toEqual({ live: true, max: true });
    xf.params.rating = "";
    expect(dev().ratedA).toBeUndefined();
    expect(deviceFigureLines(dev(), "A")[0]).not.toMatch(/ of /);
    expect(deviceOver(dev())).toEqual({ live: false, max: false });
  });
  test("the bill of materials gives each fused terminal's fuse rating", () => {
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const t1 = addElement(p, pg, "terminal", [10, 10], { params: { function: "fuse", rating: "2A" } });
    const t2 = addElement(p, pg, "terminal", [13, 10], { params: { function: "fuse", rating: "2A" } });
    const t3 = addElement(p, pg, "terminal", [16, 10], { params: { function: "fuse" } });
    const ga = addGaPage(p, "Backplate", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    addGaItem(p, ga.id, { kind: "device", x: 10, y: 10, w: 30, h: 60, refs: [t1.id, t2.id, t3.id] });
    const rows = billOfMaterials(p).filter((r) => /^Fuse /.test(r.item));
    expect(rows.map((r) => [r.item, r.quantity])).toEqual([
      ["Fuse (rating not set), for a fused terminal", 1],
      ["Fuse 2A, for a fused terminal", 2],
    ]);
  });
  test("CP-01: its fused terminals' ratings were their labels; the labels are labels again", () => {
    const { project: p } = buildCp01(null);
    const fused = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.params.function === "fuse");
    expect(fused.length).toBeGreaterThan(0);
    expect(fused.every((e) => !e.label && typeof e.params.rating === "string" && e.params.rating)).toBe(true);
  });
});
