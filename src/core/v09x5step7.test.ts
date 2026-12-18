/** v0.9.x5 step 7: the strip window (E178 why a device doesn't suit, E179 end clamps, E180 a terminal's number goes to it, E206 the widths of what has no device). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { LAYOUT_RULES, gaCandidates, layoutRules } from "./ga";
import { FORMAT_VERSION, newProject, type Element, type Project } from "./model";
import { addElement, addGaItem, addProjectDevice, ensurePanel, setDevices, setLayoutRules, setStripSetup, updateProjectDevice } from "./ops";
import { billOfMaterials, terminalMarkers } from "./schedules";
import { stripPieces, terminalDeviceProblem } from "./strips";
import { panel3d } from "./panel3d";
import { displayTag } from "./tags";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
function strip(n: number): { p: Project; t: Element[]; give: (o: Partial<Parameters<typeof addProjectDevice>[1]>) => ReturnType<typeof addProjectDevice> } {
  const p = newProject("t");
  ensurePanel(p);
  const pg = p.pages.find((x) => !x.surface)!.id;
  const t = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [20 + 6 * i, 40], { params: { strip: "X1" } }));
  return { p, t, give: (o) => addProjectDevice(p, { name: "D", maker: "", part: "", kind: "terminal", w: 5, h: 60, d: 45, ...o }) };
}

describe("v0.9 E178: a terminal device that doesn't suit says so, and what would make it suit", () => {
  const { p, t, give } = strip(3);
  const tag = (e: Element) => displayTag(e, p);
  const me = tag(t[0]!);
  test("the entry's case: a fuse over a feed-through on an ordinary terminal", () => {
    const d = give({ name: "Fuse over feed-through", kind: "fuseTerminal", levels: 2, below: ["terminal"] });
    const why = `${me} is an ordinary terminal and this device's upper level is fused: set ${me} to Fused terminal in Draft, or use another device`;
    expect(terminalDeviceProblem(p, d, new Set([t[0]!.id]), tag)).toBe(why);
    expect(() => setDevices(p, [`el:${t[0]!.id}`], d.id)).toThrow(why);
  });
  test("one of one kind the same; one that suits, nothing", () => {
    const earth = give({ name: "Earth", kind: "earthTerminal" });
    expect(terminalDeviceProblem(p, earth, new Set([t[0]!.id]), tag)).toBe(`${me} is an ordinary terminal and this device is for an earth terminal: set ${me} to Earth terminal in Draft, or use another device`);
    expect(() => setDevices(p, [`el:${t[0]!.id}`], earth.id)).toThrow(/set .* to Earth terminal in Draft/);
    expect(terminalDeviceProblem(p, give({}), new Set(t.map((e) => e.id)), tag)).toBe("");
  });
  test("with a terminal picked, the devices that don't suit it are greyed with why", () => {
    const w = read("components/StripWindow.svelte");
    expect(w).toContain("class:no={!!whyNot.get(d.id)}");
    expect(w).toContain("title={whyNot.get(d.id) ? whyNot.get(d.id)");
    expect(w).toMatch(/pickedIds\.length \? terminalDeviceProblem\(/);
  });
});

describe("v0.9 E179: end clamps: the right width, holding the strip's marker, easier to see", () => {
  const ks = buildKs01(null).project;
  test("KS-01's end clamp is 8 mm", () => {
    const x5 = stripPieces(ks, "X5", () => ({ w: 5, h: 60 }));
    expect(x5.filter((q) => q.kind === "clamp").map((q) => q.w)).toEqual([8, 8]);
  });
  test("a clamp that holds the strip's marker: counted with the markers, said in the pack and shown on the strip, with no carrier", () => {
    const x7 = stripPieces(ks, "X7", () => ({ w: 5, h: 60 }));
    expect(x7.map((q) => q.kind)).toEqual(["clamp", "block", "block", "clamp"]);
    expect(terminalMarkers(ks).find((s) => s.strip === "X7")).toMatchObject({ carriers: 2, on: "its end clamps" });
    expect(terminalMarkers(ks).find((s) => s.strip === "X5")).toMatchObject({ carriers: 1, on: "its marker carrier" });
    // Placed on a rail: its step puts its marker in each clamp, and its picture and its 3D say it.
    const p = structuredClone(ks);
    const plate = p.pages.find((x) => x.surface && x.title === "Backplate C2")!;
    addGaItem(p, plate.id, { kind: "rail", x: 60, y: 700, w: 100, h: 35 });
    const c = gaCandidates(p, () => "").find((x) => x.label.startsWith("X7"))!;
    addGaItem(p, plate.id, { kind: "device", x: 70, y: 717.5 - c.h / 2, w: c.w, h: c.h, refs: c.refs });
    const step = buildPack(p).find((q) => q.strip?.name === "X7")!.strip!;
    expect(step.lines[0]).toMatchObject({ marker: "X7", what: "End clamp, marker on it: its X7 marker in, click it on, tight against the first piece" });
    expect(step.pic.filter((q) => q.named).length).toBe(2);
    expect(JSON.stringify(panel3d(p))).toContain('"X7"');
    // An ordinary clamp has none.
    expect(buildPack(p).find((q) => q.strip?.name === "X5")!.strip!.lines[0]!.marker).toBe("");
  });
  test("a tick on an end clamp's device alone, kept in the file", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(107);
    const { p, give } = strip(1);
    const d = give({ name: "Clamp", kind: "endClamp", w: 8 });
    updateProjectDevice(p, d.id, { holdsMarker: true });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.devices!.find((x) => x.id === d.id)!.holdsMarker).toBe(true);
    updateProjectDevice(p, d.id, { kind: "endPlate" });
    expect(p.devices!.find((x) => x.id === d.id)!.holdsMarker).toBeUndefined();
    expect(read("components/DeviceProps.svelte")).toContain("Holds the strip's marker");
  });
  test("clamps and plates stand out from the window, 3 to 1 at least, in every theme", () => {
    const grey = /const END = "(#[0-9a-f]{6})";/.exec(read("components/StripDrawing.svelte"))![1]!;
    const lum = (h: string) => {
      const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
      return (x + 0.05) / (y + 0.05);
    };
    const themes = [...read("palette.css").matchAll(/html\[data-theme="([a-z-]+)"\]\s*\{([\s\S]*?)\}/g)];
    expect(themes.length).toBeGreaterThanOrEqual(2);
    expect(read("components/StripWindow.svelte")).toMatch(/\.draw \{\s*background: var\(--panel\);/);
    for (const [, name, body] of themes) {
      // A colour, or a share of one over another.
      const mix = /--panel:\s*color-mix\(in srgb, (#[0-9a-fA-F]{6}) (\d+)%, (#[0-9a-fA-F]{6})\)/.exec(body!);
      const part = (h: string, k: number) => parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16);
      const behind = mix
        ? `#${[0, 1, 2].map((k) => Math.round((part(mix[1]!, k) * Number(mix[2])) / 100 + part(mix[3]!, k) * (1 - Number(mix[2]) / 100)).toString(16).padStart(2, "0")).join("")}`
        : /--panel:\s*(#[0-9a-fA-F]{6})/.exec(body!)![1]!;
      expect(`${name} ${ratio(grey, behind) >= 3}`).toBe(`${name} true`);
    }
  });
});

test("v0.9 E180: each terminal's number in the strip window goes to it on its sheet", () => {
  expect(read("components/StripWindow.svelte")).toContain('<button class="link" title="Go to it on its sheet: this window folds to its bar" onclick={(e) => (e.stopPropagation(), goToTerminal(id))}>');
  // Picked and framed there, and the window folds to its bar so it's seen.
  expect(read("components/StripWindow.svelte")).toMatch(/function goToTerminal\(id: string\) \{\s*editor\.goTo\(id\);\s*win\?\.fold\(\);/);
});

describe("v0.9 E206: the widths of end clamps, end plates and marker carriers with no device", () => {
  test("8, 1.5 and 8 to start, set for the panel with its rules of thumb, and kept in the file", () => {
    const { p } = strip(1);
    expect([LAYOUT_RULES.clampW, LAYOUT_RULES.plateW, LAYOUT_RULES.carrierW]).toEqual([8, 1.5, 8]);
    setLayoutRules(p, { clampW: 9, plateW: 2, carrierW: 6 });
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(layoutRules(back)).toMatchObject({ clampW: 9, plateW: 2, carrierW: 6 });
    setLayoutRules(p, { clampW: null });
    expect(layoutRules(p).clampW).toBe(8);
    expect(() => setLayoutRules(p, { plateW: 0 })).toThrow(/more than 0/);
    const w = read("components/PanelWindow.svelte");
    for (const s of ["End clamp (mm)", "End plate (mm)", "Marker carrier (mm)"]) expect(w).toContain(s);
  });
  test("a placed strip's length follows; a device's own width wins", () => {
    const { p, t, give } = strip(3);
    setStripSetup(p, "X1", { clamps: "both", carrier: "left", plates: true });
    const plate = p.pages.find((x) => x.ga?.view === "backplate")!;
    addGaItem(p, plate.id, { kind: "rail", x: 50, y: 100, w: 300, h: 35 });
    const c = gaCandidates(p, () => "").find((x) => x.label.startsWith("X1"))!;
    const it = addGaItem(p, plate.id, { kind: "device", x: 60, y: 90, w: c.w, h: c.h, refs: c.refs });
    const before = it.w;
    setLayoutRules(p, { clampW: 9.5 });
    expect(it.w).toBeCloseTo(before + 3, 5);
    const d = give({ name: "Clamp", kind: "endClamp", w: 6 });
    setStripSetup(p, "X1", { clampDevice: d.id });
    expect(it.w).toBeCloseTo(before - 4, 5);
    setLayoutRules(p, { clampW: 12 });
    expect(it.w).toBeCloseTo(before - 4, 5);
    expect(t.length).toBe(3);
  });
  test("the bill and the pick list say the width, so what's bought is what was laid out", () => {
    const { p } = strip(3);
    setStripSetup(p, "X1", { clamps: "both", carrier: "left", plates: true });
    setLayoutRules(p, { clampW: 9 });
    const plate = p.pages.find((x) => x.ga?.view === "backplate")!;
    addGaItem(p, plate.id, { kind: "rail", x: 50, y: 100, w: 300, h: 35 });
    const c = gaCandidates(p, () => "").find((x) => x.label.startsWith("X1"))!;
    addGaItem(p, plate.id, { kind: "device", x: 60, y: 117.5 - c.h / 2, w: c.w, h: c.h, refs: c.refs });
    const items = billOfMaterials(p).map((r) => r.item);
    for (const s of ["End clamp, 9 mm", "End plate, 1.5 mm", "Marker carrier, 8 mm"]) expect(items).toContain(s);
    const pick = buildPack(p).find((q) => q.strip)!.strip!.pick!.map((x) => `${x.n} × ${x.what}`);
    expect(pick).toContain("2 × End clamp, 9 mm");
    expect(pick).toContain("1 × Marker carrier, 8 mm");
  });
});
