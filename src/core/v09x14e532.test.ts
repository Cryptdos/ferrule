import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addNetwork } from "./network";
import { addNetSet, setGroups } from "./runs";
import { localGeometry, portPrims, type Prim } from "./symbols";
import { elementTexts } from "./tags";

// v0.9 E532 (as drafted): on a LAN the Networked Devices block's out is drawn as an Ethernet port, where a bus's cores
// have their terminals: the socket a plant's port is drawn as (v0.8 E146), ETH beside it. Found on 0.9.153: ETH had
// nothing drawn for it.
const blockOf = (run: string, lan: boolean) => ({ id: "b", symbol: "run", pos: [0, 0], rot: 0, tag: "", label: "", params: { run, lan, ret: false } }) as never;
type Line = Extract<Prim, { t: "line" }>;
type Text = Extract<Prim, { t: "text" }>;
const same = (a: Prim, b: Prim) => JSON.stringify((a as Line).pts) === JSON.stringify((b as Line).pts);

function block(kind: "lan" | "bus") {
  const p = newProject("t");
  const net = addNetwork(p, kind, kind === "lan" ? "BACnet/IP" : "Modbus RTU");
  addNetSet(p, net.id, { device: "Room controller", count: 12, tagFrom: "RC-001", firstAddress: kind === "lan" ? "10.10.5.250" : "1" });
  const el = blockOf(setGroups(p, net)[0]!.id, kind === "lan");
  return localGeometry(el, elementTexts(el, p));
}

describe("v0.9 E532: the network block's Ethernet port drawn as a port", () => {
  test("on a LAN: the socket at its out, its latch's step at the top, as a plant's port is drawn; ETH under it (v0.9 E566)", () => {
    const g = block("lan");
    const out = g.terminals.find((t) => t.name === "OE")!;
    expect(out.at).toEqual([2, 0]);
    const socket = portPrims("ethernet", out.at, "up");
    for (const q of socket) expect(g.prims.some((x) => x.t === q.t && same(x, q))).toBe(true);
    const eth = g.prims.find((q) => q.t === "text" && q.text === "ETH") as Text;
    // Under the socket, centred on it, since v0.9 E566 (beside it before).
    expect(eth.anchor).toBe("middle");
    expect(eth.at[0]).toBe(out.at[0]);
  });
  test("on a bus: its cores' terminals and labels as they were, no port drawn", () => {
    const g = block("bus");
    expect(g.terminals.filter((t) => t.name.startsWith("O")).map((t) => t.name)).toEqual(["O+", "O-", "OG", "OS"]);
    const socket = portPrims("ethernet", [2, 0], "up");
    expect(g.prims.some((x) => same(x, socket[0]!))).toBe(false);
    // Its reference and its screen only where the block says them (v0.9 E806).
    for (const l of ["+", "−"]) expect((g.prims.find((q) => q.t === "text" && q.text === l) as Text).anchor).toBe("middle");
  });
});

describe("v0.9 E532 on KS-01", () => {
  test("sheet 20: the LAN with a set's block below the boundary at the left, its OUT a port, ETH beside it", async () => {
    const { buildKs01 } = await import("../bench/ks01");
    const { project: p, parts } = buildKs01(null);
    const page = p.pages.find((pg) => pg.elements.some((e) => e.id === parts.lanBlock!.id))!;
    expect(page.title).toBe("Networked Devices");
    const el = parts.lanBlock!;
    expect(el.params.lan).toBe(true);
    const g = localGeometry(el, elementTexts(el, p));
    const socket = portPrims("ethernet", [2, 0], "up");
    expect(g.prims.some((x) => same(x, socket[0]!))).toBe(true);
    expect(g.prims.some((q) => q.t === "text" && q.text === "ETH")).toBe(true);
    expect(g.prims.some((q) => q.t === "text" && /^RC-001 to 012/.test(q.text))).toBe(true);
  });
});
