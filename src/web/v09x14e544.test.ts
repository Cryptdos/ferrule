/** v0.9.x14 PR 6: the rail first, then its strip, on the window's bar; 3D… on the picture's 3D (v0.9 E544, as drafted). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const head = win.slice(win.indexOf('<header class="head">'), win.indexOf("</header>"));

describe("v0.9 E544: the rail first, then its strip", () => {
  test("the bar reads the rail's select, the strip's select, Jumper, Generate from numbers…, Lay a strip here… and ···", () => {
    // The ··· went with E547 (its one item an action of the strip's settings).
    const order = ['aria-label="The rail"', 'aria-label="The strip edited"', "Jumper <span", "Generate from numbers…", "Lay a strip here…"].map((t) => head.indexOf(t));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(head).not.toContain("Another rail");
  });
  test("the rail's select says where it is and the room on it (ruled with E550), the strip's the strips on that rail", () => {
    expect(win).toContain("long: `${surfaceName(project, pg) || pg.title}, Rail ${railNumber(pg, r)} • ${room} mm free`");
    expect(head).toContain("<option value={r.rail}>{r.long}</option>");
    expect(head).toContain("{#if view.strips.length}");
  });
  test("3D… leaves the bar: the picture's 3D tab gets a ▾ with Open the panel in 3D, framed on this rail as now", () => {
    expect(head).not.toContain("onclick={open3d}");
    expect(win).toContain('<button class="dd3d" aria-haspopup="menu" aria-expanded={menu3d} aria-label="3D: more"');
    expect(win).toContain('<button role="menuitem" onclick={() => ((menu3d = false), open3d())}');
    expect(win).toContain(">Open the panel in 3D</button>");
    expect(win).toContain('editor.view3dFocus = { page: page.id, rail: rail.id, strip, piece: picked[0] ?? "" };');
  });
});
