import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E436 (ruled 16:52, on mock-up 03): the supply picker looks like the grid's drop-downs, its swatch kept, and its
// list opens within the window, moved left or up to fit, scrolling where it's long.
const web = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const props = web("components/Props.svelte");

describe("v0.9 E436: the supply picker as the grid's drop-downs, its list kept on the screen", () => {
  test("a rail's or block's supply and a lamp's test feed are the grid's colour list, each conductor with its swatch under its supply", () => {
    expect(props).toContain('editor: { kind: "colour", options: supplyChoices([{ value: "", label: "None (local: joins nothing, gives no number)" }, { value: EARTH_DIST, label: "Earth (E)", swatch: swatchCss("GnYe") }]) },');
    expect(props).toContain('editor: { kind: "colour", options: supplyChoices([{ value: "", label: "Wired" }], "From a rail: ") }');
    expect(props).toContain("group: `${prefix}${s.name}`");
    expect(props).not.toContain("<ConductorSelect");
    expect(props).toContain('case "barSupply":\n        return setParam("dist", value);');
    expect(props).toContain('if (id === "testFeed") return editor.apply((p) => setLampTestFeed(p, pageId, ids, value || null));');
  });
  test("a list Ferrule draws is moved left to stay in the window, never past its left; up or down and scrolling by popAt", () => {
    const pop = web("popat.ts");
    expect(pop).toContain("export function keepIn(node: HTMLElement)");
    expect(pop).toContain("if (over > 0) node.style.left = `${Math.max(8, Math.round(r.left - over))}px`;");
    expect(web("components/PropGrid.svelte").match(/use:keepIn/g)?.length).toBe(2);
    expect(web("components/SwatchPick.svelte")).toContain("use:portal use:keepIn");
  });
});
