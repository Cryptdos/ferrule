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
    expect(view).toContain("grid-template-columns: 300px minmax(0, 1fr);");
    expect(markup(view)).not.toContain('<div class="side">');
  });
  test("a picked module, slot or the controller: one strip under the rail", () => {
    const m = markup(view);
    expect(m.indexOf('<div class="mstrip"><ControllerProps {editor} part="strip" /></div>')).toBeGreaterThan(m.indexOf('<div class="rail"'));
    expect(m.indexOf('<div class="mstrip">')).toBeLessThan(m.indexOf('<div class="mods"'));
    const p = markup(props);
    for (const t of ["<label>Type", "<label>Device", ">← Move</button>", ">Move →</button>", ">Terminals…</button>", ">Delete</button>", ">Remove slot</button", ">Delete controller</button"]) expect(p).toContain(t);
  });
  test("a channel or a point: a panel from the right (since v0.8.x13, E321), Equipment's for a field plant's point", () => {
    const m = markup(view);
    expect(m).toContain('{#if plantPointPicked}<DesignProps {editor} part="point" />{:else}<ControllerProps {editor} part="point" />{/if}');
    expect(m.indexOf("<PointPanel")).toBeGreaterThan(m.indexOf('<div class="mscroll">'));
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
