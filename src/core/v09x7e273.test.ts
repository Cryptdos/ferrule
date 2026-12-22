/** v0.9.x7 PR 7: a terminal's colour, from its device (E273). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack, stripBuildRows } from "./buildpack";
import { TERMINAL_COLOURS, parseProjectDevices, terminalColour, terminalColourName } from "./devices";
import { itemStrip, panelPlates } from "./ga";
import { CONDUCTOR_CSS, LAYOUT_COLOURS, TERMINAL_CSS } from "./models3d";
import { newProject } from "./model";
import { addProjectDevice, updateProjectDevice } from "./ops";
import { panel3d } from "./panel3d";
import type { Solid } from "./solids";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const { project: ks } = buildKs01(null);

describe("v0.9 E273: a terminal's colour, from its device", () => {
  test("its device sets it from its own list, beige to start and a fuse terminal black; an earth's green and yellow, with none to set", () => {
    expect(TERMINAL_COLOURS.map((c) => c.label)).toEqual(["Beige", "Light grey", "Grey", "Blue", "Brown", "Black", "Yellow", "Orange", "Red", "White", "Green"]);
    const [t, e, b] = parseProjectDevices([
      { id: "t", name: "T", kind: "terminal", w: 5, h: 60, d: 40, colour: "Bu" },
      { id: "e", name: "E", kind: "earthTerminal", w: 5, h: 60, d: 40, colour: "Bu" },
      { id: "b", name: "B", kind: "pushbutton", w: 22, h: 22, d: 40, colour: "Be" },
    ]);
    expect(t!.colour).toBe("Bu");
    // None to set on an earth, and a terminal's colours aren't a button's.
    expect(e!.colour).toBeUndefined();
    expect(b!.colour).toBeUndefined();
    expect(terminalColour(undefined, "terminal")).toBe("Be");
    expect(terminalColour(undefined, "fuseTerminal")).toBe("Bk");
    expect(terminalColour({ colour: "Rd" }, "fuseTerminal")).toBe("Rd");
    expect(terminalColour({ colour: "Bu" }, "earthTerminal")).toBe("GnYe");
    expect(terminalColourName("GnYe")).toBe("Green and yellow");
    // Beige as its mock-up has it, more a mocha than a grey.
    expect(TERMINAL_CSS.Be).toBe("#d3c7ad");
    // Set in Properties: black kept on a feed-through, its start not kept; a fuse terminal's black its start; an earth's none.
    const p = newProject("t");
    const feed = addProjectDevice(p, { name: "F", maker: "", part: "", kind: "terminal", w: 5, h: 60, d: 40 });
    updateProjectDevice(p, feed.id, { colour: "Bk" });
    expect(feed.colour).toBe("Bk");
    updateProjectDevice(p, feed.id, { colour: "Be" });
    expect(feed.colour).toBeUndefined();
    const fuse = addProjectDevice(p, { name: "U", maker: "", part: "", kind: "fuseTerminal", w: 5, h: 60, d: 40 });
    updateProjectDevice(p, fuse.id, { colour: "Bk" });
    expect(fuse.colour).toBeUndefined();
    updateProjectDevice(p, fuse.id, { colour: "Rd" });
    expect(fuse.colour).toBe("Rd");
    const pe = addProjectDevice(p, { name: "E", maker: "", part: "", kind: "earthTerminal", w: 5, h: 60, d: 40 });
    updateProjectDevice(p, pe.id, { colour: "Bu" });
    expect(pe.colour).toBeUndefined();
  });
  test("in 3D: KS-01's X5 grey and blue by its devices, its earths green; X0's beige with none, its fuse terminal black", () => {
    const m = panel3d(ks)!;
    const colours = (strip: string) => {
      const it = panelPlates(ks).flatMap((pg) => pg.gaItems ?? []).find((i) => itemStrip(ks, i) === strip)!;
      return new Set(flat(m.blocks.find((b) => b.id === it.id)!.model!).flatMap((s) => (s.t === "prism" ? [s.c] : [])));
    };
    const x5 = colours("X5");
    expect([TERMINAL_CSS.Gy, TERMINAL_CSS.Bu, "#4f9a3c"].every((c) => x5.has(c!))).toBe(true);
    expect(x5.has(TERMINAL_CSS.Be!)).toBe(false);
    const x0 = colours("X0");
    expect([TERMINAL_CSS.Be, TERMINAL_CSS.Bk, "#4f9a3c"].every((c) => x0.has(c!))).toBe(true);
  });
  test("on a layout: each terminal filled in its colour, its numbers inked to read on it; a distribution block in what it carries", () => {
    const ga = src("../web/components/GaLayer.svelte");
    expect(ga).toContain("LAYOUT_COLOURS.terminal(terminalColour(q.device, terminalSuits(q.terminals[0])))");
    expect(ga).toContain("style:fill={tc ? inkFor(tc) : undefined} style:stroke={tc}");
    expect(ga).toContain('one?.symbol === "busbar" ? LAYOUT_COLOURS.conductor(barColour(project, one))');
    expect(LAYOUT_COLOURS.terminal("Bu")).toBe(TERMINAL_CSS.Bu!);
    expect(LAYOUT_COLOURS.conductor("Bn")).toBe(CONDUCTOR_CSS.Bn!);
    // Orange as a wire's code is written (Og), so a block on an orange conductor is orange in 3D too.
    expect(CONDUCTOR_CSS.Og).toBeTruthy();
  });
  test("in the build pack: a colour column on the pick list, and the colour on each terminal's line and in the strip's build-out", () => {
    const x5 = buildPack(ks).find((pg) => pg.strip?.name === "X5")!.strip!;
    // Its neutral feed-throughs blue too since v0.9 E344.
    expect(x5.pick!.filter((r) => r.colour).map((r) => r.colour)).toEqual(["Grey", "Blue", "Blue", "Green and yellow"]);
    expect(x5.lines.filter((l) => / grey: | blue: | green and yellow: /.test(l.what)).length).toBe(9);
    const x0 = buildPack(ks).find((pg) => pg.strip?.name === "X0")!.strip!;
    expect(x0.pick!.map((r) => r.colour).filter(Boolean)).toEqual(expect.arrayContaining(["Beige", "Black", "Green and yellow"]));
    const it = panelPlates(ks).flatMap((pg) => pg.gaItems ?? []).find((i) => itemStrip(ks, i) === "X5")!;
    expect(stripBuildRows(ks, it).map((r) => r.what)).toEqual(expect.arrayContaining(["3 × Feed-through 2.5 mm², grey", "2 × Feed-through 2.5 mm², neutral, blue", "Double-level 2.5 mm², 2 levels, blue", "2 × Earth 2.5 mm², green and yellow"]));
    const pp = src("../web/components/PackPrint.svelte");
    expect(pp).toContain('{#if cc}<text class="b cell" x={STRIP_L.x + STRIP_L.w - cc} y={PLATES_TOP}>Colour</text>{/if}');
  });
  test("set in a terminal device's Properties, but an earth's", () => {
    const dp = src("../web/components/DeviceProps.svelte");
    expect(dp).toContain('{#if TERMINAL_KINDS.includes(dev.kind) && dev.kind !== "earthTerminal"}');
    expect(dp).toContain("value={dev.colour ?? terminalColourStart(dev.kind)}");
  });
});
