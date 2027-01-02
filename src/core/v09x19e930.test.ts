import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, piecesOf } from "./buildpack";
import type { Project } from "./model";
import { EDGE_WORD, markBox, topPlace, writeFirst } from "./packpages";
import { pieceFrame } from "./packplace";
import { layTable } from "./packtable";

/**
 * v0.9 E930 (ruled 1 Jan 2027, 20:02: "do we demonstrate panel orientation anywhere? could be confusing for a square
 * enclosure?"): each piece says which edge is its top, on the steel before it's marked and on every page that draws it,
 * and the datum says which way its figures go.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const web = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
const piecePage = web("PackPiece");
/** The piece a page is of, whatever part or pass of it. */
const piece = (of: string) => of.replace(/ \((part|pass)[^)]*\)$/, "");

describe("v0.9 E930: which way up a piece is", () => {
  test("written on it before anything's marked, once: TOP, or FRONT on the panel's top and bottom", () => {
    for (const [name, p] of all) {
      const marked = packs.get(name)!.filter((q) => q.title === "Mark out");
      for (const of of new Set(marked.map((q) => piece(q.of)))) {
        const pages = marked.filter((q) => piece(q.of) === of);
        const level = /^(Top|Bottom)$/.test(of) || /: (upper|lower) face$/.test(of);
        expect([name, of, pages.map((q) => q.first)]).toEqual([name, of, [level ? "FRONT" : "TOP", ...pages.slice(1).map(() => undefined)]]);
      }
      // Every piece that's marked is one of them.
      expect(new Set(marked.map((q) => piece(q.of))).size).toBeLessThanOrEqual(piecesOf(p).length);
    }
    expect([writeFirst("TOP"), writeFirst("FRONT")]).toEqual(["First, write TOP along its top edge", "First, write FRONT along its front edge"]);
  });
  test("it's the table's first line, its box to tick like any other's, and the marks' letters start after it", () => {
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.title === "Mark out")) {
      const firsts = layTable(q).lines.map((l) => l.t === "first");
      expect([name, q.of, firsts.indexOf(true), firsts.filter(Boolean).length]).toEqual([name, q.of, q.first ? 0 : -1, q.first ? 1 : 0]);
      const l = layTable(q).lines[0]!;
      if (l.t === "first") expect(l.lines.map((w) => w.map((x) => x.text).join("")).join(" ")).toBe(writeFirst(q.first!));
    }
  });
  test("every page that draws a piece says its top, or its front where it has none", () => {
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.area && x.where)) {
      const level = q.front === "top" || q.front === "bottom";
      expect([name, q.title, q.of, !!q.top]).toEqual([name, q.title, q.of, !level]);
    }
    // In the one place for every page that draws one (v0.9 E935).
    expect(piecePage.match(/topPlace\(W/g)!.length).toBe(1);
  });
  test("TOP is inside the top edge, at its middle or as near it as it's clear of what's drawn there", () => {
    const mid = topPlace(100);
    expect(mid).toEqual({ x: 45, y: EDGE_WORD.in, w: EDGE_WORD.w, h: EDGE_WORD.h });
    const box = { x: 44, y: 0, w: 14, h: 6 };
    const clear = topPlace(100, [box]);
    expect(clear.x + clear.w <= box.x || clear.x >= box.x + box.w).toBe(true);
    expect(Math.abs(clear.x - mid.x)).toBeLessThan(13);
    // Nowhere clear: its middle all the same.
    expect(topPlace(100, [{ x: 0, y: 0, w: 100, h: 9 }])).toEqual(mid);
    // On the examples' marking out it's never on a mark.
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.marks?.length && !x.drawn && x.top && !(x.view && x.view.y > 0.5))) {
      const f = pieceFrame(q);
      const boxes = q.marks!.map((m) => ((b) => ({ x: (m.x - f.view.x) * f.k + b.x, y: (m.y - f.view.y) * f.k + b.y, w: b.w, h: b.h }))(markBox(m, f.k)));
      const t = topPlace(f.view.w * f.k, boxes);
      expect([name, q.of, boxes.filter((b) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h).length]).toEqual([name, q.of, 0]);
    }
  });
  test("which way its figures go: an arrow by each heading, to the left inside the door, and one along each edge from the datum", () => {
    // Every table's Across and Down by the one heading (v0.9 E935), by its words.
    expect(web("PackTable").match(/\{@render way\(/g)!.length).toBe(1);
    expect(web("PackTable")).toContain('c.way === "down" ? "down" : c.way === "across" && right ? "left" : "right"');
    expect(piecePage.match(/class="waythick"/g)!.length).toBe(2);
    for (const [name] of all) for (const q of packs.get(name)!.filter((x) => x.datum)) expect([name, q.of, q.datum]).toEqual([name, q.of, /inside$/.test(piece(q.of)) ? "right" : "left"]);
  });
});
