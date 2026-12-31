import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { addController, addModule } from "./controllers";
import { addSystem, allocate, setPlantDesign, toDraw } from "./design";
import { columnOf } from "./geometry";
import { newProject } from "./model";
import { channelsDrawn, pointsDrawn } from "./modules";
import { addPage, addPlant, placePlantView, setPlantViewShows, setViewChannels, updatePlant } from "./ops";

/** v0.9 E418: *To draw* as a list and a page, as Supplies has them. */
const web = (n: string) => readFileSync(new URL(`../web/components/${n}.svelte`, import.meta.url), "utf8");
const made = () => {
  const p = newProject("E418");
  addPage(p);
  const fan = addPlant(p, "U1-8", "Supply fan", ["L", "N", "PE", "1", "2", "3", "4", "5", "6"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L", "N", "PE"], roles: { L: "line", N: "neutral", PE: "earth" } },
      { name: "Run", form: "dry-in", pins: ["1", "2"] },
      { name: "Fault", form: "contact", pins: ["3", "4"] },
      { name: "Speed", form: "analogue-in", pins: ["5", "6"] },
      { name: "Air flow", form: "analogue-out", pins: [] },
    ],
  });
  updatePlant(p, fan.id, { power: "panel", powerPoints: ["Power"] });
  setPlantDesign(p, fan.id, { system: addSystem(p, "AHU-01") });
  const m = addModule(p, addController(p, "C").id, { type: "uio", channels: 8, pattern: { ids: "IO", group: "IO#", roles: { IO: "input" } } });
  return { p, fan, m, pg: p.pages[0]!.id, pg2: p.pages[1]!.id };
};

describe("v0.9 E418: where each point is drawn", () => {
  test("a point is drawn by the view of its section: Power for the ticked supply's, Controls for the rest", () => {
    const { p, fan, pg, pg2 } = made();
    expect(pointsDrawn(p, fan).map((d) => [d.point.name, d.section, d.at])).toEqual([
      ["Power", "power", undefined],
      ["Run", "controls", undefined],
      ["Fault", "controls", undefined],
      ["Speed", "controls", undefined],
      ["Air flow", "controls", undefined],
    ]);
    const a = placePlantView(p, pg, fan.id, [10, 20]);
    setPlantViewShows(p, pg, a.id, "power");
    const at = { sheet: 1, column: columnOf(10) };
    expect(pointsDrawn(p, fan).map((d) => [d.point.name, d.at])).toEqual([
      ["Power", at],
      ["Run", undefined],
      ["Fault", undefined],
      ["Speed", undefined],
      ["Air flow", undefined],
    ]);
    placePlantView(p, pg2, fan.id, [40, 30]);
    const b = { sheet: 2, column: columnOf(40) };
    // A point with no terminals is drawn by no view, its plant's sections placed or not.
    expect(pointsDrawn(p, fan).map((d) => [d.point.name, d.at])).toEqual([
      ["Power", at],
      ["Run", b],
      ["Fault", b],
      ["Speed", b],
      ["Air flow", undefined],
    ]);
  });

  test("a plant with no Power section is drawn whole, by its one view", () => {
    const p = newProject("t");
    const ef = addPlant(p, "EF-01", "Extract fan", ["1", "2", "3", "4"], {
      points: [
        { name: "Run", form: "dry-in", pins: ["1", "2"] },
        { name: "Fault", form: "contact", pins: ["3", "4"] },
      ],
    });
    expect(pointsDrawn(p, ef).every((d) => !d.section && !d.at)).toBe(true);
    placePlantView(p, p.pages[0]!.id, ef.id, [20, 20]);
    expect(pointsDrawn(p, ef).map((d) => d.at)).toEqual([
      { sheet: 1, column: columnOf(20) },
      { sheet: 1, column: columnOf(20) },
    ]);
  });

  test("a point's channel is drawn where its module's view draws that channel", () => {
    const { p, fan, m, pg, pg2 } = made();
    allocate(p, fan.id, "Fault", { module: m.id, point: "IO7" });
    const fault = () => pointsDrawn(p, fan).find((d) => d.point.name === "Fault")!;
    expect(fault().channel).toMatchObject({ name: "IO7" });
    expect(fault().channel!.module.id).toBe(m.id);
    expect(fault().channel!.at).toBeUndefined();
    const v = placePlantView(p, pg, m.id, [10, 10]);
    setViewChannels(p, pg, v.id, 4);
    expect(channelsDrawn(p, m).map((c) => !!c.at)).toEqual([true, true, true, true, false, false, false, false]);
    expect(fault().channel!.at).toBeUndefined();
    placePlantView(p, pg2, m.id, [10, 10]);
    expect(channelsDrawn(p, m).every((c) => !!c.at)).toBe(true);
    expect(fault().channel!.at).toEqual({ sheet: 2, column: columnOf(10) });
    // The other points are on no channel.
    expect(pointsDrawn(p, fan).filter((d) => d.channel).map((d) => d.point.name)).toEqual(["Fault"]);
  });
});

describe("v0.9 E418: the list and the page", () => {
  const td = web("ToDrawView");
  test("the list by plant, network and equipment, in the ruling's order, found, and by All, Left or Drawn", () => {
    const order = ["Field plant", "Panel plant", "Modules", "Networks", "On the network", "Equipment"].map((n) => td.indexOf(`name: "${n}"`));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(td).toContain('placeholder="Find plant, a network or equipment…"');
    for (const c of ["All {found.length}", "Left {found.filter((r) => r.left).length}", "Drawn {found.filter((r) => !r.left && !r.held).length}"]) expect(td).toContain(c);
    // Each row ● left or ✓ drawn, with what's left and its Place; neither where it waits for something (v0.9 E744); on the grid (E818).
    expect(td).toContain('{#if r?.left}<span class="dot">●</span>{" "}{:else if !r?.held}<span class="tick">✓</span>{" "}{/if}{r?.count}');
    expect(td).toContain('{ text: "Place", title: placeTitle(r) }');
  });
  test("the page: the picked plant's points, their IO badges, channels and ways, what each needs placing and where it's placed", () => {
    // Where it's placed and where its module is, a column each since v0.9 E818.
    const cols = (from: string) => [...td.slice(td.indexOf(from), td.indexOf("]", td.indexOf("label: \"Placed\"", td.indexOf(from)))).matchAll(/label: "([^"]+)"/g)].map((x) => x[1]);
    expect(cols("const POINT_COLS")).toEqual(["Point", "IO type", "Channel", "Terminals", "View", "Placed", "Its module"]);
    expect(td).toContain('...(b ? { badge: b } : {})');
    expect(td).toContain("pointsDrawn(editor.project, page.t.item)");
    // A module's page: its channels, what's on each and where each is drawn.
    expect(cols("const CHANNEL_COLS")).toEqual(["Channel", "IO type", "On it", "Terminals", "Placed"]);
  });
  test("everything it did is kept: placing folds it away, terminals are given first, Show for comms-only plant", () => {
    // A plant's points alone where it's drawn in pieces (v0.9 E743).
    expect(td).toContain("startPlacing(editor, t.item, points)");
    expect(td).toContain("startPlacingSets(editor, r.run.group.id)");
    expect(td).toContain("Give terminals, then place");
    expect(td).toContain('title="Design\'s Network view">Show</button>');
  });
  test("comms-only plant counts as left while it's on no network", () => {
    const { p } = made();
    const gw = addPlant(p, "GW-1", "Gateway", [], { points: [{ name: "Comms", form: "comms", pins: [] }] });
    gw.connects = "comms";
    setPlantDesign(p, gw.id, { system: addSystem(p, "Comms") });
    expect(toDraw(p).network.map((n) => [n.item.id, n.net])).toEqual([[gw.id, undefined]]);
    expect(td).toContain("const netLeft = $derived(lists.network.filter((x) => !x.net));");
  });
});
