/**
 * v0.9 E805 (ruled 30 Dec 2026, 20:54, with 16:25: "wire them up in whatever order without the wires crossing"): a bus's
 * block says on each terminal the core that's wired to it.
 */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { blockCore } from "./cores";
import { clone, type Element } from "./model";
import { viewsOf } from "./modules";
import { drawnNets } from "./netdrawn";
import { addNetwork, updateNetwork } from "./network";
import { addElement, connect } from "./ops";
import { addNetSet, allGroups, blockTerminalSaid, placeSetBlock, setSetPattern, syncSetBlocks } from "./runs";
import { terminalNames } from "./symbols";
import { terminalId } from "./terminals";
import { earthWires } from "./wires";

/** A controller's bus and its block, a terminal of a strip under each of its first four places. */
function bus(ret = false) {
  const p = clone(buildCp02(null).project);
  const host = p.plant.find((x) => x.module && viewsOf(p, x.id).length && Object.values(x.pins ?? {}).some((g) => g.port))!;
  const group = Object.values(host.pins!).find((g) => g.port)!.group!;
  const { el: view, page } = viewsOf(p, host.id)[0]!;
  const net = addNetwork(p, "bus");
  updateNetwork(p, net.id, { port: { plant: host.id, group }, ...(ret ? { returnInPanel: true } : {}) });
  const set = addNetSet(p, net.id, { device: "VAV" });
  setSetPattern(p, net.id, set.id, "VAV-[1..4]");
  const block = placeSetBlock(p, page.id, allGroups(p).find((g) => g.net.id === net.id)!.group.id, [20, 80]);
  const pins = host.terminals.filter((t) => host.pins?.[t]?.group === group);
  const names = pins.map((t) => terminalId(host, t));
  /** A port's terminal to a place on the block, through a terminal of the strip. */
  const wire = (from: string | undefined, to: string) => {
    const t = addElement(p, page.id, "terminal", [20 + 3 * "+-GS".indexOf(to[1]!), 60], { params: { strip: "X9" } });
    const [a, b] = terminalNames(t);
    if (from) connect(p, page.id, [view.id, from], [t.id, a!]);
    connect(p, page.id, [t.id, b!], [block.id, to]);
    syncSetBlocks(p);
    return t;
  };
  syncSetBlocks(p);
  const says = (side: "O" | "R") => ["+", "-", "G", "S"].map((k) => blockCore((p.pages.find((x) => x.id === page.id)!.elements.find((e) => e.id === block.id) as Element).params, side + k));
  const check = () => checkProject(p).filter((f) => f.ids?.includes(block.id) && /connected/.test(f.message)).map((f) => f.message.replace(/^[^:]*: /, ""));
  return { p, page, net, block, view, pins, names, wire, says, check };
}

describe("v0.9 E805: a bus's block, its cores by what's wired to each", () => {
  test("nothing wired: the port's, in its order; wired straight: the same, and nothing kept on the block", () => {
    const b = bus();
    expect(b.says("O")).toEqual([...b.names.slice(0, 2), "GND", "SCN"].map((n) => (n === "GND" ? (b.names[2] ?? "GND") : n)));
    b.wire(b.pins[0], "O+");
    b.wire(b.pins[1], "O-");
    expect(b.says("O").slice(0, 2)).toEqual(b.names.slice(0, 2));
    expect(b.block.params.outs).toBeUndefined();
  });
  test("the pair the other way round: each terminal takes the name of the core on it, and nothing's crossed", () => {
    const b = bus();
    b.wire(b.pins[0], "O-");
    // One wired: the other's is what's left.
    expect(b.says("O").slice(0, 2)).toEqual([b.names[1]!, b.names[0]!]);
    b.wire(b.pins[1], "O+");
    expect(b.says("O").slice(0, 2)).toEqual([b.names[1]!, b.names[0]!]);
    expect(blockTerminalSaid(b.block, "O+")).toBe(`OUT ${b.names[1]}`);
    expect(drawnNets(b.p).crossed).toEqual([]);
    expect(b.check()).toEqual([]);
  });
  test("the reference brought to its first place: the pair moves on one; what isn't wired yet is missed by its own name", () => {
    const b = bus();
    if (b.pins[2]) {
      b.wire(b.pins[2], "O+");
      expect(b.says("O")).toEqual([b.names[2]!, b.names[0]!, b.names[1]!, "SCN"]);
      expect(b.block.params.flex).toBe("OG");
      expect(b.check()[0]).toContain(`OUT ${b.names[0]}, OUT ${b.names[1]} not connected`);
    }
  });
  test("an earth brought to a place makes it the cable's screen, and that wire an earth's", () => {
    const b = bus();
    const t = b.wire(undefined, "OG");
    const pe = addElement(b.p, b.page.id, "earth", [30, 50]);
    connect(b.p, b.page.id, [pe.id, terminalNames(pe)[0]!], [t.id, terminalNames(t)[0]!]);
    syncSetBlocks(b.p);
    expect(b.says("O")[2]).toBe("SCN");
    expect(b.block.params.flex).toBe("OS");
    const seg = b.page.segments.find((s) => [s.from, s.to].some((r) => r[0] === b.block.id && r[1] === "OG"))!;
    expect(earthWires(b.p).has(seg.id)).toBe(true);
  });
  test("RETURN reads its own, whatever OUT has", () => {
    const b = bus(true);
    b.wire(b.pins[0], "O-");
    expect(b.says("R").slice(0, 2)).toEqual(b.names.slice(0, 2));
  });
  test("two of its terminals on one core: the other's still missed", () => {
    const b = bus();
    b.wire(b.pins[0], "O+");
    b.wire(b.pins[0], "O-");
    expect(b.check()[0]).toContain(`OUT ${b.names[1]} not connected`);
  });
});
