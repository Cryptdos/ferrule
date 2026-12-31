// v0.9 E653, as on the network board: a box's interfaces in a window from a button on its card, a data grid
// (v0.9 E477's standard), each change redrawing the concept behind it; the Ports card gone from the Network view.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ifaceCols, ifaceKinds } from "../core/ifacegrid";

const read = (name: string) => readFileSync(join(import.meta.dir, "components", name), "utf8");
const grid = read("IfaceGrid.svelte");
const view = read("NetworkView.svelte");

describe("v0.9 E653: a box's interfaces in a window", () => {
  test("opened from its card's *Interfaces · n × kind*, its name in the window's head", () => {
    expect(read("NetTopo.svelte")).toContain("oninterfaces?.(n.item.id))} title=\"Its interfaces, in a window\">Interfaces · {portsText(n.item)}</button>");
    expect(view).toContain('<Modal title="Interfaces · {named(q)}" store="network-interfaces" width={720} onclose={() => (ifWin = null)}>');
    expect(view).toContain("<IfaceGrid {editor} id={q.id} />");
    expect(view).not.toContain('<div class="pt-card ports">');
  });
  test("a data grid: a row an interface, *Kind*, *Name*, *Connector*, *Powers it*; *Upstream* only where it asks", () => {
    expect(grid).toContain("<DataGrid");
    // Its columns the ones a device's interfaces have in Devices (v0.9 E817).
    expect(ifaceCols(false).map((c) => c.label)).toEqual(["Kind", "Name", "Connector", "Powers it"]);
    expect(ifaceCols(true).map((c) => c.label)).toEqual(["Kind", "Name", "Connector", "Powers it", "Upstream"]);
    expect(grid).toContain("const upCol = $derived(!!item && asksUpstream(item));");
  });
  test("the empty row at its foot adds one; *n × kind Add* several at once", () => {
    expect(grid).toContain('empty: { hint: "+ an interface: type its name, or pick its kind", cols: { name: "its name", kind: "its kind" } }');
    expect(grid).toContain("addEquipmentPorts(p, id, addKind, Math.max(1, Math.min(64, Number(addN) || 1)))");
  });
  test("given a device that holds them, they're its device's: read here, with *Open in Devices*, and no Add", () => {
    expect(grid).toContain("{#if item && deviceOfItem(editor.project, item)?.ports?.length}");
    expect(grid).toContain('label="Its device\'s interfaces" store="ifaces" />');
    expect(grid).toContain("<button onclick={() => editor.goToDevice(d.id)} title=\"Its device in the Devices window, where its interfaces are set\">Open in Devices</button>");
    expect(grid).toContain("{:else if !(item && deviceOfItem(editor.project, item)?.ports?.length)}");
  });
  test("given a device that holds none, they're its own and edited here (DE-163)", () => {
    expect(grid).toContain("holds no interfaces yet: these are its own till they're set in Devices.");
    const ro = grid.indexOf("{#if item && deviceOfItem(editor.project, item)?.ports?.length}");
    expect(grid.indexOf("{:else}\n<DataGrid", ro)).toBeGreaterThan(ro);
  });
  test("a switch takes Ethernet and fibre alone (v0.9 E662); an interface moved up or down from its row's menu", () => {
    expect(ifaceKinds(true).map((k) => k.value).sort()).toEqual(["ethernet", "fibre"]);
    expect(grid).toContain('label: "Move up", run: () => void editor.apply((p) => moveEquipmentPort(p, id, ks[0]!, i - 1))');
  });
});
