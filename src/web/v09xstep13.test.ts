import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const src = (f: string) => readFileSync(join(import.meta.dir, "components", f), "utf8");
const view = src("ControllerView.svelte");

describe("v0.9 E47: the controller's overview of every module's channels comes back", () => {
  test("with the controller picked or no module, every module side by side in rail order with its channels and points", () => {
    expect(view).toContain('<div class="overview" role="list">');
    expect(view).toContain("{#each c.slots as sl, i (sl.module ?? `spare-${i}`)}\n                    {@const om = mods.find((x) => x.id === sl.module)}");
    expect(view).toContain('<button class="ohead {ioKind(om)}" onclick={() => (editor.designPick = { plant: [om.id] })}');
    expect(view).not.toContain("Pick a module in the list or on the rail to see its channels.");
  });
});

describe("v0.9 E48: a module's actions in sight, above its channels", () => {
  test("its head has ← Move, Move →, Terminals and Set up; Delete (and Save as device) in its ···", () => {
    const head = view.slice(view.indexOf("<!-- Its actions in sight, above its channels (v0.9 E48"), view.indexOf("{#if chans.length}"));
    // Its moves as two arrow icons since v0.9 E323.
    for (const s of ['<Icon name="left" /></button>', '<Icon name="right" /></button>', "foot?.toggle()", 'class:active={setUp}', '<div class="modmenu" role="menu">', ">Delete</button>"]) expect(head).toContain(s);
  });
  test("the fly-out no longer repeats them (one way to do a thing)", () => {
    const props = src("ControllerProps.svelte");
    expect(props).not.toContain("<button onclick={() => editor.openTerminals(module.id)}>Terminals…</button>");
    expect(props).not.toContain('<button class="danger" onclick={removeModule}>Delete</button>');
  });
});
