import { describe, expect, test } from "bun:test";
import { addController, addModule } from "./controllers";
import { goneOn } from "./modules";
import { terminalName } from "./terminals";
import { newProject } from "./model";
import {
  addElement,
  addPage,
  addPlant,
  addSection,
  connect,
  deletePlant,
  linkContact,
  placePlantView,
  setBoundary,
  setPlantViewTerminals,
  updatePlant,
  updateSection,
} from "./ops";
import { checkProject } from "./checks";
import { resolveFields } from "./fields";
import { cableCsvRows, cableSchedule, terminalSchedule, toCsv } from "./schedules";
import { renumber } from "./renumber";
import { elementTexts } from "./tags";
import { localGeometry } from "./symbols";

function fan() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const sf = addPlant(p, "SF-01", "Supply fan 1", ["U", "V", "W", "PE", "1", "2"]);
  return { p, pg, sf };
}

describe("plant", () => {
  test("a view shows every terminal of its plant, with no break line (v0.8.x4 E88: plant is drawn once)", () => {
    const { p, pg, sf } = fan();
    const v = placePlantView(p, pg, sf.id, [40, 90], ["U", "V", "W", "PE"]);
    const g = localGeometry(v, elementTexts(v, p));
    // By their numbers; U, V, W and PE are their ids (v0.7 E4).
    expect(g.terminals.map((t) => terminalName(sf, t.name))).toEqual(sf.terminals.map((t) => terminalName(sf, t)));
    expect(elementTexts(v, p).tag).toBe("SF-01");
    const zigzag = (el: typeof v) => localGeometry(el, "").prims.filter((x) => x.t === "line" && x.pts.length > 4).length;
    expect(zigzag(v)).toBe(0);
  });

  test("renaming the plant renames every view and label field", () => {
    const { p, pg, sf } = fan();
    const v = placePlantView(p, pg, sf.id, [40, 90]);
    const sec = addSection(p, pg, `{plant:${sf.id}.tag} SECTION`, [0, 0, 100, 60]);
    updatePlant(p, sf.id, { tag: "SF-1A" });
    expect(elementTexts(v, p).tag).toBe("SF-1A");
    expect(resolveFields(sec.label, p)).toBe("SF-1A SECTION");
    expect(resolveFields("{plant:SF-1A.description}", p)).toBe("Supply fan 1");
  });

  test("removing a terminal leaves it crossed out with its wires (v0.9 E232); a plant view's terminals can't be hidden (v0.8.x4 E88)", () => {
    const { p, pg, sf } = fan();
    const v = placePlantView(p, pg, sf.id, [40, 90]);
    const x = addElement(p, pg, "terminal", [40, 80]);
    connect(p, pg, [x.id, "2"], [v.id, "U"]);
    expect(() => setPlantViewTerminals(p, pg, v.id, ["V", "W"])).toThrow(/shows every terminal/);
    expect(p.pages[0]!.segments).toHaveLength(1);
    connect(p, pg, [x.id, "2"], [v.id, "V"]);
    updatePlant(p, sf.id, { terminals: ["W", "PE"] });
    expect(p.pages[0]!.segments).toHaveLength(2);
    // Named, the list is numbered afresh (v0.7 E4): U, V, W and PE, 3 to 6, have gone, and the wires on U and V stay on them.
    expect(goneOn(v)).toEqual(["!3", "!4", "!5", "!6"]);
    deletePlant(p, sf.id);
    expect(p.pages[0]!.elements.some((e) => e.symbol === "plant-view")).toBe(false);
  });

  test("plant tags must be unique", () => {
    const { p } = fan();
    expect(() => addPlant(p, "SF-01")).toThrow();
  });
});

describe("panel boundary and checks", () => {
  test("elements below the boundary are external; crossings need a terminal", () => {
    const { p, pg, sf } = fan();
    setBoundary(p, pg, 80);
    const k = addElement(p, pg, "contact", [40, 60]);
    const v = placePlantView(p, pg, sf.id, [40, 95], ["1", "2"]);
    expect(k.zone).toBe("internal");
    expect(v.zone).toBe("external");
    connect(p, pg, [k.id, "14"], [v.id, "1"]);
    const f = checkProject(p);
    expect(f.some((x) => x.level === "error" && x.message.includes("crosses the panel boundary"))).toBe(true);
    // Through a terminal on the boundary is fine.
    const p2 = fan();
    setBoundary(p2.p, p2.pg, 80);
    const k2 = addElement(p2.p, p2.pg, "contact", [40, 60]);
    const x = addElement(p2.p, p2.pg, "terminal", [40, 80]);
    const v2 = placePlantView(p2.p, p2.pg, p2.sf.id, [40, 95], ["1", "2"]);
    connect(p2.p, p2.pg, [k2.id, "14"], [x.id, "1"]);
    connect(p2.p, p2.pg, [x.id, "2"], [v2.id, "1"]);
    expect(checkProject(p2.p).some((x) => x.message.includes("crosses"))).toBe(false);
  });

  test("a module's terminals not shown, or shown twice, are flagged; plant's can't be (v0.8.x4 E88)", () => {
    const { p, pg, sf } = fan();
    placePlantView(p, pg, sf.id, [40, 95]);
    expect(checkProject(p).some((f) => f.message.startsWith("Plant SF-01"))).toBe(false);
    const m = addModule(p, addController(p, "C").id, { type: "di", channels: 4, pattern: { ids: "DI", group: "DI#" } });
    const pg2 = addPage(p, "Controls").id;
    placePlantView(p, pg2, m.id, [20, 20], ["1", "2"]);
    const b = placePlantView(p, pg2, m.id, [80, 20], ["3"]);
    // Shown on both (pasted in): Check still has it.
    b.params.show = "1,3";
    const msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((x) => /^Module A\S*: terminal 4 not shown on any sheet$/.test(x))).toBe(true);
    expect(msgs.some((x) => x.includes("terminal 1 is shown on more than one sheet"))).toBe(true);
  });

  test("coils without contacts, loose contacts and duplicate tags are flagged", () => {
    const { p, pg } = fan();
    const k = addElement(p, pg, "coil", [20, 20], { tag: "K1" });
    const c = addElement(p, pg, "contact", [40, 20]);
    addElement(p, pg, "lamp", [60, 20], { tag: "K1" });
    let msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((m) => m.includes("coil K1 has no contacts"))).toBe(true);
    expect(msgs.some((m) => m.includes("isn't driven by a coil"))).toBe(true);
    expect(msgs.some((m) => m.startsWith("Tag K1 is used 2 times"))).toBe(true);
    linkContact(p, c.id, k.id);
    msgs = checkProject(p).map((f) => f.message);
    expect(msgs.some((m) => m.includes("has no contacts"))).toBe(false);
  });
});

describe("sections and schedules", () => {
  test("sections stay on the page and keep a minimum size", () => {
    const { p, pg } = fan();
    const s = addSection(p, pg, "MAIN", [140, 80, 30, 30]);
    expect(s.rect).toEqual([120, 60, 30, 30]);
    updateSection(p, pg, s.id, { rect: [10, 10, 1, 1] });
    expect(s.rect).toEqual([10, 10, 4, 4]);
  });

  test("terminal and cable schedules", () => {
    const { p, pg, sf } = fan();
    setBoundary(p, pg, 80);
    const k = addElement(p, pg, "contact", [40, 60]);
    const x = addElement(p, pg, "terminal", [40, 80]);
    const v = placePlantView(p, pg, sf.id, [40, 95], ["1", "2"]);
    connect(p, pg, [k.id, "14"], [x.id, "1"]);
    connect(p, pg, [x.id, "2"], [v.id, "1"]);
    renumber(p);
    const t = terminalSchedule(p);
    // Laid on no rail: no block or connection yet (v0.9 E411).
    expect(t).toEqual([{ strip: "X1", terminal: "1-21", block: "", connection: "", where: "1-21", wire: "1-21", internal: "R1-21:14", external: "SF-01:1" }]);
    const c = cableSchedule(p);
    // One cable, its core landing on the terminal (v0.6 E43); on no supply, extra-low.
    expect(c).toEqual([{ plant: "SF-01", description: "Supply fan 1", cable: "Extra-low voltage", assumed: true, cores: [{ core: "1", plantTerminal: "1", panelEnd: "X1:1-21", wire: "1-21", size: "" }] }]);
    expect(toCsv(cableCsvRows(c), [["plant", "Plant"], ["wire", "Wire"]])).toBe("Plant,Wire\nSF-01,1-21\n");
  });
});
