// v0.9 E411 (2 of 3): Design's Parts and Schedules read the rail (ruled 13:27 to 17:28). A strip's row says how many of
// its numbers are placed (X1 · 15 of 17 placed, rail 5), with Terminals…; the Terminals schedule adds each number's block
// and connection; the bill counts markers, group markers and fuse holders, exotic not marked (V24).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { stripPlacedSaid, stripsPlaced } from "./termtable";
import { TERMINAL_COLS, billOfMaterials, terminalSchedule } from "./schedules";
import { placedStrips, stripBom } from "./strips";
import { ownNumbers } from "./ownnumbers.testkit";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = () => ownNumbers((buildKs01(null) as { project: Project }).project);

describe("v0.9 E411: Design's Parts, a row a strip", () => {
  test("how many of its numbers are placed, and the rail it's on", () => {
    const p = ks();
    const said = Object.fromEntries(stripsPlaced(p).map((s) => [s.strip, stripPlacedSaid(s)]));
    expect(said).toMatchObject({ X0: "28 of 32 placed, rail 3", X5: "11 of 11 placed, rail 4", X22: "7 of 7 placed, rail 10", X12: "0 of 7 placed, on no rail" });
    expect(said.X19).toBe("4 of 4 placed, rail 9");
  }, 120000);
  test("on two rails, both said", () => {
    expect(stripPlacedSaid({ strip: "X1", numbers: 17, placed: 15, rails: [3, 5].map((no) => ({ no }) as never) })).toBe("15 of 17 placed, rails 3 and 5");
  });
  test("the grid (v0.9 E473, E705): a row each, *Terminal strip* its kind, no device in its device's place; its page with Terminals…", () => {
    const list = src("../web/components/DevicesView.svelte");
    expect(list).toContain('kind: { text: "Terminal strip" }, label: { text: stripPlacedSaid(st) }');
    expect(list).toContain('device: { text: "", ghost: "–", title: "No device: its blocks are set up in the Terminals window" }');
    const page = src("../web/components/PartPage.svelte");
    expect(page).toContain('<span class="pt-sub">Terminal strip · {stripPlacedSaid(s)}</span>');
    expect(page).toContain("editor.openStrips(s.rails[0]?.page.id ?? \"\", s.rails[0]?.rail.id ?? \"\", s.strip)");
  });
});

describe("v0.9 E411: the Terminals schedule, each number's block and connection", () => {
  test("its columns, the table's and the CSV's", () => {
    expect(TERMINAL_COLS.map(([, h]) => h)).toEqual(["Strip", "Terminal", "Block", "Connection", "Sheet-col", "Wire", "Internal", "External"]);
    const dlg = src("../web/components/SchedulesDialog.svelte");
    expect(dlg).toContain('table("terminals", terms, TERMINAL_COLS)');
    // The grid's columns, read only, since v0.9 E424: the same as the CSV's.
    expect(dlg).toContain('<SchedGrid cols={TERMINAL_COLS} parts={[{ key: "t", rows: terms }]}');
  });
  test("a number's block, its level on a block of two or three, and its connection; blank on none", () => {
    const p = ks();
    const by = Object.fromEntries(terminalSchedule(p).map((r) => [r.terminal, [r.block, r.connection]]));
    expect(by["1-68"]).toEqual(["10", "Field 1"]);
    expect(by["28-66"]).toEqual(["5, upper", "Field 1"]);
    expect(by["41-14"]).toEqual(["1, middle", "Field 1"]);
    expect(by["41-25A"]).toEqual(["4, lower", "Field 1"]);
    expect(by["35-11"]).toEqual(["", ""]);
  }, 120000);
});

describe("v0.9 E411: the bill, by setup and generic name (V19)", () => {
  test("a strip's markers by pitch, its group markers apart, and a fuse holder a fused level", () => {
    const p = ks();
    const bom = (s: string) => Object.fromEntries(placedStrips(p).filter((q) => q.rs.strip === s).flatMap((q) => stripBom(p, q.rs, q.pieces).map((l) => [l.what, l.n])));
    // X6's screw fused block of two levels at its body's 6.1 mm since v0.9 E561 (the fused row's 8 mm before), its markers too.
    expect(bom("X6")).toMatchObject({ "Terminal marker, 5.1 mm": 4, "Terminal marker, 6.1 mm": 2 });
    // No fuse holder since v0.9 E574: a fused block's holder is part of it.
    expect(bom("X6")["Fuse holder, for a fused terminal"]).toBeUndefined();
    expect(bom("X7")).toMatchObject({ "Group marker, 8 mm": 2, "Terminal marker, 6.1 mm": 4 });
    // Its fused blocks of two levels at their body's 5.1 mm since v0.9 E561 (6.1 mm from v0.9 E485), its markers too.
    expect(bom("X22")).toMatchObject({ "Terminal marker, 5.1 mm": 7 });
    expect(bom("X22")["Terminal marker, 6.1 mm"]).toBeUndefined();
    expect(bom("X0")["Group marker, 8 mm"]).toBeUndefined();
  }, 120000);
  test("on Schedules' bill, each counted with its strips in Tags; exotic isn't marked (V24)", () => {
    const p = ks();
    const rows = billOfMaterials(p);
    // Backplate C2's lines: a line a surface, and C1 has v0.9 E453's case on it, its own lines (below).
    const row = (item: string, sheet = "Backplate C2") => rows.find((r) => r.item === item && r.sheet === sheet);
    // No fuse holder since v0.9 E574; its fuses by rating, as before.
    expect(rows.some((r) => /Fuse holder/.test(r.item))).toBe(false);
    expect(row("Group marker, 8 mm")).toMatchObject({ quantity: 2, tags: "X7" });
    // Three earth blocks on backplate C2 have none to start since v0.9 E449: X0's two and X5's first.
    // And since v0.9 E485 X0's fused block's markers at 6.1 mm; X22's four back at 5.1 mm since v0.9 E561, its fused
    // blocks of two levels at their body's width. X21 on two blocks since v0.9 E577 (one of four connections before), a marker each.
    expect(row("Terminal marker, 5.1 mm")?.quantity).toBe(54);
    expect(rows.some((r) => /exotic|usually to order/i.test(r.item))).toBe(false);
  }, 120000);
});
