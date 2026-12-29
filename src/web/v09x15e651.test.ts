// v0.9 E651 (with E646, which it takes over), as on the network board: network equipment edited on its card, its
// description in place, its kind by its icon, its device under its name, its ✕ and its right-click; no set-up of its own.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (name: string) => readFileSync(join(import.meta.dir, "components", name), "utf8");
const topo = read("NetTopo.svelte");
const view = read("NetworkView.svelte");

describe("v0.9 E651: network equipment edited on its card", () => {
  test("its name in place: a click on it once picked, or a double-click; the same element, so the card keeps its size", () => {
    expect(topo).toContain("onclick={() => naming !== n.item.id && (picked === n.item.id ? startNaming(n.item) : onpick({ of: n.item.id }))}");
    expect(topo).toContain("ondblclick={() => naming !== n.item.id && startNaming(n.item)}");
    expect(topo).toContain('contenteditable={naming === n.item.id ? "plaintext-only" : "false"}');
  });
  test("Enter keeps it, Esc goes back, and it's never left empty (v0.9 E290)", () => {
    const keys = topo.slice(topo.indexOf("function nameKeys"), topo.indexOf("}", topo.indexOf('e.key === "Escape"')));
    expect(keys).toContain('if (e.key === "Enter") {');
    expect(keys).toContain("endNaming(true);");
    expect(keys).toContain("endNaming(false);");
    expect(topo).toContain('if (!v) return void editor.flash("Network equipment needs a description: Network names it by it");');
  });
  test("editable, it looks it at rest: a faint dashed line under it (v0.9 E596)", () => {
    expect(topo).toMatch(/\.nm \{[^}]*text-decoration-style: dashed;[^}]*text-decoration-color: var\(--text-3\);/);
  });
  test("its kind by its icon at its left, a generic one each (R45); chosen as it's added", () => {
    expect(topo).toContain('<span class="kindico" title="{equipmentLabel(n.item.equipment!)}: its kind, chosen as it\'s added"');
    expect(topo).toContain("<Icon name={equipmentIcon(n.item.equipment)} size={16} />");
  });
  test("its device under its name: its own kind's devices and *None*, given at once, its interfaces with it (v0.9 E669)", () => {
    expect(topo).toContain('{deviceName(n.item) ?? "No device yet"}</button>');
    expect(topo).toContain("eqDevices.filter((d) => d.id === n.item.device || deviceFits(d, n.item.equipment))");
    expect(topo).toContain('onclick={() => setDevice(n.item.id, "")}>None</button>');
    const set = topo.slice(topo.indexOf("function setDevice("), topo.indexOf("/** Its right-click"));
    expect(set).toContain("setDevices(p, [`plant:${id}`], deviceId || null);");
    expect(set).toContain("const said = settlePorts(p, id, true);");
  });
  test("its ✕: off its network where it's on one in Design only; deleted where it's on no sheet and in no panel", () => {
    expect(topo).toContain("{#if n.item.network && !wiredNow.has(n.item.id)}");
    expect(topo).toContain('aria-label="Take it off its network" onclick={(e) => (e.stopPropagation(), editor.apply((p) => takeOff(p, n.item.id)))}>✕</button>');
    expect(topo).toContain('<button class="cardx" title="Delete {boxName(n.item)}: it\'s on no sheet and in no panel" aria-label="Delete it"');
  });
  test("a right-click offers Rename, Take it off, and Delete where it's on the network side alone", () => {
    expect(topo).toContain("oncontextmenu={(e) => equipMenu(e, n.item)}");
    const menu = topo.slice(topo.indexOf("function equipMenu"), topo.indexOf("const ctrlTag"));
    expect(menu).toContain('{ label: "Rename", run: () => void startNaming(it) },');
    expect(menu).toContain("label: `Take it off ${on.name}`");
    expect(menu).toContain('...(onlyOnCanvas(editor.project, it.id) ? [{ label: "Delete", sep: true,');
    expect(topo).toContain("{#if ctx}<ContextMenu at={ctx.at} items={ctx.items} onclose={() => (ctx = null)} />{/if}");
  });
  test("its interfaces a button on its card with their count (v0.9 E653)", () => {
    expect(topo).toContain('<button class="ifs" onclick={(e) => (e.stopPropagation(), oninterfaces?.(n.item.id))} title="Its interfaces, in a window">Interfaces · {portsText(n.item)}</button>');
  });
});

describe("v0.9 E646, taken over by E651: no set-up of its own", () => {
  test("no Kind, Device and Description steps: the card is its set-up, its Properties the rest (v0.9 E652)", () => {
    for (const s of ["eqSteps", "<Steps ", "setUp && eqPick", "Delete equipment"]) expect(view).not.toContain(s);
  });
});
