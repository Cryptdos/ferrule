/** v0.9.x5 step 5: the mark-out pages (E171 letters and a list, E172 where you are, E173 what the marks mean), and the logo on every export (E174). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, ovalCentres, type PackMark, type PackPage } from "./buildpack";
import { layoutRules, panelPlates } from "./ga";
import { newProject } from "./model";
import { EDGE, edgeFigures, frontEdge, markBox, markLetter, packLegend, pageKey, placeLetters, spread, whereOf, LETTER_T, PACK_MARKS } from "./packpages";
import { PIECE_PAGE, PIECE_SPLIT, pieceFrame } from "./packplace";
import { textWidth } from "./textwidth";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const ks = buildKs01(null).project;
const pack = buildPack(ks);
const all = [pack, buildPack(buildCp02(null).project), buildPack(buildCp01(null).project)];
// Those that mark a piece out: one that's drilled and cut has its letters and no figures (v0.9 E906).
const marked = (pages: PackPage[]) => pages.filter((p) => p.marks && !p.holes);
const piece = (p: PackPage) => p.of.replace(/ \((part|pass) .*/, "");

describe("v0.9 E171: a letter by each mark and a list, with fewer figures round the edge", () => {
  test("letters run on with no I or O: A to Z, then AA", () => {
    expect([0, 7, 8, 13, 23, 24, 25, 48].map(markLetter)).toEqual(["A", "H", "J", "P", "Z", "AA", "AB", "BA"]);
    const said = Array.from({ length: 300 }, (_, i) => markLetter(i));
    expect(new Set(said).size).toBe(300);
    expect(said.some((l) => /[IO]/.test(l))).toBe(false);
  });
  test("each mark has one letter on its piece, the same when it's drilled or cut out", () => {
    for (const pages of all) {
      const by = new Map<string, string>();
      const key = (p: PackPage, m: PackMark) => [piece(p), m.kind, m.corner ?? "", m.x, m.y, m.d ?? "", m.of ?? ""].join("|");
      for (const p of marked(pages)) for (const m of p.marks!.filter((x) => x.letter)) {
        const k = key(p, m);
        if (p.title === "Mark out") expect(by.get(k) ?? m.letter!).toBe(m.letter!);
        else expect(by.get(k)).toBe(m.letter!);
        by.set(k, m.letter!);
      }
      for (const of of new Set(marked(pages).map(piece))) {
        const letters = [...by].filter(([k]) => k.startsWith(`${of}|`)).map(([, l]) => l);
        expect(new Set(letters).size).toBe(letters.length);
      }
    }
  });
  test("the table: every mark of the page by its letter, across and down with their figures from the opposite edges, and what it's for", () => {
    for (const pages of all) for (const p of marked(pages)) {
      const mine = p.marks!.filter((m) => m.letter);
      const rows = p.rows.filter((r) => r.mark);
      expect(rows.map((r) => r.mark).sort()).toEqual(mine.map((m) => m.letter).sort());
      for (const m of mine) {
        const r = rows.find((x) => x.mark === m.letter)!;
        const [W, H] = [Math.round(p.area!.w), Math.round(p.area!.h)];
        const over = (x: number) => (p.datum === "right" ? W - x : x);
        // A centre is one figure, a cut-out its two edges (v0.9 E935), an oval its end centres (v0.9 E279) a line each.
        const one = (v: number, of: number) => `${v} (${of - v})${2 * v === of ? " CL" : ""}`;
        const two = (a: number, b: number, of: number) => `${Math.min(a, b)} to ${Math.max(a, b)} (${of - Math.max(a, b)})`;
        const [across, down] = m.kind === "oval" ? [ovalCentres(m).map(([x]) => one(over(x), W)).join("\n"), ovalCentres(m).map(([, y]) => one(y, H)).join("\n")] : m.kind === "rect" ? [two(over(m.x), over(m.x + m.w!), W), two(m.y, m.y + m.h!, H)] : [one(over(m.x), W), one(m.y, H)];
        expect([p.of, m.letter, r.across, r.down]).toEqual([p.of, m.letter, across, down]);
      }
    }
    // The backplate's one, beside its lines and outlines (v0.9 E242): the isolator's shaft.
    const plate = marked(pack).find((p) => p.title === "Mark out" && p.of.startsWith("Backplate C2") && p.rows.some((r) => r.mark))!;
    expect(plate.rows.find((r) => r.mark)).toMatchObject({ mark: "A", across: "158 (192)", down: "103 (887)", what: "Shaft", tag: "Q10-16" });
    // A row at even centres by its letters.
    const door = marked(pack).find((p) => p.title === "Mark out" && p.of.startsWith("Door ("))!;
    expect(door.notes).toEqual(["G to J: 3 at 80 mm centres"]);
  });
  test("round the edge, the figures from the datum alone, none on another or on another's line", () => {
    // Its centre lines' and outlines' too since v0.9 E935 (in their rows alone before, v0.9 E242).
    for (const pages of all) for (const p of marked(pages)) {
      const f = pieceFrame(p);
      for (const dir of ["h", "v"] as const) {
        const figs = dir === "h" ? f.across : f.down;
        expect(figs.length).toBe(p.runs!.filter((r) => r.dir === dir).length);
        // In one row, in order, each clear of the next (v0.9 E907: staggered on levels before), and no further off than it need
        // be, near enough to be read as its own (v0.9 E935).
        for (const [i, a] of figs.slice(1).entries()) expect(a.label - figs[i]!.label).toBeGreaterThan(EDGE.step - 1e-6);
        for (const a of figs) expect([p.of, a.run.text, Math.abs(a.label - a.at) <= EDGE.reach]).toEqual([p.of, a.run.text, true]);
        expect(figs.map((a) => a.at)).toEqual([...figs.map((a) => a.at)].sort((x, y) => x - y));
        for (const a of figs) if (figs.every((o) => o === a || Math.abs(o.at - a.at) >= EDGE.step * figs.length)) expect(a.label).toBeCloseTo(a.at, 6);
      }
      // The piece and what's round it on the page's right, clear of the list.
      expect(f.x).toBeGreaterThan(PIECE_SPLIT);
      expect(f.x + f.view.w * f.k).toBeLessThanOrEqual(PIECE_PAGE.right);
      expect(f.y + f.view.h * f.k).toBeLessThanOrEqual(PIECE_PAGE.foot + 0.01);
    }
    const run = (at: number) => ({ dir: "h" as const, at, text: String(at), to: 0 });
    expect(edgeFigures([run(100), run(400)], 0.11, "h").map((c) => c.label)).toEqual(edgeFigures([run(100), run(400)], 0.11, "h").map((c) => c.at));
    // Three close together, about their own middle, in order.
    const close = edgeFigures([run(150), run(160), run(175)], 0.11, "h");
    expect(close.map((c) => c.run.text)).toEqual(["150", "160", "175"]);
    expect(close.reduce((n, c) => n + c.label - c.at, 0)).toBeCloseTo(0, 6);
    // Kept between its ends; those clear of a crowd stay at their own lines.
    expect(spread([0, 1, 2, 50], 3, 1, 49)).toEqual([1, 4, 7, 49]);
    expect(spread([10, 20, 21, 40], 3)).toEqual([10, 19, 22, 40]);
    expect(spread([], 3)).toEqual([]);
  });
  test("a letter touches no other letter and no mark of its page", () => {
    for (const pages of all) for (const p of marked(pages)) {
      const f = pieceFrame(p);
      const places = placeLetters(p.marks!, f.k, f.view);
      const box = (l: (typeof places)[number]) => ({ x: l.at[0] - textWidth(l.letter, LETTER_T) / 2, y: l.at[1] - 0.85, w: textWidth(l.letter, LETTER_T), h: 1.7 });
      const over = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      places.forEach((l, i) => {
        for (const o of places.slice(i + 1)) expect(over(box(l), box(o))).toBe(false);
        for (const m of p.marks!.filter((x) => x.letter && x.kind !== "rect" && x.kind !== "oval")) {
          const b = markBox(m, f.k);
          expect(over(box(l), { x: (m.x - f.view.x) * f.k + b.x, y: (m.y - f.view.y) * f.k + b.y, w: b.w, h: b.h })).toBe(false);
        }
      });
    }
  });
  test("mark-out spacing 15 mm to start", () => {
    expect(layoutRules(newProject("t")).markSpacing).toBe(15);
  });
});

describe("v0.9 E172: each page says where on the panel it is", () => {
  test("on every page of one surface, and on none of the lists at the front", () => {
    for (const pages of all) for (const p of pages) expect(!!p.where).toBe(!p.inventory && !p.legend && !p.together && !p.finish);
  });
  test("its compartment, its door, its side or its wall, filled in on the panel from the front", () => {
    const on = (of: string) => pack.find((p) => p.of === of || p.of.startsWith(`${of} (`))!.where!;
    expect(on("Backplate C2").cells.map((c) => [c.name, c.on])).toEqual([["C1", false], ["C2", true]]);
    expect(on("Door").cells.map((c) => c.on)).toEqual([true]);
    expect(on("Left side").strip).toBe("left");
    expect(on("Bottom").strip).toBe("bottom");
    expect(on("Wall C1|C2: left face").wall).toMatchObject({ upright: true, at: 500, face: "left" });
    expect(on("Left side").cells.some((c) => c.on)).toBe(false);
    // Two leaves: the one being marked out.
    const leaf = all[2]!.find((p) => p.of.startsWith("Door: Leaf 2"))!.where!;
    expect(leaf.cells.map((c) => c.on)).toEqual([false, true]);
    // A part of a big piece: that part of it.
    const plate = panelPlates(ks)[1]!;
    const part = whereOf(ks, plate, undefined, { x: 0, y: 495, w: 350, h: 495 });
    expect(part.cells.some((c) => c.on)).toBe(false);
    expect(part.part).toEqual({ x: 525, y: 520, w: 350, h: 495 });
  });
  test("a side, the top, the bottom and a wall say which edge is at the front, as the canvas does", () => {
    const of = (view: string, face?: string) => frontEdge(ks.pages.find((x) => x.surface && x.ga?.view === view && (!face || x.ga.wall?.face === face))!);
    expect([of("side-left"), of("side-right"), of("top"), of("bottom"), of("wall", "left"), of("wall", "right"), of("backplate"), of("door-front")]).toEqual(["right", "left", "bottom", "top", "right", "left", undefined, undefined]);
    for (const p of pack.filter((x) => /^(Left|Right) side|^Bottom|^Wall/.test(x.of))) expect(p.front).toBeTruthy();
    expect(pack.some((p) => p.front && /^(Backplate|Door)/.test(p.of))).toBe(false);
  });
});

describe("v0.9 E173: what the marks and short forms mean", () => {
  test("one list at the pack's front: every mark drawn, every short form this panel's pack uses", () => {
    expect(pack[0]!.title).toBe("Legend");
    expect(pack[0]!.step).toBeUndefined();
    const words = packLegend(ks);
    expect(Object.keys(PACK_MARKS).filter((g) => !words.marks.includes(g as never))).toEqual([]);
    const short = words.forms.map((f) => f.short);
    for (const s of ["127", "(127)", "CL", "Ø22.3", "LP3", "C1|C2", "PAN1", "M5"]) expect(short).toContain(s);
    expect(words.forms.find((f) => f.short === "CL")!.says).toContain("centre line");
    // How a figure reads (v0.9 E935).
    expect(words.forms.find((f) => f.short === "127")!.says).toBe("one figure: a centre, of a hole, or of a length of rail or trunking");
    // A panel with no compartments, walls or pan assembly isn't told of them.
    const plain = packLegend(newProject("t")).forms.map((f) => f.short);
    for (const s of ["LP3", "C1|C2", "PAN1", "M5"]) expect(plain).not.toContain(s);
  });
  test("a page's key has the marks on it and no others", () => {
    for (const p of marked(pack)) {
      const key = pageKey(p);
      const kinds = new Set(p.marks!.filter((m) => m.letter).map((m) => m.kind));
      for (const k of ["hole", "shaft", "rect", "unset"] as const) expect(key.marks.includes(k)).toBe(kinds.has(k));
      // What the page draws: a list that carries on to a second page has the piece drawn whole on it too.
      expect([key.marks.includes("line"), key.marks.includes("corner")]).toEqual([!!(p.drawn ?? p).lines?.length, !!(p.drawn ?? p).outlines?.length]);
      // A backplate's is said from its edges, not its cut corner (v0.9 E260): under it where its lines are (v0.9 E242).
      if (!p.drawn || !p.area!.cut) expect(key.marks).toContain(p.area!.cut ? "edges" : "datum");
      // How its figures read (v0.9 E935), on every page with any.
      const cl = p.rows.some((r) => / CL$/.test(r.across ?? "") || / CL$/.test(r.down ?? ""));
      expect(key.forms.map((f) => f.short)).toEqual(["127", "(127)", ...(cl ? ["CL"] : [])]);
    }
    // The door's first page is its plates, what goes through it next dashed; its last, the plates light (v0.9 E905).
    const door = pack.filter((p) => p.title.startsWith("Fit") && p.of === "Door");
    expect(door.map((p) => pageKey(p).marks)).toEqual([["datum", "next", "phole", "stuck"], ["datum", "fitted", "next", "phole"], ["datum", "fitted"]]);
  });
  test("every mark in the list at the front is drawn", () => {
    const print = src("web/components/PackPrint.svelte");
    for (const g of Object.keys(PACK_MARKS)) expect(print).toContain(`g === "${g}"`);
  });
});

test("v0.9 E174: the company logo at the right of every export's head, where there is one; with none, the head is as it was", () => {
  const head = src("web/components/ExportHead.svelte");
  expect(head).toContain("{#if logo}<image href={logo.data}");
  // Its columns laid out in the core since v0.9 E578.
  const tb = src("core/titleblock.ts");
  expect(tb).toContain("const col = opts.logo ? 54 : 62;");
  expect(tb).toContain("const valueW = opts.logo ? 33 : 40;");
  // A build pack's page (v0.9 E932): in its corner, or small along the foot of one whose piece is there.
  const pack = src("web/components/PackHead.svelte");
  expect(pack).toContain("{#if logo && !split}<image href={logo.data}");
  expect(pack).toContain("{:else if logo}<image href={logo.data}");
  for (const f of ["PackPrint", "PlatesPrint", "PrintView"]) expect(src(`web/components/${f}.svelte`)).toContain("<ExportHead {project}");
});
