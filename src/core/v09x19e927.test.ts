import { describe, expect, test } from "bun:test";
import { beside, inLine, Panel, type Net, type OutputKind } from "../bench/worked/panel";
import { designChecks, type Finding } from "./checks";
import { withElementIndex } from "./elementindex";
import { logicOf } from "./logic";
import type { Element, PlantItem, PointForm, PinRole } from "./model";
import { addPlant, connect, deleteSegments, linkContact } from "./ops";
import { pointsSchedule } from "./schedules";
import { pointRef } from "./points";
import { topToFoot } from "./testing";
import { putSays, takeChannel, wiredTo, wiringSaid } from "./wiredchannels";
import { confirmWiring, wiringOf } from "./wiring";

/** v0.9 E927: a point's channel is judged by what the wiring does, not by how near it's drawn. Its bench is `src/bench/worked/`. */
function panel(kind: OutputKind = "contact"): Panel {
  const p = new Panel(kind);
  p.outputs.tag = "A1";
  return p;
}
type Ends = [PointForm, Record<string, PinRole>];
const INPUT: Ends = ["dry-in", { "1": "input", "2": "common" }];
/** A plant of an input or more, volt-free, each joined by what's given for it; its points on no channel yet. */
function plant(p: Panel, tag: string, points: Record<string, Net>): PlantItem {
  const pin = (i: number) => (n: string) => String(2 * i + Number(n));
  const item = p.add(tag, Object.keys(points).map((name, i) => ({ name, form: INPUT[0], roles: Object.fromEntries(Object.entries(INPUT[1]).map(([t, r]) => [pin(i)(t), r])) })), "U");
  Object.assign(item, { tag, prefix: "", description: "" });
  p.wireRelays();
  const v = p.view(item);
  Object.values(points).forEach((net, i) => p.join(p.run(net, [v.id, pin(i)("1")]), [v.id, pin(i)("2")]));
  return item;
}
const on = (p: Panel, item: PlantItem, point: string, channel: string, module = p.outputs) => void (item.points!.find((q) => q.name === point)!.channel = { module: module.id, point: channel });
const kind = (p: Panel, item: PlantItem, point = item.points![0]!.name) => withElementIndex(p.project, () => wiringOf(p.project, item, item.points!.find((q) => q.name === point)!));
/** What Check says of its points, none of their being on no sheet or on no channel. */
const findings = (p: Panel): Finding[] => withElementIndex(p.project, () => designChecks(p.project)).filter((f) => f.design?.point && !/has none$/.test(f.message));
const said = (p: Panel) => findings(p).map((f) => `${f.message}${f.put ? ` [${putSays(f.put).label}]` : ""}${f.confirm ? " [by hand]" : ""}`);
const wireOn = (p: Panel, el: Element, end: string) => { const pg = p.project.pages.find((x) => x.elements.includes(el))!; return { pg, s: pg.segments.find((s) => [s.from, s.to].some(([id, t]) => id === el.id && t === end))! }; };

describe("v0.9 E927: followed through whatever's between", () => {
  test("relays, a timer, an interlock, a fuse and another sheet: wired, its relays named from the plant on, and nothing to confirm", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    p.relay("K7", "K:K1", "on");
    p.relay("K8", "K:K7");
    p.relay("K2", "DO:2");
    p.relay("K4", "F:fault");
    for (const k of ["K1", "K7", "K8"]) p.coils.get(k)!.tag = k;
    const ef = plant(p, "EF1", { Enable: inLine("N:K2", "FUSE", { far: "K:K8" }, "N:K4") });
    on(p, ef, "Enable", "DO1");
    expect(kind(p, ef)).toEqual({ kind: "via", relay: "K8, K7, K1" });
    expect(said(p)).toEqual([]);
    expect(pointsSchedule(p.project).find((r) => r.tag === "EF1")).toMatchObject({ goesTo: "channel", channel: "DO1", via: "K8, K7, K1", wired: "via" });
  });

  test("one worked the other way about, one that holds itself in, and one of two that bring it on: each its own", () => {
    for (const [net, channel] of [["N:K1", "DO1"], ["K:K9", "DO1"], [beside("K:K1", "K:K5"), "DO3"]] as [Net, string][]) {
      const p = panel();
      p.relay("K1", "DO:1");
      p.relay("K5", "DO:3");
      p.relay("K9", inLine(beside("DO:1", "K:K9"), "ES:stop"));
      p.relay("KA", inLine("K:K1", "K:K5", "K:K9", "N:K1"));
      const ef = plant(p, "EF1", { Enable: net, Spare: "K:KA" });
      on(p, ef, "Enable", channel);
      expect(kind(p, ef).kind).toBe("via");
    }
  });

  test("a contact's are the inputs it makes any odds to; a signal goes through contacts alone", () => {
    const p = panel();
    const di = p.addSignals("di", { ids: "I C", group: "DI#", form: "dry-in", shared: "C", shareBy: 4, roles: { I: "input", C: "common" } });
    di.tag = "A2";
    p.relay("K1", "F:flow");
    p.relay("K7", "K:K1");
    p.wireRelays();
    p.join(p.run(inLine("K:K7", "F:other"), p.signalAt(2, "back")), p.signalAt(2, "sig"));
    const flow = p.plant.get("flow")!;
    flow.tag = "FS1";
    on(p, flow, "State", "DI2", di);
    expect(kind(p, flow).kind).toBe("via");
    on(p, flow, "State", "DI3", di);
    expect(said(p)).toEqual(["flow State (FS1) is on A2:DI3, and it's wired to A2:DI2 [Put it on DI2] [by hand]"]);
  });
});

describe("v0.9 E927: on the wrong one, which is right, and a press that puts it there", () => {
  /** A heat pump's two enables, each output's relay behind the other's closed contact. */
  function pump() {
    const p = panel();
    p.relay("K1", inLine("DO:1", "N:K2"));
    p.relay("K2", inLine("DO:2", "N:K1"));
    return { p, hp: plant(p, "HP2", { Heating: "K:K1", Cooling: "K:K2" }) };
  }
  test("two on each other's are both told, and one press changes them over", () => {
    const { p, hp } = pump();
    on(p, hp, "Heating", "DO2");
    on(p, hp, "Cooling", "DO1");
    expect(said(p)).toEqual([
      "HP2 Heating is on A1:DO2, which only holds it off: A1:DO1 is what brings it on [Swap with Cooling] [by hand]",
      "HP2 Cooling is on A1:DO1, which only holds it off: A1:DO2 is what brings it on [Swap with Heating] [by hand]",
    ]);
    const put = findings(p)[0]!.put!;
    takeChannel(p.project, put.plant, put.point, put);
    expect(hp.points!.map((q) => [q.name, q.channel?.point, q.goesTo])).toEqual([["Heating", "DO1", "relay"], ["Cooling", "DO2", "relay"]]);
    expect(said(p)).toEqual([]);
  });

  test("an interlock's, one that has nothing to do with it, and one that nothing works", () => {
    const { p, hp } = pump();
    on(p, hp, "Heating", "DO2");
    expect(said(p)).toEqual(["HP2 Heating is on A1:DO2, which only holds it off: A1:DO1 is what brings it on, and has nothing on it [Put it on DO1] [by hand]"]);
    on(p, hp, "Heating", "DO3");
    expect(said(p)).toEqual(["HP2 Heating is on A1:DO3, and it's A1:DO1 that works it [Put it on DO1] [by hand]"]);
    const q = panel();
    q.relay("K3", "F:field");
    const ef = plant(q, "EF1", { Enable: "K:K3" });
    on(q, ef, "Enable", "DO3");
    expect(said(q)).toEqual(["EF1 Enable isn't worked by its channel A1:DO3, which isn't wired yet [by hand]"]);
  });

  test("another's output that brings that one on isn't named; one on it by mistake is no matter", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    p.relay("K5", "DO:3");
    const sf = plant(p, "SF1", { Enable: "K:K1" });
    const ef = plant(p, "EF1", { Enable: inLine("K:K1", "K:K5") });
    on(p, sf, "Enable", "DO1");
    on(p, ef, "Enable", "DO2");
    expect(kind(p, ef)).toMatchObject({ kind: "not", by: { channel: "DO3" } });
    on(p, sf, "Enable", "DO3");
    expect(kind(p, ef)).toMatchObject({ kind: "not", by: { channel: "DO1" } });
  });

  test("confirmed by hand, for what no drawing shows, it's an info line till it's taken off", () => {
    const { p, hp } = pump();
    on(p, hp, "Heating", "DO3");
    confirmWiring(p.project, hp.id, "Heating");
    expect(findings(p).map((f) => [f.level, f.message, !!f.unconfirm, !!f.put])).toEqual([["info", "HP2 Heating to A1:DO3: confirmed by hand", true, false]]);
    confirmWiring(p.project, hp.id, "Heating", false);
    expect(findings(p)[0]!.level).toBe("warning");
  });
});

describe("v0.9 E927: the one it's offered", () => {
  test("what brings it on, before what holds it off; of two that do, the nearer", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    p.relay("K7", "K:K1");
    p.relay("K5", "DO:3");
    p.relay("K2", "DO:2");
    const ef = plant(p, "EF1", { Enable: inLine("N:K2", "K:K7"), Both: inLine("K:K7", "K:K5") });
    expect(wiredTo(p.project, ef, ef.points![0]!)).toMatchObject({ channel: "DO1" });
    expect(wiredTo(p.project, ef, ef.points![1]!)).toMatchObject({ channel: "DO3" });
  });

  test("a universal channel, which is the output it'd be with the point on it", () => {
    const p = panel("universal");
    p.relay("K1", "DO:1");
    const ef = plant(p, "EF1", { Enable: "K:K1" });
    expect(wiredTo(p.project, ef, ef.points![0]!)).toMatchObject({ channel: "DO1" });
    on(p, ef, "Enable", "DO2");
    expect(said(p)).toEqual(["EF1 Enable is on A1:DO2, and it's A1:DO1 that works it [Put it on DO1] [by hand]"]);
    on(p, ef, "Enable", "DO1");
    expect(said(p)).toEqual([]);
  });
});

describe("v0.9 E927: part done, nothing's said that isn't so", () => {
  test("on an interlock's, with its own relay's contact still to draw: nothing's said, and it isn't offered; once that's in, it's told", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    p.relay("K2", "DO:2");
    const ef = plant(p, "EF1", { Enable: "N:K2" });
    on(p, ef, "Enable", "DO2");
    expect(said(p)).toEqual([]);
    expect(wiredTo(p.project, ef, { ...ef.points![0]!, channel: undefined })).toBeUndefined();
    // Its own relay's contact put in the line.
    const view = p.view(ef);
    const { pg, s } = wireOn(p, view, "2");
    const from = s.from[0] === view.id ? s.to : s.from;
    deleteSegments(p.project, pg.id, [s.id]);
    const k = p.put("contact");
    linkContact(p.project, k.id, p.coils.get("K1")!.id);
    const [a, b] = topToFoot(k);
    connect(p.project, pg.id, from, [k.id, a]);
    expect(said(p)).toEqual(["EF1 Enable's common isn't wired [by hand]"]);
    connect(p.project, pg.id, [k.id, b], [view.id, "2"]);
    expect(said(p)).toEqual(["EF1 Enable is on A1:DO2, which only holds it off: A1:DO1 is what brings it on, and has nothing on it [Put it on DO1] [by hand]"]);
  });

  test("a wire left off past the first relay is said as what's missing, and what hangs off the rail is no matter", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    p.relay("K7", "K:K1");
    const ef = plant(p, "EF1", { Enable: "K:K7" });
    p.beside("a spare terminal off the rail");
    p.beside("a contact on no relay");
    on(p, ef, "Enable", "DO1");
    expect(said(p)).toEqual([]);
    const view = p.view(ef);
    const cut = wireOn(p, view, "1");
    deleteSegments(p.project, cut.pg.id, [cut.s.id]);
    expect(said(p)).toEqual(["EF1 Enable's signal isn't wired [by hand]"]);
  });

  test("wire that stops at a terminal is said there, and not that it's on the wrong one", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    const ef = plant(p, "EF1", { Enable: inLine("K:K1", "T") });
    on(p, ef, "Enable", "DO1");
    const t = p.parts.get("T")!;
    const { pg, s } = wireOn(p, t, topToFoot(t)[0]);
    deleteSegments(p.project, pg.id, [s.id]);
    const label = kind(p, ef);
    expect(label.kind).toBe("half");
    expect(said(p)).toHaveLength(1);
    expect(said(p)[0]).toMatch(/^EF1 Enable's (wiring stops at|signal|common)/);
  });

  test("through a plant whose terminals say nothing it can't be followed: that's said, and it can be confirmed by hand", () => {
    const p = panel();
    p.relay("K1", "DO:1");
    const box = addPlant(p.project, "JB1", "", ["1", "2"]);
    const ef = plant(p, "EF1", { Enable: "K:K1" });
    on(p, ef, "Enable", "DO1");
    const view = p.view(ef);
    const { pg, s } = wireOn(p, view, "2");
    const from = s.from[0] === view.id ? s.to : s.from;
    deleteSegments(p.project, pg.id, [s.id]);
    const v = p.view(box);
    connect(p.project, pg.id, from, [v.id, "1"]);
    connect(p.project, pg.id, [v.id, "2"], [view.id, "2"]);
    expect(kind(p, ef)).toEqual({ kind: "unsaid", whose: "JB1's" });
    expect(said(p)).toEqual(["EF1 Enable can't be followed to its channel A1:DO1: JB1's terminals don't say what each does [by hand]"]);
    confirmWiring(p.project, ef.id, "Enable");
    expect(findings(p).map((f) => f.level)).toEqual(["info"]);
  });
});

describe("v0.9 E927: inputs off a rail of their own, switched by the relay of the contact that's asked about", () => {
  /** A contact that gives a voltage, so a second supply that comes back to the same 0 V; its relay, K1; the rail K1 switches; and each input off it. */
  function fed(nets: Record<number, Net>): { p: Panel; src: PlantItem; di: PlantItem; feeds: Element } {
    const p = panel();
    const di = p.addSignals("di", { ids: "I C", group: "DI#", form: "powered-in", shared: "C", shareBy: 4, roles: { I: "signal", C: "return" } });
    di.tag = "A2";
    p.relay("K1", "P:src");
    p.wireRelays();
    p.join(p.signalAt(1, "back"), p.back());
    p.switchRail("K:K1");
    const feeds = p.project.pages[0]!.elements.find((e) => e.symbol === "contact" && e.links.includes(p.coils.get("K1")!.id))!;
    for (const [n, net] of Object.entries(nets)) p.join(p.run(net, p.live()), p.signalAt(Number(n), "sig"));
    return { p, di, src: p.plant.get("src")!, feeds };
  }

  test("one straight on the rail is on by that rail alone, whatever hangs off it", () => {
    const { p, src, di } = fed({ 4: inLine() });
    p.beside("a relay that works nothing");
    p.beside("a plant wired on one side");
    const { lines } = logicOf(p.project);
    expect(lines.filter((l) => l.out.ref === pointRef(di.id, "DI4"))).toEqual([]);
    expect(lines.find((l) => l.out.kind === "rail")!.works.map((w) => w.out.ref)).toContain(pointRef(di.id, "DI4"));
    on(p, src, "State", "DI4", di);
    expect(kind(p, src).kind).toBe("via");
  });

  test("nothing's said of which it's on while what feeds the rail is a contact on no relay; once that's on one, it's told", () => {
    const { p, src, di, feeds } = fed({ 1: "N:K1", 3: "K:K1" });
    on(p, src, "State", "DI2", di);
    const relay = p.coils.get("K1")!;
    linkContact(p.project, feeds.id, null);
    expect(kind(p, src).kind).toBe("part");
    expect(said(p)).toEqual([]);
    // K1 broken off a rail that K1 makes never comes on, so it's DI3 that's its own.
    linkContact(p.project, feeds.id, relay.id);
    expect(kind(p, src)).toMatchObject({ kind: "not", by: { channel: "DI3" } });
    expect(said(p)).toHaveLength(1);
  });
});

test("v0.9 E927: what's off a supply that comes in through a stop has its line, the stop in it", () => {
  const p = panel();
  p.relay("K1", "F:run");
  p.wireRelays();
  // The stop put between the cable and the rail.
  const pg = p.project.pages[0]!;
  const cable = pg.elements.find((e) => e.symbol === "supply")!;
  const feed = pg.segments.find((s) => [s.from, s.to].some(([id, t]) => id === cable.id && t === "+V"))!;
  const rail = feed.from[0] === cable.id ? feed.to : feed.from;
  deleteSegments(p.project, pg.id, [feed.id]);
  const stop = p.put("pushbutton", { params: { contact: "nc" }, label: "STOP" });
  const [a, b] = topToFoot(stop);
  connect(p.project, pg.id, [cable.id, "+V"], [stop.id, a]);
  connect(p.project, pg.id, [stop.id, b], rail);
  const { lines, never } = logicOf(p.project);
  const words = JSON.stringify(lines.find((l) => l.out.ref === p.coils.get("K1")!.id)?.when);
  // Its line's its run's contact, by the rail; the rail's has the stop.
  expect(never).toEqual([]);
  expect(words).toContain(p.plant.get("run")!.id);
  expect(lines.some((l) => l.out.kind === "rail" && JSON.stringify(l.when).includes(stop.id))).toBe(true);
});

test("v0.9 E927: a point's *Wired* line, in words", () => {
  const by = { module: "m", channel: "DO1", via: [], straight: true, on: true };
  expect(([{ kind: "direct" }, { kind: "via", relay: "K1" }, { kind: "via", relay: "" }, { kind: "confirmed" }, { kind: "half", missing: "signal isn't wired" }, { kind: "part" }, { kind: "unsaid", whose: "JB1's" }, { kind: "not" }, { kind: "held", by }, { kind: "unwired" }, { kind: "not-drawn" }] as const).map(wiringSaid)).toEqual([
    "Straight to its channel", "To its channel via K1", "To its channel, through contacts", "Confirmed by hand", "Its signal isn't wired", "Not wired right through yet",
    "Can't be followed: JB1's terminals don't say what each does", "Not to it", "Not to it", "Not wired yet", "Not drawn yet",
  ]);
});
