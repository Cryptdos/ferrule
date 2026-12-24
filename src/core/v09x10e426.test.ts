/** v0.9.x10 PR 5: the line feeding a rail-fed lamp test shows its flow (v0.9 E426, logged and ruled 24 Dec 2026, 14:48). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { flowOnPage } from "./flow";
import { setLampTestFeed } from "./ops";
import { compile, initialState, settle } from "./sim";

/** KS-01's sheet 1 in Simulate with LAMP TEST held; TESTED's test feed from the LT rail by name where `byName`. */
function held(byName: boolean) {
  const { project: p, parts, sheets } = buildKs01(null);
  const page = sheets.current;
  const lt = p.distributions.find((d) => d.name === "LT")!;
  if (byName) setLampTestFeed(p, page.id, [parts.ltLamp!.id], lt.id);
  const c = compile(p);
  let s = initialState(c);
  s.inputs = { ...s.inputs, [parts.lampTest!.id]: 1 };
  s = settle(c, s);
  const into = page.segments.find((x) => [x.from, x.to].some(([id, t]) => id === parts.lampTest!.id && t === "14"))!;
  return { flow: flowOnPage(page, c, s), into, lit: [parts.ltLamp!.id].map((id) => s.lamps[id]) };
}

describe("v0.9 E426: a lamp's test fed from a rail by name takes its current on along the rail", () => {
  test("every load on LT fed by name: the wire from LAMP TEST into the LT rail flows, into the rail", { timeout: 120000 }, () => {
    const { flow, into, lit } = held(true);
    expect(lit).toEqual([true]);
    // From the button into the rail: 1 runs from the wire's first end to its last.
    expect(flow.get(into.id)).toBe(into.from[1] === "14" ? 1 : -1);
  });
  test("with TESTED's test wired to the rail, as KS-01 draws it, it flowed already and still does", { timeout: 120000 }, () => {
    const { flow, into } = held(false);
    expect(flow.has(into.id)).toBe(true);
  });
});
