/** v0.8.x11 step 7a, as Design is since v0.9.x16: Esc over a point picked, and a device made or edited in the Devices window alone (E279, R48). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");

describe("E292: Esc, with a point picked", () => {
  test("Esc lets the point go first, its plant still picked", () => {
    const ev = web("components/EditorView.svelte");
    expect(ev).toContain("if (editor.designPick.point && editor.designPick.plant.length) editor.designPick = { plant: editor.designPick.plant };");
  });
});

describe("E279: with no device, the Devices window; no *Set on its device*", () => {
  test("a device's card: made or edited in the Devices window, never on the card", () => {
    const card = web("components/PartDevice.svelte");
    expect(card).toContain('onclick={() => editor.openDevices([])}');
    expect(card).toContain('onclick={() => editor.goToDevice(current.id)} title="The Devices window with this device picked, to edit it">Edit in Devices →</button>');
    expect(card).not.toContain("editor.showDevice(");
  });
});
