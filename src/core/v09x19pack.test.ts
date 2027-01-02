import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, type PackPage } from "./buildpack";
import { gaItemName } from "./ga";
import { inventory } from "./inventory";
import type { Project } from "./model";
import { cutPieces } from "./schedules";
import { placedStrips } from "./strips";

/**
 * v0.9.x19 PR 4, what the build pack is held to: each example's pack against its panel, and the largest panel's. Everything
 * placed is fitted once and nothing that isn't; every hole marked out is drilled and every cut-out cut, once; the pick lists
 * and the steps' lines add up to the inventory.
 */
const all = (
  [
    ["CP-01", buildCp01(null).project],
    ["CP-02", buildCp02(null).project],
    ["DB-01", buildDb01(null).project],
    ["BMS-01", buildBms01(null).project],
    ["KS-01", buildKs01(null).project],
    ["Largest", buildLargest()],
  ] as [string, Project][]
).map(([n, p]) => [n, p, buildPack(p)] as const);

/** What each page fits: its layout item, and what it says it is. */
const fittedOn = (q: PackPage): { id: string; what: string }[] =>
  q.rail || q.title.startsWith("Fit")
    ? // What holds a lamp's legend plate is said on its line.
      q.rows.map((r) => ({ id: r.id!, what: r.what.replace(/, its legend plate by .*$/, "") }))
    : q.marks || q.lines || q.strip
      ? []
      : // A surface's label plates with them, by their own numbers (v0.9 E964).
        [...q.items.filter((it) => it.heavy && it.no !== undefined).map((it) => ({ id: it.id, what: q.rows.find((r) => r.no === it.no)!.what })), ...q.rows.filter((r) => /^LP/.test(r.mark ?? "")).map((r) => ({ id: r.id!, what: r.what }))];
const tally = (xs: readonly (readonly [string, number])[]) => {
  const m = new Map<string, number>();
  for (const [k, n] of xs) m.set(k, (m.get(k) ?? 0) + n);
  return [...m].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
};

describe("v0.9.x19 PR 4: each pack against its panel", () => {
  test("everything placed on a surface is fitted once: each part, plate, rail, length of trunking, earth bar and pan", () => {
    for (const [name, p, pack] of all) {
      const placed = p.pages.filter((g) => g.surface && g.ga && g.ga.view !== "detail").flatMap((g) => (g.gaItems ?? []).filter((it) => ["rail", "trunking", "earthbar", "device", "label", "assembly"].includes(it.kind)).map((it) => ({ id: it.id, said: `${g.title}: ${gaItemName(p, it) || it.kind}` })));
      const on = tally(pack.flatMap((q) => fittedOn(q).map((f) => [f.id, 1] as const)));
      const times = new Map(on);
      expect([name, placed.length > 15, placed.filter((w) => times.get(w.id) !== 1).map((w) => `${w.said} ${times.get(w.id) ?? 0}`)]).toEqual([name, true, []]);
      // And nothing else, but the strips along a rail with parts on it.
      const ids = new Set(placed.map((w) => w.id));
      expect([name, on.filter(([id]) => !ids.has(id) && !id.startsWith("strip:")).map(([id]) => id)]).toEqual([name, []]);
    }
  });
  test("each strip is built up once, every piece of it in order; a strip on a rail with parts is a line there as well, once", () => {
    for (const [name, p, pack] of all) {
      const strips = placedStrips(p);
      const pages = new Map<string, number[]>();
      for (const q of pack) if (q.strip) pages.set(q.strip.name, [...(pages.get(q.strip.name) ?? []), ...q.strip.lines.filter((l) => !l.labels).map((l) => l.no)]);
      // As many lines as it has pieces, a gap said by the piece after it, and a jumper a line of its own.
      const want = new Map<string, number>();
      for (const ps of strips) want.set(ps.rs.strip, (want.get(ps.rs.strip) ?? 0) + ps.pieces.filter((x) => x.kind !== "gap").length + (ps.rs.jumpers ?? []).length);
      expect([name, [...pages].map(([s, nos]) => [s, nos.length]).sort()]).toEqual([name, [...want].sort()]);
      for (const nos of pages.values()) expect(nos).toEqual(nos.map((_, i) => i + 1));
      const lines = tally(pack.flatMap((q) => fittedOn(q).filter((f) => f.id.startsWith("strip:")).map((f) => [f.id, 1] as const)));
      expect([name, lines.every(([, n]) => n === 1)]).toEqual([name, true]);
    }
  });
  test("every hole and cut-out marked out is drilled or cut, once, by the letter it was marked with", () => {
    for (const [name, , pack] of all) {
      const said = (q: PackPage, keep: (m: NonNullable<PackPage["marks"]>[number]) => boolean) => (q.marks ?? []).filter((m) => m.letter && keep(m)).map((m) => [`${q.of.replace(/ \((pass|part).*$/, "")} ${m.letter} ${m.kind} ${m.x} ${m.y} ${m.d ?? ""} ${m.w ?? ""} ${m.h ?? ""}`, 1] as const);
      // A corner or a shaft's centre is carried across, not drilled.
      const metal = (m: { kind: string }) => ["hole", "rect", "oval", "unset"].includes(m.kind);
      const marked = tally(pack.filter((q) => q.title === "Mark out").flatMap((q) => said(q, metal)));
      const made = tally(pack.filter((q) => q.holes).flatMap((q) => said(q, (m) => metal(m) && !!m.heavy)));
      expect([name, marked.length > 1, marked.filter(([, n]) => n !== 1)]).toEqual([name, true, []]);
      expect([name, made]).toEqual([name, marked]);
    }
  });
  test("what the steps fit is what the inventory has got: its parts, its strips, its cut pieces and its way covers", () => {
    for (const [name, p, pack] of all) {
      const inv = inventory(p);
      const got = new Map(inv.parts.map((r) => [r.what, Number(r.n)] as const));
      // Each line a step picks up, as many times as it's fitted; a terminal strip and what's cut to length are their own.
      const surfaces = new Map(p.pages.flatMap((g) => (g.gaItems ?? []).map((it) => [it.id, it] as const)));
      const picked = tally(pack.flatMap((q) => fittedOn(q).filter((f) => !f.id.startsWith("strip:") && !["rail", "trunking", "earthbar"].includes(surfaces.get(f.id)!.kind)).map((f) => [f.what, 1] as const)));
      const short = picked.filter(([what, n]) => got.has(what) && got.get(what) !== n).map(([what, n]) => `${what}: ${n} fitted, ${got.get(what)} on the inventory`);
      expect([name, short]).toEqual([name, []]);
      expect([name, tally(pack.flatMap((q) => (q.strip?.pick ?? []).filter((r) => r.what.startsWith("Fuse, ")).map((r) => [r.what, r.n] as const)))]).toEqual([name, tally(inv.strips.filter((r) => r.what.startsWith("Fuse, ") && !r.what.endsWith(", spare")).map((r) => [r.what, Number(r.n)] as const))]);
      // Its blocks by their full names.
      const block = /^(Push-in|Screw), /;
      expect([name, tally(pack.flatMap((q) => (q.strip?.pick ?? []).filter((r) => block.test(r.what)).map((r) => [r.what, r.n] as const)))]).toEqual([name, tally(inv.strips.filter((r) => block.test(r.what)).map((r) => [r.what, Number(r.n)] as const))]);
      // Every cut piece fitted by its number.
      const cut = cutPieces(p).filter((c) => !c.section.startsWith("Earth bar")).map((c) => c.no);
      expect([name, pack.filter((q) => q.fitRuns).flatMap((q) => q.rows.filter((r) => /^(Trunking|DIN rail)/.test(r.group!)).map((r) => r.no!)).sort((a, b) => a - b)]).toEqual([name, cut.sort((a, b) => a - b)]);
      const covers = pack.flatMap((q) => q.rows.filter((r) => r.covers).map((r) => Number(r.what.split(" ")[0])));
      expect([name, covers.reduce((a, n) => a + n, 0)]).toEqual([name, got.get("Way cover") ?? 0]);
    }
  });
});
