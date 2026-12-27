/** v0.9 E288: Ferrule's own device letters, one set; a tag identifies, never describes (R53). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { addController, addModule } from "./controllers";
import { FERRULE_LETTERS, isLetteredTag, lettered, partLetters } from "./designations";
import { FORMAT_VERSION, newProject, type Project } from "./model";
import * as model from "./model";
import { addElement, addPlant, addProjectDevice, placePlantView, updateElement } from "./ops";
import { fittedKind } from "./panel3d";
import { renumber } from "./renumber";
import { displayTag } from "./tags";
import { parseProject } from "./validate";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

/** One of each part on a sheet, renumbered: its tag. */
function tagged(symbol: string, params: Record<string, string | number | boolean> = {}, at: [number, number] = [30, 30]): string {
  const p = newProject("letters");
  const pg = p.pages[0]!.id;
  const el = addElement(p, pg, symbol, at, { params });
  renumber(p);
  return displayTag(el, p);
}

describe("E288: one set of letters, Ferrule's", () => {
  test("R a relay, T a timer (v0.9 E442), C a contactor, its coil and its main contacts", () => {
    expect(tagged("coil")).toBe("R1-16");
    // A timer is T since v0.9 E442.
    expect(tagged("coil", { type: "timer" })).toBe("T1-16");
    expect(tagged("coil", { type: "contactor" })).toBe("C1-16");
    expect(tagged("isolator", { function: "contactor" })).toBe("C1-16");
    expect(tagged("contact")).toBe("R1-16");
  });

  test("IEC's kept where it reads well: Q an isolator, F a fuse and every protective device, P a lamp, W a busbar", () => {
    expect(tagged("isolator")).toBe("Q1-16");
    expect(tagged("fuse")).toBe("F1-16");
    for (const f of ["breaker", "rcd", "overload"]) expect(tagged("isolator", { function: f })).toBe("F1-16");
    expect(tagged("lamp")).toBe("P1-16");
    expect(tagged("busbar")).toBe("W1-16");
    expect(tagged("plug-socket")).toBe("X1-16");
  });

  test("B a button, ES an emergency stop, S a key switch and a selector", () => {
    expect(tagged("pushbutton")).toBe("B1-16");
    expect(tagged("pushbutton", { head: "estop" })).toBe("ES-1-16");
    expect(tagged("pushbutton", { head: "key" })).toBe("S1-16");
    expect(tagged("selector")).toBe("S1-16");
    expect(tagged("selector", { head: "key" })).toBe("S1-16");
  });

  test("TX a transformer, SKT a socket, E the earth block; more than one letter takes a hyphen", () => {
    expect(tagged("transformer")).toBe("TX-1-16");
    expect(tagged("socket")).toBe("SKT-1-16");
    expect(tagged("connector-block")).toBe("E1-16");
  });

  test("a switch worked by a quantity is lettered by what works it", () => {
    const by = { temperature: "TS", pressure: "PS", flow: "FS", level: "LS", position: "AS" } as const;
    for (const [q, letters] of Object.entries(by)) expect(tagged("contact", { operatedBy: q })).toBe(`${letters}-1-16`);
  });

  test("a terminal is its strip's, a controller and its modules always A", () => {
    expect(tagged("terminal")).toBe("1-16");
    const p = newProject("ctl");
    const c = addController(p, "Outstation");
    expect(c.prefix).toBe("A");
    const m = addModule(p, c.id, { type: "di", channels: 4 });
    expect(m.prefix).toBe("A");
    // A file written by hand that says otherwise is read as A (R16).
    const file = JSON.parse(JSON.stringify(p)) as Project;
    file.controllers![0]!.prefix = "K";
    file.plant.find((x) => x.id === m.id)!.prefix = "K";
    const back = parseProject(file);
    expect(back.controllers![0]!.prefix).toBe("A");
    expect(back.plant.find((x) => x.id === m.id)!.prefix).toBe("A");
  });

  test("no standard to choose and nothing to override: the model has neither", () => {
    const p = newProject("x") as Project & { designation?: unknown };
    expect(p.designation).toBeUndefined();
    expect("STANDARDS" in model).toBe(false);
    expect(src("./designations.ts")).not.toMatch(/IEC_81346_2_2019|validateOverride|STANDARDS/);
    expect(FERRULE_LETTERS.relay).toBe("R");
    expect(partLetters("pushButton", { symbol: "pushbutton", params: { head: "estop" } })).toBe("ES");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(118);
  });

  test("a tag is its letters and a sheet-column", () => {
    expect(lettered("R", "1-12")).toBe("R1-12");
    expect(lettered("PS", "1-5")).toBe("PS-1-5");
    expect(isLetteredTag("R1-12", "R")).toBe(true);
    expect(isLetteredTag("R1-12A", "R")).toBe(true);
    expect(isLetteredTag("TX-12-2", "TX")).toBe(true);
    expect(isLetteredTag("TX12-2", "TX")).toBe(false);
    expect(isLetteredTag("FSR1", "R")).toBe(false);
    expect(isLetteredTag("K1-12", "R")).toBe(false);
  });
});

describe("E288: plant's letters are typed", () => {
  test("no classes to pick: the prefix is what's typed, a single letter with no hyphen, more with one", () => {
    expect("PLANT_CLASSES" in model).toBe(false);
    const p = newProject("plant");
    const pg = p.pages[0]!.id;
    const a = addPlant(p, "", "Safety extract fan", ["1", "2"], { prefix: "SEF" });
    const b = addPlant(p, "", "Sensor", ["1", "2"], { prefix: "B" });
    const none = addPlant(p, "", "Not yet", ["1", "2"]);
    placePlantView(p, pg, a.id, [22, 72]);
    placePlantView(p, pg, b.id, [40, 72]);
    placePlantView(p, pg, none.id, [60, 72]);
    renumber(p);
    expect(a.tag).toBe("SEF-1-12");
    expect(b.tag).toBe("B1-21");
    expect(none.tag).toBe("");
    expect(checkProject(p).some((f) => f.message.startsWith("1 plant item has no letters or tag: type a Prefix or a tag in Design"))).toBe(true);
  });

  test("Plant set up's Prefix is a box, and a controller's Properties has none", () => {
    const setUp = src("../web/components/PlantSetUp.svelte");
    expect(setUp).not.toMatch(/PLANT_CLASSES|otherPrefix|ownPrefix/);
    // Its Prefix box went with *By Renumber* (v0.9 E355): a plant's tag is typed whole.
    expect(setUp).not.toContain('placeholder="e.g. SEF, AHU, DPS"');
    expect(src("../web/components/ControllerProps.svelte")).not.toMatch(/Prefix/);
  });

  test("3D reads no letters: a drive is its device's pick, a module its module, a battery its mark", () => {
    expect(src("./panel3d.ts")).not.toMatch(/plant\.prefix ===/);
    const p = newProject("3d");
    const pg = p.pages[0]!;
    const drive = addPlant(p, "", "Drive", ["L", "N", "U", "V"], {
      prefix: "T",
      points: [
        { name: "Mains", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } },
        { name: "Motor", form: "supply-out", pins: ["U", "V"], roles: { U: "line", V: "line" } },
      ],
    });
    const item = { id: "g", kind: "device" as const, x: 0, y: 0, w: 80, h: 200, module: drive.id };
    const els = new Map();
    // T no longer says a drive: with nothing picked, what gives a supply and isn't AC to DC is a UPS (E272).
    expect(fittedKind(p, pg, item, els)).toBe("ups");
    drive.device = addProjectDevice(p, { maker: "Maker A", name: "Drive 1.5 kW", part: "DRV-1", kind: "plant", w: 80, h: 200, d: 160, model3d: "drive" }).id;
    expect(fittedKind(p, pg, item, els)).toBe("drive");
    const battery = addPlant(p, "", "Battery", ["+", "-"], { prefix: "C" });
    expect(fittedKind(p, pg, { ...item, module: battery.id }, els)).toBeNull();
    battery.mark = "battery";
    expect(fittedKind(p, pg, { ...item, module: battery.id }, els)).toBe("battery");
  });
});

describe("E288: the Tag box is Renumber's", () => {
  test("it can't be typed in; Tag fixed stays", () => {
    const props = src("../web/components/Props.svelte");
    // Read only, □ from Renumber, as the property grid shows a value from elsewhere (v0.9 E414).
    expect(props).toContain('add({ id: "tag", category: c, label: "Tag", value: el.tag,');
    expect(props).toMatch(/add\(\{ id: "tag", category: c, label: "Tag"[^\n]*editor: \{ kind: "read" \}, from: "Renumber"/);
    expect(props).not.toContain("patch({ tag:");
    // Tag fixed stays, a tick, greyed with no tag.
    expect(props).toContain('label: "Tag fixed", value: el.params.locked === true && !!el.tag ? "1" : "0", editor: { kind: "tick" }');
  });

  test("the Table shows a tag and never types one; its replace is in labels alone", () => {
    const table = src("../web/components/TableView.svelte");
    expect(table.includes("updateElementAnywhere(p, r.el.id, { tag:")).toBe(false);
    // Its replace is the grid's find bar since v0.9 E509, E510: labels alone, a find elsewhere lit faint.
    expect(table.includes('const replaceable = (row: GRow, col: string) => col === "label" && !!cellAt(row.id, col)?.edit;')).toBe(true);
    expect(table.includes("bind:checked={inTags}")).toBe(false);
  });

  test("KS-01's PL1, typed before and fixed: kept through Renumber, and Check says it isn't its letter and a sheet-column", () => {
    const { project: p, parts } = buildKs01(null);
    const pl = parts.typedTag!;
    renumber(p);
    expect(pl.tag).toBe("PL1");
    const said = checkProject(p).filter((f) => f.ids?.includes(pl.id) && / isn't its letter/.test(f.message));
    expect(said.map((f) => [f.level, f.message])).toEqual([["warning", "Sheet 6: PL1 isn't its letter and a sheet-column, as Renumber gives a tag (P6-26): it's fixed, so Renumber leaves it"]]);
    // Unfixed, Renumber gives it its tag, and Check is quiet.
    const pg = p.pages.find((x) => x.number === 6)!;
    updateElement(p, pg.id, pl.id, { params: { locked: false } });
    renumber(p);
    expect(pl.tag).toBe("P6-26");
    expect(checkProject(p).some((f) => / isn't its letter/.test(f.message))).toBe(false);
  });

  test("KS-01 carries every letter of the set", () => {
    const { project: p } = buildKs01(null);
    const tags = new Set(p.pages.flatMap((pg) => pg.elements.map((e) => displayTag(e, p))).filter(Boolean));
    for (const re of [/^R\d+-\d+$/, /^T\d+-\d+$/, /^C\d+-\d+$/, /^TX-\d+-\d+$/, /^SKT-\d+-\d+$/, /^E\d+-\d+$/, /^B\d+-\d+$/, /^ES-\d+-\d+$/, /^S\d+-\d+$/, /^TS-\d+-\d+$/, /^PS-\d+-\d+$/, /^Q\d+-\d+$/, /^F\d+-\d+$/, /^P\d+-\d+$/])
      expect([...tags].some((t) => re.test(t))).toBe(true);
    // No relay is K any more, no contactor Q; a timer is T since v0.9 E442.
    const kinds = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "coil").map((e) => displayTag(e, p)));
    expect(kinds.every((t) => /^(R|T|C)\d/.test(t))).toBe(true);
  });
});

describe("v0.9 E288's letters in the parts' choices (found building E311)", () => {
  test("a coil's Type and an isolator's Function name the letters each now takes", async () => {
    const { requireSymbol } = await import("./symbols");
    const coil = requireSymbol("coil").params.find((p) => p.key === "type")!.options!.map((o) => o.label);
    expect(coil).toEqual(["Relay (R)", "Contactor (C)", "Timer (T)"]);
    const fn = requireSymbol("isolator").params.find((p) => p.key === "function")!.options!.map((o) => o.label);
    expect(fn).toContain("Contactor main contacts (C), coil operated");
    // No K left; a timer's (T) is v0.9 E442's.
    for (const l of [...coil, ...fn]) expect(/\(K\)/.test(l)).toBe(false);
  });
});
