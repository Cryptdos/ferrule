import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { AC_ONLY, BACNET_PROFILES, CUTOUTS_DOOR, CUTOUTS_OTHER, POLES, RATED_SERIES, VOLTS_AC, VOLTS_DC, deviceList, figureTyped, voltsFor } from "./devicelists";
import { gridMerged, gridSearch, optionLabel, type GridRow } from "./grid";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const page = web("DeviceProps.svelte");
const win = web("DevicesWindow.svelte");
const grid = web("PropGrid.svelte");
const figs = (o: { value: string }[]) => o.map((x) => Number(x.value));

describe("v0.9 E415: a device's page as the property grid (N11, ruled 18:05)", () => {
  test("its rows in categories, Description (once What it is, ruled 07:21), Electrical, Size and print, Used by and the rest it has, in that order", () => {
    const at = (s: string) => page.indexOf(s);
    const order = ['let c = "Description";', 'c = "Electrical";', 'c = "Size and print";', 'category: "Used by"', 'c = "Pan assembly";', "c = kindName(d);", 'c = "Network";', 'c = "Outputs";', 'category: "Inputs"', 'category: "Commons"', 'c = "Universal channels";', 'category: "Terminals"', 'c = "Notes and pictures";'].map(at);
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The rows a device leaves unset marked, as Check's are (v0.9 E468).
    expect(page).toContain('<PropGrid rows={unsetMarked} notes={catNotes} onchange={change} onlink={link} onpicture={picture} held={heldEditor} label="Device" />');
  });
  test("what it suits first, then its name, maker and part number: the hierarchy trickles down (06:26)", () => {
    const ids = ['add({ id: "kind"', 'add({ id: "name"', 'add({ id: "maker"', 'add({ id: "part"'].map((s) => page.indexOf(s));
    expect(ids.every((i) => i > 0)).toBe(true);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
  });
  test("everything it edited before has its row (18:05: everything it edits today kept)", () => {
    for (const id of ["name", "maker", "part", "kind", "takes.v", "takes.to", "takes.kind", "takes.range", "takes.sep", "takes.dcv", "takes.dcto", "va", "gives.v", "gives.ac", "ratingVa", "efficiency", "poles", "ratedA", "ways", "w", "h", "d", "prints", "builtInAux", "auxBlockD", "auxBlockPart", "used", "pan.ways", "pan.poles", "pan.pitch", "pan.incomer", "pan.incomerPoles", "pan.fix", "colour", "cutout", "ownPlate", "mounting", "clearAbove", "clearBelow", "proud", "model3d", "style", "handleW", "handleH", "handleColours", "handle", "leverLength", "illuminated", "thread", "comms.ethernet", "comms.serial", "comms.busMax", "comms.bacnetProfile", "comms.bbmd", "comms.router", "doType", "doMaxA", "outMaxA", "inputs", "commons", "caps.for", "caps.di", "caps.do", "caps.ai", "caps.ao", "terminals", "notes", "pictures"])
      expect(page).toContain(`id: "${id}"`);
    // Each kept where it was: a case for each in the change, as each box of the page's did.
    for (const c of ['case "takes.v":', 'case "ratedA":', 'case "clearAbove":', 'case "commons":', 'case "notes":']) expect(page).toContain(c);
    for (const p of ['id.startsWith("drive:")', 'id.startsWith("mount:")', 'id.startsWith("angle:")', 'id.startsWith("pan.")', 'id.startsWith("comms.")', 'id.startsWith("caps.ai:")']) expect(page).toContain(p);
  });
  test("its selectors as 05:58 rules them: a small fixed set a selection row, a rating typed or picked (06:01), a colour swatches", () => {
    expect(page).toContain('{ kind: "choices", options: [opt("", "–"), opt("ac", "AC"), { ...opt("dc", "DC"), ...(acOnly ? { off: acOnly } : {}) }, { ...opt("both", "Either"), ...(acOnly ? { off: acOnly } : {}) }] }');
    // Poles boxed for every kind, as AC, DC or Either (ruled 07:20); its voltage *Voltage*, AC or DC *Current flow*.
    expect(page).toContain('editor: { kind: "choices", options: [opt("", "–"), ...listOf("poles")] },');
    expect(page).toContain('label: "Current flow",');
    expect(page).toContain(': range ? "Voltage, from" : "Voltage",');
    expect(page).toContain('add({ id: "ratedA", category: c, label: "Rated current", value: n(d.ratedA), editor: { kind: "combo", unit: "A", options: listOf("ratedA")');
    expect(page).not.toMatch(/id: "ratedA"[^\n]*kind: "steps"/);
    expect(page).toContain('editor: { kind: "colour", options: swatched(lampColours, "None: each lamp\'s own") }');
    expect(POLES).toEqual([1, 2, 3, 4]);
  });
  test("its notes over several lines and its pictures, a library device's; Suits, its inputs, terminals and positions table held", () => {
    expect(page).toContain('editor: { kind: "notes", placeholder: "e.g. coil 24 V DC, 4 changeover" }');
    expect(page).toContain('editor: { kind: "pictures", items: lib.files.map((f) => ({ id: f.name, name: f.name, src: api.devices.fileUrl(lib.id, f.name) })) }');
    for (const h of ['{#if r.id === "kind" && dev}', '{:else if r.id === "used"}', '{:else if r.id === "inputs" && dev}', '{:else if r.id === "terminals"}', '{:else if r.id === "drive:made" && dev}']) expect(page).toContain(h);
    // A picture is made small as it's added (v0.8 E14), several at once.
    expect(page).toContain('if ("add" in act) return void addFiles(l, act.add);');
  });
  test("one just made: its name picked in the grid, ready to type over (v0.9 E225)", () => {
    expect(page).toContain("const box = at.querySelector<HTMLInputElement>('input[aria-label=\"Name\"]');");
    expect(page).toContain("box?.select();");
  });
  test("still to set before it's checked: AC, DC or Either amber in the grid, as the page's note was (v0.6 E30)", () => {
    expect(page).toContain('hint: acOnly ? "Pick AC: until then it isn\'t checked." : "Pick AC, DC or Either: until then it isn\'t checked.", warn: true');
    expect(grid).toContain("class:warn={r.warn}");
  });
});

describe("v0.9 E415: lists made ready, each narrowed by what's set above it (ruled 25 Dec 2026, 06:26)", () => {
  const { project } = buildKs01(null);
  const devs = project.devices!;
  const one = (kind: string, name?: string) => devs.find((d) => d.kind === kind && (!name || d.name.startsWith(name)))!;
  test("a rating by its kind: its series, with the project's own of its kind beside it, smallest first", () => {
    const mcb = figs(deviceList("ratedA", one("mcb", "MCB 1P 6"), devs));
    for (const a of RATED_SERIES.mcb!) expect(mcb).toContain(a);
    // KS-01 has a 1.5 A breaker: it's offered to its other breakers.
    expect(mcb).toContain(1.5);
    expect([...mcb].sort((a, b) => a - b)).toEqual(mcb);
    const iso = figs(deviceList("ratedA", one("isolator"), devs));
    expect(iso).toContain(250);
    expect(mcb).not.toContain(250);
    // A contactor's, its own series.
    expect(figs(deviceList("ratedA", one("contactor"), devs))).toContain(95);
  });
  test("its maker narrows its part numbers, those of its kind first, each with its device's name", () => {
    const relay = one("relay", "Relay 2CO");
    const parts = deviceList("part", relay, devs);
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.every((o) => devs.some((d) => d.part === o.value && d.maker === relay.maker))).toBe(true);
    expect(parts.some((o) => o.value === relay.part)).toBe(false);
    const kinds = parts.map((o) => devs.find((d) => d.part === o.value)!.kind);
    expect(kinds.indexOf("relay")).toBe(0);
    expect(kinds.lastIndexOf("relay")).toBeLessThan(kinds.findIndex((k) => k !== "relay"));
    expect(parts[0]!.label).toContain(" · ");
    // Another maker's: none of these.
    expect(deviceList("part", { ...relay, maker: "Nobody" }, devs)).toEqual([]);
    // Its makers: every one the project has, once.
    const makers = deviceList("maker", relay, devs).map((o) => o.value);
    expect(new Set(makers).size).toBe(makers.length);
    expect(makers).toContain(relay.maker);
  });
  test("AC or DC narrows its voltages; Either, or none picked, both", () => {
    expect(voltsFor("ac")).toEqual(VOLTS_AC);
    expect(voltsFor("dc")).toEqual(VOLTS_DC);
    expect(voltsFor("both")).toEqual([...new Set([...VOLTS_AC, ...VOLTS_DC])].sort((a, b) => a - b));
    const lamp = one("lamp");
    const ac = figs(deviceList("takes", { ...lamp, takes: { v: 24, kind: "ac" } }, devs));
    const dc = figs(deviceList("takes", { ...lamp, takes: { v: 24, kind: "dc" } }, devs));
    expect(ac).toContain(230);
    expect(ac).not.toContain(5);
    expect(dc).toContain(12);
    expect(dc).not.toContain(690);
    expect(figs(deviceList("gives", { ...one("module"), gives: { v: 24, ac: false } }, devs))).toContain(12);
  });
  test("each network setting shown once what it needs is spoken (ruled 08:00), one set before kept in amber", () => {
    expect(page).toContain("const speaksIp = (cm.ethernet ?? []).some((x) => /^bacnet\\s*\\/\\s*ip$/i.test(x.trim()));");
    for (const w of ['if (speaksBus || set(cm.busMax)) add({ id: "comms.busMax"', 'if (speaksBacnet || set(cm.bacnetProfile)) add({ id: "comms.bacnetProfile"', 'if (speaksIp || cm.bbmd) add({ id: "comms.bbmd"', 'if (speaksBacnet || cm.router) add({ id: "comms.router"']) expect(page).toContain(w);
    expect(page).toContain("const before = (needs: string) => ({ warn: true, hint: `Kept from before: it means something only once ${needs}` });");
  });
  test("a transformer is AC only (ruled 07:44): its lists AC's whatever's picked, DC and Either greyed with why, AC suggested", () => {
    expect(AC_ONLY.transformer).toContain("AC only");
    const tr = one("transformer");
    for (const takes of [undefined, { v: 230, kind: "dc" as const }]) {
      const vs = figs(deviceList("takes", { ...tr, takes }, devs));
      expect(vs).toContain(230);
      expect(vs).not.toContain(5);
    }
    expect(figs(deviceList("gives", { ...tr, gives: { v: 24, ac: false } }, devs))).not.toContain(12);
    expect(page).toContain("const acOnly = AC_ONLY[d.kind ?? \"\"] ?? \"\";");
    expect(page).toContain('{ ...opt("dc", "DC"), ...(acOnly ? { off: acOnly } : {}) }, { ...opt("both", "Either"), ...(acOnly ? { off: acOnly } : {}) }');
    expect(page).toContain('...(acOnly && !kind ? { suggested: { value: "ac", why: acOnly } } : {}),');
    expect(page).toContain('...(acOnly && gac === undefined ? { suggested: { value: "ac", why: acOnly } } : {}),');
  });
  test("a cut-out by where it goes; prints by its kind; BACnet's profiles", () => {
    expect(deviceList("cutout", one("lamp"), devs).map((o) => o.value).slice(0, 3)).toEqual(CUTOUTS_DOOR);
    expect(deviceList("cutout", one("isolator"), devs).map((o) => o.value).slice(0, CUTOUTS_OTHER.length)).toEqual(CUTOUTS_OTHER);
    expect(deviceList("prints", one("mcb"), devs).map((o) => o.value)).toContain("type C");
    expect(deviceList("bacnetProfile", one("module"), devs).map((o) => o.value).slice(0, BACNET_PROFILES.length)).toEqual(BACNET_PROFILES);
  });
  test("a figure typed: 2,5 as 2.5, 24 V as 24; empty clears; words that aren't one change nothing", () => {
    expect([figureTyped("2,5"), figureTyped("24 V"), figureTyped(" 16 "), figureTyped(""), figureTyped("ab")]).toEqual([2.5, 24, 16, 0, undefined]);
    expect(page).toContain("if (FIGURES.has(id) && typed === undefined) return;");
  });
  test("generic only (R45): the lists name no maker", () => {
    const src = readFileSync(new URL("./devicelists.ts", import.meta.url), "utf8");
    expect(src).toContain("Generic only (R45)");
  });
});

describe("v0.9 E414, E415: the grid's new editors, for any grid to use after", () => {
  const row = (r: Partial<GridRow>): GridRow => ({ id: "x", category: "C", label: "L", value: "", editor: { kind: "text" }, ...r }) as GridRow;
  test("a combo, words over several lines, pictures and a held editor: in its rows' data, each drawn by the grid", () => {
    const g = readFileSync(new URL("./grid.ts", import.meta.url), "utf8");
    for (const k of ['kind: "combo"', 'kind: "notes"', 'kind: "pictures"', 'kind: "held"', "act?: boolean", "warn?: boolean"]) expect(g).toContain(k);
    for (const k of ['e.kind === "combo"', 'e.kind === "notes"', 'e.kind === "pictures"', 'e.kind === "held"']) expect(grid).toContain(k);
    // A combo's list a drop-down over the rows (07:02), typing narrowing it; an action in place without ↗.
    expect(grid).toContain('{#if r.editor.kind === "combo" && dropped === r.id}');
    // The box's own since v0.9 E604: a press on it never takes the box's focus.
    expect(grid).toContain('<div class="combolist" id="{comboId(r)}-list" role="listbox" aria-label="{r.label}: its list" style={popAt(anchor, 260)} data-keep-edit use:portal use:keepIn>');
    expect(grid).toContain('{e.act ? "" : " ↗"}');
  });
  test("a combo reads as its figure and unit, and is found by it; several picked, (mixed) where they differ", () => {
    const a = row({ id: "r", value: "16", editor: { kind: "combo", options: [{ value: "16", label: "16" }], unit: "A" } });
    expect(optionLabel(a)).toBe("16 A");
    expect(gridSearch([a], "16 a").length).toBe(1);
    const merged = gridMerged([[a], [{ ...a, value: "20" }]]);
    expect(merged[0]).toMatchObject({ id: "r", mixed: true });
  });
  test("held editors and pictures are one thing's: not shared when several are picked", () => {
    const h = row({ id: "h", editor: { kind: "held" } });
    const p = row({ id: "p", editor: { kind: "pictures", items: [] } });
    const n = row({ id: "n", value: "a", editor: { kind: "notes" } });
    expect(gridMerged([[h, p, n], [h, p, n]]).map((r) => r.id)).toEqual(["n"]);
  });
  test("a drop-down's words whole in a row's height: the app's padding off its editors; plain until hovered or edited (06:46)", () => {
    expect(grid).toMatch(/\.ed,\s*\.box \{[^}]*height: 22px;[^}]*border: 1px solid transparent;[^}]*background: transparent;[^}]*padding: 0 4px;/);
    expect(grid).toMatch(/\.ed:focus,\s*\.box:focus-within \{[^}]*border-color: var\(--accent\);/);
    // A selection row's options plain, a box round only the one picked.
    expect(grid).toMatch(/\.choices button \{[^}]*border: 1px solid transparent;/);
    expect(grid).toMatch(/\.choices button\.on \{[^}]*border-color: var\(--accent\);/);
  });
});

describe("v0.9 E415: Devices on the one parent list (E383), its columns named (its Compact went with v0.9 E428)", () => {
  test("DesignList, its columns Name, Description (ruled 07:21), Used by, Check; no Sort by since v0.9 E470, no Compact since v0.9 E428", () => {
    expect(win).toContain("<DesignList");
    expect(win).toContain('columns={["Name", "Description", "Used by", "Check"]}');
    expect(win).not.toContain('const PREFS = "ferrule.devicesList";');
    expect(win).not.toContain("sorts={SORTS}");
    expect(win).not.toContain("oncompact");
    expect(win).not.toContain("<GroupedList");
  });
  test("its filters as chips with counts (P2), counted within the kind picked (06:26)", () => {
    expect(win).toContain('const ofKind = $derived(lines.filter((l) => kindPick === "*" || deviceCategory(l.kind) === kindPick));');
    expect(win).toContain("label: `${f.label} ${ofKind.filter((l) => passesWith(l, f.v)).length}`");
  });
  test("Ctrl and a click ticks, Shift and a click a range, as every list (P18), read through keys.ts", () => {
    expect(win).toContain('if (held(e, "list-tick")) {');
    expect(win).toContain('if (held(e, "list-range")) {');
    expect(win).not.toMatch(/\.(shiftKey|ctrlKey|metaKey)/);
  });
  test("its row: its name, what it is, how many use it, and Check's mark for what isn't set", () => {
    // Its hover a line for each thing it counts (v0.9 E599): *Not set:* as a heading, each under it.
    expect(win).toContain("mark: markOf(unset.length, unset.length ? [leftSaid(unset.map((c) => c.label), l.name)] : []),");
    expect(win).toContain("thirdWidth={64}");
    expect(web("DesignList.svelte")).toContain("var(--third-col, 128px)");
  });
});
