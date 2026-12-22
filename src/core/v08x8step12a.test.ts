/** v0.8.x8 step 12a: Place parts says what each part is, filters and sorts; Ctrl picks up the next (E181, E179). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { gaCandidates, kindPlural } from "./ga";
import { displayTag } from "./tags";

await AvoidLib.load();
const ks = buildKs01(AvoidLib.getInstance());
const cands = gaCandidates(ks.project, (el) => displayTag(el, ks.project));
const byTag = (t: string) => cands.find((c) => c.label === t)!;

describe("E181: each row says what the part is", () => {
  test("its kind, its label and its colour code", () => {
    const lamp = cands.find((c) => c.kind === "Indicator lamp" && c.text === "ACROSS")!;
    expect(lamp.code).toBe("Wh");
    expect(lamp.door).toBe(true);
    const pb = cands.find((c) => c.kind === "Push button")!;
    expect(pb.code).toBe("Bk");
    expect(cands.find((c) => c.kind === "Key switch")).toBeDefined();
  });
  test("panel parts by what they are", () => {
    // KS-01's one socket outlet is on the panel since v0.9 E194.
    const kinds = new Set(cands.map((c) => c.kind));
    for (const k of ["Circuit breaker", "Contactor", "Relay", "Transformer", "Fuse", "Timer relay", "Temperature switch", "Plug and socket", "Earth block", "Module", "Plant"]) expect(kinds.has(k)).toBe(true);
    expect(byTag("R1-52").text).toBe("FAULT");
    expect(byTag("TX-1-16").text).toBeUndefined();
    expect(byTag("R1-52").code).toBeUndefined();
  });
  test("a kind's chip says it in the plural", () => {
    expect(["Indicator lamp", "Push button", "Switch", "Plug and socket", "Plant", "Fuse", "Isolator handle", "Emergency stop", "Terminal strip"].map(kindPlural)).toEqual([
      "Indicator lamps",
      "Push buttons",
      "Switches",
      "Plugs and sockets",
      "Plant",
      "Fuses",
      "Isolator handles",
      "Emergency stops",
      "Terminal strips",
    ]);
  });
  test("an emergency stop has no colour code; it's ES on the door", () => {
    for (const c of cands.filter((x) => x.kind === "Emergency stop")) expect(c.code).toBeUndefined();
  });
});
