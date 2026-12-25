import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { clearParams, updateElement } from "./ops";
import { placedStrips } from "./strips";
import { BLOCK_RESETS, blockRows, resetBlockRow } from "./termpage";

// v0.9 E437 (ruled 15:37, as suggested): the squares at a row's right go. A setting from elsewhere (its device, its
// strip) reads faint; with its row picked, the pane under the grid says where it comes from, with Reset where it's set here.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const grid = web("PropGrid.svelte");

describe("v0.9 E437: no squares; faint from elsewhere, said in the pane, Reset where it's set here", () => {
  test("the grid draws no mark at a row's right; a setting from elsewhere reads faint", () => {
    expect(grid).not.toContain('class="mark"');
    expect(grid).not.toContain("markOf");
    expect(grid).toContain("grid-template-columns: minmax(90px, 40%) 1fr;");
    expect(grid).toContain("class:faint={fromElsewhere(r)}");
  });
  test("the pane says where it comes from, or that it's set here with Reset where the caller can put it back", () => {
    expect(grid).toContain('{#if fromElsewhere(pickedRow)}<p class="from">From {pickedRow.from}</p>');
    expect(grid).toContain('class="reset" title="Put it back to what it would be if it weren\'t set here" onclick={() => onreset?.(pickedRow.id)}>Reset</button>');
    expect(web("Props.svelte")).toContain("onreset={reset}");
    expect(web("TerminalsWindow.svelte")).toContain("canReset={(r) => BLOCK_RESETS.has(r.id)}");
  });
  test("a part's setting set here is taken off by Reset: back to its kind's default, not set any more", () => {
    const { project } = buildKs01(null);
    const pg = project.pages.find((p) => p.elements.some((e) => e.symbol === "lamp" && !e.device))!;
    const lamp = pg.elements.find((e) => e.symbol === "lamp" && !e.device)!;
    updateElement(project, pg.id, lamp.id, { params: { colour: "Rd" } });
    expect(lamp.params.colour).toBe("Rd");
    clearParams(project, pg.id, lamp.id, ["colour"]);
    expect(lamp.params.colour).toBeUndefined();
  });
  test("a block's size, connection or colour set here goes back to its strip's", () => {
    const { project } = buildKs01(null);
    const ps = placedStrips(project)[0]!;
    const b = ps.pieces.find((p) => p.kind === "block" && p.piece?.kind === "block")!.piece!;
    if (b.kind !== "block") throw new Error("no block");
    expect([...BLOCK_RESETS]).toEqual(["size", "connection", "colour"]);
    const blk = () => placedStrips(project).find((q) => q.rs.strip === ps.rs.strip)!.rs.pieces.find((x) => x.kind === "block" && x.id === b.id)! as typeof b;
    resetBlockRow(project, ps.page.id, ps.rail.id, ps.rs.strip, [b.id], "colour");
    expect(blk().colour).toBeUndefined();
    expect(blockRows(project, placedStrips(project).find((q) => q.rs.strip === ps.rs.strip)!, blk(), 1).find((r) => r.id === "colour")!.from).toBe("the strip's");
  });
});
