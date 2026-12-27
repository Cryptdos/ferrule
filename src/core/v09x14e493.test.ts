import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { ProjectDevice } from "./devices";
import { DRIVES } from "./drives";
import { gridMerged, keptByDevices, type GridRow } from "./grid";
import { clone, type Element, type Project } from "./model";
import { deviceSets, paramId, sharedRows } from "./partpage";
import { requireSymbol } from "./symbols";

// v0.9 E493: several picked show every setting they share, a device's among them, (mixed) where they differ. Found on
// 0.9.153: a lamp whose device sets its colour and test terminal, picked with two that don't, hid both rows for all
// three; the same for every setting a device can set (`DRIVES`), and in Panel where one part's size is its device's.
const ks = buildKs01(null).project;
const all = ks.pages.flatMap((pg) => pg.elements);
const byTag = (t: string) => all.find((e) => e.tag === t)!;
const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
const ga = readFileSync(new URL("../web/components/GaProps.svelte", import.meta.url), "utf8");

describe("v0.9 E493: several picked show what a device sets, (mixed) where they differ", () => {
  const three = ["P1-23", "P1-28", "P1-33"].map(byTag);
  test("KS-01's P1-23, P1-28 and P1-33: Colour (mixed) and Test terminal shown, though P1-28's device sets both", () => {
    expect(deviceSets(ks, three[1]!, "colour")).toBe("Rd");
    expect(deviceSets(ks, three[1]!, "testPin")).toBe(false);
    const rows = sharedRows(ks, three);
    const colour = rows.find((r) => r.id === paramId("colour"))!;
    expect(colour).toMatchObject({ mixed: true, value: "" });
    expect(colour.editor.kind).toBe("colour");
    expect(colour.why).toContain("Set on 2 of 3: 1 keeps its device's.");
    // Their test terminals agree (P1-28's device gives it none): shown, unticked, not mixed.
    const t = rows.find((r) => r.id === paramId("testPin"))!;
    expect(t).toMatchObject({ value: "0", editor: { kind: "tick" } });
    expect(t.mixed).toBeUndefined();
  });
  test("a change sets it on each whose own it is; the one whose device sets it keeps its device's", () => {
    const p = clone(ks);
    const sel = ["P1-23", "P1-28", "P1-33"].map((t) => p.pages.flatMap((pg) => pg.elements).find((e) => e.tag === t)!);
    const owns = sel.filter((el) => deviceSets(p, el, "colour") === undefined);
    expect(owns.map((e) => e.tag)).toEqual(["P1-23", "P1-33"]);
    // As Props' changeMany does it: skip one whose device sets it.
    expect(props).toContain("if (el && deviceSets(pr, el, key) !== undefined) continue;");
  });
  test("where every one takes it from its device it's read, their devices'", () => {
    const lit = byTag("P1-28");
    const p = clone(ks);
    const twin = clone(lit);
    twin.id = "twin";
    p.pages[0]!.elements.push(twin);
    const row = sharedRows(p, [lit, twin]).find((r) => r.id === paramId("colour"))!;
    expect(row).toMatchObject({ value: "Rd", editor: { kind: "read" }, from: "its device" });
    expect(row.shown).toContain("(their devices')");
  });
  test("the words: one kept, several kept, none", () => {
    expect(keptByDevices(2, 3)).toBe("Set on 2 of 3: 1 keeps its device's.");
    expect(keptByDevices(1, 3)).toBe("Set on 1 of 3: 2 keep their devices'.");
    expect(keptByDevices(3, 3)).toBe("");
    expect(keptByDevices(0, 3)).toBe("");
  });
});

describe("v0.9 E493's sweep: every setting a device can set, on every kind it reaches", () => {
  // Two parts of a kind, the second with a device that sets the field: the row is there, its device's value counted.
  const value = (d: (typeof DRIVES)[number]) => (d.type === "bool" ? true : d.type === "number" ? (d.max ?? 2) : d.field === "positions" ? "3" : d.field === "timing" ? (d.options?.[1]?.value ?? "off") : d.field === "made" ? "1:12" : "X");
  for (const d of DRIVES) {
    for (const sym of d.symbols) {
      test(`${d.label} on a ${sym}`, () => {
        const def = requireSymbol(sym);
        const p: Project = clone(ks);
        const params: Record<string, string | number | boolean> = {};
        // A timer's settings show only on a timer; an isolator's main NC poles only on a contactor.
        if (sym === "coil") params.type = "timer";
        if (d.field === "mainNc") params.function = "contactor";
        const mk = (id: string, device?: string): Element => ({ id, symbol: sym, at: [10, 10], rotation: 0, links: [], params: { ...params }, ...(device ? { device } : {}) }) as unknown as Element;
        const dev = { id: "dv", serial: "s", name: "D", maker: "", part: "", kind: d.kinds[0]!, w: 10, h: 10, d: 10, [d.field]: value(d) } as unknown as ProjectDevice;
        p.devices = [...(p.devices ?? []), dev];
        const a = mk("a");
        const b = mk("b", "dv");
        p.pages[0]!.elements.push(a, b);
        if (!def.params.some((x) => x.key === d.param && !x.hidden)) return;
        const rows = sharedRows(p, [a, b]);
        const row = rows.find((r) => r.id === paramId(d.param));
        const applies = def.params.find((x) => x.key === d.param)!;
        if (applies.when && !applies.when(a, p)) return;
        expect(row, `${d.param} on two ${sym}s, one with a device`).toBeTruthy();
        expect(deviceSets(p, b, d.param)).not.toBeUndefined();
        expect(row!.why ?? "").toContain("Set on 1 of 2: 1 keeps its device's.");
      });
    }
  }
});

describe("v0.9 E493 in Panel: a row one picked takes from its device is kept", () => {
  const own: GridRow = { id: "w", category: "Size", label: "Width", value: "45", editor: { kind: "number" } };
  const its: GridRow = { id: "w", category: "Size", label: "Width", value: "60", shown: "60 mm", editor: { kind: "read" }, from: "its device" };
  test("kept, (mixed), its editor the others'; the pane says how many a change reaches", () => {
    const m = gridMerged([[own], [its], [{ ...own, value: "45" }]]);
    expect(m.length).toBe(1);
    expect(m[0]).toMatchObject({ mixed: true, editor: { kind: "number" } });
    expect(m[0]!.why).toContain("Set on 2 of 3: 1 keeps its device's.");
    // Alike in value: not mixed.
    expect(gridMerged([[own], [{ ...its, value: "45", shown: "45 mm" }]])[0]!.mixed).toBeUndefined();
    // Every one their device's: read, as before.
    expect(gridMerged([[its], [its]])[0]!.editor.kind).toBe("read");
  });
  test("a change goes to each whose own row it is", () => {
    expect(ga).toContain('return !(own?.editor.kind === "read" && own.from === "its device");');
  });
});
