/** v0.8.x11 step 7a: Equipment edited in place; a plant's terminals on its page; its heading's three buttons (E292, E277, E278, E279). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const view = web("components/DesignView.svelte");
const page = web("components/PlantPage.svelte");
const props = web("components/DesignProps.svelte");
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
  test("a plant's settings are its Set up fly-out (v0.8 E348); a point's the fly-out too (E321's panel); a system's on its page", () => {
    const m = markup(page);
    // Titled by its kind and its name since v0.9 E328.
    // For the plant it was opened on since v0.9 E385, over the Picked page too.
    const fly = m.indexOf('<Flyout title="Plant: {plantLabel(fly)}"');
    expect(fly).toBeGreaterThan(0);
    expect(m.indexOf("<PlantSetUp {editor} plant={fly} />")).toBeGreaterThan(fly);
    expect(m).toContain("<PointFly {editor} {plant} {point} onclose={closePoint} />");
    expect(m).toContain('<div class="block"><DesignProps {editor} part="system" /></div>');
    // The fly-out after the page's own column, in its row.
    expect(m.indexOf("<Flyout")).toBeGreaterThan(m.indexOf('<div class="scroll">'));
    expect(m).toContain("onclose={closePoint}");
  });
  test("Esc closes the strip first, its plant still picked", () => {
    const ev = web("components/EditorView.svelte");
    expect(ev).toContain("if (editor.designPick.point && editor.designPick.plant.length) editor.designPick = { plant: editor.designPick.plant };");
  });
  test("the plant block starts with its device, and has no Properties chrome or buttons of its own", () => {
    const m = markup(setup);
    expect(setup.indexOf('key: "device", label: "Device"')).toBeLessThan(setup.indexOf('key: "tag",'));
    expect(m).not.toContain('<span class="title">Properties</span>');
    for (const t of ["Delete plant</button>", ">Duplicate ×n…</button>", ">Save as template…</button>", "editor.openTerminals(plant.id)"]) expect(m).not.toContain(t);
  });
});

describe("E278: Duplicate, Save as template and Delete, once, on the heading", () => {
  test("in that order, for one plant and for several", () => {
    const m = markup(page);
    // One plant's head, and several's: the one Picked page's head since v0.9 E383.
    // A plant's head is the page's second since v0.9 E676: network equipment's page comes first, set up in Network.
    const heads = [m.slice(m.indexOf("{:else if plant}")).split(/<div class="phead"[^>]*>/)[1]!, m.slice(m.indexOf("<PickedHead"), m.indexOf("</PickedHead>"))];
    for (const h of heads) {
      const a = h.indexOf(">Duplicate ×n…</button>");
      const b = h.indexOf(">Save as template…</button>");
      const c = h.indexOf(">Delete</button>");
      expect(a).toBeGreaterThan(0);
      expect(b).toBeGreaterThan(a);
      expect(c).toBeGreaterThan(b);
    }
    expect(m.split(">Duplicate ×n…</button>").length - 1).toBe(2);
  });
});

describe("E277: a plant's terminals on its page, under its points", () => {
  test("its table, the Terminals window's own, under Points; *Terminals…* gone for a plant", () => {
    const m = markup(page);
    expect(m.indexOf("<TermFoot ")).toBeGreaterThan(m.indexOf("<DesignTable {editor} only={[plant.id]} />"));
    expect(m).not.toContain("Terminals…");
    const pt = web("components/PointTerminals.svelte");
    expect(pt).toContain("{#if item.module}");
    // Its window is gone for a module too (v0.9 E136): the foot is one piece of code with a plant's (R8).
    expect(web("components/TermFoot.svelte")).toContain("<TerminalsBody {editor} id={item.id} />");
    expect(web("components/ControllerView.svelte")).toContain("<TermFoot ");
  });
  test("not with several picked or a system", () => {
    const m = markup(page);
    const several = m.slice(m.indexOf("{:else if many.length > 1}"), m.indexOf("{:else if pick.system}"));
    expect(several).not.toContain("TerminalsBody");
  });
});

describe("E279: with no device, the Devices window; no *Set on its device*", () => {
  test("the block's quiet line and a supply point's note", () => {
    // A plant's device on its page's Device card since v0.9 E531: with none, its Devices →; with one, Edit in Devices →.
    const card = web("components/PartDevice.svelte");
    expect(card).toContain('onclick={() => editor.openDevices([])} title="The Devices window: make a device there, then pick it here">Devices →</button>');
    expect(card).toContain('onclick={() => editor.goToDevice(current.id)} title="The Devices window with this device picked, to edit it">Edit in Devices →</button>');
    expect(markup(setup)).not.toContain("editor.showDevice(");
    // A supply point's note, in its set-up since v0.8 E346.
    // Its space kept (v0.9 E58): Svelte dropped the one first inside {#if}.
    expect(markup(web("components/PointSetUp.svelte"))).toContain('{#if pdev}{" "}Set on its device.');
  });
  test("a part's page with no device (its device's card at Parts' right since v0.9 E473)", () => {
    expect(web("components/PartDevice.svelte")).toContain("onclick={() => editor.openDevices([])}");
  });
});
