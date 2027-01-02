import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { codeGroups, resolveFields } from "./fields";
import { newProject } from "./model";
import { addNetwork } from "./network";
import { addNetSet, blockListing, blockParts, placeSetBlock, setBlockListing, setGroups } from "./runs";
import { localGeometry, type Prim } from "./symbols";
import { elementTexts } from "./tags";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E343: one code gives a plant's tag and its places", () => {
  test("{plant:…places} reads as the view's tag line: the tag, its places in brackets", () => {
    const { project: p, plant } = buildKs01(null);
    const gw = plant.mbusGateway!;
    const tag = resolveFields(`{plant:${gw.id}.tag}`, p);
    const places = resolveFields(`{plant:${gw.id}.places}`, p);
    expect(places).toMatch(new RegExp(`^${tag.replace(/[-]/g, "\\-")} \\(\\d+-\\d+\\)$`));
  });
  test("a plant with no view: its tag alone", () => {
    const p = newProject("t");
    p.plant.push({ id: "pl1", tag: "AHU", description: "Air handler", kind: "equipment" } as never);
    expect(resolveFields("{plant:pl1.places}", p)).toBe("AHU");
  });
  test("Characters and fields shows what it gives beside it", () => {
    const { project: p, plant } = buildKs01(null);
    const gw = plant.mbusGateway!;
    const t = codeGroups(p).find((g) => g.group === "Plant")!.things.find((x) => x.ref === gw.id)!;
    const c = t.codes.find((x) => x.code === `{plant:${gw.id}.places}`)!;
    expect(c.name).toBe("Places");
    expect(resolveFields(c.code, p)).toStartWith(`${t.name} (`);
  });
  test("KS-01's Fields note uses the one code", () => {
    const { project: p, plant } = buildKs01(null);
    const note = p.pages.find((pg) => pg.title === "Fields")!.elements.find((e) => String(e.label).startsWith("THIS SHEET"))!;
    expect(String(note.label)).toContain(`GATEWAY {plant:${plant.mbusGateway!.id}.places}`);
    expect(String(note.label)).not.toContain(".tag} (");
  });
});

describe("E345: *Rows* in place of *Columns*", () => {
  const tagsAt = (prims: Prim[], re: RegExp) => (prims.filter((q) => q.t === "text" && re.test(q.text)) as Extract<Prim, { t: "text" }>[]).map((q) => q.at);
  const meters = (n: number) => {
    const p = newProject("t");
    const net = addNetwork(p, "bus", "M-Bus");
    const set = addNetSet(p, net.id, { device: "Heat meter", count: n, tagFrom: "HM-01", firstAddress: "1" });
    const block = placeSetBlock(p, p.pages[0]!.id, setGroups(p, net)[0]!.id, [10, 10]);
    return { p, set, block };
  };
  test("empty is twelve a column; a number is how many down, and the columns follow", () => {
    const { p, set, block } = meters(25);
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 0);
    const cols = () => new Set(tagsAt(localGeometry(block, elementTexts(block, p)).prims, /^HM-\d\d$/).map((a) => a[0])).size;
    expect(cols()).toBe(3);
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 5);
    expect(cols()).toBe(5);
    setBlockListing(p, p.pages[0]!.id, block.id, set.id, 25);
    expect(cols()).toBe(1);
    expect(blockParts(p, String(block.params.run), blockListing(block))[0]).toMatchObject({ perCol: 25 });
  });
  test("KS-01's VAV block is at three rows", () => {
    const { project: p, parts } = buildKs01(null);
    expect([...blockListing(parts.runBlock!).values()]).toEqual([3]);
  });
  test("Properties says *Rows*, empty showing 12", () => {
    const props = src("components/Props.svelte");
    expect(props).toMatch(/\n\s+Rows\n/);
    expect(props).toContain('placeholder="12"');
    expect(props).not.toMatch(/\n\s+Columns\n/);
  });
});

describe("E380: a tiled Place parts stays when another tile is clicked", () => {
  test("off a layout, only a floating Place parts closes; what was picked goes", () => {
    const view = src("components/EditorView.svelte");
    const at = view.indexOf("(v0.8 E380)");
    const effect = view.slice(at, at + 400);
    expect(effect).toContain("editor.gaPlace = null");
    expect(effect).toContain('if (!editor.windowTile("place")) open.place = false');
    expect(effect).not.toContain("closeTile");
  });
  test("tiled off a layout it's greyed, saying *Pick a layout to place on*", () => {
    const dialog = src("components/PlacePartsDialog.svelte");
    expect(dialog).toContain('{#if !page.ga}<p class="off">Pick a layout to place on</p>{/if}');
    expect(dialog).toContain('class:greyed={!page.ga} inert={!page.ga}');
  });
});
