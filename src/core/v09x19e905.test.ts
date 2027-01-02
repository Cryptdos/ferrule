import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, marksOf, piecesOf, type PackPage } from "./buildpack";
import { bareCutout } from "./forshow";
import { inventory } from "./inventory";
import type { GaItem, Project } from "./model";
import { layTable } from "./packtable";
import { plateTag } from "./ga";
import { addGaItem } from "./ops";

/**
 * v0.9 E905 (ruled 1 Jan 2027, 07:44 and 07:58: "I'm not against as long as they maintain the readability that we need"): a
 * door, or any piece with label plates or cut-outs, is fitted on one step, its plates first, then what goes through it, each
 * by its hole's letter. CP-02's door was eighteen pages of four parts each.
 */
const all: [string, Project][] = ([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]) => [n, b(null).project]);
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const fits = (n: string) => packs.get(n)!.filter((q) => q.title.replace(" (continued)", "") === "Fit");
const rows = (pages: PackPage[]) => pages.flatMap((q) => q.rows);
/** A surface's plates that go on with its rail, its trunking and what's screwed down (v0.9 E964), its page with them alone. */
const withFrame = (n: string) => packs.get(n)!.filter((q) => /^(Rail|Screwed down)/.test(q.title)).map((q) => ({ ...q, rows: q.rows.filter((r) => /^LP/.test(r.mark ?? "")) })).filter((q) => q.rows.length);
const items = (p: Project) => new Map<string, GaItem>(p.pages.flatMap((pg) => (pg.gaItems ?? []).map((it) => [it.id, it] as const)));
/** The pages a piece is marked out on, its passes and its parts. */
const marking = (name: string, of: string) => packs.get(name)!.filter((q) => q.title.startsWith("Mark out") && (q.of === of || q.of.startsWith(`${of} (`)));

describe("v0.9 E905: a piece fitted on one step", () => {
  test("every label plate, and everything that goes through a door, a wall or a cut-out on a plate, fitted once, a step a piece", () => {
    for (const [name, p] of all) {
      const by = new Map<string, Set<number>>();
      for (const q of fits(name)) by.set(q.of, (by.get(q.of) ?? new Set()).add(q.step!));
      for (const [of, steps] of by) expect([name, of, steps.size]).toEqual([name, of, 1]);
      const listed = rows([...fits(name), ...withFrame(name)]).map((r) => r.id!);
      expect([name, new Set(listed).size]).toEqual([name, listed.length]);
      // All that has a mark of its own on a piece, and every plate: nothing that's drilled or cut for is left unfitted.
      const want = new Set<string>();
      for (const pc of piecesOf(p)) {
        for (const m of marksOf(p, pc)) if (m.id) want.add(m.id);
        for (const it of (pc.page.gaItems ?? []).filter((x) => x.kind === "label" && pc.holds(x))) want.add(it.id);
      }
      expect([name, [...want].filter((id) => !listed.includes(id)), listed.filter((id) => !want.has(id))]).toEqual([name, [], []]);
      // What's listed on a page is what's drawn heavy on it.
      for (const q of fits(name)) expect(q.rows.map((r) => r.id!).sort()).toEqual(q.items.filter((it) => it.heavy).map((it) => it.id).sort());
    }
  });
  test("its label plates first, in their numbers' order, then what goes through, each by the letter its hole was marked out with", () => {
    for (const [name, p] of all) {
      const at = items(p);
      for (const of of new Set(fits(name).map((q) => q.of))) {
        const mine = rows(fits(name).filter((q) => q.of === of));
        const plates = mine.filter((r) => at.get(r.id!)!.kind === "label");
        expect(mine.slice(0, plates.length)).toEqual(plates);
        expect(plates.map((r) => r.mark!)).toEqual(plates.map((r) => plateTag(at.get(r.id!)!)).sort((a, b) => Number(a.slice(2)) - Number(b.slice(2))));
        // The same letter as on its marking out, A to Z and then AA.
        const letters = new Map(marking(name, of).flatMap((q) => q.marks!.filter((m) => m.id && m.letter).map((m) => [m.id!, m.letter!] as const)));
        const through = mine.slice(plates.length);
        expect([name, of, through.map((r) => r.mark)]).toEqual([name, of, through.map((r) => letters.get(r.id!)!)]);
      }
    }
  });
  // v0.9 E948, ruled 2 Jan 2027, 06:46: "can we prioritise … the same type. so you pick up the same type things at the same time".
  test("what's alike together, under what it is and how many of it the page has; what there's one of first; each in its letters' order", () => {
    for (const [name] of all) for (const of of new Set(fits(name).map((q) => q.of))) {
      const pages = fits(name).filter((q) => q.of === of);
      const through = rows(pages).filter((r) => !/^LP/.test(r.mark!));
      const key = (r: (typeof through)[number]) => `${r.what}|${r.colour ?? ""}`;
      const n = new Map<string, number>();
      for (const r of through) n.set(key(r), (n.get(key(r)) ?? 0) + 1);
      for (const r of through) expect([name, r.mark, !!r.alike, r.group]).toEqual([name, r.mark, n.get(key(r))! > 1, n.get(key(r))! > 1 ? undefined : [...n.values()].some((k) => k > 1) ? "One of each" : "Parts"]);
      // One run of each kind, those there's one of before them all.
      const runs = through.map(key).filter((k, i, ks) => k !== ks[i - 1]);
      expect([name, of, new Set(runs).size]).toEqual([name, of, runs.length]);
      expect(through.map((r) => !!r.alike)).toEqual([...through.map((r) => !!r.alike)].sort((a, b) => Number(a) - Number(b)));
      const order = (rs: typeof through) => rs.map((r) => r.mark!.padStart(3));
      for (const k of new Set(through.map(key))) expect(order(through.filter((r) => key(r) === k))).toEqual([...order(through.filter((r) => key(r) === k))].sort());
      // Over them, how many there are of it on this page, in its colour; the count of them all over its pages is how many there are.
      const heads = pages.flatMap((q) => layTable(q).lines.flatMap((l) => (l.t === "group" && / × /.test(l.lines[0]![0]!.text) ? [{ text: l.lines.map((s) => s.map((w) => w.text).join("")).join(" "), colour: l.colour }] : [])));
      for (const [k, count] of n) {
        if (count < 2) continue;
        const [what, colour] = k.split("|");
        const mine = heads.filter((h) => h.text.replace(/^\d+ × /, "") === what && (h.colour ?? "") === colour);
        expect([name, k, mine.reduce((a, h) => a + Number.parseInt(h.text), 0)]).toEqual([name, k, count]);
      }
    }
  });
  test("CP-02's door is three pages: each lamp by its colour, in the list and on the picture, and what its plate says", () => {
    const door = fits("CP-02").filter((q) => q.of === "Door");
    expect(door.length).toBe(3);
    expect(door.map((q) => q.rows.filter((r) => r.alike && r.colour === "Rd").length).reduce((a, n) => a + n, 0)).toBe(39);
    const line = rows(door).find((r) => r.tag === "P2-21")!;
    expect(line).toMatchObject({ what: "Indicator lamp 22 mm, 230 V AC, yellow", colour: "Ye", note: "PANEL LIVE" });
    const lamp = door.flatMap((q) => q.items).find((it) => it.id === line.id && it.heavy)!;
    expect(lamp).toMatchObject({ look: "lamp", colour: "Ye", mark: line.mark });
    const looks = door.flatMap((q) => q.items).filter((it) => it.heavy).map((it) => it.look ?? it.kind);
    expect(["lamp", "button", "selector", "label", "device"].every((l) => looks.includes(l as never))).toBe(true);
  });
  test("each lamp, button and switch's line is the inventory's, so what's fitted is what was got; a grommet's too", () => {
    for (const [name, p] of all) {
      const got = new Set(inventory(p).parts.map((r) => r.what));
      const at = items(p);
      const said = rows(fits(name)).filter((r) => at.get(r.id!)!.kind !== "label").map((r) => r.what.replace(/, its legend plate by .*/, ""));
      // A cable gland's hole has no grommet: it's by its own name.
      expect([name, said.filter((w) => !got.has(w) && !/gland/.test(w))]).toEqual([name, []]);
    }
  });
  // "LP1 … only gives me one thing for across and down … What does that mean? … usually we have a range, so we know corner to
  // corner" (2 Jan 2027, 06:08): a plate by both its edges each way since v0.9 E935; its nearest corner alone before.
  test("every line has where it goes from the datum: a plate by its edges, the rest as its hole was marked out, word for word", () => {
    for (const [name, p] of all) for (const pc of piecesOf(p)) {
      const marked = new Map(marking(name, pc.name).flatMap((q) => q.rows).filter((r) => r.mark).map((r) => [r.mark!, r] as const));
      const over = (x: number) => Math.round(pc.kind === "inside" ? Math.round(pc.w) - x : x);
      for (const r of rows(fits(name).filter((q) => q.of === pc.name))) {
        const it = items(p).get(r.id!)!;
        if (it.kind !== "label") {
          expect([name, r.mark, r.across, r.down]).toEqual([name, r.mark, marked.get(r.mark!)!.across, marked.get(r.mark!)!.down]);
          continue;
        }
        const [x, y] = pc.at(it.x, it.y);
        const [a, b] = [over(x), over(x + it.w)].sort((m, n) => m - n);
        expect([name, r.mark, r.across, r.down]).toEqual([name, r.mark, `${a} to ${b} (${Math.round(pc.w) - b!})`, `${Math.round(y)} to ${Math.round(y + it.h)} (${Math.round(pc.h) - Math.round(y + it.h)})`]);
      }
    }
  });
  test("what fixes the most of its plates is said once over them, and by the line of any other", () => {
    const over = (n: string, of: string) => [...fits(n), ...withFrame(n)].filter((q) => q.of === of).flatMap((q) => layTable(q).lines.flatMap((l) => (l.t === "group" ? [l.lines.map((s) => s.map((w) => w.text).join("")).join(" ")] : []))).filter((t) => /^Label plates/.test(t));
    expect([over("KS-01", "Door"), over("KS-01", "Door: inside"), over("CP-02", "Door"), over("DB-01", "Door")]).toEqual([["Label plates: each with 2 × push rivet Ø3.2", "Label plates: each with 2 × push rivet Ø3.2"], ["Label plates: each stuck on, to its edges"], ["Label plates: each with 2 × push rivet Ø3.2"], ["Label plates: each with 2 × push rivet Ø3.2"]]);
    const said = (mark: string) => {
      const q = fits("KS-01").find((x) => x.rows.some((r) => r.mark === mark))!;
      const l = layTable(q).lines.find((x) => x.t === "row" && x.row.mark === mark)!;
      return l.t === "row" ? l.words.map((s) => s.map((w) => w.text).join("")).join(" ") : "";
    };
    expect([said("LP1"), said("LP4"), said("LP25")]).toEqual(["280 × 70 mm · PHASES", "210 × 40 mm · S/N 100-2026-005 · adhesive", "50 × 30 mm · BUS ENERGISED · 2 fixings to suit Ø4"]);
  });
  test("a grommet in a cut-out on a backplate is fitted too, by the letter it was marked with", () => {
    const { project: p } = buildKs01(null);
    const plate = p.pages.find((x) => x.surface && x.ga?.view === "backplate" && x.title.includes("C2"))!;
    const it = addGaItem(p, plate.id, { kind: "device", x: 200, y: 800, w: 40, h: 40, text: "TO THE DOOR", cutout: "Ø32" } as never);
    expect(bareCutout(p, it)).toEqual({ d: 32 });
    const q = buildPack(p).find((x) => x.title === "Fit" && x.of === "Backplate C2")!;
    expect(rows([q]).find((r) => r.id === it.id)).toMatchObject({ what: "Grommet, Ø32", note: "TO THE DOOR", mark: expect.stringMatching(/^[A-Z]+$/) });
    expect(q.items.find((x) => x.id === it.id)).toMatchObject({ kind: "cutout", d: 32, heavy: true });
  });
});
