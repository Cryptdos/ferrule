/** v0.9 E687 (ruled 30 Dec 2026, 07:37 to 07:41): the cable schedule follows the marks, and a mark is offered. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { markOffers } from "./cables";
import { newProject } from "./model";
import { addElement, addPlant, connect, deleteElements, placePlantView, setBoundary } from "./ops";
import { renumber } from "./renumber";
import { cableCsvRows, cableSchedule, namedCables, wireMarkers } from "./schedules";
import { terminalPoint, viewTerminalKey } from "./symbols";
import { conductor } from "./testing";
import { cableCoresOf } from "./wires";

/** A heater on the mains with its earth and a volt-free trip at 24 V, each core down from a terminal on the boundary. */
function heater() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  setBoundary(p, pg, 50);
  const it = addPlant(p, "HTR-01", "Heater", ["L", "N", "E", "C", "NC"], {
    points: [
      { name: "Power", form: "supply-in", pins: ["L", "N", "E"], roles: { L: "line", N: "neutral", E: "earth" } },
      { name: "Trip", form: "contact", pins: ["C", "NC"], roles: { C: "common", NC: "nc" } },
    ],
  });
  const v = placePlantView(p, pg, it.id, [20, 66]);
  const feeds = { L: conductor(p, "L", "line", { voltage: 230 }).id, N: conductor(p, "N", "neutral", { voltage: 230 }).id, C: conductor(p, "24V", "dc+", { voltage: 24 }).id } as Record<string, string>;
  for (const t of ["L", "N", "E", "C", "NC"]) {
    const x = terminalPoint(v, viewTerminalKey(v, t))![0];
    const term = addElement(p, pg, "terminal", [x, 50], { params: t === "E" ? { function: "earth" } : {} });
    connect(p, pg, [term.id, "2"], [v.id, t]);
    if (feeds[t]) connect(p, pg, [addElement(p, pg, "rail", [x, 10 + 3 * Object.keys(feeds).indexOf(t)], { params: { dist: feeds[t]!, length: 2 } }).id, "0"], [term.id, "1"]);
  }
  renumber(p);
  return { p, pg, page: p.pages[0]!, it, v };
}

describe("v0.9 E687: the cable schedule follows the marks", () => {
  test("a mark's cores are one cable, by its words, whichever plant they're of; the rest assumed, with no size", () => {
    const { p } = { p: buildKs01(null).project };
    const all = cableSchedule(p);
    const by = (t: string) => all.filter((c) => c.description.includes(t));
    expect(by("Fire damper").map((c) => [c.plant, c.cable, c.assumed, c.cores.map((k) => `${k.core} ${k.plantTerminal} ${k.size}`)])).toEqual([
      ["B46-23, B46-30", "LSZH 4C 0.75mm²", undefined, ["1 B46-23:1 0.75", "2 B46-23:2 0.75", "3 B46-30:1 0.75", "4 B46-30:2 0.75"]],
    ]);
    // Its earth a size of its own, the others the mark's; a core's marker its terminal's number (v0.9 E804), an earth's none.
    const [heater] = by("Frost heater");
    expect([heater!.cable, heater!.where, heater!.cores.map((k) => [k.core, k.panelEnd, k.wire, k.size].join(" "))]).toEqual(["SWA 3C 4mm²", "46-7", ["1 X35:46-7 46-7 4", "2 X35:46-8 46-8 4", "E X35:46-10  2.5"]]);
    expect(by("Proximity sensor 1").map((c) => [c.cable, c.assumed, c.cores.map((k) => k.size).join("")])).toEqual([["Extra-low voltage", true, ""]]);
    // Listed once: a mark that's a field cable isn't a named one too. One across no plant's core is.
    const named = namedCables(p).map((c) => c.cable);
    expect(named.some((c) => /SWA|LSZH/.test(c))).toBe(false);
    expect(named).toContain("2C 0.75 mm² SCREENED");
    expect(cableCsvRows(all).filter((r) => /Frost heater|sensor 1/.test(r.description)).map((r) => r.taken)).toEqual(["assumed", "assumed", "assumed", "as marked", "as marked", "as marked"]);
  });
  test("one plant with two cables marked as they're offered; one deleted, its cores are assumed again", () => {
    const { p, pg, page, it } = heater();
    expect(cableSchedule(p).map((c) => [c.cable, !!c.assumed, c.cores.map((k) => k.core).join(" ")])).toEqual([["Low voltage", true, "1 2 E"], ["Extra-low voltage", true, "1 2"]]);
    const offers = markOffers(p, page, it);
    expect(offers.map((o) => [o.key, o.what, o.cores, !!o.at])).toEqual([["lv", "low-voltage cores", 3, true], ["elv", "extra-low-voltage cores", 2, true]]);
    const marks = offers.map((o, i) => addElement(p, pg, "screen", o.at!.pos, { rot: o.at!.rot, params: { span: o.at!.span, cable: i ? "" : "SWA", size: i ? "0.75" : "4" } }));
    expect(marks.map((m) => cableCoresOf(p, page, m).length)).toEqual([3, 2]);
    expect(cableSchedule(p).map((c) => [c.plant, c.cable, !!c.assumed, c.cores.map((k) => `${k.core}=${k.size}`).join(" ")])).toEqual([["HTR-01", "SWA 3C 4mm²", false, "1=4 2=4 E=4"], ["HTR-01", "2C 0.75mm²", false, "1=0.75 2=0.75"]]);
    expect(markOffers(p, page, it)).toEqual([]);
    deleteElements(p, pg, [marks[0]!.id]);
    expect(cableSchedule(p).map((c) => [c.cable, !!c.assumed])).toEqual([["2C 0.75mm²", false], ["Low voltage", true]]);
    expect(markOffers(p, page, it).map((o) => [o.what, o.cores])).toEqual([["low-voltage cores", 3]]);
    // Its two low-voltage cores marked without it, the earth's a cable of its own: never put with the extra-low ones.
    deleteElements(p, pg, [marks[1]!.id]);
    const [lv] = markOffers(p, page, it);
    addElement(p, pg, "screen", lv!.at!.pos, { params: { span: lv!.at!.span - 2, cable: "SWA", size: "4" } });
    expect(cableSchedule(p).map((c) => [c.cable, !!c.assumed, c.cores.map((k) => k.core).join(" ")])).toEqual([["SWA 2C 4mm²", false, "1 2"], ["Low voltage", true, "E"], ["Extra-low voltage", true, "1 2"]]);
    expect(markOffers(p, page, it).map((o) => [o.key, o.what, o.cores])).toEqual([["lv", "earth", 1], ["elv", "extra-low-voltage cores", 2]]);
  });
  test("a field core's size is its own or its mark's, on its markers too, never its supply's", () => {
    const { project: p } = buildKs01(null);
    const rows = wireMarkers(p).filter((m) => /^X35:46-7$/.test(m.end));
    expect(rows.map((m) => [m.what, m.text, m.size])).toEqual([["wire", "1", "2.5"], ["core, panel end", "46-7", "4"]]);
  });
  test("a wire of its own with a cable of its own is a named cable, its ends its own", () => {
    const { project: p } = buildKs01(null);
    expect(namedCables(p).find((c) => c.cable === "Tri-rated")!.cores).toEqual([{ core: "1", from: "Earth", to: "wire 45-17", wire: "", size: "2.5" }]);
  });
});

describe("v0.9 E687: a mark offered", () => {
  test("for each group of a plant's cores with no mark, across them all and nothing else; none once it's marked", () => {
    const { project: p, sheets } = buildKs01(null);
    const sensors = p.plant.filter((x) => /^Proximity sensor/.test(x.description));
    for (const it of sensors) {
      const [o, ...rest] = markOffers(p, sheets.sensors, it);
      expect(rest).toEqual([]);
      expect([o!.what, o!.cores, !!o!.at]).toEqual(["cores", 3, true]);
      const m = addElement(p, sheets.sensors.id, "screen", o!.at!.pos, { rot: o!.at!.rot, params: { span: o!.at!.span } });
      expect(cableCoresOf(p, sheets.sensors, m)).toHaveLength(3);
      expect(markOffers(p, sheets.sensors, it)).toEqual([]);
    }
    expect(cableSchedule(p).filter((c) => /^Proximity/.test(c.description)).map((c) => [c.cable, !!c.assumed])).toEqual([["3C", false], ["3C", false], ["3C", false]]);
    // On a plant drawn in pieces, the one its cores are on has it: the fan's Fault, not its Run beside it.
    const fan = p.plant.find((x) => x.description === "Garage extract fan")!;
    const pieces = sheets.cables.elements.filter((e) => e.symbol === "plant-view" && e.params.plant === fan.id);
    expect(pieces).toHaveLength(2);
    expect(markOffers(p, sheets.cables, fan).map((o) => [o.key, o.what, o.cores, o.views, !!o.at])).toEqual([["elv", "cores", 2, [pieces[1]!.id], true]]);
    // Marked already, or no field plant: nothing to offer.
    expect(markOffers(p, sheets.cables, p.plant.find((x) => x.description === "Frost heater")!)).toEqual([]);
  });
  test("in its Properties, a line for each, that puts one there and picks it", () => {
    const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
    expect(props).toContain("for (const o of markOffers(proj, editor.page, item).filter((x) => x.views.includes(el.id))) {");
    expect(props).toContain('editor: o.at ? { kind: "link", to: `mark:${o.key}`, act: true } : { kind: "read" },');
    expect(props).toContain('if (editor.apply((p) => void (id = addElement(p, pageId, "screen", at.pos, { rot: at.rot, params: { span: at.span } }).id))) editor.selection = [id];');
  });
});
