import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { beside, inLine, Panel, type Net } from "../bench/worked/panel";
import { checkProject, findingKey, type Finding } from "./checks";
import { addController } from "./controllers";
import { addProjectDevice } from "./ops";
import { newProject, type Element, type PinRole, type PlantItem, type PointForm, type Project } from "./model";
import { addElement, addGaItem, addGaPage, addPlant, addSupply, addSwitchedLine, conductorsOf, connect, deleteElements, deleteSegments, layStripHere, linkContact, placePlantView, setPlantViewShows } from "./ops";
import { addSystem } from "./design";
import { withElementIndex } from "./elementindex";
import { deadLines, logicOf } from "./logic";
import { wasOf } from "./logicask";
import { renumber } from "./renumber";
import { topToFoot } from "./testing";
import { showFinding } from "../web/showfinding";
import type { Editor } from "../web/editor.svelte";

/** v0.9 E929, R62: Check's warnings and errors are what's left to define. Its bench is `src/bench/worked/finished.ts`. */
const check = (p: Project): Finding[] => checkProject(p);
/** What it says that has these words, by its level. */
const said = (p: Project, words: RegExp) => check(p).filter((f) => words.test(f.message)).map((f) => `${f.level}: ${f.message}`);
const first = (p: Project) => p.pages[0]!;
const put = (p: Project, symbol: string, pos: [number, number], params: Element["params"] = {}) => addElement(p, first(p).id, symbol, pos, { params });
const plant = (p: Project, tag: string, points: [string, PointForm, Record<string, PinRole>][]): PlantItem => {
  const item = addPlant(p, "", "", [...new Set(points.flatMap(([, , r]) => Object.keys(r)))], { prefix: "", points: points.map(([name, form, roles]) => ({ name, form, pins: Object.keys(roles), roles })) });
  return Object.assign(item, { tag, locked: true });
};

describe("v0.9 E929: what's still open is a warning, in one line that counts it, and it goes once it's put right", () => {
  test("tags and numbers not given yet: parts and wires, a contact by its coil, one line to step through (CK-10)", () => {
    const p = newProject("t");
    const coil = put(p, "coil", [20, 40]);
    const contact = put(p, "contact", [40, 20]);
    linkContact(p, contact.id, coil.id);
    connect(p, first(p).id, [contact.id, topToFoot(contact)[1]], [coil.id, "A1"]);
    const [f, ...more] = check(p).filter((x) => /not numbered/.test(x.message));
    expect(more).toEqual([]);
    expect(f).toMatchObject({ level: "warning", message: "Sheet 1: 2 items not numbered yet: press Renumber", ids: [coil.id, first(p).segments[0]!.id], step: true });
    // The same one as its count changes, so it's no news; one that's all on a sheet is that sheet's.
    expect(f!.pageId).toBe(first(p).id);
    const lamp = put(p, "lamp", [60, 40]);
    const now = check(p).find((x) => /not numbered/.test(x.message))!;
    expect(now.message).toBe("Sheet 1: 3 items not numbered yet: press Renumber");
    expect(findingKey(now)).toBe(findingKey(f!));
    renumber(p);
    expect(said(p, /numbered/)).toEqual([]);
    // Under *Lock numbering*, what's been added since (CK-67); and a wire locked with no number is to have none.
    p.numberingLock = { at: "A" };
    connect(p, first(p).id, [lamp.id, topToFoot(lamp)[0]], [contact.id, topToFoot(contact)[0]]);
    expect(said(p, /numbered/)).toEqual(["warning: Sheet 1: 1 item added since isn't numbered yet: press Renumber"]);
    p.conductors.find((c) => !c.number)!.locked = true;
    expect(said(p, /numbered/)).toEqual([]);
  });

  test("plant not drawn yet, or not all of it: one line, Show opening To draw (CK-30)", () => {
    const p = newProject("t");
    addSystem(p, "Plant");
    const items = ["AHU-01", "FCU-01", "FCU-02", "FCU-03", "FCU-04", "FCU-05"].map((t) => plant(p, t, [["Fault", "contact", { "1": "common", "2": "no" }], ["Run", "contact", { "3": "common", "4": "no" }]]));
    const line = () => check(p).filter((f) => f.key === "undrawn");
    expect(line()).toHaveLength(1);
    expect(line()[0]).toMatchObject({ level: "warning", message: "6 of 6 plant aren't drawn yet (AHU-01, FCU-01, FCU-02 and 3 more)", opens: "todraw", ids: [] });
    const views = items.map((it, i) => placePlantView(p, first(p).id, it.id, [10 + 20 * i, 70]));
    expect(line()).toEqual([]);
    deleteElements(p, first(p).id, [views[5]!.id]);
    expect(line().map((f) => f.message)).toEqual(["1 of 6 plant isn't drawn yet (FCU-05)"]);
    // A point of one on no sheet: it's in the same line, named.
    setPlantViewShows(p, first(p).id, views[0]!.id, ["Fault"]);
    expect(line().map((f) => f.message)).toEqual(["2 of 6 plant aren't drawn yet, 1 of them only in part (AHU-01's Run, FCU-05)"]);
    placePlantView(p, first(p).id, items[5]!.id, [110, 70]);
    expect(line().map((f) => f.message)).toEqual(["1 of 6 plant isn't all drawn yet (AHU-01's Run)"]);
    placePlantView(p, first(p).id, items[0]!.id, [130, 70]);
    expect(line()).toEqual([]);
  });

  test("a controller with no modules, parts not on the panel, and something in the field that isn't in Design (CK-26, CK-41, CK-34)", () => {
    const p = newProject("t");
    addController(p, "C");
    expect(said(p, /no modules/)).toEqual([expect.stringMatching(/^warning: Controller .*C has no modules yet$/)]);
    expect(check(p).find((f) => /no modules/.test(f.message))!.opens).toBe("controller");
    const lamps = [20, 30, 40].map((x) => put(p, "lamp", [x, 30]));
    // Nothing's said of the panel till there's one.
    expect(said(p, /on the panel/)).toEqual([]);
    addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    expect(check(p).filter((f) => /on the panel/.test(f.message))).toMatchObject([{ level: "warning", message: "3 schematic parts aren't on the panel, so aren't on the bill of materials (Place parts… in Panel)", opens: "place" }]);
    for (const l of lamps.slice(1)) l.zone = "external";
    expect(check(p).filter((f) => /Design's table/.test(f.message))).toMatchObject([{ level: "warning", message: expect.stringMatching(/^Sheet 1: 2 parts drawn in the field aren't plant in Design's table \(/), ids: lamps.slice(1).map((l) => l.id), step: true }]);
  });

  test("a contactor's main contacts on no coil, and a plant view that shows nothing (CK-132, CK-159)", () => {
    const p = newProject("t");
    const q = put(p, "isolator", [30, 30], { function: "contactor", poles: 3 });
    expect(check(p).filter((f) => /main contacts/.test(f.message))).toMatchObject([{ level: "warning", ids: [q.id] }]);
    const coil = put(p, "coil", [60, 40], { type: "contactor" });
    linkContact(p, q.id, coil.id);
    expect(said(p, /main contacts/)).toEqual([]);
    const it = plant(p, "M1", [["Run", "contact", { "1": "common", "2": "no" }]]);
    const v = placePlantView(p, first(p).id, it.id, [80, 60]);
    expect(said(p, /shows nothing/)).toEqual([]);
    v.params.show = "";
    expect(said(p, /shows? nothing/)).toEqual(["warning: Sheet 1: A plant view shows nothing (M1): plant is drawn once, a section at a time; set its Shows, or delete it"]);
  });

  test("a device that doesn't say what it takes is named, and a part with no device is that line's (CK-16, CK-19)", () => {
    const p = newProject("t");
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const [plus, zero] = conductorsOf(p, s.id);
    const live = addElement(p, first(p).id, "rail", [0, 4], { params: { dist: plus!.id, length: 100 } });
    const back = addElement(p, first(p).id, "rail", [0, 80], { params: { dist: zero!.id, length: 100 } });
    const cable = put(p, "supply", [120, 40], { supply: s.id });
    connect(p, first(p).id, [cable.id, "+V"], [live.id, "100"]);
    connect(p, first(p).id, [cable.id, "0V"], [back.id, "100"]);
    const coils = [20, 40].map((x) => { const k = put(p, "coil", [x, 40]); connect(p, first(p).id, [live.id, String(x)], [k.id, "A1"]); connect(p, first(p).id, [k.id, "A2"], [back.id, String(x)]); return k; });
    renumber(p);
    // No device in the project at all: it's still open.
    expect(said(p, /no device yet/)).toEqual([expect.stringMatching(/^warning: 2 of 2 things have no device yet/)]);
    expect(said(p, /what supply/)).toEqual([]);
    const dev = addProjectDevice(p, { name: "Relay 4P", maker: "", part: "", kind: "relay", w: 10, h: 10, d: 10 });
    for (const k of coils) k.device = dev.id;
    expect(said(p, /no device yet/)).toEqual([]);
    expect(check(p).filter((f) => f.key === "device-takes")).toMatchObject([{ level: "warning", message: `Relay 4P doesn't say what supply it takes, so what feeds ${coils[0]!.tag}, ${coils[1]!.tag} can't be checked: say it in Devices…`, inDevices: [dev.id] }]);
    dev.takes = { v: 24, kind: "dc" };
    expect(said(p, /what supply/)).toEqual([]);
  });

  test("a wire whose number isn't its terminal's: one line for them all (CK-13)", () => {
    const p = newProject("t");
    const ts = [20, 40].map((x) => put(p, "terminal", [x, 40], { strip: "X1" }));
    const lamps = [20, 40].map((x) => put(p, "lamp", [x, 60]));
    ts.forEach((t, i) => connect(p, first(p).id, [t.id, topToFoot(t)[1]], [lamps[i]!.id, topToFoot(lamps[i]!)[0]]));
    renumber(p);
    expect(said(p, /its terminal|their terminals/)).toEqual([]);
    for (const c of p.conductors) c.number = `9${c.number}`;
    const [f, ...more] = check(p).filter((x) => x.key === "other-number");
    expect(more).toEqual([]);
    expect(f).toMatchObject({ level: "warning", message: expect.stringMatching(/^Sheet 1: 2 wires' numbers aren't their terminals' \(.* on X1:.*, .* on X1:.*\): Renumber to match$/), ids: ts.map((t) => t.id), step: true });
  });

  test("a revision's description cut short in the title block is only said (CK-144)", () => {
    const p = newProject("t");
    p.revisions[0]!.description = "As fitted after the second board was taken out and the first put back where it had been before, with its labels";
    expect(said(p, /cut short/)).toEqual([expect.stringMatching(/^info: Revision A/)]);
  });
});

describe("v0.9 E929: a relay, a timer or a lamp that can never come on as it's wired (CK-155)", () => {
  /** A panel with its relays wired as they're asked for, each working something: a lamp each, named as the relay is. */
  function panel(nets: Record<string, Net>): Panel {
    const p = new Panel("contact");
    for (const [name, net] of Object.entries(nets)) p.relay(name, net);
    for (const [name, k] of p.coils) k.tag = name;
    p.wireRelays();
    for (const name of Object.keys(nets)) {
      const lamp = p.put("lamp");
      const [a, b] = topToFoot(lamp);
      p.join(p.run(`K:${name}`, p.live()), [lamp.id, a]);
      p.join([lamp.id, b], p.back());
    }
    return p;
  }
  /** What's said of the relays: a lamp on one that never comes in isn't said as well. */
  const never = (p: Panel) => check(p.project).filter((f) => /never come on/.test(f.message)).map((f) => f.message.replace(/^Sheet \d+: /, ""));

  test("one that wants itself in first, and two that each want the other: one line for the two", () => {
    expect(never(panel({ K1: inLine("PB:run", "K:K1") }))).toEqual(["K1 can never come on as it's wired: it wants itself in first"]);
    const p = panel({ K1: inLine("PB:run", "K:K2"), K2: inLine("ES:stop", "K:K1") });
    expect(never(p)).toEqual(["K1 and K2 can never come on as they're wired: each wants the other in first"]);
    const f = check(p.project).find((x) => /never/.test(x.message))!;
    expect(f).toMatchObject({ level: "warning", group: "Logic", logic: p.coils.get("K1")!.id });
    expect(f.ids).toEqual(["K1", "K2"].map((k) => p.coils.get(k)!.id));
    // Started by something else, each comes in and is held.
    expect(never(panel({ K1: beside(inLine("PB:run", "K:K1"), "F:start") }))).toEqual([]);
    expect(never(panel({ K1: beside("PB:run", "K:K2"), K2: "K:K1" }))).toEqual([]);
  });

  test("contacts that are never made together, past relays too, and one of a relay that's always in", () => {
    expect(never(panel({ K1: "PB:run", K2: inLine("K:K1", "N:K1") }))).toEqual(["K2 can never come on as it's wired: it wants B run in and K1 in, which are never so at once".replace("B run in and K1 in", "K1 in and K1 out")]);
  });

  test("only the cause: what waits on one that never comes in goes with it, and not when it wants it out", () => {
    const p = panel({ K1: inLine("PB:run", "K:K1"), K2: "K:K1", K3: inLine("K:K2", "ES:stop"), K4: "N:K1" });
    expect(never(p)).toEqual(["K1 can never come on as it's wired: it wants itself in first"]);
  });

  test("with something still to wire on the way it isn't told: that is, once", () => {
    const p = panel({ K1: inLine("PB:run", "K:K1"), K2: "K:K1" });
    const k1 = p.coils.get("K1")!;
    const pg = p.project.pages.find((x) => x.elements.includes(k1))!;
    const wireOn = (end: string) => pg.segments.find((s) => [s.from, s.to].some(([id, t]) => id === k1.id && t === end))!;
    deleteSegments(p.project, pg.id, [wireOn("A1").id]);
    expect(never(p)).toEqual([]);
    // Each end of the wire that's off, and nothing else of it.
    expect(said(p.project, /K1 terminal|come on/)).toEqual(["warning: Sheet 1: K1 terminal A1 not connected", "warning: Sheet 1: K1 terminal 14 not connected"]);
  });

  test("its way back cut, past it: those the one wire's for are told in one line", () => {
    const p = new Panel("contact", () => false, true);
    for (const k of ["K1", "K2", "K3"]) p.relay(k, `PB:${k}`);
    for (const [name, k] of p.coils) k.tag = name;
    p.wireRelays();
    for (const name of ["K1", "K2", "K3"]) { const lamp = p.put("lamp"); const [a, b] = topToFoot(lamp); p.join(p.run(`K:${name}`, p.live()), [lamp.id, a]); p.join([lamp.id, b], p.back()); }
    expect(never(p)).toEqual([]);
    // Each relay's return's wired to the last one's: the first's to the rail taken off, none of them has any.
    const pg = p.project.pages[0]!;
    const k1 = p.coils.get("K1")!;
    const rails = new Set(pg.elements.filter((e) => e.symbol === "rail").map((e) => e.id));
    deleteSegments(p.project, pg.id, [pg.segments.find((s) => [s.from, s.to].some(([id, t]) => id === k1.id && t === "A2") && [s.from, s.to].some(([id]) => rails.has(id)))!.id]);
    expect(never(p)).toEqual(["K1, K2 and K3 can never come on as they're wired: they've no way back to their supply"]);
  });

  test("one marked right in Logic, as it is, isn't told; nor is one on a rail nothing supplies, which is", () => {
    const p = panel({ K1: inLine("PB:run", "K:K1") });
    const ref = p.coils.get("K1")!.id;
    const line = withElementIndex(p.project, () => logicOf(p.project)).lines.find((l) => l.id === ref) ?? withElementIndex(p.project, () => deadLines(logicOf(p.project))).find((l) => l.id === ref)!;
    p.project.logic = { right: [{ ref, was: wasOf(line.when) }], never: [] };
    expect(never(p)).toEqual([]);
    const q = panel({ K1: "PB:run" });
    const pg = q.project.pages[0]!;
    const cable = pg.elements.find((e) => e.symbol === "supply")!;
    deleteSegments(q.project, pg.id, [pg.segments.find((s) => [s.from, s.to].some(([id, t]) => id === cable.id && t === "+V"))!.id]);
    expect(never(q)).toEqual([]);
    expect(said(q.project, /\+V.*suppl|supply terminal/)).toEqual([expect.stringMatching(/^warning: \+V feeds \d+ parts and nothing supplies it: Controls comes in on sheet 1, and no wire joins them$/)]);
  });
});

describe("v0.9 E929: what's been decided is only said, what's false isn't, and one break is told once", () => {
  const ks = () => buildKs01(null).project;
  test("an analogue signal in a cable drawn with no screen is info; with no cable drawn, still a warning (CK-110)", () => {
    const p = ks();
    const of = () => said(p, /^Temperature sensor,.*leaves the panel/).map((m) => m.replace(/\d+-\d+/g, "n"));
    expect(of()).toEqual([
      "warning: Temperature sensor, unscreened Value (Bn)'s signal leaves the panel on X12:n, X12:n with no screen",
      "info: Temperature sensor, in a cable with no screen Value (Bn)'s signal leaves the panel on X12:n, X12:n in a cable with no screen",
    ]);
    const pg = p.pages.find((x) => x.title === "Screens")!;
    const cable = pg.elements.find((e) => e.symbol === "screen" && e.params.screened !== true)!;
    cable.params.screened = true;
    expect(of()).toHaveLength(1);
    deleteElements(p, pg.id, [cable.id]);
    expect(of().map((m) => m.split(":")[0])).toEqual(["warning", "warning"]);
  });

  test("a volt-free contact in an analogue signal's own way mixes nothing; on its other side a digital input does, and it's named (CK-24)", () => {
    const p = ks();
    expect(said(p, /analogue point to a digital/)).toEqual([]);
    const q = newProject("t");
    const pg = first(q).id;
    const at = (tag: string, name: string, form: PointForm, x: number) => { const it = plant(q, tag, [[name, form, form === "contact" ? { "1": "common", "2": "no" } : { "1": form === "dry-in" ? "input" : "signal", "2": form === "dry-in" ? "common" : "return" }]]); return { it, v: placePlantView(q, pg, it.id, [x, 60]) }; };
    const [sensor, contact, input, fan] = [at("B1", "Value", "analogue-out", 10), at("S1", "State", "contact", 40), at("F1", "Speed", "analogue-in", 70), at("F2", "Run", "dry-in", 100)];
    connect(q, pg, [sensor.v.id, "1"], [contact.v.id, "1"]);
    // Nothing on its other side yet: that's to say what it's in.
    expect(said(q, /analogue point to a digital/)).toEqual([]);
    expect(said(q, /S1 terminal/)).toEqual(["warning: Sheet 1: S1 terminal 2 not connected"]);
    connect(q, pg, [contact.v.id, "2"], [input.v.id, "1"]);
    expect(said(q, /analogue point to a digital|S1 terminal/)).toEqual([]);
    connect(q, pg, [contact.v.id, "2"], [fan.v.id, "1"]);
    expect(said(q, /analogue point to a digital/)).toEqual(["warning: 1 conductor joins an analogue point to a digital one (F1 Speed and F2 Run)"]);
  });

  test("a plant's point wired on one side, and an overload's auxiliary: as any contact's is (CK-6)", () => {
    const p = new Panel("contact");
    p.relay("K1", inLine("F:flow", "OL"));
    for (const [name, k] of p.coils) k.tag = name;
    p.wireRelays();
    expect(said(p.project, /terminal .* not connected/)).toEqual([]);
    const pg = p.project.pages[0]!;
    const flow = p.view(p.plant.get("flow")!);
    const between = pg.segments.find((s) => [s.from, s.to].every(([id]) => id === flow.id || id === p.parts.get("OL")!.id))!;
    deleteSegments(p.project, pg.id, [between.id]);
    renumber(p.project);
    expect(said(p.project, /terminal .* not connected|never/).sort()).toEqual([expect.stringMatching(/^warning: Sheet 1: F1-\d+ terminal 97 not connected$/), expect.stringMatching(/^warning: Sheet 1: S1-\d+ terminal 2 not connected$/)]);
  });

  test("an arrow with no wire, and a supply's terminal whose rail nothing supplies: each in one line", () => {
    const p = new Panel("contact");
    p.relay("K1", { far: "PB:run" });
    p.wireRelays();
    const arrow = p.project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "link").map((e) => ({ pg, e })))[0]!;
    deleteSegments(p.project, arrow.pg.id, arrow.pg.segments.filter((s) => s.from[0] === arrow.e.id || s.to[0] === arrow.e.id).map((s) => s.id));
    expect(check(p.project).filter((f) => f.ids.includes(arrow.e.id) && f.level !== "info").map((f) => f.message).filter((m) => !/numbered/.test(m))).toEqual([expect.stringMatching(/^Sheet \d: a link end has no wire$/)]);
  });
});

describe("v0.9 E929: Show opens a line that counts where it's put right", () => {
  /** What an editor's asked to do, where Check's Show is pressed on it. */
  const shown = (f: Partial<Finding>): unknown[] => {
    const asked: unknown[] = [];
    const ask = (name: string) => (...a: unknown[]) => void asked.push(a.length ? [name, ...a] : name);
    const e = { mode: "draft", designView: "equipment", project: newProject("t"), openWindow: ask("window"), placeParts: ask("place"), openDevices: ask("devices"), goToAll: ask("to") };
    showFinding(e as unknown as Editor, { level: "warning", group: "Wiring", message: "", ids: [], ...f });
    return e.mode === "draft" ? asked : [...asked, `${e.mode}, ${e.designView}`];
  };
  test("To draw; Place parts; Design's Controller; the Devices window on its devices; and a part at a time", () => {
    expect(shown({ opens: "todraw" })).toEqual([["window", "todraw"]]);
    expect(shown({ opens: "place" })).toEqual(["place"]);
    expect(shown({ opens: "controller" })).toEqual(["design, controller"]);
    expect(shown({ inDevices: ["d1", "d2"] })).toEqual([["devices", ["d1", "d2"]]]);
    expect(shown({ ids: ["a", "b"], step: true })).toEqual([["to", ["a"]]]);
  });
});

describe("v0.9 E924: what the wiring pack would be short of, a line each that counts them (CK-156 to CK-158)", () => {
  test("terminals on no block, once there's a panel for their strip", () => {
    const p = newProject("t");
    const ts = [20, 30, 40, 50].map((x, i) => put(p, "terminal", [x, 40], { strip: i < 3 ? "X1" : "X2" }));
    renumber(p);
    const line = () => check(p).filter((f) => f.key === "no-block");
    expect(line()).toEqual([]);
    const ga = addGaPage(p, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    expect(line()).toMatchObject([{ level: "warning", group: "Panel", message: "Sheet 1: 4 terminals are on no block yet (X1, X2): place them in Terminals…", ids: ts.map((t) => t.id), step: true }]);
    const rail = addGaItem(p, ga.id, { kind: "rail", x: 20, y: 200, w: 500, h: 35 });
    layStripHere(p, ga.id, rail.id, "X1", 10);
    expect(line().map((f) => f.message)).toEqual(["Sheet 1: 1 terminal is on no block yet (X2): place it in Terminals…"]);
    layStripHere(p, ga.id, rail.id, "X2", 300);
    expect(line()).toEqual([]);
  });

  test("a fuse, a breaker and a fused terminal with no rating: its own, or its device's; an isolator or an overload has none to say", () => {
    const p = newProject("t");
    const [fuse, mcb, fused] = [put(p, "fuse", [20, 40]), put(p, "isolator", [40, 40], { function: "breaker", poles: 1 }), put(p, "terminal", [60, 40], { strip: "X1", function: "fuse" })];
    for (const [x, f] of [[80, "isolator"], [100, "overload"], [120, "contactor"]] as const) put(p, "isolator", [x, 40], { function: f, poles: 3 });
    renumber(p);
    const line = () => check(p).filter((f) => f.key === "no-rating");
    expect(line()).toMatchObject([{ level: "warning", group: "Devices", message: `Sheet 1: 3 fuses and breakers have no rating (${[fuse, mcb, fused].map((e) => e.tag).join(", ")})`, ids: [fuse, mcb, fused].map((e) => e.id) }]);
    fuse.params.rating = "2A";
    fused.params.rating = "1A";
    const dev = addProjectDevice(p, { name: "MCB", maker: "", part: "", kind: "mcb", w: 18, h: 90, d: 70 });
    mcb.device = dev.id;
    expect(line().map((f) => f.message)).toEqual([`Sheet 1: ${mcb.tag} has no rating`]);
    dev.ratedA = 6;
    expect(line()).toEqual([]);
  });

  test("a supply's line with no wire size, and none on what it's switched from", () => {
    const p = newProject("t");
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "dc" });
    const [plus, zero] = conductorsOf(p, s.id);
    const made = addSwitchedLine(p, plus!.id, { name: "FCCT" });
    const line = () => check(p).filter((f) => f.key === "no-size");
    // One that's on no sheet isn't asked about.
    expect(line()).toEqual([]);
    const rails = [plus!, zero!, made].map((d, i) => addElement(p, first(p).id, "rail", [0, 10 + 20 * i], { params: { dist: d.id, length: 100 } }));
    expect(line()).toMatchObject([{ level: "warning", group: "Supplies and loads", message: "Sheet 1: 3 lines have no wire size (+V, 0V, FCCT): set them in Supplies…", ids: rails.map((r) => r.id), step: true }]);
    plus!.size = "1.0";
    // What's switched from it has its size.
    expect(line().map((f) => f.message)).toEqual(["Sheet 1: 0V has no wire size: set it in Supplies…"]);
    zero!.size = "1.0";
    expect(line()).toEqual([]);
  });
});
