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
import { footOf, listColumns, listRoom, listTall, PACK_LIST, PACK_MIN_K, PACK_TOP, PACK_WHERE, pageKey, sideKey, whereAtFoot, wherePlace, WIDE } from "./packpages";
import { OVER_WHERE, PACK_HEAD, PACK_SPLIT, packDetails, packTitle, pageSplit, PIECE_PAGE, pieceFrame, pieceKey, pieceKind, readable, whereUnder, wideFoot } from "./packplace";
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
const pieces = (n: string) => packs.get(n)!.filter((q) => pieceKind(q));
const said = (q: PackPage) => `${q.title} · ${q.of}`;

describe("v0.9 E932: every piece large enough to read", () => {
  test("the largest panel: a door 800 by 2200, a backplate 1600 by 2200, each whole on its pages at 1:12 or larger", () => {
    const p = all.at(-1)![1];
    expect(panelPlates(p).map((x) => [x.ga!.enclosure.w, x.ga!.enclosure.h])).toEqual([[1000, 2200], [1600, 2200]]);
    const pages = pieces("the largest");
    expect(new Set(pages.map((q) => pieceKind(q)))).toEqual(new Set(["wide", "marks", "drill", "table", "fit"]));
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
  test("each piece in its own part of the page: past its lists, clear of the page's edges, its figures with it", () => {
    for (const [name] of all) for (const q of pieces(name)) {
      const f = pieceFrame(q);
      const split = pageSplit(q)!;
      const at = [name, said(q)];
      expect([...at, f.x >= split + PIECE_PAGE.gap, f.x + f.view.w * f.k <= PIECE_PAGE.right + 1e-6, f.y >= PIECE_PAGE.top, f.y + f.view.h * f.k <= PIECE_PAGE.foot + 1e-6]).toEqual([...at, true, true, true, true]);
      // As large as that allows: it reaches the foot, or both its sides.
      const round = { l: f.x - split - PIECE_PAGE.gap, r: PIECE_PAGE.right - f.x - f.view.w * f.k };
      expect([...at, PIECE_PAGE.foot - f.y - f.view.h * f.k < 0.01 || round.l + round.r < 45]).toEqual([...at, true]);
    }
  });
  test("a list gives way to its piece: no second column, and no Where you are beside it, that takes it below the scale", () => {
    for (const [name] of all) for (const q of pieces(name)) {
      const split = pageSplit(q)!;
      const kind = pieceKind(q);
      const at = [name, said(q), split];
      if (split === PACK_SPLIT.two || split === PACK_SPLIT.beside) expect([...at, pieceFrame(q).k >= PACK_MIN_K]).toEqual([...at, true]);
      if (kind === "fit") expect([...at, split === PACK_SPLIT.two]).toEqual([...at, q.fit!.lines.some((l) => l.col === 1)]);
      if (kind === "wide") {
        // Where you are under the list wherever it goes there: its piece has the more of the page for it.
        expect([...at, split === PACK_SPLIT.under, whereUnder(q)]).toEqual([...at, wideFoot(q) <= OVER_WHERE, wideFoot(q) <= OVER_WHERE]);
        expect(wideFoot(q)).toBeLessThanOrEqual(203);
      }
      if (kind === "marks") {
        const key = pageKey(q);
        const { cols, fits } = listColumns(q.list!, key.marks.length + key.forms.length);
        expect([...at, fits, split === PACK_SPLIT.two]).toEqual([...at, true, cols[1].length > 0]);
      }
    }
    // Rail and trunking on the widest plate: over two pages rather than beside Where you are, at 1:16.
    const runs = pieces("the largest").filter((q) => q.fitRuns && q.of === "Backplate C2+3");
    expect(runs.length).toBe(2);
    expect(1 / pieceFrame(runs[0]!, PACK_SPLIT.beside).k).toBeGreaterThan(15);
  });
  test("every list ends before its piece starts", () => {
    const right = { marks: PACK_LIST.x + PACK_LIST.w, two: PACK_LIST.x + 2 * PACK_LIST.w + PACK_LIST.gap, wide: WIDE.x + WIDE.w, beside: WIDE.side + WIDE.sideW };
    expect([right.marks < PACK_SPLIT.one, right.two < PACK_SPLIT.two, right.wide < PACK_SPLIT.under, right.beside < PACK_SPLIT.beside]).toEqual([true, true, true, true]);
  });
  test("figures round a tall piece leave out their checks before they take it below the scale, and the key with them", () => {
    const pages = pieces("the largest").filter((q) => q.runs && pieceKind(q) !== "marks");
    expect(pages.some((q) => !pieceFrame(q).checks)).toBe(true);
    for (const [name] of all) for (const q of pieces(name).filter((x) => x.runs && pieceKind(x) !== "marks")) {
      const key = pieceKey(q).forms.some((f) => f.short === "(127)");
      expect([name, said(q), key]).toEqual([name, said(q), pieceFrame(q).checks]);
      if (name !== "the largest") expect([name, said(q), key]).toEqual([name, said(q), true]);
    }
  });
  test("a short list that fills its column has its key under Where you are, clear of the piece and of the foot", () => {
    for (const [name] of all) for (const q of pieces(name).filter((x) => pieceKind(x) === "marks")) {
      const key = pageKey(q);
      const list = listColumns(q.list!, key.marks.length + key.forms.length);
      if (!list.keyIn || list.cols[1].length) continue;
      const tall = sideKey(key, PACK_SPLIT.one - 96).tall;
      expect([name, said(q), PACK_TOP + 47 + tall < 203]).toEqual([name, said(q), true]);
    }
    expect(listRoom(0).first).toBeGreaterThan(36 * listTall({ lines: [{ what: "x" }] }));
  });
});

describe("v0.9 E932: one head for every page", () => {
  const pack = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
  const head = readFileSync(new URL("../web/components/PackHead.svelte", import.meta.url), "utf8");
  // "ah we will loose consistency across layout sheets and terminal sheets -- but I'd suggest it's neccessary as quality and
  // functionality of output is more vital" (20:50): its title, its initials and its details are where they are on every page.
  test("the title, Initial when done and the details at the one place on every page; over the lists alone beside a piece", () => {
    expect(pack.match(/<PackHead /g)!.length).toBe(1);
    expect(pack.match(/<ExportHead /g)!.length).toBe(1); // The front page's, which has no step.
    expect(head).toContain('x2={split ?? width - 5}');
    expect(head).toContain('{#if split}<line x1={split} y1="5" x2={split} y2="205" />{/if}');
    expect(PACK_HEAD.box.x + PACK_HEAD.box.w).toBeLessThan(Math.min(...Object.values(PACK_SPLIT)));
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
    expect(head).toContain("y={PACK_HEAD.details} font-size={details.size}");
    // Under the second line of a title, the page, and the words under the initials' box; over the head's rule.
    const words = PACK_HEAD.box.y + PACK_HEAD.box.h + 2.2;
    expect([PACK_HEAD.details - 2.2 * 0.75 > words, PACK_HEAD.details - 2.2 * 0.75 > 19.2 + 0.6, PACK_HEAD.details + 0.6 < PACK_HEAD.h, PACK_HEAD.h < PACK_TOP - 4]).toEqual([true, true, true, true]);
    // The foot they had is the lists': down to the border, 205.
    expect(footOf()).toBe(203);
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.fit)) for (const l of q.fit!.lines) expect([name, said(q), l.line.y + l.line.tall <= 203]).toEqual([name, said(q), true]);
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
  test("they're on one line, each plain or said by what it is, clear of the piece", () => {
    const narrow = Math.min(...Object.values(PACK_SPLIT)) - PACK_HEAD.x - 3;
    const ks = exportDetails(all[0]![1], new Date(2027, 0, 1));
    expect(packDetails(ks, 270)).toEqual({ text: "Kitchen sink · KS-01 TEST PANEL · Example Client · Revision H · Serial no. 100-2026-005 · Exported 01/01/2027", size: 2.2 });
    for (const [name, p] of all) for (const room of [narrow, 270]) {
      const { text, size } = packDetails(exportDetails(p, new Date()), room);
      expect([name, textWidth(text, size) <= room + 1e-6, size >= 1.8]).toEqual([name, true, true]);
    }
    // Long names are cut short, the longest first; which panel's and which issue's never.
    const long = packDetails([{ label: "Project", value: "The Refurbishment of a Very Large Building With a Long Name, Phase Two" }, { label: "Date exported", value: "01/01/2027" }, { label: "Panel", value: "AHU-01 AND AHU-02 CONTROL PANEL" }, { label: "Client", value: "A Client With a Long Name Limited" }, { label: "Revision", value: "B" }, { label: "Serial no.", value: "100-2026-005" }], narrow);
    expect(long.text).toMatch(/^The .*… · AHU-01 AND AHU-02 CONTROL PANEL · A Cl.* · Revision B · Serial no\. 100-2026-005 · Exported 01\/01\/2027$/);
    expect(textWidth(long.text, long.size)).toBeLessThanOrEqual(narrow + 1e-6);
  });
});
