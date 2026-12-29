/** v0.8.x16 step 21c: E348's set-ups as steps, the windows folded into the views, and colours shown as colours. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { deviceRows, rowsNeed, whyNot } from "../core/devicerows";
import { fileHeadings, guessColumns, readPointsFile } from "../core/importpoints";
import { fieldChoices } from "../core/fields";
import { familyOf, freeTag, tagFamilies, tagTaken } from "./tagfamilies";
import { colourName } from "../core/wirecolours";

const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const rules = readFileSync(new URL("../../docs/rules.md", import.meta.url), "utf8");
const { project: cp01 } = buildCp01(null);

describe("E348: a tag by its family, the number the next free", () => {
  test("CP-01's families, and a tag's family and letters", () => {
    const fams = tagFamilies(cp01);
    expect(fams).toContain("AHU");
    expect(familyOf("AHU-01-SF", fams)).toEqual({ family: "AHU", number: "01", letters: "SF" });
    expect(familyOf("K10-10", fams)).toBeUndefined();
  });
  test("the first free tag of the family with those letters; taken ones passed over", () => {
    expect(tagTaken(cp01, "AHU-01-SF")).toBe(true);
    expect(freeTag(cp01, "AHU", "XF")).toBe("AHU-01-XF");
    // AHU-01-SF is taken: the family's next number.
    expect(freeTag(cp01, "AHU", "SF")).toBe("AHU-02-SF");
    // Its own tag isn't taken by itself.
    const sf = cp01.plant.find((p) => p.tag === "AHU-01-SF")!;
    expect(freeTag(cp01, "AHU", "SF", sf.id)).toBe("AHU-01-SF");
  });
});

describe("E348: Import points, which column is which", () => {
  const csv = "Plant tag,What,Name,Kind,Group\nAHU-09-SF,Supply fan,Run,Volt-free contact,Air\n";
  test("Ferrule's columns found by name, the rest picked; only Tag can't be none", () => {
    const heads = fileHeadings(csv);
    expect(heads).toEqual(["Plant tag", "What", "Name", "Kind", "Group"]);
    const guess = guessColumns(heads);
    expect(Object.values(guess).every((i) => i === -1)).toBe(true);
    // Ferrule's own layout: refused without a map, as before.
    expect(() => readPointsFile(csv)).toThrow("isn't Ferrule's points layout");
    expect(() => readPointsFile(csv, guess)).toThrow("Pick the file's column for Tag");
    const read = readPointsFile(csv, { ...guess, tag: 0, description: 1, point: 2, form: 3, system: 4 });
    expect(read.rows).toEqual([{ line: 2, system: "Air", tag: "AHU-09-SF", description: "Supply fan", point: "Run", form: "contact", signal: "" }]);
  });
  test("an exported schedule reads back with nothing to pick", () => {
    const heads = ["System", "Tag", "Description", "Point", "Form", "Signal", "Type"];
    const g = guessColumns(heads);
    // Terminals (v0.9 E340) isn't in an older schedule: none, and it reads back all the same.
    expect(g).toEqual({ system: 0, tag: 1, description: 2, point: 3, form: 4, signal: 5, type: 6, terminals: -1 });
  });
});

describe("E348: a part's device, what isn't offered and why", () => {
  test("a coil's parts' poles; a device with fewer said why; one of another kind said why", () => {
    const rows = deviceRows(cp01).filter((r) => r.type.startsWith("Coil, relay"));
    const need = rowsNeed(cp01, rows);
    expect(need.poles).toBeGreaterThan(0);
    expect(whyNot(cp01, rows, { kind: "relay", poles: need.poles })).toBeUndefined();
    expect(whyNot(cp01, rows, { kind: "relay", poles: need.poles - 1 })).toMatch(new RegExp(`^${need.poles - 1} poles?: .+ uses ${need.poles}$`));
    expect(whyNot(cp01, rows, { kind: "lamp" })).toMatch(/^it's .+: not for coil, relay$/);
  });
});

describe("E348: set-ups as steps", () => {
  const steps = src("Steps.svelte");
  test("one open at a time; answered folds to its line with Change; the next to answer opens; n of m set", () => {
    // A done step opens on a click anywhere on it since v0.9 E329: no *Change*.
    expect(steps).not.toContain('<span class="chg">Change</span>');
    expect(steps).toContain("const next = [...steps.slice(i + 1), ...steps.slice(0, i)].find((x) => !answered(x));");
    expect(steps).toContain("<span class=\"n\">{done} of {counted.length} set</span>");
    expect(steps).toContain('{#if s.flag}<p class="banner {s.flag.level}">');
  });
  test("a plant's, a part's device's, a module's, a channel's and a network's", () => {
    // A plant's device on its page's Device card since v0.9 E531: the step went.
    for (const k of ['label: "Tag"', 'label: "System"', 'label: "Connects by"', 'label: "Protocol"', 'label: "Network"', 'label: "Mark"', 'label: "Power"', 'label: "Information"', 'label: "Start from"'])
      expect(src("PlantSetUp.svelte")).toContain(k);
    expect(src("PlantSetUp.svelte")).not.toContain('label: "Device"');
    // A part's device as steps went with v0.9 E473: laid flat at Parts' right, its kind, what it says and its device.
    for (const k of ['<span class="k">Kind</span>', "Narrow the list:", "<strong>Device</strong>"]) expect(src("PartDevice.svelte")).toContain(k);
    for (const k of ['label: "Type"', 'label: "Channels"', 'label: "Address"', 'label: "Outputs"', 'label: "Point"', 'label: "Signal"', 'label: "Output"', 'label: "Max current"', 'label: "Terminals"'])
      expect(src("ControllerProps.svelte")).toContain(k);
    // *Addresses* is *Where it is* since v0.9 E678 (R58): the controller on it or not, nothing of addresses.
    // A network's in its Properties since v0.9 E652 (the board's), rows of a property grid, not steps.
    for (const k of ['label: "Protocol"', 'label: "Kind"', 'label: "Leaves from"', 'category: "Where it is"', 'label: "Return leg ends in the panel"']) expect(src("NetProps.svelte")).toContain(k);
    for (const f of ["NetProps.svelte", "NetworkView.svelte"]) expect(src(f)).not.toContain('label: "Addresses"');
  });
  test("New plant: Start from's four cards; Done adds it, Throw away takes it out; the list leaves it out till then", () => {
    const sf = src("StartFrom.svelte");
    for (const c of ["<strong>Blank</strong>", "<strong>A template</strong>", "<strong>Import points</strong>", "<strong>A copy</strong>"]) expect(sf).toContain(c);
    const np = src("NewPlant.svelte");
    expect(np).toContain(">Done</button>");
    expect(np).toContain(">Throw away</button>");
    expect(src("PlantList.svelte")).toContain("const field = $derived(editor.project.plant.filter((p) => !p.module && p.id !== settingUp));");
  });
});

describe("E348: the windows folded in", () => {
  const bar = src("EditorView.svelte");
  test("Templates and Import points go: they're Start from's", () => {
    expect(() => src("DesignTemplatesDialog.svelte")).toThrow();
    expect(() => src("ImportPointsDialog.svelte")).toThrow();
    expect(bar).not.toContain(">Templates…</button>");
    expect(bar).not.toContain(">Import points…</button>");
  });
  // v0.9 E41 turns the last of this round: Check is a window in Design as everywhere, its side bar gone.
  test("To draw is the plant list's chip in Design; Devices (v0.9 E43) and Check (v0.9 E41) windows", () => {
    expect(bar).not.toContain('<button class:active={!!open.todraw} onclick={() => toggle("todraw")}');
    // v0.9 E43: the Devices window from Design's bar, Parts' tab gone.
    expect(src("DesignView.svelte")).not.toContain("<DevicesWindow");
    expect(src("DesignView.svelte")).not.toContain("<ChecksDialog");
    expect(bar).toContain('{:else if name === "checks"}');
    expect(src("ChecksDialog.svelte")).toContain("if (inDesign) return showInDesign(f, d.plant, d.point);");
  });
  test("R12 reworded; R15 stands", () => {
    expect(rules).toContain("reads nothing from the library until it's asked for: Parts' *Devices* opened in Design (the Devices window elsewhere), or a part's *Device* step offering the library's; never as a project opens.");
    expect(rules).toContain("- **R15. Design templates are a list of their own,** separate from Draft's.");
  });
});

describe("E348: where the information is a colour, the colour is shown", () => {
  test("a colour said in words, a stripe as both", () => {
    expect(colourName("Rd")).toBe("Red");
    expect(colourName("BuWh")).toBe("Blue / White");
    expect(colourName("GnYe")).toBe("Green-yellow");
    expect(colourName(undefined)).toBe("None");
  });
  test("Ferrule's own lists, each colour with its swatch; the conductor picker too", () => {
    const cs = src("ColourSelect.svelte");
    expect(cs).not.toContain("<select");
    // Both pickers draw their lists with one piece since v0.9 E382: each row its swatch, then its name.
    expect(cs).toContain("...WIRE_COLOURS.map((c) => ({ key: c.code, label: name(c), colour: c.code,");
    expect(cs).toContain("<SwatchPick box={mainBox} rows={mainRows}");
    expect(src("SwatchPick.svelte")).toContain("<Swatch code={r.colour} />{/if}<span>{r.label}</span>");
    // A supply's conductors are the property grid's colour list since v0.9 E436, each with its colour's swatch.
    const props = src("Props.svelte");
    expect(props).not.toContain("<ConductorSelect ");
    expect(props).toContain("...(swatchCss(d.colour) ? { swatch: swatchCss(d.colour) } : {})");
  });
  test("a supply's conductor in Characters and fields carries its colour", () => {
    const g = fieldChoices(cp01).find((x) => x.group === "Supplies")!;
    expect(g.fields.some((f) => !!f.colour)).toBe(true);
    expect(src("CharsWindow.svelte")).toContain("{#if f.colour}<Swatch code={f.colour} /> {/if}");
  });
});
