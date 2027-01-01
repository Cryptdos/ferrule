/**
 * v0.9.x10 PR 4: E401 aligned with `v2-loose-b3.png` and `property-grid.png` (asked in chat, 24 Dec 2026, 13:21): each
 * number says what it does (v0.9 E101), and a block's terminal is picked on its page as in its cell.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { applyBlockRow, blockRows } from "./termpage";
import { stripNumbers } from "./termnums";
import { placedStrips, stripBlocks } from "./strips";
import { ownNumbers } from "./ownnumbers.testkit";

// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const fresh = () => ownNumbers(buildKs01(null).project);
const strip = (p: ReturnType<typeof fresh>, name: string) => placedStrips(p).find((q) => q.rs.strip === name)!;

describe("E401: each number says what it does (v0.9 E101, as v2-loose-b3.png lists it)", () => {
  test("its far ends on the field side, or on the panel side; nothing where it'd only say its potential again", () => {
    const p = fresh();
    const said = (s: string) => Object.fromEntries(stripNumbers(p, s).map((n) => [n.tag, n.does ?? ""]));
    expect(said("X19")["41-9"]).toBe("P41-9:S");
    expect(said("X0")["1-51"]).toBe("U1-51:1 · Fault");
    expect(said("X22")["41-10"]).toBe("");
    // Both sides and where it's drawn, for hover.
    expect(stripNumbers(p, "X19").find((n) => n.tag === "41-9")!.doesAll).toBe("panel: 24V 3 · field: P41-9:S · drawn 41 · 9");
  });
});

describe("E404: a block's terminal picked on its page as in its cell (property-grid.png, v2-loose-b3.png)", () => {
  test("a drop-down of the strip's numbers, unplaced first, with what each does; free takes it off", () => {
    const p = fresh();
    const x19 = strip(p, "X19");
    const b = stripBlocks(x19.rs)[0]!;
    const rows = blockRows(p, x19, b, 9);
    const lower = b.levels.length - 1;
    const on = rows.find((r) => r.id === `L${lower}.on`)!;
    expect([on.label, on.editor.kind, on.shown]).toEqual(["Terminal", "select", "41-19 · P41-19:S"]);
    const opts = (on.editor as { options: { value: string; label: string }[] }).options;
    expect(opts[0]).toEqual({ value: "", label: "free" });
    expect(opts[1]!.label).toBe("41-19 · P41-19:S");
    // Taken off, then put back, as its cell does it.
    const id = b.levels[lower]!.on!;
    applyBlockRow(p, x19.page.id, x19.rail.id, "X19", [b.id], `L${lower}.on`, "");
    expect(b.levels[lower]!.on).toBeUndefined();
    applyBlockRow(p, x19.page.id, x19.rail.id, "X19", [b.id], `L${lower}.on`, id);
    expect(b.levels[lower]!.on).toBe(id);
    expect(() => applyBlockRow(p, x19.page.id, x19.rail.id, "X19", [b.id, stripBlocks(x19.rs)[1]!.id], `L${lower}.on`, id)).toThrow(/Pick one block/);
  });
});
