/**
 * v0.9 E811 to E817 (ruled 30 Dec 2026, 21:18: "Does all tables run off of the same GRID code?"): every hand-made table's on
 * the grid, and setting a grid's cells comes with it. Here, what an interface says and takes, and that nothing's drawn by
 * hand but what isn't built yet.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, test } from "bun:test";
import { portsPatched } from "./equipment";
import { ifaceCells, ifaceChoices, ifaceCols, ifacePatch } from "./ifacegrid";
import type { NetPort } from "./model";

const dir = new URL("../web/components/", import.meta.url);
const src = (f: string) => readFileSync(new URL(f, dir), "utf8");

describe("v0.9 E811 to E817: every table on the grid", () => {
  test("an interface's cells: a fibre's connector, an Ethernet's Powers it, the other dead, saying why", () => {
    const eth: NetPort = { key: "a", name: "ETH1", kind: "ethernet", powers: true };
    const fib: NetPort = { key: "b", name: "SFP1", kind: "fibre", connector: "sfp" };
    expect(ifaceCells(eth)).toMatchObject({ kind: { text: "Ethernet" }, connector: { dead: true }, powers: { text: "Yes", tick: true } });
    expect(ifaceCells(fib)).toMatchObject({ powers: { dead: true }, connector: { text: ifaceChoices("connector", false)!.list.find((x) => /sfp/i.test(x.text))!.text } });
    expect(ifaceCells(eth, true).powers).toMatchObject({ dead: true });
    expect([ifaceCols(false).length, ifaceCols(true).length]).toEqual([4, 5]);
  });
  test("typed, read as the change it makes; a switch's Ethernet and fibre alone", () => {
    const one: NetPort[] = [{ key: "a", name: "ETH1", kind: "ethernet" }];
    expect(portsPatched(one, "a", ifacePatch("name", " UP ", false))[0]!.name).toBe("UP");
    expect(ifacePatch("powers", "yes", false)).toEqual({ powers: true });
    expect(() => ifacePatch("kind", "RS-485", true)).toThrow("A switch takes Ethernet and fibre");
    expect(() => ifacePatch("name", " ", false)).toThrow("needs a name");
    expect(ifaceChoices("kind", true)!.list.map((x) => x.text)).toEqual(["Ethernet", "Fibre"]);
  });
  test("the tables still made by hand are the ones the build does last", () => {
    const by = readdirSync(dir).filter((f) => f.endsWith(".svelte") && /<table/.test(src(f)));
    // The grid's own; To draw, Import's matching and Panel's sizes to come; a selector's positions, a picture of its contacts.
    expect(by.sort()).toEqual(["DataGrid.svelte", "ImportDialog.svelte", "PanelWindow.svelte", "PositionsGrid.svelte", "ToDrawView.svelte"]);
  });
});
