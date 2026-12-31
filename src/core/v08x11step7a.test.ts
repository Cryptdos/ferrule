/** v0.8.x11 step 7a: Equipment edited in place; a plant's terminals on its page; its heading's three buttons (E292, E277, E278, E279). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const view = web("components/DesignView.svelte");

/** A plant's settings, as steps since v0.8 E348. */
const setup = web("components/PlantSetUp.svelte");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));

describe("E292: Equipment has no Properties column", () => {
  test("two columns, the list and the page; nothing at the side", () => {
    // Dragged wider or narrower since v0.9 E318: its width a name set on the views.
    expect(view).toContain("grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);");
    expect(view).not.toContain("<DesignProps");
    expect(view).not.toContain("<DeviceProps");
  });
  test("Esc closes the strip first, its plant still picked", () => {
    const ev = web("components/EditorView.svelte");
    expect(ev).toContain("if (editor.designPick.point && editor.designPick.plant.length) editor.designPick = { plant: editor.designPick.plant };");
  });
});

describe("E279: with no device, the Devices window; no *Set on its device*", () => {
  test("the block's quiet line and a supply point's note", () => {
    // A plant's device on its page's Device card since v0.9 E531: with none, its Devices →; with one, Edit in Devices →.
    const card = web("components/PartDevice.svelte");
    expect(card).toContain('onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>');
    expect(card).toContain('onclick={() => editor.goToDevice(current.id)} title="The Devices window with this device picked, to edit it">Edit in Devices →</button>');
    expect(markup(setup)).not.toContain("editor.showDevice(");
  });
  test("a part's page with no device (its device's card at Parts' right since v0.9 E473)", () => {
    expect(web("components/PartDevice.svelte")).toContain("onclick={() => editor.openDevices([])}");
  });
});
