/** v0.8.x15 step 2: a set listed on its block, its columns as wide as what's in them (E333). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addNetwork } from "./network";
import { addNetSet } from "./runs";
import { setGroups } from "./runs";
import { localGeometry, type Prim } from "./symbols";
import { elementTexts } from "./tags";

const blockOf = (run: string, list = "") => ({ id: "b", symbol: "run", pos: [0, 0], rot: 0, tag: "", label: "", params: { run, lan: false, ret: false, ...(list ? { list } : {}) } }) as never;

describe("E333: a listed set's columns as wide as what's in them", () => {
  test("a column holds its box, its widest tag, a gap and its widest address: 32 meters in three narrow columns", () => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "M-Bus");
    const set = addNetSet(p, net.id, { device: "Heat meter", count: 32, tagFrom: "HM-001", firstAddress: "1" });
    const el = blockOf(setGroups(p, net)[0]!.id, `${set.id}=0`);
    const g = localGeometry(el, elementTexts(el, p));
    const tags = g.prims.filter((q) => q.t === "text" && /^HM-0\d\d$/.test(q.text)) as Extract<Prim, { t: "text" }>[];
    expect(tags.length).toBe(32);
    const xs = [...new Set(tags.map((q) => Math.round(q.at[0] * 100) / 100))].sort((a, b) => a - b);
    expect(xs.length).toBe(3);
    // Three columns in well under the 2 + 3 × 38 units of E329.
    expect(g.bbox.w).toBeLessThan(2 + 3 * 38 - 40);
    // Each address ends inside its column, before the next column's box.
    const addrs = g.prims.filter((q) => q.t === "text" && q.anchor === "end" && /^\d+$/.test(q.text)) as Extract<Prim, { t: "text" }>[];
    for (const a of addrs) {
      const next = xs.find((x) => x > a.at[0] - 3);
      if (next !== undefined && next > a.at[0]) expect(a.at[0]).toBeLessThan(next - 2.7);
    }
  });
  test("never narrower than a block with no set listed", () => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "M-Bus");
    const set = addNetSet(p, net.id, { device: "Heat meter", count: 2, tagFrom: "H1", firstAddress: "1" });
    const el = blockOf(setGroups(p, net)[0]!.id);
    const before = localGeometry(el, elementTexts(el, p)).bbox.w;
    const listed = blockOf(setGroups(p, net)[0]!.id, `${set.id}=0`);
    expect(localGeometry(listed, elementTexts(listed, p)).bbox.w).toBe(before);
  });
  test("KS-01's heat meters: one column, the block no wider than it needs", () => {
    const { project: p } = buildKs01(null);
    const net = p.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    const el = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "run" && e.params.run === setGroups(p, net)[0]!.id)!;
    // As wide as what's on it since v0.9 E771 (40 whatever it had before).
    expect(localGeometry(el, elementTexts(el, p)).bbox.w).toBe(22);
  });
});
