import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, type PackPage } from "./buildpack";
import { panelPlates } from "./ga";
import type { Project } from "./model";
import { footOf, PACK_MIN_K, PACK_TOP, PACK_WHERE, whereAtFoot, wherePlace } from "./packpages";
import { isPiece, KEY_AT, PACK_HEAD, packDetails, packTitle, PIECE_PAGE, PIECE_SPLIT, pageSplit, pieceFrame, readable, tableFoot } from "./packplace";
import { layTable, TABLE } from "./packtable";
import { exportDetails } from "./titleblock";
import { textWidth } from "./textwidth";

/**
 * v0.9 E932 (ruled 1 Jan 2027, 20:33 to 20:50): no piece is drawn smaller than 1:12, on any page of the pack, on a panel to
 * 2200 high with a section 1600 wide. "I don't want to have excessive page creation, but a non-readable or messy layout is
 * worse that a large layout needing an additional page etc." His sketch: the title over the lists alone, the piece with
 * the page's whole height.
 */
const all: [string, Project][] = [...([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]): [string, Project] => [n, b(null).project]), ["the largest", buildLargest()]];
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const pieces = (n: string) => packs.get(n)!.filter(isPiece);
const said = (q: PackPage) => `${q.title} · ${q.of}`;

describe("v0.9 E932: every piece large enough to read", () => {
  test("the largest panel: a door 800 by 2200, a backplate 1600 by 2200, each whole on its pages at 1:12 or larger", () => {
    const p = all.at(-1)![1];
    expect(panelPlates(p).map((x) => [x.ga!.enclosure.w, x.ga!.enclosure.h])).toEqual([[1000, 2200], [1600, 2200]]);
    const pages = pieces("the largest");
    expect(new Set(pages.map((q) => q.title.replace(" (continued)", "")))).toEqual(new Set(["Mark out", "Drill and cut", "Rail, trunking and what's screwed down", "Rail and trunking", "Screwed down", "Fit"]));
    for (const q of pages) {
      expect([said(q), 1 / pieceFrame(q).k <= 12]).toEqual([said(q), true]);
      // Not a part of it: cut in two, a door's hard to read as one.
      expect([said(q), q.view]).toEqual([said(q), undefined]);
    }
  });
  test("and every page of every example", () => {
    for (const [name] of all) for (const q of pieces(name)) expect([name, said(q), readable(q)]).toEqual([name, said(q), true]);
    // CP-02's door, 1800 high: 1:11 on its marking out before, and no smaller than 1:10 now.
    for (const q of pieces("CP-02").filter((x) => x.of.startsWith("Door"))) expect([said(q), 1 / pieceFrame(q).k <= 10.5]).toEqual([said(q), true]);
  });
  // One place for both on every page since v0.9 E935: the table's width is the one width, and what has no room goes on.
  test("each piece in its own part of the page: past its table, clear of the page's edges, its figures with it", () => {
    for (const [name] of all) for (const q of pieces(name)) {
      const f = pieceFrame(q);
      const at = [name, said(q)];
      expect([...at, pageSplit(q)]).toEqual([...at, PIECE_SPLIT]);
      expect([...at, f.x >= PIECE_SPLIT + PIECE_PAGE.gap, f.x + f.view.w * f.k <= PIECE_PAGE.right + 1e-6, f.y >= PIECE_PAGE.top, f.y + f.view.h * f.k <= PIECE_PAGE.foot + 1e-6]).toEqual([...at, true, true, true, true]);
      // As large as that allows: it reaches the foot, or both its sides.
      const round = { l: f.x - PIECE_SPLIT - PIECE_PAGE.gap, r: PIECE_PAGE.right - f.x - f.view.w * f.k };
      expect([...at, PIECE_PAGE.foot - f.y - f.view.h * f.k < 0.01 || round.l + round.r < 45]).toEqual([...at, true]);
    }
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => !isPiece(x))) expect([name, said(q), pageSplit(q)]).toEqual([name, said(q), undefined]);
  });
  test("its table ends before it, and over Where you are and the key at the page's foot", () => {
    expect([TABLE.x + TABLE.w < PIECE_SPLIT, KEY_AT.x > TABLE.x + PACK_WHERE.w, KEY_AT.x + KEY_AT.w]).toEqual([true, true, TABLE.x + TABLE.w]);
    for (const [name] of all) for (const q of pieces(name)) expect([name, said(q), layTable(q).foot <= tableFoot(q) + 1e-6, tableFoot(q) < footOf()]).toEqual([name, said(q), true, true]);
  });
});

describe("v0.9 E932: one head for every page", () => {
  const pack = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
  const head = readFileSync(new URL("../web/components/PackHead.svelte", import.meta.url), "utf8");
  // "ah we will loose consistency across layout sheets and terminal sheets -- but I'd suggest it's neccessary as quality and
  // functionality of output is more vital" (20:50): its title, its initials and its details are where they are on every page.
  test("the title, Initial when done and the details at the one place on every page; over the lists alone beside a piece", () => {
    // Its front page's too since v0.9 E958 (the other exports' head before, as it has no step).
    expect(pack.match(/<PackHead /g)!.length).toBe(2);
    expect(pack).not.toContain("ExportHead");
    expect(head).toContain('x2={split ?? width - 5}');
    expect(head).toContain('{#if split}<line x1={split} y1="5" x2={split} y2="205" />{/if}');
    expect(PACK_HEAD.box.x + PACK_HEAD.box.w).toBeLessThan(PIECE_SPLIT);
    expect(PACK_HEAD.x + PACK_HEAD.room).toBeLessThan(PACK_HEAD.box.x - 2);
  });
  test("a title on one line as large as it goes, or on two, broken where a reader would", () => {
    expect(packTitle("Step 10 · Mark out the door")).toEqual({ lines: ["Step 10 · Mark out the door"], size: 5 });
    expect(packTitle("Step 38 · Screwed down on backplate C2").lines).toEqual(["Step 38 · Screwed down", "on backplate C2"]);
    expect(packTitle("Step 32 · Rail and trunking on backplate C2 (continued)").lines).toEqual(["Step 32 · Rail and trunking", "on backplate C2 (continued)"]);
    expect(packTitle("Step 69 · On rail 1, on backplate C1: terminal strip X30").lines).toEqual(["Step 69 · On rail 1,", "on backplate C1: terminal strip X30"]);
  });
  // "based on the length that it's come out at, you could actually fit that back in the top bar under everything … More
  // consistent there, being tucked out of the way rather than being muddled with the drawing details" (22:22).
  test("the set's details in the head, under everything in it, and nothing of a page's own below the border or behind them", () => {
    const { one, two, size } = PACK_HEAD.details;
    expect(head).toContain("y={details.lines.length > 1 ? PACK_HEAD.details.two[i] : PACK_HEAD.details.one} font-size={details.size}");
    // Under the second line of a title, the page, and the words under the initials' box; over the head's rule, which is as
    // far down on every page, one line or two (v0.9 E942), and clear of what's said over a table.
    const words = PACK_HEAD.box.y + PACK_HEAD.box.h + 2.2;
    for (const top of [one, two[0]]) expect([top - size * 0.75 > words, top - size * 0.75 > 19.2 + 0.6]).toEqual([true, true]);
    expect([two[1] - size * 0.75 > two[0] + 0.6, Math.max(one, two[1]) + 0.6 < PACK_HEAD.h, PACK_HEAD.h < PACK_TOP - 1.8 - 1.5]).toEqual([true, true, true]);
    // The foot they had is the tables': down to the border, 205.
    expect(footOf()).toBe(203);
  });
  test("where you are, at a page's foot, ends inside its border: the bottom's word is under its strip", () => {
    const seen = new Set<string | undefined>();
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.where)) {
      const w = q.where!;
      const at = wherePlace(w);
      const ends = whereAtFoot(w) + PACK_WHERE.head + 2 + at.h + (at.under ? (w.strip === "bottom" ? 7 : 3.8) + 0.6 : 0);
      expect([name, said(q), ends <= 204]).toEqual([name, said(q), true]);
      seen.add(w.strip);
    }
    expect([...seen].sort()).toEqual(["bottom", "left", "right", "top", undefined]);
  });
  test("they're on one line, or wrapped onto two between one and the next (v0.9 E942), each plain or said by what it is", () => {
    const narrow = PIECE_SPLIT - PACK_HEAD.x - 3;
    const ks = exportDetails(all[0]![1], new Date(2027, 0, 1));
    expect(packDetails(ks, 270)).toEqual({ lines: ["Kitchen sink · KS-01 TEST PANEL · Example Client · Revision H · Serial no. 100-2026-005 · Exported 01/01/2027"], size: 2.2 });
    for (const [name, p] of all) for (const room of [narrow, 270]) {
      const { lines, size } = packDetails(exportDetails(p, new Date()), room);
      for (const l of lines) expect([name, textWidth(l, size) <= room + 1e-6, size >= 1.8]).toEqual([name, true, true]);
    }
    // A job's own names, longer than the examples': all of them, at the full size, on two lines; the table no wider for them.
    const job = (project: string, client: string) => [{ label: "Project", value: project }, { label: "Date exported", value: "01/01/2027" }, { label: "Panel", value: "AHU-01 AND AHU-02 CONTROL PANEL" }, { label: "Client", value: client }, { label: "Revision", value: "B" }, { label: "Serial no.", value: "100-2026-005" }];
    expect(packDetails(job("Example Hospital, Phase Two", "Example Contractor Ltd"), narrow)).toEqual({ lines: ["Example Hospital, Phase Two · AHU-01 AND AHU-02 CONTROL PANEL", "Example Contractor Ltd · Revision B · Serial no. 100-2026-005 · Exported 01/01/2027"], size: 2.2 });
    // Longer than two lines take, a name is cut short, the longest first; which panel's and which issue's never.
    const long = packDetails(job("The Refurbishment of a Very Large Building With a Long Name and a Longer One After It, Phase Two of Four, Second Floor Plant Rooms and the Roof Over Them", "A Client With a Long Name Limited"), narrow);
    expect(long.lines.length).toBe(2);
    expect(long.lines.join(" · ")).toMatch(/^The .*… · AHU-01 AND AHU-02 CONTROL PANEL · A Client.* · Revision B · Serial no\. 100-2026-005 · Exported 01\/01\/2027$/);
    for (const l of long.lines) expect(textWidth(l, long.size)).toBeLessThanOrEqual(narrow + 1e-6);
  });
});
