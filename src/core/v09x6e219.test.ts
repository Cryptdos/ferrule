/** v0.9 E219: a socket outlet has no device: its gangs, what's built in and what it allows for are the part's. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { deviceRows } from "./devicerows";
import { parseDeviceEntry } from "./devices";
import { GA_SIZES, SUITS, depthOf, deviceSize, sizeKey, throughPage } from "./ga";
import { newProject, type GaItem, type Page, type Project } from "./model";
import { addElement, addSupply, connect, updateElement } from "./ops";
import { billOfMaterials } from "./schedules";
import { compile, initialState, toggle } from "./sim";
import { socketWords } from "./sockets";
import { supplyLoads } from "./supplyload";
import { localGeometry } from "./symbols";

await AvoidLib.load();
const params = (gangs: "1" | "2", built: "none" | "rcd") => ({ gangs, built });

function wired(built: "none" | "rcd" = "rcd") {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const s = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const inc = addElement(p, pg, "supply", [10, 6], { params: { supply: s.id } });
  const x = addElement(p, pg, "socket", [20, 30], { params: { built } });
  connect(p, pg, [inc.id, "L"], [x.id, "L"]);
  connect(p, pg, [inc.id, "N"], [x.id, "N"]);
  return { p, pg, x, inc };
}

describe("v0.9 E219: what a socket outlet is, on the part", () => {
  test("a new one is two gang with an RCD, 13 A allowed for", () => {
    const p = newProject("t");
    const x = addElement(p, p.pages[0]!.id, "socket", [20, 30]);
    expect([x.params.gangs, x.params.built, x.params.allow]).toEqual(["2", "rcd", 13]);
  });
  test("its size is its gangs', with an RCD or without: 86 square or 146 by 86, 50 deep", () => {
    const p = newProject("t");
    const pg = p.pages[0]!;
    for (const built of ["none", "rcd"] as const) {
      expect(deviceSize(p, addElement(p, pg.id, "socket", [20, 30], { params: params("1", built) }))).toEqual({ w: 86, h: 86 });
      const two = addElement(p, pg.id, "socket", [20, 30], { params: params("2", built) });
      expect(deviceSize(p, two)).toEqual({ w: 146, h: 86 });
      expect(depthOf(p, { id: "g", kind: "device", x: 0, y: 0, w: 146, h: 86, refs: [two.id] } as GaItem)).toBe(50);
    }
  });
  test("in words, each of the four", () => {
    expect((["1", "2"] as const).flatMap((g) => (["none", "rcd"] as const).map((b) => socketWords({ params: params(g, b) })))).toEqual(["Socket outlet, 13 A, 1 gang", "Socket outlet, 13 A, 1 gang, with RCD", "Socket outlet, 13 A, 2 gang", "Socket outlet, 13 A, 2 gang, with RCD"]);
  });
  test("the RCD is drawn in its box, round L and N and not the earth; without one it's as it was, its terminals the same", () => {
    const p = newProject("t");
    const geo = (b: "none" | "rcd") => localGeometry(addElement(p, p.pages[0]!.id, "socket", [20, 30], { params: { built: b } }), "");
    const [plain, rcd] = [geo("none"), geo("rcd")];
    expect(plain.body).toEqual({ x: -1.5, y: -1.5, w: 9, h: 3 });
    expect(rcd.terminals).toEqual(plain.terminals);
    const ring = rcd.prims.find((q) => q.t === "ellipse")!;
    expect(plain.prims.some((q) => q.t === "ellipse")).toBe(false);
    expect(ring.t === "ellipse" && ring.c[0] + ring.rx < 6 && ring.c[1] > rcd.body.y && ring.c[1] < rcd.body.y + rcd.body.h).toBe(true);
  });
});

describe("v0.9 E219: no device anywhere", () => {
  test("not a kind of device, no generic size, not in Parts nor counted as having none; on the bill in words, with nothing to pick", () => {
    expect(SUITS.some((s) => s.key === "socket")).toBe(false);
    expect("socket" in GA_SIZES).toBe(false);
    for (const p of [buildCp01(AvoidLib.getInstance()).project, buildCp02(AvoidLib.getInstance()).project]) {
      const sockets = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "socket");
      expect(sockets.length).toBeGreaterThan(0);
      expect(deviceRows(p).some((r) => sockets.some((e) => r.key === `el:${e.id}`))).toBe(false);
      const line = billOfMaterials(p).filter((r) => /socket outlet/i.test(r.item));
      expect(line.map((r) => r.item)).toEqual(["Socket outlet, 13 A, 2 gang, with RCD"]);
    }
  });
  test("one in the shared library stays, suiting nothing, with what it said in its notes", () => {
    const was = parseDeviceEntry({ id: "a", name: "Twin socket", maker: "Maker A", part: "SKT-2", kind: "socket", gangs: 2, rcd: true, w: 146, h: 86 });
    expect(was).toMatchObject({ name: "Twin socket", part: "SKT-2", kind: "", notes: "Socket outlet, 2 gang, with RCD" });
  });
  test("it's on the panel still, and offered in Place parts…", () => {
    const { p, x } = wired();
    expect(sizeKey(p, x)?.key).toBe("socket");
  });
});

describe("v0.9 E219: in Simulate and Check", () => {
  test("it draws what it allows for, and tripped it's dead", () => {
    const { p, x, inc } = wired();
    const c = compile(p);
    const on = initialState(c);
    expect(on.energised[x.id]).toBe(true);
    expect(supplyLoads(p, c, on).supplies.find((y) => y.id === inc.id)!.liveVa).toBeCloseTo(13 * 230, 6);
    const off = toggle(c, on, x.id);
    expect(off.energised[x.id]).toBeFalsy();
    expect(supplyLoads(p, c, off).supplies.find((y) => y.id === inc.id)!.liveVa).toBe(0);
    expect(toggle(c, off, x.id).energised[x.id]).toBe(true);
  });
  test("with nothing built in there's nothing to click", () => {
    const { p, x } = wired("none");
    const c = compile(p);
    expect(c.inputs.some((i) => i.el === x.id)).toBe(false);
    expect(initialState(c).energised[x.id]).toBe(true);
  });
  test("what it allows for is as typed, and it isn't a load with no draw; it takes 230 V", () => {
    const { p, pg, x, inc } = wired();
    updateElement(p, pg, x.id, { params: { allow: 3 } });
    const c = compile(p);
    const L = supplyLoads(p, c, initialState(c));
    expect(L.supplies.find((y) => y.id === inc.id)!.worstVa).toBeCloseTo(690, 6);
    expect(L.undrawn).toBe(0);
    expect(checkProject(p).some((f) => /don't say what supply|doesn't say what supply/.test(f.message))).toBe(false);
    p.supplies[0]!.voltage = 110;
    expect(checkProject(p).some((f) => /takes 230 V AC; it's fed from Mains, 110 V AC/.test(f.message))).toBe(true);
  });
});

describe("v0.9 E219: it never goes through a side", () => {
  test("on a side it's screwed to it, and isn't asked for a cut-out", () => {
    const p = newProject("t");
    const x = addElement(p, p.pages[0]!.id, "socket", [20, 30]);
    const it: GaItem = { id: "g", kind: "device", x: 10, y: 10, w: 146, h: 86, refs: [x.id] };
    const side = (view: "side-left" | "side-right" | "top"): Page => ({ id: "s", number: 0, title: "Side", elements: [], segments: [], boundaryY: null, ga: { view, w: 300, h: 600, scale: 5 }, gaItems: [it] }) as unknown as Page;
    for (const v of ["side-left", "side-right", "top"] as const) expect(throughPage(p as Project, side(v), it)).toBe(false);
  });
});
