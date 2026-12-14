/** v0.8.x15 step 5b: a Networked Devices block's *List each* and *Columns*, in its Properties in Draft (E337). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { newProject } from "./model";
import { addNetwork } from "./network";
import { addNetSet, blockListing, blockParts, listingParam, placeSetBlock, setBlockListing, setGroups } from "./runs";
import { localGeometry, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";

const tagsAt = (prims: Prim[], re: RegExp) => (prims.filter((q) => q.t === "text" && re.test(q.text)) as Extract<Prim, { t: "text" }>[]).map((q) => q.at);

function nine() {
  const p = newProject("t");
  const net = addNetwork(p, "bus", "M-Bus");
  const set = addNetSet(p, net.id, { device: "Heat meter", count: 9, tagFrom: "HM-01", firstAddress: "1" });
  const block = placeSetBlock(p, p.pages[0]!.id, setGroups(p, net)[0]!.id, [10, 10]);
  return { p, net, set, block };
}

describe("E337: List each and Columns are the block's", () => {
  test("a block lists nothing to start; ticked, Auto; a number splits the set that many ways, top to bottom", () => {
    const { p, set, block } = nine();
    expect(blockListing(block).size).toBe(0);
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 0);
    expect(block.params.list).toBe(`${set.id}=0`);
    // Auto: nine in one column.
    let xs = new Set(tagsAt(localGeometry(block, elementTexts(block, p)).prims, /^HM-0\d$/).map((a) => a[0]));
    expect(xs.size).toBe(1);
    // Three columns: three rows each, filled top to bottom.
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 3);
    const at = tagsAt(localGeometry(block, elementTexts(block, p)).prims, /^HM-0\d$/);
    xs = new Set(at.map((a) => a[0]));
    expect(xs.size).toBe(3);
    expect(at[0]![0]).toBe(at[2]![0]);
    expect(at[3]![0]).toBeGreaterThan(at[2]![0]);
    // Unticked, a line again; the param goes.
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, null);
    expect(block.params.list).toBeUndefined();
  });
  test("given more rows than twelve, a column runs past twelve (v0.8 E345: *Rows*, the columns follow)", () => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "M-Bus");
    const set = addNetSet(p, net.id, { device: "Heat meter", count: 40, tagFrom: "HM-01", firstAddress: "1" });
    const parts = blockParts(p, setGroups(p, net)[0]!.id, new Map([[set.id, 20]]));
    expect(parts[0]).toMatchObject({ perCol: 20 });
    const block = placeSetBlock(p, p.pages[0]!.id, setGroups(p, net)[0]!.id, [10, 10]);
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 20);
    const xs = new Set(tagsAt(localGeometry(block, elementTexts(block, p)).prims, /^HM-\d\d$/).map((a) => a[0]));
    expect(xs.size).toBe(2);
  });
  test("its param reads back; bad numbers are twelve (since v0.8 E345 it holds *Rows*, any whole number from 1)", () => {
    expect(listingParam(blockListing({ params: { list: "a=0,b=3,c=9,d=-1,e=x" } }))).toBe("a=0,b=3,c=9,d=0,e=0");
  });
  test("KS-01: the VAV block lists its controllers at three rows (two columns, v0.8 E345), its sensors a line; the meters at twelve", () => {
    const { project: p, parts } = buildKs01(null);
    const vav = parts.runBlock!;
    const bus = p.networks!.find((n) => n.name === "Bus with sets")!;
    expect(blockListing(vav)).toEqual(new Map([[bus.sets![0]!.id, 3]]));
    const bp = blockParts(p, String(vav.params.run), blockListing(vav));
    expect(bp.map((x) => ("rows" in x ? `rows ${x.rows.length} a column ${x.perCol}` : "line"))).toEqual(["rows 6 a column 3", "line", "line"]);
    const xs = new Set(tagsAt(localGeometry(vav, elementTexts(vav, p)).prims, /^VAV-S-00[1-6]$/).map((a) => a[0]));
    expect(xs.size).toBe(2);
    expect(blockListing(parts.meterBlock!).size).toBe(1);
    // Read back from a file.
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.pages.flatMap((pg) => pg.elements).find((e) => e.id === vav.id)!.params.list).toBe(vav.params.list);
  });
  test("the tick is in the block's Properties, not the Network view", () => {
    const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain("List each");
    expect(props).toContain("Rows");
    const view = readFileSync(new URL("../web/components/NetworkView.svelte", import.meta.url), "utf8");
    expect(view).not.toContain("> List each on its block</label>");
  });
});
