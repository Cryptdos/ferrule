/** v0.8.x6 step 6 (E125): the Devices table's columns by kind, Not set in amber, a size column. */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { DEVICE_COL_LABELS, deviceCell, kindColumns, sizeText } from "./devices";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const devs = ks.project.devices!;
const named = (n: string) => devs.find((d) => d.name === n)!;
const heads = (k: string) => kindColumns(k, devs.filter((d) => d.kind === k)).map((c) => DEVICE_COL_LABELS[c]);

describe("E125: each kind names its own columns", () => {
  test("as the entry lists them", () => {
    expect(heads("relay")).toEqual(["Takes", "Draw", "Poles"]);
    expect(heads("timer")).toEqual(["Takes", "Draw", "Poles"]);
    expect(heads("contactor")).toEqual(["Takes", "Draw", "Poles", "Rated"]);
    for (const k of ["mcb", "isolator", "fuse"]) expect(heads(k)).toEqual(["Rated", "Prints"]);
    expect(heads("transformer")).toEqual(["Takes", "Gives", "Rating", "Efficiency"]);
    for (const k of ["lamp", "motor", "socket"]) expect(heads(k)).toEqual(["Takes", "Draw"]);
    expect(heads("block")).toEqual(["Ways"]);
    for (const k of ["module", "plant"]) expect(heads(k)).toEqual(["Takes", "Draw", "Gives", "Network"]);
  });
  test("anything else: every one its devices have set, at most four", () => {
    expect(kindColumns("", [{ va: 3, poles: 2 }, { takes: { v: 24, kind: "ac" } }])).toEqual(["takes", "va", "poles"]);
    expect(kindColumns("", [{ va: 1, gives: { v: 24, ac: true }, ratingVa: 5, efficiency: 0.9, poles: 2 }])).toHaveLength(4);
  });
});

describe("E125: values under them", () => {
  test("KS-01's: a relay's 24 V AC, 2 VA, 2; a breaker's 1.5 A, type C; a transformer's 100 VA", () => {
    const relay = named("Relay 2CO 24 V AC");
    expect(kindColumns("relay", [relay]).map((c) => deviceCell(relay, c, "relay").text)).toEqual(["24 V AC", "2 VA", "2"]);
    const mcb = named("MCB 2P 1.5 A type C");
    expect(kindColumns("mcb", [mcb]).map((c) => deviceCell(mcb, c, "mcb").text)).toEqual(["1.5 A", "type C"]);
    expect(deviceCell(named("Transformer 230/24 V 100 VA"), "ratingVa", "transformer").text).toBe("100 VA");
  });
  test("what Simulate reads and isn't set: Not set, amber; a transformer's efficiency Not set (100%)", () => {
    expect(deviceCell({ name: "Lamp" }, "va", "lamp")).toMatchObject({ text: "Not set", unset: true });
    expect(deviceCell({}, "ratingVa", "transformer")).toMatchObject({ text: "Not set", unset: true });
    expect(deviceCell({}, "ratedA", "mcb")).toMatchObject({ text: "Not set", unset: true });
    expect(deviceCell(named("Transformer 230/24 V 100 VA"), "efficiency", "transformer")).toMatchObject({ text: "Not set (100%)", unset: true });
    // What Simulate doesn't read: a dash, not amber.
    expect(deviceCell({}, "takes", "lamp")).toMatchObject({ text: "–", unset: false });
    expect(deviceCell({}, "prints", "mcb")).toMatchObject({ text: "–", unset: false });
  });
  test("a size column: width × height × depth, mm", () => {
    expect(sizeText(named("MCB 2P 1.5 A type C"))).toBe("36 × 85 × 60");
    expect(sizeText({})).toBe("–");
  });
  test("a column sorts by its value: draws by number, unset first", () => {
    const vals = [{ va: 12 }, {}, { va: 5 }].map((d) => deviceCell(d, "va", "lamp").sort as number).sort((a, b) => a - b);
    expect(vals).toEqual([-1, 5, 12]);
  });
});
