import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { updateDesignPoint, signalSaid } from "./design";
import { heldSignal, ownSignal, readSignal } from "./iotype";
import { clone, newProject, type PointForm, type Project, type Segment } from "./model";
import { addElement, addPlant, connect, placePlantView, setBoundary, setWireRow } from "./ops";
import { shareClass } from "./points";
import { conductorBand } from "./supplies";
import { builtOn, ROW_SAYS } from "./supplygrid";
import { parseProject } from "./validate";
import { sizeOfLeg, wireRowsOf } from "./wiresizes";

/**
 * v0.9 E952 (ruled 2 Jan 2027, 07:04 to 07:12): "EXT SIG - VIOLET … EXT LIVE - YELLOW"; "I just used it to indicate that it's
 * external 24v etc. if it was external LV, it would most probably be yellow … consistent with warning it's a live external
 * voltage that won't be switched off with the panel"; "So we'll have a distinction, external ELV, and external LV?"
 */
const reopened = (p: Project) => parseProject(JSON.parse(JSON.stringify(p)));
/** Plant outside the panel with one point on two terminals, and a contact of ours between them. */
const outside = (form: PointForm, signal?: string, more: { name: string; form: PointForm; pins: string[]; signal?: string }[] = []) => {
  const p = newProject("t");
  const pg = p.pages[0]!;
  setBoundary(p, pg.id, 74);
  const it = addPlant(p, "", "Roller shutter", ["1", "2", ...more.flatMap((q) => q.pins)], { prefix: "RS", points: [{ name: "Close", form, pins: ["1", "2"], ...(signal ? { signal } : {}) }, ...more] });
  const view = placePlantView(p, pg.id, it.id, [20, 80]);
  const [a, b] = [20, 23].map((x) => addElement(p, pg.id, "terminal", [x, 74], { params: { strip: "X2" } }));
  const c = addElement(p, pg.id, "contact", [22, 60]);
  const w = (f: [string, string], t: [string, string]): Segment => connect(p, pg.id, f, t);
  w([a!.id, "2"], [view.id, "1"]);
  w([b!.id, "2"], [view.id, "2"]);
  const ours = [w([a!.id, "1"], [c.id, "13"]), w([c.id, "14"], [b!.id, "1"])];
  return { p, pg, it, view, c, ours, w, rows: () => ours.map((s) => wireRowsOf(p).get(s.id)) };
};

describe("v0.9 E952: External ELV and External LV", () => {
  test("someone else's voltage is an extra-low one unless what it's on says it's low: each with its own colour and size", () => {
    const elv = outside("dry-in");
    expect(elv.rows()).toEqual(["external-elv", "external-elv"]);
    const lv = outside("dry-in", "230 V AC");
    expect(lv.rows()).toEqual(["external-lv", "external-lv"]);
    for (const k of [elv, lv]) {
      setWireRow(k.p, "external-elv", { colour: "Vt", size: "0.75" });
      setWireRow(k.p, "external-lv", { colour: "Ye", size: "1.0" });
    }
    expect([elv, lv].map((k) => k.ours.map((s) => `${s.colour} ${sizeOfLeg(k.p, s).size}`))).toEqual([["Vt 0.75", "Vt 0.75"], ["Ye 1.0", "Ye 1.0"]]);
    expect(builtOn(lv.p)).toEqual({ signals: { wires: 0, sheets: "" }, "external-elv": { wires: 0, sheets: "" }, "external-lv": { wires: 2, sheets: "1" } });
    // Said on the point afterwards, its wires follow; taken off, they go back.
    updateDesignPoint(elv.p, elv.it.id, "Close", { signal: "Relay, 230 V AC" });
    setWireRow(elv.p, "external-lv", { size: "1.5" });
    expect(elv.rows()).toEqual(["external-lv", "external-lv"]);
    updateDesignPoint(elv.p, elv.it.id, "Close", { signal: "Relay" });
    expect(elv.rows()).toEqual(["external-elv", "external-elv"]);
  });
  test("a voltage the plant gives: a digital output's own, and a power output's; low wins where a wire's on both", () => {
    expect(outside("powered-out").rows()).toEqual(["external-elv", "external-elv"]);
    expect(outside("powered-out", "230 V AC").rows()).toEqual(["external-lv", "external-lv"]);
    expect(outside("supply-out", "24 V DC").rows()).toEqual(["external-elv", "external-elv"]);
    expect(outside("supply-out", "230 V AC").rows()).toEqual(["external-lv", "external-lv"]);
    // Out on a power output and back on a relay input that doesn't say: one circuit, low.
    const both = outside("dry-in", undefined, [{ name: "L", form: "supply-out", pins: ["L"], signal: "230 V AC" }]);
    const t = addElement(both.p, both.pg.id, "terminal", [26, 74], { params: { strip: "X2" } });
    both.w([t.id, "2"], [both.view.id, "L"]);
    expect(both.rows()).toEqual(["external-elv", "external-elv"]);
    both.w([t.id, "1"], [both.c.id, "13"]);
    expect(both.rows()).toEqual(["external-lv", "external-lv"]);
  });
  test("its Signal: picked or typed in any usual way, said back with it; an extra-low one isn't asked, and isn't held", () => {
    for (const [t, typed, form, signal, said] of [
      ["DI", "Voltage, 230 V AC", "powered-out", "230 V AC", "Voltage, 230 V AC"],
      ["DI", "230v", "powered-out", "230 V AC", "Voltage, 230 V AC"],
      ["DI", "24 V DC", "powered-out", undefined, "Voltage"],
      ["DI", "Voltage", "powered-out", undefined, "Voltage"],
      ["DI", "VFC", "contact", undefined, "Volt-free"],
      ["DO", "Relay, 230 V AC", "dry-in", "230 V AC", "Relay, 230 V AC"],
      ["DO", "relay 400vac", "dry-in", "400 V AC", "Relay, 400 V AC"],
      ["DO", "Relay, 24 V AC", "dry-in", undefined, "Relay"],
      ["DO", "Relay", "dry-in", undefined, "Relay"],
      // A voltage alone is one put on its terminals, the panel's.
      ["DO", "230 V AC", "powered-in", undefined, "Relay"],
    ] as const) {
      const got = readSignal(t, typed)!;
      expect([typed, got.form, got.signal, ownSignal(got)]).toEqual([typed, form, signal as string, said]);
    }
    expect([heldSignal("dry-in", "230 V AC"), heldSignal("powered-out", "24 V DC"), heldSignal("powered-in", "230 V AC"), heldSignal("contact", "230 V AC")]).toEqual(["230 V AC", "", "", ""]);
    const k = outside("dry-in", "230 V AC");
    const q = () => reopened(k.p).plant.find((x) => x.id === k.it.id)!.points![0]!;
    expect([q().signal, signalSaid(k.p, k.it, q())]).toEqual(["230 V AC", "Relay, 230 V AC"]);
    // Its form changed to one with no voltage of the plant's on it, it goes.
    updateDesignPoint(k.p, k.it.id, "Close", { form: "contact" });
    expect(k.it.points![0]!.signal).toBeUndefined();
  });
  test("it's low voltage wherever that's asked: a wire's band, so a strip's partition plates and a cable's, and a common's sharing", () => {
    const [elv, lv] = [outside("dry-in"), outside("dry-in", "230 V AC")];
    expect([elv, lv].map((k) => k.ours.map((s) => conductorBand(k.p)(s.conductor)))).toEqual([["elv", "elv"], ["lv", "lv"]]);
    expect([elv, lv].map((k) => shareClass(k.p, k.it, k.it.points![0]!))).toEqual([undefined, "mains"]);
  });
  test("KS-01: the heat pump's two, violet and yellow, each by its row, and Check with nothing to say of it", () => {
    const p = clone(buildKs01(null).project);
    const pg = p.pages.find((x) => x.title === "Heat pump, heating and cooling together")!;
    const on = pg.segments.filter((s) => /^external/.test(wireRowsOf(p).get(s.id) ?? ""));
    expect(on.map((s) => [wireRowsOf(p).get(s.id), s.colour, !!s.colourSet]).sort()).toEqual([["external-elv", "Vt", false], ["external-elv", "Vt", false], ["external-lv", "Ye", false], ["external-lv", "Ye", false]]);
    expect(checkProject(p).filter((f) => f.ids.some((id) => on.some((s) => s.id === id)))).toEqual([]);
    expect(ROW_SAYS["external-lv"]).toContain("Relay, 230 V AC");
  });
});
