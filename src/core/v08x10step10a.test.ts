/** v0.8.x10 step 10a: Design's Equipment, plant and parts in one view (E265); views as tabs (E263); the Devices window
 *  opens alone (E246). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { deviceRows, rowPlaced, rowTarget } from "./devicerows";

const web = (p: string) => readFileSync(new URL(`../web/${p}`, import.meta.url), "utf8");
const view = web("components/DesignView.svelte");
const bar = web("components/EditorView.svelte");
const editor = web("editor.svelte.ts");

describe("E265: Equipment, three columns", () => {
  test("Design's views are Equipment, Parts (a view of its own since v0.8 E348), Controller and Network; Plant and Devices views are gone", () => {
    expect(editor).toContain('designView: "equipment" | "parts" | "controller" | "network" = $state("equipment");');
    expect(bar).toContain(">Equipment</button>");
    expect(bar).not.toContain('onclick={() => (editor.designView = "plant")}');
    expect(bar).not.toContain('onclick={() => (editor.designView = "devices")}');
  });
  test("the list (Plant, or Parts as a view of its own since v0.8 E348), the page (its Properties column gone since v0.8 E292)", () => {
    // Dragged since v0.9 E318.
    expect(view).toContain("grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);");
    expect(view).toContain('<div class="panel list"><DevicesView {editor} actions={partsActions} /></div>');
    expect(view).toContain('<div class="panel list"><PlantList {editor} actions={plantActions} /></div>');
  });
  test("Plant: New system and New plant head the list; a system's menu; filters No device and Not drawn (chips since v0.8 E348)", () => {
    const list = web("components/PlantList.svelte");
    // Its Move up and Move down went with v0.9 E315: a system's header is dragged.
    for (const t of [">New system</button>", ">New plant</button>", '>Rename</button>', ">New plant in it</button>", ">Delete system</button>", "`No device ${counts.nodevice}`", "`To draw ${counts.notdrawn}`"]) expect(list).toContain(t);
  });
  test("a plant's page: Duplicate and Delete, its device, its terminals, New point and its Points table", () => {
    const page = web("components/PlantPage.svelte");
    // Its device in its block, and its terminals in their table on the page, since v0.8 E292 and E277.
    for (const t of [">Duplicate ×n…</button>", ">Delete</button>", '<PlantSetUp {editor} plant={fly} />', "<TermFoot ", ">+ New point</button>", "<DesignTable {editor} only={[plant.id]} bare />"]) expect(page).toContain(t);
  });
  test("Parts: plant out, filters No device and Not placed; a part's page says what its device says", () => {
    const parts = web("components/DevicesView.svelte");
    expect(parts).toContain('deviceRows(editor.project).filter((r) => r.group !== "plant")');
    expect(parts).toContain("`Not placed ${counts.notplaced}`");
    // At Parts' right since v0.9 E473.
    expect(web("components/PartDevice.svelte")).toContain("kindColumns(current.kind, [current])");
  });
  test("rowTarget and rowPlaced on KS-01", () => {
    const { project } = buildKs01(null);
    const rows = deviceRows(project);
    // A strip has no row since v0.9 E397; a part's row goes to the part.
    expect(rows.some((r) => r.key.startsWith("strip:"))).toBe(false);
    expect(rowTarget(project, rows.find((r) => r.key.startsWith("el:"))!.key)).toBeTruthy();
    const ebar = rows.find((r) => r.key.startsWith("ebar:"))!;
    expect(rowPlaced(project, ebar.key)).toBe(true);
    expect(rows.some((r) => r.key.startsWith("el:") && rowPlaced(project, r.key))).toBe(true);
    expect(rows.some((r) => r.key.startsWith("el:") && !rowPlaced(project, r.key))).toBe(true);
  });
});

describe("E263: the views drawn as tabs", () => {
  test("a tablist, the picked one open into the view", () => {
    expect(bar).toContain('<div class="viewtabs" role="tablist" aria-label="Design view">');
    expect(bar).toContain(".viewtabs :global(button.on) {");
  });
});

describe("E246: Go to device opens the window alone", () => {
  test("its own pick; Design isn't moved", () => {
    const go = editor.slice(editor.indexOf("  goToDevice(id: string): void {"), editor.indexOf("  openDevices("));
    expect(go).toContain("this.devicePick = { device: id };");
    expect(go).not.toContain("designView");
    expect(go).not.toContain("designPick");
    expect(web("components/DevicesWindow.svelte")).toContain("pick={editor.devicePick}");
  });
});
