/** v0.8.x11 step 7b: Controller edited in place (E292), and a module with no device (E279). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const view = web("components/ControllerView.svelte");
const props = web("components/ControllerProps.svelte");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));

describe("E292: Controller has no Properties column; its layout stays", () => {
  test("two columns, Unallocated and the controller", () => {
    // Equipment's list width since v0.9 E57.
    // Dragged since v0.9 E318.
    expect(view).toContain("grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);");
    expect(markup(view)).not.toContain('<div class="side">');
  });
  test("a picked module's settings: its Set up fly-out (v0.8 E348); the controller's or a slot's, a card on the page", () => {
    const m = markup(view);
    expect(m.indexOf('<div class="rail"')).toBeLessThan(m.indexOf('<div class="phead '));
    // Titled by its kind and its name since v0.9 E328.
    expect(m).toContain('<Flyout title="Module: {plantLabel(shown)}"');
    expect(m).toContain('<div class="card"><div class="cbody"><ControllerProps {editor} part="strip" /></div></div>');
    const p = markup(props);
    // Its Type and Device are steps since v0.8 E348 (their labels in its script).
    expect(props).toContain('{ key: "type", label: "Type"');
    expect(props).toContain('{ key: "device", label: "Device"');
    // A module's moves, Terminals and Delete are in its page's head since v0.9 E48; a slot's stay here. The controller's
    // Delete is in its page's ··· since v0.9 E327.
    for (const t of [">← Move</button>", ">Move →</button>", ">Remove slot</button"]) expect(p).toContain(t);
    expect(p).not.toContain(">Delete controller</button");
    // Its moves are two arrow icons since v0.9 E323.
    for (const t of ['<Icon name="left" /></button>', '<Icon name="right" /></button>', "foot?.toggle()", ">Delete</button>"]) expect(m).toContain(t);
  });
  test("a channel or a point: the fly-out (v0.8 E348; E321's panel), Equipment's for a field plant's point", () => {
    const m = markup(view);
    // A field plant's point has its own fly-out since v0.8 E346; a channel the ControllerProps one.
    expect(m).toContain("<PointFly {editor} plant={picked.plant} point={picked.point}");
    expect(m).toContain('<ControllerProps {editor} part="point" />');
    expect(m.indexOf("<Flyout")).toBeGreaterThan(m.indexOf('<div class="cpage">'));
    expect(m).toContain("onclose={");
  });
  test("R49 is written in, under G", () => {
    const i = rules.indexOf("- **R49. Design is edited in place and has no Properties column**");
    expect(i).toBeGreaterThan(rules.indexOf("## G. The interface"));
    expect(i).toBeLessThan(rules.indexOf("## H. Files"));
  });
});

describe("E279: a module with no device", () => {
  test("Devices → opens the Devices window; Go to device with one", () => {
    const p = markup(props);
    expect(p).toContain('{#if device}<button class="link" onclick={() => editor.goToDevice(device.id)}');
    expect(p).toContain('{:else}<button class="link" onclick={() => editor.openDevices([])}');
    expect(props).not.toContain("editor.showDevice(");
  });
});
