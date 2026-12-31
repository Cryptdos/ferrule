/**
 * v0.9.x16: the entries ruled on 30 Dec 2026 whose rule is the core's and that had no test of their own on the board: a
 * channel and what's on it (E696, E746, E747, E748), names and tags (E701, E714, E720), the spare (E710), a device's
 * layers (E718), a module's pieces and the map (E742, E744), what's drawn (E757, E770, E772) and Check (E802).
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { notesLayout } from "./annotations";
import { addController, addModule, setChannelCount, updateController, updateModule } from "./controllers";
import { mapEntriesOf } from "./ctrlmap";
import { allocate, channelTypes, duplicateAsTagged, spareShares, takenTypes } from "./design";
import { deviceHas } from "./devices";
import { newProject, type Element, type PlantItem, type Project } from "./model";
import { giveChannelRoles, pointsAsUsed } from "./modules";
import { addElement, addPlant, addSupply, conductorsOf, connect, placePlantView, setQuickEntry } from "./ops";
import { addNetwork } from "./network";
import { placeSite } from "./runs";
import { distributionChecks } from "./supplies";
import { nextTagFree } from "./tagnext";
import { ownSheet, piecesOn } from "./todraworder";
import { getSymbol } from "./symbols";

function rack(type: "uio" | "di" | "do", channels: number): { p: Project; m: PlantItem } {
  const p = newProject("t");
  const c = addController(p);
  const m = addModule(p, c.id, { type, channels });
  return { p, m: p.plant.find((x) => x.id === m.id)! };
}
const sensor = (p: Project, tag: string, more = {}) => addPlant(p, tag, "Sensor", ["1", "2"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2"], roles: { "1": "signal", "2": "return" }, signal: "Resistance" }], ...more });

describe("v0.9 E696: a universal channel is a digital output only where its device says so", () => {
  test("DI, AI and AO to start; ticked on its device, DO too", () => {
    const { p, m } = rack("uio", 4);
    const ch = m.points![0]!;
    expect(channelTypes(m, ch).sort()).toEqual(["AI", "AO", "DI"]);
    const dev = { id: "d1", name: "UIO", kind: "module", channelCaps: { all: { di: true, do: true, ai: ["Voltage"], ao: ["Voltage"], loop: false } } };
    (p.devices ??= []).push(dev as never);
    m.device = "d1";
    expect(takenTypes(p, m, ch)).toEqual(["DI", "DO", "AI", "AO"]);
  });
});

describe("v0.9 E746, E747, E748: a module's channels", () => {
  test("a universal channel is judged by the point on it; with none, as it starts", () => {
    const { p, m } = rack("uio", 4);
    const it = sensor(p, "TT-01");
    const [a, b] = [m.points![0]!, m.points![1]!];
    allocate(p, it.id, "Value", { module: m.id, point: a.name });
    const used = pointsAsUsed(p, m);
    expect(used.find((q) => q.name === a.name)!.form).toBe("analogue-in");
    expect(used.find((q) => q.name === b.name)!.form).toBe(b.form);
  });
  test("its terminals know what they do: its own its input, the shared one its common; said by hand, it's left", () => {
    const m = { id: "m", module: { type: "di" }, terminals: ["1", "2", "3"], pins: { "1": { id: "DI1" }, "2": { id: "DI2" }, "3": { id: "C" } }, points: [
      { name: "DI1", form: "dry-in", pins: ["1", "3"] },
      { name: "DI2", form: "dry-in", pins: ["2", "3"], roles: { "2": "common", "3": "input" } },
    ] } as unknown as PlantItem;
    giveChannelRoles(m);
    expect(m.points![0]!.roles).toEqual({ "3": "common", "1": "input" });
    expect(m.points![1]!.roles).toEqual({ "2": "common", "3": "input" });
  });
  test("a relay's by NO and NC", () => {
    const m = { id: "m", module: { type: "do" }, terminals: ["1", "2", "3"], pins: { "1": { id: "C" }, "2": { id: "NO" }, "3": { id: "NC" } }, points: [{ name: "DO1", form: "contact", pins: ["1", "2", "3"] }] } as unknown as PlantItem;
    giveChannelRoles(m);
    expect(m.points![0]!.roles).toEqual({ "1": "common", "2": "no", "3": "nc" });
  });
  test("its count and its terminals are one thing: more go on made as its others are, fewer take its last off, and a point on one goes back", () => {
    const { p, m } = rack("di", 8);
    const each = m.terminals.length;
    updateModule(p, m.id, { channels: 12 });
    expect(m.points!.filter((q) => channelTypes(m, q).length).length).toBe(12);
    expect(m.terminals.length).toBeGreaterThan(each);
    const it = addPlant(p, "PS-01", "Pressure switch", ["1", "2"], { points: [{ name: "Low", form: "contact", pins: ["1", "2"] }] });
    const last = m.points![11]!.name;
    allocate(p, it.id, "Low", { module: m.id, point: last });
    updateModule(p, m.id, { channels: 8 });
    expect([m.points!.filter((q) => channelTypes(m, q).length).length, m.terminals.length]).toEqual([8, each]);
    const at = () => p.plant.find((x) => x.id === it.id)!.points![0]!.channel;
    expect(at()).toBeUndefined();
    // Put back, the point's back on it.
    updateModule(p, m.id, { channels: 12 });
    expect(at()).toEqual({ module: m.id, point: last });
    setChannelCount(p, m, 12);
    expect(m.points!.filter((q) => channelTypes(m, q).length).length).toBe(12);
  });
});

describe("v0.9 E701, E714, E720: names and tags", () => {
  test("a point renamed in the one line is that point, with everything it had", () => {
    const p = newProject("t");
    const it = sensor(p, "TT-01");
    it.points![0]!.goesTo = undefined;
    setQuickEntry(p, it.id, "Temperature: 1 2");
    expect(p.plant[0]!.points!.map((q) => [q.name, q.form, q.signal])).toEqual([["Temperature", "analogue-out", "Resistance"]]);
  });
  test("rows pasted are more plant: their points and set-up, no channel, the tags they're given", () => {
    const p = newProject("t");
    const it = sensor(p, "TT-01");
    it.points![0]!.channel = { module: "x", point: "AI1" };
    const { plant } = duplicateAsTagged(p, [it.id], [["TT-02"], [""]]);
    expect(plant.map((x) => x.tag)).toEqual(["TT-02", ""]);
    for (const x of plant) expect([x.points![0]!.signal, x.points![0]!.channel]).toEqual(["Resistance", undefined]);
  });
  test("a tag that's taken counts on: past splits, keeping its ending and its width", () => {
    const used = new Set(["FCU-02-S-08A", "FCU-02-S-08B", "EF-09-TT", "EF-10-TT", "CV"]);
    expect(nextTagFree(used, "FCU-02-S-07")).toBe("FCU-02-S-09");
    expect(nextTagFree(used, "FCU-02-S-08A")).toBe("FCU-02-S-08C");
    expect(nextTagFree(used, "EF-09-TT")).toBe("EF-11-TT");
    expect(nextTagFree(used, "CV")).toBe("CV-2");
  });
});

describe("v0.9 E710: the spare warns only below what's wanted", () => {
  test("plain at or above it, amber below; nothing with none wanted", () => {
    // Eight channels, one to be used: seven spare, 87.5 %.
    const { p } = rack("di", 8);
    addPlant(p, "TS-01", "Switch", ["1", "2"], { points: [{ name: "Run", form: "contact", pins: ["1", "2"] }] });
    const below = (wanted: number | null) => (updateController(p, p.controllers![0]!.id, { spareWanted: wanted }), spareShares(p)[0]!.below);
    expect([below(80), below(87), below(88), below(null)]).toEqual([false, false, true, false]);
  });
});

describe("v0.9 E718: what a plant device is, in layers", () => {
  test("what's ticked, else what's set on it, else what the plant that's it is, and which", () => {
    expect(deviceHas({ has: { power: "none", panel: false } })).toMatchObject({ power: "none", panel: false, net: false });
    expect(deviceHas({ va: 5 })).toMatchObject({ power: "takes", from: { power: "what's set on it" } });
    expect(deviceHas({}, [{ inPanel: true, connects: "comms", powered: false }])).toMatchObject({ power: "none", panel: true, net: true, from: { panel: "its plant" } });
  });
  test("every one of its plant by others, its voltage and draw are nothing to this panel", () => {
    expect(deviceHas({ va: 90 }, [{ powered: true, others: true }]).power).toBe("others");
    expect(deviceHas({ va: 90 }, [{ powered: true, others: true }, { powered: true }]).power).toBe("takes");
  });
});

describe("v0.9 E742, E744: down a module's channels", () => {
  const { p, m } = rack("uio", 8);
  const t1 = sensor(p, "TT-01");
  const valve = addPlant(p, "CV-01", "Valve", ["Y", "X", "G0"], { points: [
    { name: "Position", form: "analogue-in", pins: ["Y", "G0"], roles: { Y: "signal", G0: "return" }, signal: "Voltage" },
    { name: "Feedback", form: "analogue-out", pins: ["X", "G0"], roles: { X: "signal", G0: "return" }, signal: "Voltage" },
  ] });
  const ch = (i: number) => ({ module: m.id, point: m.points![i]!.name });
  allocate(p, t1.id, "Value", ch(0));
  allocate(p, valve.id, "Position", ch(1));
  allocate(p, valve.id, "Feedback", ch(2));
  test("each plant's points on it in channel order, those that share a terminal together", () => {
    expect(piecesOn(p, m).map((x) => [x.plant.tag, x.points.map((q) => q.name), x.whole])).toEqual([["TT-01", ["Value"], true], ["CV-01", ["Position", "Feedback"], true]]);
  });
  test("one that needs a relay, power or comms wants a sheet of its own, and says what for", () => {
    expect(ownSheet(t1)).toBe("");
    expect(ownSheet({ ...t1, points: [{ name: "Run", form: "contact", pins: ["1"], goesTo: "relay" }] })).toBe("a relay");
    expect(ownSheet({ ...t1, points: [{ name: "Power", form: "supply-in", pins: ["1"] }, { name: "Comms", form: "comms", pins: [] }] })).toBe("power, comms");
  });
  test("the map with its IO: a line a channel, the point on it and how it's carried, or SPARE; off, as it was", () => {
    const el = (io: boolean) => ({ id: "e", symbol: "ctrlmap", params: { ctrl: "", io } }) as unknown as Element;
    expect(mapEntriesOf(p, el(false))[0]!.io).toBeUndefined();
    const io = mapEntriesOf(p, el(true))[0]!.io!;
    expect(io.length).toBe(8);
    expect(io[0]).toEqual({ ch: m.points![0]!.name, on: "TT-01 Value", signal: "Resistance" });
    expect(io[3]!.on).toBe("SPARE");
  });
});

describe("v0.9 E757, E770, E772: what's drawn", () => {
  test("a numbered terminal's box: 2.7 mm high, a little under 1 mm off the view's edge, a view's all one width", () => {
    const p = newProject("t");
    const it = addPlant(p, "TT-01", "Sensor", ["1", "2", "10"], { points: [{ name: "Value", form: "analogue-out", pins: ["1", "2", "10"] }] });
    const v = placePlantView(p, p.pages[0]!.id, it.id, [20, 20]);
    // Four corners, unfilled, 1.45 units high.
    const boxes = getSymbol("plant-view")!.draw(v).prims.flatMap((x) => {
      const pts = x.t === "poly" && x.fill === false && x.pts.length === 4 ? x.pts : [];
      const [xs, ys] = [pts.map((q) => q[0]), pts.map((q) => q[1])];
      const b = { y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      return pts.length && Math.abs(b.h - 1.45) < 1e-6 ? [b] : [];
    });
    expect(boxes.length).toBe(3);
    expect(new Set(boxes.map((b) => b.w.toFixed(3))).size).toBe(1);
    expect(boxes[0]!.h * (277 / 150)).toBeCloseTo(2.68, 1);
    for (const b of boxes) expect(b.y * (277 / 150)).toBeCloseTo(0.74, 1);
  });
  test("a centred code block's words stay in its box, wherever its text is aligned", () => {
    for (const k of [0, 0.5, 1] as const) {
      const prims = notesLayout("Words\n\n```\nshort\na much longer line\n```", 1.5, 60, k).prims;
      const box = prims.find((q) => q.t === "line" && q.pts.length === 5) as { pts: [number, number][] };
      const [left, right] = [Math.min(...box.pts.map((q) => q[0])), Math.max(...box.pts.map((q) => q[0]))];
      expect(left + (right - left) * k).toBeCloseTo(0, 6);
      for (const q of prims) if (q.t === "text" && /short|longer/.test(q.text)) expect(q.at[0]).toBeGreaterThan(left);
    }
  });
  test("the site's LAN has one box, a socket an uplink; another network has none", () => {
    const p = newProject("t");
    const site = addNetwork(p, "lan", "BACnet/IP");
    Object.assign(site, { sitsOn: true, uplinks: 3 });
    const box = placeSite(p, p.pages[0]!.id, site.id, [20, 60]);
    expect(box.params).toMatchObject({ net: site.id, up: 3 });
    expect(() => placeSite(p, p.pages[0]!.id, site.id, [20, 70])).toThrow(/drawn already/);
    const bus = addNetwork(p, "bus", "Modbus RTU");
    expect(() => placeSite(p, p.pages[0]!.id, bus.id, [20, 70])).toThrow(/isn't the site's/);
  });
});

describe("v0.9 E802: a rail nothing feeds says where its supply comes in", () => {
  test("its Incoming supply drawn, and no wire between them", () => {
    const p = newProject("t");
    const pg = p.pages[0]!.id;
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const [plus, zero] = conductorsOf(p, s.id);
    const rail = addElement(p, pg, "rail", [4, 20], { params: { dist: plus!.id, length: 40 } });
    const back = addElement(p, pg, "rail", [4, 60], { params: { dist: zero!.id, length: 40 } });
    const lamp = addElement(p, pg, "lamp", [20, 40]);
    connect(p, pg, [rail.id, "16"], [lamp.id, "+V"]);
    connect(p, pg, [lamp.id, "-V"], [back.id, "16"]);
    const bare = distributionChecks(p).map((f) => f.message).join("\n");
    expect(bare).toContain("nothing supplies it");
    expect(bare).not.toContain("comes in on sheet");
    addElement(p, pg, "supply", [60, 40], { params: { supply: s.id } });
    expect(distributionChecks(p).map((f) => f.message).join("\n")).toContain("Controls comes in on sheet 1, and no wire joins them");
  });
});

describe("v0.9.x16: the kitchen sink's cases", () => {
  test("a plant in pieces, a bus's screen, the site's box and a wire beside straight are on its sheets", () => {
    const k = buildKs01(null);
    const cables = k.sheets.cables;
    expect(cables.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === k.plant.pieces!.id).map((e) => e.params.shows)).toEqual(['["Run"]', '["Fault","Enable"]']);
    expect(k.parts.siteBox!.params.up).toBe(2);
    expect(k.wires.beside!.tapBy).toBe(1);
    expect(k.parts.runBlock!.params.flex).toBe("OG OS RG");
  });
});
