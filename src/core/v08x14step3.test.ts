/** v0.8.x14 step 3: a set's devices named one by one, and listed on its block (E329). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addNetwork, networkData } from "./network";
import { networkSideChecks } from "./addresses";
import { netCell, netRows } from "./nettable";
import { parseProject } from "./validate";
import { elementTexts } from "./tags";
import { localGeometry, type Prim } from "./symbols";
import {
  addNetSet,
  addNetSetName,
  blockLines,
  blockParts,
  devicesOfSets,
  moveNetSetName,
  pasteNetSetNames,
  removeNetSetName,
  setGroups,
  setNetSetAddress,
  setNetSetTags,
  setTags,
  setTagsTwice,
  updateNetSet,
  updateNetSetName,
  blockListing,
} from "./runs";

function mbus() {
  const p = newProject("t");
  const net = addNetwork(p, "bus", "M-Bus");
  const set = addNetSet(p, net.id, { device: "Heat meter", count: 3, tagFrom: "HM-001", firstAddress: "1" });
  return { p, net, set };
}

describe("E329: Counted or Named", () => {
  test("made named, its list is its tags as they count; made counted again, Tags from is its first row's", () => {
    const { p, net, set } = mbus();
    setNetSetTags(p, net.id, set.id, true);
    expect(set.names).toEqual([{ tag: "HM-001" }, { tag: "HM-002" }, { tag: "HM-003" }]);
    updateNetSetName(p, net.id, set.id, 0, { tag: "HM-CHW-01" });
    setNetSetTags(p, net.id, set.id, false);
    expect(set.names).toBeUndefined();
    expect([set.tagFrom, set.count]).toEqual(["HM-CHW-01", 3]);
  });
  test("a column pasted in fills the list; How many is its length; addresses count on from First address", () => {
    const { p, net, set } = mbus();
    setNetSetTags(p, net.id, set.id, true);
    pasteNetSetNames(p, net.id, set.id, "HM-CHW-01\r\nHM-CHW-02\n\nHM-LTHW-01\nHM-LTHW-02\nHM-DHW-01\n");
    expect(set.count).toBe(5);
    const ds = devicesOfSets(net, [set]);
    expect(ds.map((d) => [d.tag, d.address.address])).toEqual([["HM-CHW-01", "1"], ["HM-CHW-02", "2"], ["HM-LTHW-01", "3"], ["HM-LTHW-02", "4"], ["HM-DHW-01", "5"]]);
    expect(() => updateNetSet(p, net.id, set.id, { count: 9 })).toThrow();
  });
  test("a row's address typed over, and typed back; rows added, moved and removed, what's typed going with them", () => {
    const { p, net, set } = mbus();
    setNetSetTags(p, net.id, set.id, true);
    setNetSetAddress(p, net.id, `${set.id}#1`, "address", "20");
    expect(set.names![1]).toEqual({ tag: "HM-002", address: "20" });
    expect(devicesOfSets(net, [set])[1]!.typed).toEqual(["address"]);
    updateNetSetName(p, net.id, set.id, 1, { address: "2" });
    expect(set.names![1]).toEqual({ tag: "HM-002" });
    updateNetSetName(p, net.id, set.id, 2, { address: "33" });
    moveNetSetName(p, net.id, set.id, 2, -1);
    expect(set.names!.map((n) => n.tag)).toEqual(["HM-001", "HM-003", "HM-002"]);
    expect(set.names![1]!.address).toBe("33");
    addNetSetName(p, net.id, set.id);
    expect(set.names!.at(-1)!.tag).toBe("HM-003");
    removeNetSetName(p, net.id, set.id, 0);
    expect(set.count).toBe(3);
    expect(() => updateNetSetName(p, net.id, set.id, 0, { tag: " " })).toThrow();
  });
  // Its addresses with them (*1 to 2*) till v0.9 E678 (R58).
  test("one line: its first and last tags, not counted on", () => {
    const { p, net, set } = mbus();
    setNetSetTags(p, net.id, set.id, true);
    pasteNetSetNames(p, net.id, set.id, "HM-CHW-01\nHM-DHW-01");
    expect(setTags(set)).toBe("HM-CHW-01; HM-DHW-01");
  });
});

describe("E329: Check", () => {
  // An address taken on its network was Check's too till v0.9 E678 (R58).
  test("a tag used twice in the project's sets", () => {
    const { p, net, set } = mbus();
    setNetSetTags(p, net.id, set.id, true);
    updateNetSetName(p, net.id, set.id, 2, { tag: "HM-001", address: "1" });
    expect(setTagsTwice(p)).toEqual([{ tag: "HM-001", nets: [net.name, net.name] }]);
    const said = networkSideChecks(p, () => undefined).map((f) => f.message);
    expect(said).toEqual([`2 networked devices are tagged HM-001, on ${net.name}`]);
  });
});

describe("E329: List each on its block", () => {
  test("off to start; ticked, a heading and a row a device; past twelve rows a second column inside the block", () => {
    // Since v0.8 E337 the listing is the block's (`blockParts`' third argument, the block's `list`).
    const { p, net, set } = mbus();
    const g = setGroups(p, net)[0]!.id;
    expect(blockParts(p, g)).toEqual(blockLines(p, g).map((line) => ({ line })));
    // A row a device, its tag alone: its address with it till v0.9 E678 (R58).
    expect(blockParts(p, g, new Map([[set.id, 0]]))).toEqual([{ head: "3 × Heat meter", rows: [{ tag: "HM-001" }, { tag: "HM-002" }, { tag: "HM-003" }] }, { line: "Bus 1 · M-Bus" }]);
    const page = p.pages[0]!;
    const el = { id: "b", symbol: "run", pos: [0, 0], rot: 0, tag: "", label: "", params: { run: g, lan: false, ret: false, list: `${set.id}=0` } } as never;
    const one = localGeometry(el, elementTexts(el, p)).bbox;
    updateNetSet(p, net.id, set.id, { count: 20 });
    const two = localGeometry(el, elementTexts(el, p)).bbox;
    // As wide as its columns, never narrower than with none listed (v0.8 E333 turns round E329's 38-unit column).
    expect(two.w).toBeGreaterThanOrEqual(one.w);
    const rows = localGeometry(el, elementTexts(el, p)).prims.filter((q) => q.t === "text" && /^HM-0(01|13)$/.test(q.text)) as Extract<Prim, { t: "text" }>[];
    expect(rows.length).toBe(2);
    expect(rows[1]!.at[0]).toBeGreaterThan(rows[0]!.at[0]);
    void page;
  });
  test("can be ticked on a counted set; the diagram's box is unchanged, its first and last tags", () => {
    const { project: p } = buildKs01(null);
    const net = p.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    const set = net.sets![0]!;
    expect(set.names!.map((n) => n.tag)).toEqual(["HM-CHW-01", "HM-CHW-02", "HM-LTHW-01", "HM-LTHW-02", "HM-DHW-01"]);
    expect(blockListing(p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "run" && e.params.run === setGroups(p, net)[0]!.id)!).has(set.id)).toBe(true);
    const run = networkData(p).buses.find((b) => b.net.id === net.id)!;
    expect(run.runs![0]!.sets[0]!.tags).toBe("HM-CHW-01, 02; HM-LTHW-01, 02; HM-DHW-01");
    const bus = p.networks!.find((n) => n.name === "Bus with sets")!;
    expect(blockParts(p, setGroups(p, bus)[0]!.id, new Map([[bus.sets![0]!.id, 0]])).filter((x) => "rows" in x)).toHaveLength(1);
  });
});

describe("E329: the file and the view", () => {
  test("names are read back (a set's listing is its block's since v0.8 E337)", () => {
    const { project: p } = buildKs01(null);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const set = back.networks!.find((n) => n.name === "M-Bus from the gateway")!.sets![0]!;
    expect([set.count, set.names!.length]).toEqual([5, 5]);
  });
  test("a set's tags in its Properties (v0.9 E652): counted from its first, by ranges, or named between semicolons; no Where", () => {
    // Counted and Named, Add row and Paste a column were the set's opened row on Devices on it, gone with v0.9 E650.
    // Its *Tag* cell and its line the one thing since v0.9 E792 (`nettable.ts`), said in runs.
    const { project: p } = buildKs01(null);
    const net = p.networks!.find((n) => n.name === "M-Bus from the gateway")!;
    const row = netRows(p).find((r) => r.kind === "set" && r.net === net.id)!;
    expect(netCell(p, row, "tag").text).toBe("HM-CHW-01, 02; HM-LTHW-01, 02; HM-DHW-01");
    for (const f of ["NetProps", "NetworkView", "NetTopo"]) expect(readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8")).not.toMatch(/>Where</);
  });
});
