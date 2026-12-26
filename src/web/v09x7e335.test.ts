/** v0.9 E335: every fly-out's Delete at its foot, opposite Done. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");

describe("E335: one foot, Delete left and Done right", () => {
  test("the fly-out draws it: Delete red at the left, Done blue at the right, Done closing as ✕ does", () => {
    const f = src("Flyout.svelte");
    const foot = f.slice(f.indexOf('<div class="ffoot std">'), f.indexOf("</div>", f.indexOf('<div class="ffoot std">')));
    expect(foot.indexOf('<button class="danger"')).toBeLessThan(foot.indexOf('<span class="grow"></span>'));
    // Done closes as ✕ does, the keyboard back where it was since v0.9 E338.
    // Greyed with its reason where it can't be done yet (v0.9 E290, network equipment with no description).
    expect(foot.indexOf('<span class="grow"></span>')).toBeLessThan(foot.indexOf('<button class="done" class:plain={ruleBusy.n > 0} disabled={!!doneOff} onclick={close}'));
    expect(f.includes("background: var(--fill);")).toBe(true);
  });
  test("a point's, a network's and a piece of equipment's Delete at the foot; none left in their bodies", () => {
    expect(src("PointFly.svelte").includes('done remove={{ label: "Delete point", run: remove }}')).toBe(true);
    expect(src("PointFly.svelte").includes('<div class="end">')).toBe(false);
    const n = src("NetworkView.svelte");
    expect(n.includes('remove={{ label: "Delete equipment"')).toBe(true);
    expect(n.includes('remove={{ label: "Delete network"')).toBe(true);
    expect(n.includes(">Delete equipment</button>")).toBe(false);
    expect(n.includes(">Delete network</button>")).toBe(false);
  });
  test("every set-up fly-out has Done", () => {
    // Parts has no fly-out since v0.9 E473.
    for (const f of ["PlantPage.svelte", "ControllerView.svelte"]) expect(src(f)).toMatch(/Esc closes it" icon="(setup|devices)" onclose=\{\(\) => \([^)]*\)\} done>/);
  });
});
