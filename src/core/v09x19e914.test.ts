import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { inventory } from "./inventory";
import type { ProjectDevice } from "./devices";
import { deviceRows } from "./devicerows";
import { elementDevice } from "./ga";
import type { Element, GaItem, ParamValue, Project } from "./model";
import { addElement, addGaItem, addGaPage, addPlant, addProjectDevice, addSupply, conductorsOf, connect, linkContact, setDevices } from "./ops";
import { pickSaid } from "./picksaid";
import { billOfMaterials } from "./schedules";
import { sizesPanel } from "./sizes.testkit";
import { fedWith } from "./supplies";

/** A panel with a 24 V DC supply, and a backplate to put things on. */
function rig() {
  const k = sizesPanel();
  const { p } = k;
  const dc = addSupply(p, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "24V", colour: "Og" }, { name: "0V", colour: "Wh" }] });
  const [plus, zero] = conductorsOf(p, dc.id).map((d, i) => k.rail(d, 70 + 2 * i)) as [Element, Element];
  const plate = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  let x = 10;
  const draw = (symbol: string, params: Record<string, ParamValue> = {}, label = "") => k.put(symbol, (x += 10), 40, { params, label });
  const on = (e: Element, part?: "handle"): GaItem => plate.gaItems!.find((it) => it.refs?.[0] === e.id && it.part === part) ?? addGaItem(p, plate.id, { kind: "device", x: 10 * x, y: 100, w: 20, h: 80, refs: [e.id], ...(part ? { part } : {}) });
  const says = (e: Element, part?: "handle") => pickSaid(p, on(e, part)).what;
  /** Wired across the 24 V. */
  const fed = (e: Element, a: string, b: string) => { connect(p, k.pg.id, [plus.id, String(x)], [e.id, a]); connect(p, k.pg.id, [e.id, b], [zero.id, String(x)]); return e; };
  const dev = (d: Pick<ProjectDevice, "name" | "kind"> & Partial<ProjectDevice>) => addProjectDevice(p, { maker: "M", part: "", w: 20, h: 80, d: 60, ...d }).id;
  const contacts = (coil: Element, n: number, symbol = "contact", params: Record<string, ParamValue> = {}) => { for (let i = 0; i < n; i++) linkContact(p, draw(symbol, params).id, coil.id); };
  return { ...k, draw, on, says, fed, dev, contacts };
}

describe("v0.9 E914: a part's line says everything it's picked by", () => {
  test("a relay: its name, then the voltage it's wired to and the poles drawn for it, where nobody's said either", () => {
    const { draw, says, fed, dev, contacts } = rig();
    const plain = draw("coil");
    expect(says(plain)).toBe("Relay, coil voltage not set");
    const k = fed(draw("coil"), "A1", "A2");
    contacts(k, 4);
    expect(says(k)).toBe("Relay, 24 V DC, needs at least 4 poles");
    // Its device says its own; its name what the device leaves out.
    const named = fed(draw("coil"), "A1", "A2");
    contacts(named, 2);
    named.device = dev({ name: "Relay 4CO", kind: "relay" });
    expect(says(named)).toBe("Relay 4CO, 24 V DC");
    const full = draw("coil");
    full.device = dev({ name: "Relay 24 V AC, two changeover", kind: "relay" });
    expect(says(full)).toBe("Relay 24 V AC, two changeover");
    const own = fed(draw("coil"), "A1", "A2");
    own.device = dev({ name: "Plug-in relay", kind: "relay", takes: { v: 230, kind: "ac" }, poles: 2 });
    expect(says(own)).toBe("Plug-in relay, 230 V AC, 2 pole");
  });

  test("a timer says what it does, and a contactor its poles and its rating", () => {
    const { draw, says, fed, contacts } = rig();
    const t = fed(draw("coil", { type: "timer", function: "off-delay" }), "A1", "A2");
    expect(says(t)).toMatch(/^Timer.*delay.*, 24 V DC$/);
    const c = fed(draw("coil", { type: "contactor" }), "A1", "A2");
    contacts(c, 1, "isolator", { function: "contactor", poles: 3, rating: "9A" });
    expect(says(c)).toBe("Contactor, 3 pole, 9A, 24 V DC");
  });

  test("a breaker, an RCBO, an isolator and a fuse: its poles, its rating and its auxiliaries", () => {
    const { draw, says, dev } = rig();
    expect(says(draw("isolator", { function: "breaker", poles: 3, rating: "C20A" }))).toBe("Circuit breaker, 3 pole, C20A");
    expect(says(draw("isolator", { function: "breaker", poles: 1 }))).toBe("Circuit breaker, 1 pole, rating not set");
    expect(says(draw("isolator", { function: "isolator", poles: 4, aux: 2, auxNc: 1 }, "63A MAIN SWITCH"))).toMatch(/^Isolator, 4 pole, 63A, .* auxiliary$/);
    expect(says(draw("fuse", { rating: "2A" }))).toBe("Fuse, 2A");
    expect(says(draw("fuse"))).toBe("Fuse, rating not set");
    const named = draw("isolator", { function: "breaker", poles: 1, rating: "B6A" });
    named.device = dev({ name: "MCB 1P B6", kind: "mcb" });
    expect(says(named)).toBe("MCB 1P B6");
    const bare = draw("isolator", { function: "breaker", poles: 2, rating: "B6A" });
    bare.device = dev({ name: "Miniature circuit breaker", kind: "mcb" });
    expect(says(bare)).toBe("Miniature circuit breaker, 2 pole, B6A");
  });

  test("a lamp, its voltage and colour; a push button, its colour, and a lit one its voltage; a selector, its positions and contacts", () => {
    const { draw, says, fed, dev } = rig();
    expect(says(fed(draw("lamp", { colour: "Rd" }), "+V", "-V"))).toBe("Indicator lamp, red, 24 V DC");
    const l = fed(draw("lamp", { colour: "Gn" }), "+V", "-V");
    l.device = dev({ name: "Indicator lamp 22 mm", kind: "lamp" });
    expect(says(l)).toBe("Indicator lamp 22 mm, 24 V DC, green");
    expect(says(draw("lamp", { colour: "Wh" }))).toBe("Indicator lamp, white, voltage not set");
    expect(says(draw("pushbutton"))).toBe("Push button, NO, black");
    const b = draw("pushbutton");
    b.device = dev({ name: "Push button 22 mm, illuminated green", kind: "pushbutton" });
    expect(says(b)).toBe("Push button 22 mm, illuminated green, lamp voltage not set");
    const lit = draw("pushbutton");
    lit.device = dev({ name: "Push button 22 mm", kind: "pushbutton", illuminated: true, colour: "Gn", takes: { v: 24, kind: "ac" } });
    expect(says(lit)).toBe("Push button 22 mm, illuminated green, 24 V AC");
    expect(says(draw("selector", { positions: "3" }))).toBe("Selector, 3 position, 1 contact");
  });

  test("a distribution block, its ways, or how many it needs; a handle, its colours and whether it's a lever", () => {
    const { p, draw, says, dev, rails } = rig();
    void rails;
    const b = draw("busbar", { dist: p.distributions.find((d) => d.name === "L")!.id, length: 20 });
    for (const i of [0, 4, 8]) connect(p, p.pages[0]!.id, [b.id, String(i)], [draw("fuse").id, "1"]);
    expect(says(b)).toBe("Distribution block, needs at least 3 ways");
    b.device = dev({ name: "Distribution block 125 A", kind: "block", ways: 7 });
    expect(says(b)).toBe("Distribution block 125 A, 7 ways");
    const q = draw("isolator", { function: "isolator", poles: 2, rating: "20A" });
    expect(says(q, "handle")).toBe("Isolator handle, red on yellow");
    q.device = dev({ name: "Isolator 2P 20 A", kind: "isolator", handle: "lever", handleColours: "black-grey" });
    expect(says(q, "handle")).toBe("Isolator handle, black and grey, lever");
  });

  test("a power supply, what it gives; a module by its device, or its type till one's picked", () => {
    const { p, dev } = rig();
    const plate = p.pages.find((g) => g.ga)!;
    const psu = addPlant(p, "", "Power supply", ["L", "N", "+", "-"], { prefix: "PSU", points: [] });
    psu.inPanel = true;
    const it = addGaItem(p, plate.id, { kind: "device", x: 50, y: 400, w: 50, h: 90, module: psu.id });
    expect(pickSaid(p, it)).toEqual({ what: "Power supply", unsaid: ["device"] });
    psu.device = dev({ name: "DIN rail supply", kind: "psu", gives: { v: 24, ac: false }, ratingVa: 60 });
    expect(pickSaid(p, it).what).toBe("DIN rail supply, 24 V DC, 60 VA");
  });

  test("what a load's fed with is what Check holds it against: across its supply, or from a transformer wired straight to it", () => {
    const k = rig();
    const lamp = k.fed(k.draw("lamp"), "+V", "-V");
    const mains = k.draw("lamp");
    k.w([k.rails[0]!, String(mains.pos[0] - 4)], [mains, "+V"]);
    k.w([mains, "-V"], [k.rails[1]!, String(mains.pos[0] - 4)]);
    const alone = k.draw("lamp");
    const fed = fedWith(k.p);
    expect([fed.get(lamp.id), fed.get(mains.id), fed.get(alone.id)]).toEqual([{ v: 24, ac: false }, { v: 230, ac: true }, undefined]);
  });
});

describe("v0.9 E914: the same words on the bill and the inventory, each counted by them", () => {
  const items = (p: Project) => billOfMaterials(p).map((r) => r.item.replace(" (no device picked)", ""));
  test("the entry's own: BMS-01's relays, KS-01's relay, timer and cam switch, DB-01's spare breakers with no rating set", () => {
    // With no device picked for them, as BMS-01's were till v0.9 E913.
    const bms = buildBms01(null).project;
    setDevices(bms, deviceRows(bms).filter((r) => r.group === "coils").map((r) => r.key), null);
    expect(billOfMaterials(bms).filter((r) => /^Relay/.test(r.item)).map((r) => [r.item, r.quantity])).toEqual([["Relay, 24 V DC, needs at least 1 pole (no device picked)", 5], ["Relay, 24 V DC, needs at least 4 poles (no device picked)", 1]]);
    const ks = items(buildKs01(null).project);
    for (const w of ["Relay 4CO, 24 V AC", "Timer relay, on-delay, 24 V AC, needs at least 3 poles", "Cam switch 64 mm, own plate, 3 position, 4 contacts"]) expect(ks).toContain(w);
    const { project: db, parts } = buildDb01(null);
    expect(items(db).filter((w) => /not set/.test(w))).toEqual([]);
    // As they were till v0.9 E913 gave them one.
    for (const e of [parts.q5!, parts.q4b!]) Object.assign(elementDevice(db, e)!, { name: `Spare, ${e.params.poles} pole`, ratedA: undefined, prints: undefined });
    expect(items(db).filter((w) => /not set/.test(w))).toHaveLength(2);
  });
  test("every part on a layout is on the bill and the inventory by its own line, and each line's count is how many there are", () => {
    for (const p of [buildCp02(null).project, buildKs01(null).project]) {
      const want = new Map<string, number>();
      for (const pg of p.pages) for (const it of pg.gaItems ?? []) if (it.kind === "device" && (it.refs?.length || it.module)) { const w = pickSaid(p, it).what; want.set(w, (want.get(w) ?? 0) + 1); }
      const bill = new Map<string, number>();
      for (const r of billOfMaterials(p)) { const w = r.item.replace(" (no device picked)", ""); bill.set(w, (bill.get(w) ?? 0) + r.quantity); }
      const parts = new Map<string, number>();
      for (const r of inventory(p).parts) parts.set(r.what, (parts.get(r.what) ?? 0) + Number(r.n));
      for (const [w, n] of want) expect([w, bill.get(w), parts.get(w)]).toEqual([w, n, n]);
    }
  });
});
