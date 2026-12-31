/** v0.9.x8 PR 2: *Go to network* beside *Go to plant* (E368). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(f, "utf8");

describe("v0.9 E368", () => {
  test("from a plant's part in Draft and from its panel in Equipment, to it on its network", () => {
    const props = read("src/web/components/Props.svelte");
    // Its row, a link (v0.9 E414: the property grid's), where it's on a network.
    expect(props).toContain('if (item && onNet) add({ id: "gotoNetwork", category: c, label: "Its network", value: "Go to network", editor: { kind: "link", to: "gotoNetwork" }');
    expect(props).toContain("if (item && onNet) editor.goToNetwork(item.id, onNet);");
    expect(read("src/web/components/RowSetUp.svelte")).toContain('else if (to === "goNetwork") editor.goToNetwork(plant.id, wiredNet ?? plant.network ?? "");');
    const ed = read("src/web/editor.svelte.ts");
    expect(ed).toMatch(/goToNetwork\(plantId: string, netId: string\): void \{\s*this\.mode = "design";\s*this\.designView = "network";\s*this\.networkPick = netId;\s*this\.networkRow = plantId;/);
    // To it on the concept since v0.9 E648 (its row on Devices on it before, gone with v0.9 E650), its properties opened.
    expect(read("src/web/components/NetworkView.svelte")).toContain("if (editor.networkPick) pickOn({ dev, net: editor.networkPick });");
    expect(read("src/web/components/NetTopo.svelte")).toMatch(/<button class="bkm [^\n]* class:eq=\{!!it\.equipment\} class:on=\{picked === it\.id\}/);
  });
});
