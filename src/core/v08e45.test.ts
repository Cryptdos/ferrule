/** v0.8 E45: on the sheet a supply is drawn on, current leaves and returns at the supply, not at its rail, however the wires were drawn. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addSupply, connect, conductorsOf, updateDistribution } from "./ops";
import * as sim from "./sim";
import { flowOnPage } from "./flow";

function build(s1FromTx: boolean, s2FromTx: boolean, incoming = true) {
  const p = newProject("t");
  const page = p.pages[0]!;
  const pg = page.id;
  const mains = addSupply(p, { name: "Mains", voltage: 230, system: "1ph" });
  const controls = addSupply(p, { name: "Controls", voltage: 24, system: "1ph" });
  const [L, N] = conductorsOf(p, mains.id);
  const [CCT, OV] = conductorsOf(p, controls.id);
  for (const [d, name] of [[L, "L"], [N, "N"], [CCT, "CCT"], [OV, "0V"]] as const) updateDistribution(p, d!.id, { name });
  const rail = (dist: string, y: number) => addElement(p, pg, "rail", [0, y], { params: { dist, length: 140 } });
  const r = { L: rail(L!.id, 6), N: rail(N!.id, 86), CCT: rail(CCT!.id, 14), OV: rail(OV!.id, 78) };
  if (incoming) {
    const inc = addElement(p, pg, "supply", [10, 50], { params: { supply: mains.id } });
    connect(p, pg, [inc.id, "L"], [r.L.id, "10"]);
    connect(p, pg, [inc.id, "N"], [r.N.id, "13"]);
  }
  const t = addElement(p, pg, "transformer", [80, 40]);
  connect(p, pg, [r.L.id, "80"], [t.id, "P1"]);
  connect(p, pg, [t.id, "P2"], [r.N.id, "83"]);
  if (s1FromTx) connect(p, pg, [t.id, "S1"], [r.CCT.id, "90"]); else connect(p, pg, [r.CCT.id, "90"], [t.id, "S1"]);
  if (s2FromTx) connect(p, pg, [t.id, "S2"], [r.OV.id, "93"]); else connect(p, pg, [r.OV.id, "93"], [t.id, "S2"]);
  const h1 = addElement(p, pg, "lamp", [20, 40]);
  const h2 = addElement(p, pg, "lamp", [40, 40]);
  for (const h of [h1, h2]) { connect(p, pg, [r.CCT.id, String(h.pos[0])], [h.id, "+V"]); connect(p, pg, [h.id, "-V"], [r.OV.id, String(h.pos[0])]); }
  const c = sim.compile(p);
  const s = sim.initialState(c);
  const f = flowOnPage(page, c, s);
  // 1: current runs a -> b; -1: b -> a; undefined: none shown.
  const dir = (a: string, b: string) => {
    const x = page.segments.find((x) => [x.from[0], x.to[0]].includes(a) && [x.from[0], x.to[0]].includes(b))!;
    const v = f.get(x.id);
    return v === undefined ? undefined : x.from[0] === a ? v : -v;
  };
  return { dir, t, r, h1, h2, lit: s.lamps[h1.id] };
}

describe("v0.8 E45: current runs to the source first, then a rail", () => {
  for (const inc of [true, false]) for (const s1 of [true, false]) for (const s2 of [true, false]) {
    test(`${inc ? "incoming supply drawn" : "no incoming supply"}: S1 wire drawn ${s1 ? "from" : "to"} the transformer, S2 wire drawn ${s2 ? "from" : "to"} it`, () => {
      const { dir, t, r, h1, h2, lit } = build(s1, s2, inc);
      expect(lit).toBe(true);
      expect(dir(r.L.id, t.id)).toBe(1); // mains into P1
      expect(dir(t.id, r.N.id)).toBe(1); // P2 back to N
      expect(dir(t.id, r.CCT.id)).toBe(1); // out of S1 into the 24 V rail
      expect(dir(r.OV.id, t.id)).toBe(1); // 0 V rail back into S2
      for (const h of [h1, h2]) { expect(dir(r.CCT.id, h.id)).toBe(1); expect(dir(h.id, r.OV.id)).toBe(1); }
    });
  }
});
