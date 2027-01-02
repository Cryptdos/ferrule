import { describe, expect, test } from "bun:test";
import { renumber } from "./renumber";
import { addPlant, connect, cutFor, cutIntoWire, deleteSegments, pairLinkEnds, placePlantView, setBoundary, setWireColour, setWireRow, setWires, settleWires, splitSegment, updateDistribution } from "./ops";
import { addController, addModule } from "./controllers";
import { clipOf, pasteClip } from "./copy";
import type { Element, Segment } from "./model";
import { legLabels, legWire } from "./wires";
import { lineSize, sizeFrom, sizeOfLeg, wireRowsOf, wireSizes } from "./wiresizes";
import { sizesOn, sizesPanel } from "./sizes.testkit";

/** v0.9 E921 (ruled 1 Jan 2027, 09:47 to 14:52): every panel wire's size from what feeds it, or from *Supplies*' two built-in rows. */
describe("v0.9 E921: a wire takes the size of what feeds it, the nearest its supply", () => {
  test("through a breaker, a fuse, a fused terminal, an isolator and a contact, with nothing set on any of them", () => {
    const { rails, foot, put, w, on, breaker, said } = sizesPanel(["2.5", "1.5"]);
    const [q, fuse, term, iso, k, lamp] = [breaker(20), put("fuse", 20, 30), put("terminal", 20, 38, { params: { strip: "X1", function: "fuse" } }), put("isolator", 20, 44, { params: { poles: 1 } }), put("contact", 20, 54), put("lamp", 20, 64)];
    const wires = [w(on(rails[0]!, 20), [q, "1"]), w([q, "2"], [fuse, "1"]), w([fuse, "2"], [term, "1"]), w([term, "2"], [iso, "1"]), w([iso, "2"], [k, "13"]), w([k, "14"], [lamp, "+V"])];
    expect(wires.map(said)).toEqual(wires.map(() => "2.5, L's"));
    expect(said(w([lamp, "-V"], on(foot, 20)))).toBe("1.5, N's");
  });

  test("a line given none has the one's it's switched from, however many on, and its wires say whose", () => {
    const { p, pg, lines, rails, put, rail, w, on, said, switched } = sizesPanel(["2.5", ""]);
    const a = switched(lines[0]!, "FIRE");
    const b = switched(a, "FROST");
    expect([lineSize(p, a), lineSize(p, b), lineSize(p, lines[1]!)]).toEqual([{ size: "2.5", line: lines[0]!.id }, { size: "2.5", line: lines[0]!.id }, { size: "", line: lines[1]!.id }]);
    const [bar, lamp] = [rail(b, 40), put("lamp", 20, 60)];
    const s = w(on(bar, 20), [lamp, "+V"]);
    expect(said(s)).toBe("2.5, L's");
    updateDistribution(p, b.id, { size: "0.75" });
    expect([said(s), said(w(on(rails[0]!, 30), [put("lamp", 30, 60), "+V"]))]).toEqual(["0.75, FROST's", "2.5, L's"]);
    void pg;
  });

  test("one set by hand past a breaker carries on past it, and the neutral follows the live, up to its rail", () => {
    const { p, pg, rails, foot, put, w, on, breaker, said } = sizesPanel();
    const [q, k, lamp] = [breaker(20), put("contact", 20, 34), put("lamp", 20, 50)];
    const [into, past, on1, back] = [w(on(rails[0]!, 20), [q, "1"]), w([q, "2"], [k, "13"]), w([k, "14"], [lamp, "+V"]), w([lamp, "-V"], on(foot, 20))];
    const other = put("lamp", 40, 50);
    const its = [w(on(rails[0]!, 40), [other, "+V"]), w([other, "-V"], on(foot, 40))];
    renumber(p);
    setWires(p, pg.id, [past.id], { size: "1.0" });
    const no = p.conductors.find((c) => c.id === past.conductor)!.number;
    expect([into, past, on1, back].map(said)).toEqual(["2.5, L's", "1.0 here", `1.0, from ${no}`, `1.0, from ${no}`]);
    expect(its.map(said)).toEqual(["2.5, L's", "2.5, N's"]);
    // Only the one it's set on prints it.
    const labels = legLabels(p, pg, (s) => s.points);
    expect([into, past, on1, back, ...its].map((s) => labels.get(s.id)?.size)).toEqual([undefined, "1.0mm²", undefined, undefined, undefined, undefined]);
    // Reset, they're all as they were; and the size it has anyway is none of its own.
    setWires(p, pg.id, [past.id], { size: "" });
    expect([into, past, on1, back].map(said)).toEqual(["2.5, L's", "2.5, L's", "2.5, L's", "2.5, N's"]);
    setWires(p, pg.id, [past.id], { size: "2.5" });
    expect(past.ownSize).toBeUndefined();
  });

  test("its breaker's other poles take it too, two, three and four, and above it each is its rail's", () => {
    for (const poles of [2, 3, 4]) {
      const { p, pg, rails, put, w, on, breaker, said } = sizesPanel(["16", "16", "16", "10"]);
      const q = breaker(20, poles);
      const mine = poles === 2 ? [rails[0]!, rails[3]!] : rails.slice(0, poles);
      const into = mine.map((r, i) => w(on(r, 20 + 2 * i), [q, String(2 * i + 1)]));
      const ends = mine.map((_, i) => put("terminal", 20 + 2 * i, 40, { params: { strip: "X1" } }));
      const out = ends.map((t, i) => w([q, String(2 * i + 2)], [t, "1"]));
      setWires(p, pg.id, [out[0]!.id], { size: "2.5" });
      expect(sizesOn(p, out)).toEqual(mine.map(() => "2.5"));
      expect(out.map((s) => s.ownSize)).toEqual(["2.5", ...mine.slice(1).map(() => undefined)]);
      expect(into.map(said)).toEqual(mine.map((_, i) => (i === poles - 1 && poles !== 3 ? "10, N's" : `16, L${i + 1}'s`)));
    }
  });

  test("an auxiliary contact on a breaker isn't one of its poles", () => {
    const { p, pg, rails, put, w, on, breaker } = sizesPanel();
    const q = breaker(20, 1, { aux: 1 });
    const lamp = put("lamp", 20, 40);
    const past = w([q, "2"], [lamp, "+V"]);
    w(on(rails[0]!, 20), [q, "1"]);
    const signal = put("lamp", 24, 40);
    w(on(rails[0]!, 24), [q, "13"]);
    const aux = w([q, "14"], [signal, "+V"]);
    setWires(p, pg.id, [past.id], { size: "1.0" });
    expect(sizesOn(p, [past, aux])).toEqual(["1.0", "2.5"]);
  });

  test("a neutral that circuits share takes the biggest of theirs; with one of them still at the rail's, the rail's", () => {
    const { p, pg, rails, foot, put, w, on, breaker } = sizesPanel(["4", "4"]);
    const share = put("terminal", 30, 70, { params: { strip: "X1" } });
    const on1 = [20, 30, 40].map((x) => {
      const [q, lamp] = [breaker(x), put("lamp", x, 50)];
      w(on(rails[0]!, x), [q, "1"]);
      return { live: w([q, "2"], [lamp, "+V"]), back: w([lamp, "-V"], [share, "1"]) };
    });
    const shared = w([share, "2"], on(foot, 30));
    setWires(p, pg.id, [on1[0]!.live.id], { size: "1.0" });
    setWires(p, pg.id, [on1[1]!.live.id], { size: "2.5" });
    expect(sizesOn(p, [...on1.map((c) => c.back), shared])).toEqual(["1.0", "2.5", "4", "4"]);
    setWires(p, pg.id, [on1[2]!.live.id], { size: "1.0" });
    expect(sizesOn(p, [...on1.map((c) => c.back), shared])).toEqual(["1.0", "2.5", "1.0", "2.5"]);
  });

  test("a return that something else comes back on, a module's common or a sensor's 0 V, keeps the rail's", () => {
    const { p, pg, rails, foot, put, w, on, breaker } = sizesPanel();
    const [q, lamp, share] = [breaker(20), put("lamp", 20, 50), put("terminal", 20, 66, { params: { strip: "X1" } })];
    w(on(rails[0]!, 20), [q, "1"]);
    const live = w([q, "2"], [lamp, "+V"]);
    w([lamp, "-V"], [share, "1"]);
    const back = w([share, "2"], on(foot, 20));
    const it = addPlant(p, "", "Sensor", ["S", "C"], { prefix: "B", points: [{ name: "Value", form: "analogue-out", pins: ["S", "C"], roles: { S: "signal", C: "return" } }] });
    const view = placePlantView(p, pg.id, it.id, [40, 50]);
    setWires(p, pg.id, [live.id], { size: "1.0" });
    expect(sizesOn(p, [back])).toEqual(["1.0"]);
    w([view, "C"], [share, "1"]);
    expect(sizesOn(p, [back])).toEqual(["2.5"]);
  });

  test("the neutral is as the live above each part they both go through: a breaker that's taken down past it keeps its rail's", () => {
    const { p, pg, rails, put, w, on, breaker } = sizesPanel();
    const [q, t, lamp] = [breaker(20, 2), put("terminal", 20, 34, { params: { strip: "X1" } }), put("lamp", 20, 50)];
    const into = [w(on(rails[0]!, 20), [q, "1"]), w(on(rails[1]!, 22), [q, "3"])];
    const first = w([q, "2"], [t, "1"]);
    const past = w([t, "2"], [lamp, "+V"]);
    const back = w([lamp, "-V"], [q, "4"]);
    setWires(p, pg.id, [past.id], { size: "1.0" });
    expect(sizesOn(p, [...into, first, past, back])).toEqual(["2.5", "2.5", "2.5", "1.0", "1.0"]);
  });

  test("what's fed by nothing and is no signal: one set on it is the rest of it's too, whichever way", () => {
    const { p, pg, put, w, said } = sizesPanel();
    const [a, k, b] = [put("terminal", 20, 30, { params: { strip: "X1" } }), put("contact", 20, 40), put("terminal", 20, 50, { params: { strip: "X1" } })];
    const wires = [w([a, "2"], [k, "13"]), w([k, "14"], [b, "1"])];
    expect(wires.map(said)).toEqual(["", ""]);
    setWires(p, pg.id, [wires[1]!.id], { size: "1.5" });
    expect(sizesOn(p, wires)).toEqual(["1.5", "1.5"]);
  });

  test("the whole of it is worked out once for a settled project, and by each leg's id", () => {
    const { p, rails, put, w, on } = sizesPanel();
    const s = w(on(rails[0]!, 20), [put("lamp", 20, 40), "+V"]);
    expect(wireSizes(p).get(s.id)).toMatchObject({ size: "2.5" });
    expect(sizeOfLeg(p, { id: "no such wire" })).toEqual({ size: "" });
    expect(sizeFrom(p, { size: "" })).toBe("");
  });
});

/** A panel with a controller: a digital input and output, an analogue output, and a drive outside it. */
function controls() {
  const k = sizesPanel(["1.0", "1.0"], { voltage: 24, names: ["24V", "0V"] });
  const { p, pg } = k;
  const c = addController(p, "Controller");
  const [di, dout, ao] = (["di", "do", "ao"] as const).map((type) => placePlantView(p, pg.id, addModule(p, c.id, { type, channels: 2 }).id, [type === "di" ? 20 : type === "do" ? 60 : 100, 30]));
  const pins = (v: Element) => p.plant.find((x) => x.id === v.params.plant)!.points!;
  return { ...k, c, di: di!, do: dout!, ao: ao!, pins };
}
const rowsOf = (p: Parameters<typeof wireRowsOf>[0], segs: readonly Segment[]) => { const on = wireRowsOf(p); return segs.map((s) => on.get(s.id)); };

describe("v0.9 E921: Signals", () => {
  test("a wire on a controller's input, whatever feeds it through a contact; the contact's common, straight on its rail, is the supply's", () => {
    const { p, rails, put, w, on, di, pins } = controls();
    const channel = pins(di)[0]!;
    const sig = channel.pins.find((t) => channel.roles?.[t] !== "common" && channel.roles?.[t] !== "return")!;
    const k = put("contact", 20, 60);
    const feed = w(on(rails[0]!, 20), [k, "13"]);
    const into = w([k, "14"], [di, sig]);
    expect(rowsOf(p, [feed, into])).toEqual([undefined, "signals"]);
    setWireRow(p, "signals", { colour: "Pk", size: "0.75" });
    expect([feed.colour, into.colour]).toEqual(["Bn", "Pk"]);
    expect(sizesOn(p, [feed, into])).toEqual(["1.0", "0.75"]);
    expect(sizeFrom(p, sizeOfLeg(p, into))).toBe("Signals");
  });

  test("a relay output's wire stays its supply's, switched; an analogue output's is a signal, with what it goes on through", () => {
    const { p, rails, put, w, on, do: dout, ao, pins } = controls();
    const out = pins(dout)[0]!;
    const [com, no] = [out.pins.find((t) => out.roles?.[t] === "common")!, out.pins.find((t) => out.roles?.[t] === "no")!];
    const coil = put("coil", 62, 60);
    const wires = [w(on(rails[0]!, 62), [dout, com]), w([dout, no], [coil, "A1"])];
    const t = put("terminal", 100, 60, { params: { strip: "X1" } });
    const far = put("terminal", 100, 70, { params: { strip: "X1" } });
    const an = pins(ao)[0]!;
    const sig = an.pins.find((x) => an.roles?.[x] !== "common" && an.roles?.[x] !== "return")!;
    const volts = [w([ao, sig], [t, "1"]), w([t, "2"], [far, "1"])];
    expect(rowsOf(p, [...wires, ...volts])).toEqual([undefined, undefined, "signals", "signals"]);
  });

  test("on any other IO point that no supply feeds: a sensor's wires through the panel to another plant's input", () => {
    const { p, pg, foot, put, w, on } = sizesPanel();
    setBoundary(p, pg.id, 74);
    const from = placePlantView(p, pg.id, addPlant(p, "", "Sensor", ["S", "C"], { prefix: "B", points: [{ name: "Value", form: "analogue-out", pins: ["S", "C"], roles: { S: "signal", C: "return" } }] }).id, [20, 80]);
    const to = placePlantView(p, pg.id, addPlant(p, "", "Meter", ["1", "2"], { prefix: "P", points: [{ name: "Reading", form: "analogue-in", pins: ["1", "2"], roles: { "1": "signal", "2": "return" } }] }).id, [40, 80]);
    const [s, c, one, two] = [20, 23, 40, 43].map((x) => put("terminal", x, 74, { params: { strip: "X1" } })) as [Element, Element, Element, Element];
    const cores = [w([s, "2"], [from, "S"]), w([c, "2"], [from, "C"]), w([one, "2"], [to, "1"]), w([two, "2"], [to, "2"])];
    const loop = [w([s, "1"], [one, "1"]), w([c, "1"], [two, "1"])];
    expect(rowsOf(p, [...loop, ...cores])).toEqual(["signals", "signals", ...cores.map(() => undefined)]);
    // Its common taken to the rail, that one's the supply's.
    const common = w([two, "1"], on(foot, 43));
    expect(rowsOf(p, [...loop, common])).toEqual(["signals", undefined, undefined]);
  });

  test("their row empty, each is as it would be without it: a size from its feed, none for a loop; no colour of its own", () => {
    const { p, rails, put, w, on, di, pins } = controls();
    const ch = pins(di)[0]!;
    const k = put("contact", 20, 60);
    w(on(rails[0]!, 20), [k, "13"]);
    const into = w([k, "14"], [di, ch.pins[0]!]);
    expect([into.colour, ...sizesOn(p, [into])]).toEqual(["Bn", "1.0"]);
    setWireRow(p, "signals", { colour: "Pk" });
    expect([into.colour, ...sizesOn(p, [into])]).toEqual(["Pk", "1.0"]);
    setWireRow(p, "signals", { colour: "" });
    expect([into.colour, p.wireRows]).toEqual(["Bn", undefined]);
  });
});

describe("v0.9 E921: External ELV (14:52)", () => {
  /** A drive with a volt-free enable and a fault relay, outside the panel, out through two terminals. */
  const drive = (k: ReturnType<typeof controls>, x = 60) => {
    setBoundary(k.p, k.pg.id, 74);
    const it = addPlant(k.p, "", "Supply fan", ["24V", "EN", "F1", "F2"], { prefix: "M", points: [{ name: "Enable", form: "dry-in", pins: ["EN", "24V"] }, { name: "Fault", form: "contact", pins: ["F1", "F2"], roles: { F1: "common", F2: "no" } }] });
    const view = placePlantView(k.p, k.pg.id, it.id, [x, 80]);
    const [a, b] = [0, 3].map((dx) => k.put("terminal", x + dx, 74, { params: { strip: "X2" } }));
    return { it, view, a: a!, b: b!, field: [k.w([a!, "2"], [view, "24V"]), k.w([b!, "2"], [view, "EN"])] };
  };

  test("a drive's own voltage out through a contact of ours and back to its enable, whether a relay's or a controller's output", () => {
    const k = controls();
    const d = drive(k);
    const c = k.put("contact", 62, 60);
    const mine = [k.w([d.a, "1"], [c, "13"]), k.w([c, "14"], [d.b, "1"])];
    expect(rowsOf(k.p, [...mine, ...d.field])).toEqual(["external-elv", "external-elv", undefined, undefined]);
    setWireRow(k.p, "external-elv", { colour: "Vt", size: "0.75" });
    expect(mine.map((s) => [s.colour, sizeOfLeg(k.p, s).size])).toEqual([["Vt", "0.75"], ["Vt", "0.75"]]);
    // Its field cores are the cable's: neither.
    expect(d.field.map((s) => [s.colour ?? "", legWire(k.p, k.pg, s).size])).toEqual([["", ""], ["", ""]]);
    const two = controls();
    const e = drive(two, 90);
    const out = two.pins(two.do)[0]!;
    const by = [two.w([e.a, "1"], [two.do, out.pins[0]!]), two.w([two.do, out.pins[1]!], [e.b, "1"])];
    expect(rowsOf(two.p, by)).toEqual(["external-elv", "external-elv"]);
  });

  test("an output of plant outside that gives a voltage: a fire alarm's onto our relay", () => {
    const k = sizesPanel();
    setBoundary(k.p, k.pg.id, 74);
    const it = addPlant(k.p, "", "Fire alarm panel", ["1", "2"], { prefix: "U", points: [{ name: "Fire", form: "powered-out", pins: ["1", "2"] }] });
    const view = placePlantView(k.p, k.pg.id, it.id, [20, 80]);
    const [a, b] = [20, 23].map((x) => k.put("terminal", x, 74, { params: { strip: "X2" } }));
    k.w([a!, "2"], [view, "1"]);
    k.w([b!, "2"], [view, "2"]);
    const coil = k.put("coil", 20, 50);
    expect(rowsOf(k.p, [k.w([a!, "1"], [coil, "A1"]), k.w([coil, "A2"], [b!, "1"])])).toEqual(["external-elv", "external-elv"]);
  });

  test("one that reaches a controller's input is a signal; one fed by our supply, or of plant in the panel, is none", () => {
    const k = controls();
    const d = drive(k);
    const ch = k.pins(k.di)[0]!;
    // A volt-free contact of the drive's, back to the controller's input: a signal.
    const t = k.put("terminal", 50, 74, { params: { strip: "X2" } });
    k.w([t, "2"], [d.view, "F1"]);
    const sig = k.w([t, "1"], [k.di, ch.pins[0]!]);
    expect(rowsOf(k.p, [sig])).toEqual(["signals"]);
    // The enable from our 24 V instead: the supply's.
    const c = k.put("contact", 62, 60);
    const fed = [k.w(k.on(k.rails[0]!, 62), [c, "13"]), k.w([c, "14"], [d.b, "1"])];
    expect(rowsOf(k.p, fed)).toEqual([undefined, undefined]);
    // The same plant in the panel: nobody else's voltage.
    const n = sizesPanel();
    const it = addPlant(n.p, "", "Drive", ["24V", "EN"], { prefix: "M", points: [{ name: "Enable", form: "dry-in", pins: ["EN", "24V"] }] });
    it.inPanel = true;
    const view = placePlantView(n.p, n.pg.id, it.id, [20, 60]);
    const r = n.put("contact", 20, 40);
    expect(rowsOf(n.p, [n.w([view, "24V"], [r, "13"]), n.w([r, "14"], [view, "EN"])])).toEqual(["signals", "signals"]);
  });
});

describe("v0.9 E921: the two rows' colours", () => {
  const loop = () => {
    const k = controls();
    const ch = k.pins(k.di)[0]!;
    const c = k.put("contact", 20, 60);
    const feed = k.w(k.on(k.rails[0]!, 20), [c, "13"]);
    const into = k.w([c, "14"], [k.di, ch.pins[0]!]);
    return { ...k, c, feed, into, ch };
  };
  test("one set by hand keeps its own, and isn't taken off with the row's", () => {
    const { p, pg, into } = loop();
    setWireColour(p, pg.id, [into.id], "Og");
    setWireRow(p, "signals", { colour: "Pk" });
    expect(into.colour).toBe("Og");
    setWireColour(p, pg.id, [into.id], null);
    settleWires(p);
    expect(into.colour).toBe("Pk");
    setWireRow(p, "signals", { colour: "Wh" });
    expect(into.colour).toBe("Wh");
  });
  test("drawn after the row's set, a wire has it as it's wired; wired away from the input, it has its feed's again", () => {
    const { p, pg, rails, put, w, on, di, pins } = controls();
    setWireRow(p, "signals", { colour: "Pk", size: "0.75" });
    const k = put("contact", 20, 60);
    w(on(rails[0]!, 20), [k, "13"]);
    const to = w([k, "14"], [di, pins(di)[0]!.pins[0]!]);
    settleWires(p);
    expect(to.colour).toBe("Pk");
    // The input's end moved onto a lamp: the line's, through the contact.
    deleteSegments(p, pg.id, [to.id]);
    const lamp = w([k, "14"], [put("lamp", 30, 70), "+V"]);
    settleWires(p);
    expect([lamp.colour, ...sizesOn(p, [lamp])]).toEqual(["Bn", "1.0"]);
  });
  test("it doesn't pass its colour on past a terminal to what isn't one, nor take a hand-set one's from the other side", () => {
    const { p, pg, c, feed, into } = loop();
    setWireRow(p, "signals", { colour: "Pk" });
    expect(feed.colour).toBe("Bn");
    setWireColour(p, pg.id, [feed.id], "Rd");
    expect([feed.colour, into.colour]).toEqual(["Rd", "Pk"]);
    void c;
  });
});

describe("v0.9 E921, E928: what keeps a length's size", () => {
  const made = () => {
    const k = sizesPanel();
    const [q, lamp] = [k.breaker(20), k.put("lamp", 20, 60)];
    k.w(k.on(k.rails[0]!, 20), [q, "1"]);
    const past = k.w([q, "2"], [lamp, "+V"]);
    k.w([lamp, "-V"], k.on(k.foot, 20));
    setWires(k.p, k.pg.id, [past.id], { size: "1.0" });
    return { ...k, q, lamp, past };
  };
  test("copied with what it's on, and pasted where it isn't what it would have", () => {
    const { p, pg, q, lamp, past } = made();
    const clip = clipOf(p, pg, [q.id, lamp.id]);
    const before = new Set(pg.segments.map((s) => s.id));
    pasteClip(p, pg.id, clip, [30, 0]);
    const copied = pg.segments.filter((s) => !before.has(s.id));
    expect(copied.map((s) => s.ownSize)).toEqual(["1.0"]);
  });
  test("teed into, all its legs have it; cut by a terminal, the far side has it from the near one", () => {
    const { p, pg, put, past } = made();
    const dot = splitSegment(p, pg.id, past.id, [20, 40]);
    const other = put("lamp", 30, 60);
    connect(p, pg.id, [dot.id, "j"], [other.id, "+V"]);
    settleWires(p);
    const legs = pg.segments.filter((s) => s.conductor === past.conductor);
    expect(legs.map((s) => s.ownSize)).toEqual(["1.0", "1.0", "1.0"]);
    const k = made();
    const t = k.put("terminal", 20, 40, { params: { strip: "X1" } });
    cutIntoWire(k.p, k.pg.id, t.id, cutFor(k.pg, t)!);
    settleWires(k.p);
    const ends = k.pg.segments.filter((s) => [s.from[0], s.to[0]].includes(t.id));
    expect([...ends.map((s) => s.ownSize ?? "")].sort()).toEqual(["", "1.0"]);
    expect(sizesOn(k.p, ends)).toEqual(["1.0", "1.0"]);
  });
  test("an earth wire's own size and cable, and a field core's, are kept by both halves of a tee and a cut, and by what's joined back", () => {
    const k = sizesPanel();
    const [t, e] = [k.put("terminal", 20, 30, { params: { strip: "X1", function: "earth" } }), k.put("earth", 20, 70)];
    const s = k.w([t, "1"], [e, "E"]);
    setWires(k.p, k.pg.id, [s.id], { size: "4", cable: "Tri-rated" });
    expect([s.ownSize, s.ownCable]).toEqual(["4", "Tri-rated"]);
    const own = () => k.pg.segments.map((x) => `${x.ownSize ?? ""} ${x.ownCable ?? ""}`.trim());
    const dot = splitSegment(k.p, k.pg.id, s.id, [20, 40]);
    expect(own()).toEqual(["4 Tri-rated", "4 Tri-rated"]);
    // A third drawn off the dot and deleted again: the two either side of it are one.
    const third = k.w([dot, "j"], [k.put("earth", 30, 70), "E"]);
    deleteSegments(k.p, k.pg.id, [third.id]);
    expect([own(), k.pg.elements.some((x) => x.symbol === "junction")]).toEqual([["4 Tri-rated"], false]);
    const on = k.put("terminal", 20, 55, { params: { strip: "X1", function: "earth" } });
    cutIntoWire(k.p, k.pg.id, on.id, cutFor(k.pg, on)!);
    expect(own()).toEqual(["4 Tri-rated", "4 Tri-rated"]);
  });
  test("a length over two sheets by its link ends is one: set on either, it's both's", () => {
    const k = sizesPanel();
    const [a, b] = [k.put("link", 20, 40), k.put("link", 60, 40)];
    const near = k.w(k.on(k.rails[0]!, 20), [a, "1"]);
    const far = k.w([b, "1"], [k.put("lamp", 60, 60), "+V"]);
    pairLinkEnds(k.p, a.id, b.id);
    settleWires(k.p);
    setWires(k.p, k.pg.id, [far.id], { size: "1.0" });
    expect([near.ownSize, far.ownSize]).toEqual(["1.0", "1.0"]);
    expect(sizesOn(k.p, [near, far])).toEqual(["1.0", "1.0"]);
  });
  test("at a terminal a size can change, each side its own, its number the same (E928)", () => {
    const k = sizesPanel();
    const [t, lamp, foot] = [k.put("terminal", 20, 30, { params: { strip: "X1" } }), k.put("lamp", 20, 50), k.put("terminal", 20, 70, { params: { strip: "X1" } })];
    const near = k.w(k.on(k.rails[0]!, 20), [t, "1"]);
    const past = k.w([t, "2"], [lamp, "+V"]);
    const back = k.w([lamp, "-V"], [foot, "1"]);
    const up = k.w([foot, "2"], k.on(k.foot, 20));
    renumber(k.p);
    setWires(k.p, k.pg.id, [past.id], { size: "1.0" });
    expect(sizesOn(k.p, [near, past, back, up])).toEqual(["2.5", "1.0", "1.0", "1.0"]);
    // The neutral's put back up at its terminal: that's set there, and prints there, as by itself it'd have been 1.0.
    setWires(k.p, k.pg.id, [up.id], { size: "2.5" });
    expect(sizesOn(k.p, [near, past, back, up])).toEqual(["2.5", "1.0", "1.0", "2.5"]);
    const labels = legLabels(k.p, k.pg, (s) => s.points);
    expect([near, past, back, up].map((s) => labels.get(s.id)?.size)).toEqual([undefined, "1.0mm²", undefined, "2.5mm²"]);
    expect(near.conductor).toBe(past.conductor);
  });
});
