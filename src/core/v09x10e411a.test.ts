// v0.9 E411 (1 of 3): Draft reads the rail (ruled 13:27 to 17:28). A terminal's number, strip and Function (Type renamed,
// V1) stay Draft's; Split strip after this terminal goes; a terminal's Properties get Terminals…; renumbering changes
// markers only; nothing feeds back into Draft from the window (13:32), so there's no Update Draft.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Element, Project } from "./model";
import * as ops from "./ops";
import { getSymbol } from "./symbols";
import { numberSeats, placedStrips } from "./strips";
import { renumber } from "./renumber";
import { displayTag } from "./tags";
import { ownNumbers } from "./ownnumbers.testkit";

const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
// Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns these tests read.
const ks = () => ownNumbers((buildKs01(null) as { project: Project }).project);

describe("v0.9 E411: Draft's terminal", () => {
  test("its Function, as Type was: Terminal, Fused, Disconnect, Earth", () => {
    const f = getSymbol("terminal")!.params!.find((q) => q.key === "function")!;
    expect(f.label).toBe("Function");
    expect(f.options!.map((o) => o.value)).toEqual(["plain", "fuse", "disconnect", "earth"]);
  });
  test("Split strip after this terminal goes, with its window and its ops", () => {
    const props = src("../web/components/Props.svelte");
    expect(props).not.toContain("Split strip after this terminal</button>");
    expect(props).not.toContain("splitProblem");
    expect(existsSync(new URL("../web/components/SplitStripDialog.svelte", import.meta.url))).toBe(false);
    expect(src("../web/editor.svelte.ts")).not.toContain("splitting:");
    expect("splitStrip" in ops).toBe(false);
    expect("splitProblem" in ops).toBe(false);
    expect("stripSplitNames" in ops).toBe(false);
  });
  test("Terminals… in its Properties: the window on its block, else its strip's rail, else asking for a rail", () => {
    const props = src("../web/components/Props.svelte");
    expect(props).toContain("seat ? editor.openStrips(seat.page.id, seat.rail.id, seat.rs.strip) : laid ? editor.openStrips(laid.page.id, laid.rail.id, strip) : editor.openStrips(\"\", \"\", strip)");
    // Its row, *Its block* (v0.9 E414: the grid's).
    expect(props).toContain('add({ id: "termBlock", category: "Strip", label: "Its block", value: seat ? `${seat.rs.strip}, block ${seat.no}');
    const win = src("../web/components/TerminalsWindow.svelte");
    expect(win).toContain("{on.strip} isn't laid on a rail yet: pick a rail, then <strong>Lay a strip here…</strong>.");
    expect(win).toContain("editor.openStrips(r.page, r.rail, on?.strip ?? \"\")");
  });
  test("nothing in the window writes back to Draft (13:32): Draft is the data driver", () => {
    const win = src("../web/components/TerminalsWindow.svelte");
    expect(win).not.toMatch(/updateElement|setElementParams|updateElementAnywhere/);
    expect(win).not.toContain("Update Draft");
  });
});

describe("v0.9 E411: renumbering changes markers only", () => {
  test("a placed number renumbered: its block, level and connection kept, its marker reads the new number", () => {
    const p = ks();
    const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    const x21 = placedStrips(p).find((q) => q.rs.strip === "X21")!;
    const rails = JSON.stringify(placedStrips(p).map((q) => q.rs));
    const id = [...numberSeats(p)].find(([, s]) => s.rs.strip === "X21")![0];
    const t = els.get(id) as Element;
    const before = displayTag(t, p);
    const seat = numberSeats(p).get(id)!;
    // Moved two columns along its sheet and renumbered by sheet and column: a new number.
    t.pos = [t.pos[0] + 4, t.pos[1]];
    renumber(p);
    expect(displayTag(t, p)).not.toBe(before);
    expect(JSON.stringify(placedStrips(p).map((q) => q.rs))).toBe(rails);
    expect(numberSeats(p).get(id)).toMatchObject({ no: seat.no, level: seat.level, conn: seat.conn });
    expect(x21.rs.strip).toBe("X21");
  }, 120000);
});
