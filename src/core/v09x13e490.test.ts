/** v0.9.x13 PR 7: a terminal block's short code and its full description, wherever it's named (v0.9 E490). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { stripSteps } from "./buildpack";
import type { Project } from "./model";
import { billOfMaterials } from "./schedules";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { blockCode, blockTitle, blockWords } from "./termnames";
import { blockRows } from "./termpage";
import { tableRows } from "./termtable";

const ks = buildKs01(null).project;
const cp01 = buildCp01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E490: a block's short code, from its setup", () => {
  test("connection, levels, connections a level, size, its levels' functions upper first, colour", () => {
    expect(blockCode({ levels: [{ fn: "feed" }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("P-1L-2C-2.5-FT-BE");
    expect(blockCode({ levels: [{ fn: "disconnect" }, { fn: "feed" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("S-2L-2C-4-DI/FT-BE");
    expect(blockCode({ levels: [{ fn: "fuse" }] }, { connection: "push", size: 2.5, colour: "Bk" })).toBe("P-1L-2C-2.5-FU-BK");
    expect(blockCode({ levels: [{ fn: "feed", conns: 3 }] }, { connection: "push", size: 2.5, colour: "Be" })).toBe("P-1L-3C-2.5-FT-BE");
    expect(blockCode({ levels: [{ fn: "feed", conns: 4 }] }, { connection: "screw", size: 6, colour: "Gy" })).toBe("S-1L-4C-6-FT-GY");
    expect(blockCode({ levels: [{ fn: "earth" }] }, { connection: "screw", size: 2.5, colour: "GnYe" })).toBe("S-1L-2C-2.5-PE-GNYE");
    // An earth foot isn't a level of its own: after the levels' functions.
    expect(blockCode({ levels: [{ fn: "disconnect" }, { fn: "feed" }, { fn: "earth" }] }, { connection: "screw", size: 4, colour: "Be" })).toBe("S-2L-2C-4-DI/FT+PE-BE");
    expect(blockTitle({ levels: [{ fn: "fuse" }] }, { connection: "push", size: 2.5, colour: "Bk" })).toBe("P-1L-2C-2.5-FU-BK · Fused, push-in, 2.5 mm², black");
  });
});

describe("v0.9 E490: shown wherever a block is named", () => {
  test("the Terminals window: each block's row has its code, and its words for the hover; its page says both, read only", () => {
    const x31 = strip(ks, "X31");
    const rows = tableRows(ks, x31).filter((r) => r.kind === "block");
    expect(rows.map((r) => r.code)).toEqual(["P-1L-3C-2.5-FT-BE", "P-1L-4C-2.5-FT-BE", "P-1L-3C-2.5-DI-BE", "P-2L-2C-2.5-FT/FT-BE", "P-2L-2C-4-FT/FT-BE", "P-2L-2C-2.5-DI/FT-BE", "P-2L-2C-2.5-FU/FT-BK", "P-3L-2C-2.5-FT/FT/FT-BE", "P-2L-2C-4-DI/FT+PE-BE"]);
    expect(rows[0]!.words).toBe("Feed-through, push-in, 2.5 mm², 3 connections, two on the field side, beige");
    const page = blockRows(ks, x31, stripBlocks(x31.rs)[6]!, 1);
    expect(page.find((r) => r.id === "code")).toMatchObject({ value: "P-2L-2C-2.5-FU/FT-BK", editor: { kind: "read" }, category: "The block it comes to" });
    expect(page.find((r) => r.id === "words")).toMatchObject({ value: "Fused / Feed-through, push-in, 2.5 mm², black", editor: { kind: "read" } });
    const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");
    // Onto the next line whole where the column's narrow: a break before it, the chip itself unbroken.
    expect(win).toContain(`{#if r.code}<wbr /><span class="code" title="{r.words} (v0.9 E490: its short code, worked out from its setup)">{r.code}</span>{/if}`);
    expect(win).toMatch(/\.code \{\n    display: inline-block;/);
  });
  test("the pack: every block's line and pick list line its code first, then its words", () => {
    const st = stripSteps(cp01, strip(cp01, "X1"))[0]!;
    expect(st.lines.find((l) => l.marker === "10-6")!.what).toBe("S-1L-2C-2.5-FU-BK · Fused, screw, 2.5 mm², black: marker in, click it on, a 5×20 mm 500 mA fuse in");
    expect(st.pick!.slice(0, 2).map((r) => `${r.n} × ${r.what}`)).toEqual(["3 × S-1L-2C-2.5-FU-BK · Fused, screw, 2.5 mm², black", "6 × S-1L-2C-2.5-FT-BE · Feed-through, screw, 2.5 mm², beige"]);
    for (const l of st.lines.filter((x) => x.marker)) expect(l.what).toMatch(/^[PS]-\dL-\dC-[\d.]+-[A-Z/+]+-[A-Z]+ · /);
  });
  test("the bill: each block's line its code first, then its generic name", () => {
    const blocks = billOfMaterials(cp01).filter((r) => r.item.includes("Terminal block"));
    expect(blocks.map((r) => r.item)).toEqual(
      expect.arrayContaining(["S-1L-2C-2.5-FT-BE · Terminal block, screw, 2.5 mm², feed-through", "S-1L-2C-2.5-FU-BK · Terminal block, screw, 2.5 mm², fuse, black", "S-1L-2C-2.5-PE-GNYE · Terminal block, screw, 2.5 mm², earth (PE), green and yellow"]),
    );
    for (const r of blocks) expect(r.item).toMatch(/^[PS]-\dL-\dC-[\d.]+-[A-Z/+]+-[A-Z]+ · Terminal block, /);
    // Its words agree with its code: the same setup.
    const b = stripBlocks(strip(cp01, "X1").rs)[0]!;
    expect(blockWords(b, { connection: "screw", size: 2.5, colour: "Bk" })).toBe("Fused, screw, 2.5 mm², black");
  });
});
