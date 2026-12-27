import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { billOfMaterials, terminalBlockSchedule } from "./schedules";
import { placedStrips, stripBlocks } from "./strips";
import { setBlocks } from "./ops";

// v0.9 E564 (as drafted): a schedule beside Terminal markers, *Terminal blocks*, with its own Export: a line a kind of
// block for the whole panel, in columns Code, Full name, Part number and Quantity; then the strips' other parts as the
// bill counts them, a line each. The bill keeps its lines too (E565).
const fresh = () => buildKs01(null).project as Project;
const ks = fresh();
const rows = terminalBlockSchedule(ks);
const blocks = rows.filter((r) => r.code);
const others = rows.filter((r) => !r.code);

describe("v0.9 E564: a schedule of terminal blocks of its own, for procurement", () => {
  test("a line a kind of block, its code and its full name, in its codes' order, then the strips' other parts", () => {
    expect(blocks.length).toBeGreaterThan(10);
    // Blocks first, every one with a code; then none.
    const firstOther = rows.findIndex((r) => !r.code);
    expect(rows.slice(firstOther).every((r) => !r.code)).toBe(true);
    for (const r of blocks) expect(r.code).toMatch(/^[PS]-\dL-\dC-[\d.]+-[A-Z/+]+-[A-Z]+$/);
    expect(blocks).toEqual(expect.arrayContaining([expect.objectContaining({ code: "P-1L-2C-2.5-FT-BE", words: "Push-in, feed-through, 2.5 mm², beige" }), expect.objectContaining({ code: "S-2L-2C-4-FU/FT-BE", words: "Screw, fused / feed-through, 4 mm², beige" })]));
    const codes = blocks.map((r) => r.code);
    expect(codes).toEqual([...codes].sort((a, b) => a.localeCompare(b, "en", { numeric: true })));
    // One line a kind.
    expect(new Set(blocks.map((r) => `${r.code}|${r.words}|${r.part}`)).size).toBe(blocks.length);
  });

  test("its quantities the panel's: every block on every rail counted once", () => {
    const laid = placedStrips(ks).filter((ps) => ps.page.ga).reduce((a, ps) => a + ps.pieces.filter((p) => p.kind === "block").length, 0);
    expect(blocks.reduce((a, r) => a + r.quantity, 0)).toBe(laid);
  });

  test("the strips' other parts as the bill counts them, in the drafted order", () => {
    const order = [/^End bracket,/, /^End plate\b/, /^Partition plate,/, /^Group marker,/, /^Jumper,/, /cover/i, /^Terminal marker,/];
    const ranks = others.map((r) => order.findIndex((re) => re.test(r.words)));
    expect(ranks.every((x) => x >= 0)).toBe(true);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    for (const re of [/^End bracket,/, /^End plate\b/, /^Partition plate,/, /^Group marker,/, /^Jumper,/, /^Terminal marker,/]) expect(others.some((r) => re.test(r.words))).toBe(true);
    // No fuse holder since v0.9 E574.
    expect(others.some((r) => /Fuse holder/.test(r.words))).toBe(false);
    // Each as many as the bill has, across its surfaces.
    const bill = billOfMaterials(ks);
    for (const r of others) expect(r.quantity).toBe(bill.filter((b) => b.item === r.words).reduce((a, b) => a + b.quantity, 0));
  });

  test("a block with a part number given is a line of its own, its number in its column", () => {
    const p = fresh();
    const ps = placedStrips(p).find((q) => q.rs.strip === "X19")!;
    const b = stripBlocks(ps.rs)[0]!;
    setBlocks(p, ps.page.id, ps.rail.id, "X19", [b.id], { part: "TB-0001" });
    const r = terminalBlockSchedule(p).find((x) => x.part === "TB-0001")!;
    expect(r).toMatchObject({ quantity: 1 });
    expect(r.code).not.toBe("");
  });

  test("the bill keeps its lines (E565)", () => {
    expect(billOfMaterials(ks).some((r) => r.item === "Push-in, feed-through, 2.5 mm², beige")).toBe(true);
  });

  test("Schedules: Terminal blocks beside Terminal markers, its grid and its own Export", () => {
    const dlg = readFileSync(new URL("../web/components/SchedulesDialog.svelte", import.meta.url), "utf8");
    expect(dlg).toContain('{ key: "termblocks", name: "Terminal blocks"');
    expect(dlg.indexOf('key: "termblocks"')).toBeLessThan(dlg.indexOf('key: "termmarkers"'));
    expect(dlg).toContain('const TERM_BLOCK_COLS: [keyof (typeof termBlocks)[number], string][] = [["code", "Code"], ["words", "Full name"], ["part", "Part number"], ["quantity", "Quantity"]];');
    expect(dlg).toContain("download(`${base} terminal blocks.csv`, toCsv(termBlocks, TERM_BLOCK_COLS))}>Export</button>");
    expect(dlg).toContain('<SchedGrid cols={TERM_BLOCK_COLS} parts={[{ key: "tb", rows: termBlocks }]} label="Terminal blocks"');
  });
});
