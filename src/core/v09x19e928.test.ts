import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { layStripAt } from "../bench/strips";
import { checkProject } from "./checks";
import { addGaItem, addStripJumper, addSupply, ensurePanel, setWires, updateDistribution } from "./ops";
import { renumber } from "./renumber";
import { sizesPanel } from "./sizes.testkit";
import { stripBlocks } from "./strips";
import type { Project } from "./model";

const said = (p: Project) => checkProject(p).filter((f) => f.message.includes("step down"));
const words = (p: Project) => said(p).map((f) => f.message);

/** A circuit off L, through a breaker with this many poles, taken down past it; its neutral back to the rail at the foot, or through the breaker. */
function circuit(k: ReturnType<typeof sizesPanel>, x: number, size = "1.0", poles = 1) {
  const [q, lamp] = [k.breaker(x, poles), k.put("lamp", x, 50)];
  k.w(k.on(k.rails[0]!, x), [q, "1"]);
  const live = k.w([q, "2"], [lamp, "+V"]);
  if (poles === 2) k.w(k.on(k.rails[1]!, x + 2), [q, "3"]);
  const back = k.w([lamp, "-V"], poles === 2 ? [q, "4"] : k.on(k.foot, x));
  if (size) setWires(k.p, k.pg.id, [live.id], { size });
  renumber(k.p);
  return { q, lamp, live, back };
}

/** v0.9 E928 (ruled 1 Jan 2027, 10:24): a line with places of more than one size on it, and nowhere to step down. */
describe("v0.9 E928: Check says where a line has nowhere to step down", () => {
  test("a neutral taken down by a single-pole breaker: once, in its words, and Show goes to its rail where it comes in", () => {
    const k = sizesPanel();
    circuit(k, 20, "");
    expect(words(k.p)).toEqual([]);
    const { q } = circuit(k, 30);
    expect(words(k.p)).toEqual([`N goes from 2.5 to 1.0 with nowhere to step down: make F${k.pg.number}-${q.tag!.replace(/^\D*\d+-/, "")} double pole, or put a terminal or a distribution block on N`]);
    const [f] = said(k.p);
    expect([f!.level, f!.group, f!.pageId]).toEqual(["warning", "Supplies and loads", k.pg.id]);
    expect([k.foot.id, k.rails[1]!.id]).toContain(f!.ids[0]!);
  });
  test("made double pole, it's gone: the neutral goes down with the live there", () => {
    const k = sizesPanel();
    circuit(k, 20, "");
    circuit(k, 30, "1.0", 2);
    expect(words(k.p)).toEqual([]);
  });
  test("or a terminal on the neutral with a size each side; or its own size put back", () => {
    const k = sizesPanel();
    circuit(k, 20, "");
    const [q, lamp, t] = [k.breaker(30), k.put("lamp", 30, 50), k.put("terminal", 30, 70, { params: { strip: "X1" } })];
    k.w(k.on(k.rails[0]!, 30), [q, "1"]);
    const live = k.w([q, "2"], [lamp, "+V"]);
    k.w([lamp, "-V"], [t, "1"]);
    const up = k.w([t, "2"], k.on(k.foot, 30));
    setWires(k.p, k.pg.id, [live.id], { size: "1.0" });
    // A terminal alone isn't where it steps down: it's 1.0 both sides, as far as the rail.
    expect(words(k.p)).toHaveLength(1);
    setWires(k.p, k.pg.id, [up.id], { size: "2.5" });
    expect(words(k.p)).toEqual([]);
    setWires(k.p, k.pg.id, [up.id], { size: "" });
    setWires(k.p, k.pg.id, [live.id], { size: "" });
    expect(words(k.p)).toEqual([]);
  });
  test("a terminal by the isolator, the line's own wires smaller past it", () => {
    const k = sizesPanel(["1.0", "1.0"]);
    const [inc, a, b] = [k.put("isolator", 20, 10, { params: { poles: 2 } }), k.put("terminal", 20, 20, { params: { strip: "X1" } }), k.put("terminal", 24, 20, { params: { strip: "X1" } })];
    const into = [k.w([inc, "2"], [a, "1"]), k.w([inc, "4"], [b, "1"])];
    k.w([a, "2"], k.on(k.rails[0]!, 20));
    k.w([b, "2"], k.on(k.rails[1]!, 24));
    setWires(k.p, k.pg.id, into.map((s) => s.id), { size: "4.0" });
    expect(words(k.p)).toEqual([]);
    // Straight onto the rail, it's 4.0 and 1.0 with nothing between.
    const two = sizesPanel(["1.0", "1.0"]);
    const at = two.put("isolator", 20, 10, { params: { poles: 1 } });
    const s = two.w([at, "2"], two.on(two.rails[0]!, 20));
    two.w(two.on(two.rails[0]!, 40), [two.put("lamp", 40, 50), "+V"]);
    setWires(two.p, two.pg.id, [s.id], { size: "4.0" });
    expect(words(two.p)).toEqual(["L goes from 4.0 to 1.0 with nowhere to step down: put a terminal or a distribution block on L"]);
  });
  test("or a distribution block on it, anywhere on the drawing", () => {
    const k = sizesPanel();
    circuit(k, 20, "");
    circuit(k, 30);
    expect(words(k.p)).toHaveLength(1);
    k.put("busbar", 60, 40, { params: { dist: k.lines[1]!.id, length: 10 } });
    expect(words(k.p)).toEqual([]);
  });
  test("or two of its terminals jumpered together on their rail; two with no jumper, or on another line, aren't", () => {
    const k = sizesPanel();
    circuit(k, 20, "");
    const feet = [30, 40].map((x) => {
      const [q, lamp, t] = [k.breaker(x), k.put("lamp", x, 50), k.put("terminal", x, 70, { params: { strip: "X1" } })];
      k.w(k.on(k.rails[0]!, x), [q, "1"]);
      const live = k.w([q, "2"], [lamp, "+V"]);
      k.w([lamp, "-V"], [t, "1"]);
      k.w([t, "2"], k.on(k.foot, x));
      setWires(k.p, k.pg.id, [live.id], { size: "1.0" });
      return t;
    });
    renumber(k.p);
    ensurePanel(k.p);
    const back = k.p.pages.find((pg) => pg.ga?.view === "backplate")!;
    addGaItem(k.p, back.id, { kind: "rail", x: 60, y: 82.5, w: 200, h: 35 });
    const rail = layStripAt(k.p, back.id, "X1", 100, 100, [1, 1]);
    const blocks = stripBlocks(rail.strips!.find((s) => s.strip === "X1")!);
    expect(blocks.map((b) => b.levels[0]!.on).sort()).toEqual(feet.map((t) => t.id).sort());
    expect(words(k.p)).toHaveLength(1);
    addStripJumper(k.p, back.id, rail.id, "X1", blocks.map((b) => b.id), 0);
    expect(words(k.p)).toEqual([]);
  });
  test("several breakers are named together, one pole by one and three by three; a fuse, or one with a neutral's pole already, isn't asked for another", () => {
    const k = sizesPanel(["16", "16", "16", "16"]);
    const bare = k.put("lamp", 10, 50);
    k.w(k.on(k.rails[0]!, 10), [bare, "+V"]);
    k.w([bare, "-V"], k.on(k.foot, 10));
    for (const x of [20, 30, 40, 50]) circuit(k, x, "2.5");
    expect(words(k.p)).toHaveLength(1);
    expect(words(k.p)[0]).toMatch(/^N goes from 16 to 2\.5 with nowhere to step down: make F\S+, F\S+ and 2 more double pole, or put a terminal or a distribution block on N$/);
    const f = sizesPanel();
    circuit(f, 20, "");
    const [fuse, lamp] = [f.put("fuse", 30, 20), f.put("lamp", 30, 50)];
    f.w(f.on(f.rails[0]!, 30), [fuse, "1"]);
    const live = f.w([fuse, "2"], [lamp, "+V"]);
    f.w([lamp, "-V"], f.on(f.foot, 30));
    setWires(f.p, f.pg.id, [live.id], { size: "1.0" });
    expect(words(f.p)).toEqual(["N goes from 2.5 to 1.0 with nowhere to step down: put a terminal or a distribution block on N"]);
  });
  test("a line with no size, or one size all round, has nothing to step; three sizes are said from the biggest", () => {
    const none = sizesPanel(["", ""]);
    circuit(none, 20, "");
    circuit(none, 30);
    expect(words(none.p)).toEqual([]);
    const k = sizesPanel(["4", "4"]);
    circuit(k, 20, "");
    circuit(k, 30, "1.0");
    circuit(k, 40, "2.5");
    expect(words(k.p)[0]).toMatch(/^N goes from 4 to 2\.5 and 1\.0 with nowhere/);
  });
  test("with another supply's line of that name, it says its number", () => {
    const k = sizesPanel();
    addSupply(k.p, { name: "Workshop", voltage: 230, system: "1ph", conductors: [{ name: "WL", colour: "Bn" }, { name: "N", colour: "Bu" }] });
    circuit(k, 20, "");
    circuit(k, 30);
    expect(words(k.p)[0]).toMatch(new RegExp(`^N ${k.lines[1]!.tag} goes from .* on N ${k.lines[1]!.tag}$`));
  });
});

describe("v0.9 E928: the examples", () => {
  test("KS-01's sheet 50: N for FOLLOWS, whose breaker has one pole; not for WITH IT's, nor for 0V, taken back up at X38", () => {
    const { project: p, parts } = buildKs01(null);
    const q = parts.stepOne!;
    expect(words(p)).toEqual([`N 2 goes from 2.5 to 1.0 with nowhere to step down: make F${q.tag} double pole, or put a terminal or a distribution block on N 2`.replace("FF", "F")]);
  });
  test("DB-01's tails are 120 mm², a distribution block on each of its four lines (v0.9 E913); with plain rails there, each is told; CP-02 none", () => {
    const { project: p } = buildDb01(null);
    expect(words(p)).toEqual([]);
    for (const pg of p.pages) for (const e of pg.elements) if (e.symbol === "busbar") e.symbol = "rail";
    expect(words(p)).toEqual(["L1", "L2", "L3", "N"].map((n) => `${n} goes from 120 to 2.5 with nowhere to step down: put a terminal or a distribution block on ${n}`));
    expect(words(buildCp02(null).project)).toEqual([]);
  });
  test("a pan assembly's lines are on its busbars, made for it: with its incomer's tails bigger, nothing's said", () => {
    const { project: p } = buildKs01(null);
    const pan = p.distributions.filter((d) => /^PAN_L/.test(d.name));
    expect(pan).toHaveLength(3);
    for (const d of pan) updateDistribution(p, d.id, { size: "16" });
    const legs = p.pages.flatMap((pg) => pg.segments.map((s) => ({ pg, s }))).filter(({ pg, s }) => [s.from[0], s.to[0]].some((id) => pg.elements.some((e) => e.id === id && e.symbol === "rail" && e.params.dist === pan[0]!.id)));
    expect(legs.length).toBeGreaterThan(2);
    setWires(p, legs[1]!.pg.id, [legs[1]!.s.id], { size: "2.5" });
    expect(words(p).filter((m) => m.includes("PAN"))).toEqual([]);
  });
});
