import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildLargest } from "../bench/largest";
import { buildPack, type PackPage } from "./buildpack";
import { deviceLabels } from "./devicelabels";
import { inventory, inventoryPages } from "./inventory";
import type { Project } from "./model";
import { overRail } from "./ga";
import { PACK_BOTTOM, PACK_NO_R, PACK_T } from "./packpages";
import { carriesOn, goes, isPiece, pieceFrame, pieceNumbers } from "./packplace";
import { figured, layPick, layTable, pickOn, railTables, spansWide, TABLE, UNDER_PICK, wrapSpans, type Span, type Table } from "./packtable";
import { labelsOnDevices } from "./panelsays";
import { cutPieces } from "./schedules";

/**
 * v0.9 E935 (ruled 2 Jan 2027, 06:08 to 06:20): "we need to pick one system … it needs to be consistent everywhere. The tables
 * are all consistent, the sizing of the tables are consistent, and then the drawing is consistent." Picked on two test sheets:
 * the drawing with single figures round its edge and nothing by them, the table with every figure, and in brackets the same
 * from the opposite edge; 1.8 mm, its figures, its headings and its tags bold.
 */
const all: [string, Project][] = [...([["KS-01", buildKs01], ["CP-01", buildCp01], ["CP-02", buildCp02], ["DB-01", buildDb01], ["BMS-01", buildBms01]] as const).map(([n, b]): [string, Project] => [n, b(null).project]), ["the largest", buildLargest()]];
const packs = new Map(all.map(([n, p]) => [n, buildPack(p)] as const));
const each = (f: (name: string, q: PackPage, p: Project) => void) => all.forEach(([name, p]) => packs.get(name)!.forEach((q) => f(name, q, p)));
const at = (name: string, q: PackPage) => `${name} ${q.title} · ${q.of}`;
const tables = (q: PackPage): { t: Table; w: number }[] => (q.rail ? railTables(q, q.rail.down ?? 0).tables.map((t) => ({ t, w: TABLE.short })) : isPiece(q) ? [{ t: layTable(q), w: TABLE.w }] : []);
const said = (l: readonly Span[]) => l.map((s) => s.text).join("");
const web = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");

describe("v0.9 E935: one figure is a centre, two are edge to edge, in brackets the same from the opposite edge", () => {
  test("its figures bold, *to* and what's in brackets plain", () => {
    expect(figured("140 to 176 (174)")).toEqual([{ text: "140", b: true }, { text: " to " }, { text: "176", b: true }, { text: " " }, { text: "(174)" }]);
    expect(figured("300 (300) CL")).toEqual([{ text: "300", b: true }, { text: " " }, { text: "(300)" }, { text: " CL" }]);
    expect(figured("touching the last")).toEqual([{ text: "touching the last" }]);
  });
  test("said so on every page, and right: two figures and their check come to the piece's own width or height", () => {
    let n = 0;
    each((name, q) => {
      if (!isPiece(q)) return;
      for (const r of q.rows) for (const [figs, of] of [[r.across, q.area!.w], [r.down, q.area!.h]] as const) for (const f of (figs ?? "").split("\n").filter(Boolean)) {
        const m = /^(\d+)(?: to (\d+))? \((\d+)\)(?: CL)?$/.exec(f);
        expect([at(name, q), f, !!m]).toEqual([at(name, q), f, true]);
        expect([at(name, q), f, Number(m![2] ?? m![1]) + Number(m![3])]).toEqual([at(name, q), f, Math.round(of)]);
        if (m![2]) expect(Number(m![2])).toBeGreaterThan(Number(m![1]));
        n++;
      }
    });
    expect(n).toBeGreaterThan(900);
  });
  test("every figure in a table is round its drawing, and none there that isn't in the table", () => {
    each((name, q) => {
      if (!isPiece(q)) return;
      const figs = (k: "across" | "down") => [...new Set(q.rows.flatMap((r) => (r[k] ?? "").replace(/\([^)]*\)/g, "").match(/\d+/g) ?? []))].sort();
      for (const [dir, k] of [["h", "across"], ["v", "down"]] as const) expect([at(name, q), dir, [...new Set((q.runs ?? []).filter((r) => r.dir === dir).map((r) => r.text))].sort()]).toEqual([at(name, q), dir, figs(k)]);
    });
  });
});

describe("v0.9 E935: one table", () => {
  test("its columns at the one place on every page: done, its mark, what it is, then its figures; a width for a piece's and one for a rail's", () => {
    const seen = new Map<string, Set<number>>();
    each((name, q) => tables(q).forEach(({ t }) => t.cols.forEach((c) => seen.set(c.text, (seen.get(c.text) ?? new Set()).add(Math.round(c.x * 100))))));
    for (const [text, xs] of seen) expect([text, xs.size]).toEqual([text, 1]);
    expect([...seen.keys()].sort()).toEqual(["Across, mm", "Along, mm", "Done", "Down, mm", "Mark", "Size, mm", "What"]);
  });
  test("nothing in a column runs into the next, or past the table's edge", () => {
    each((name, q) => tables(q).forEach(({ t, w }) => {
      for (const l of t.lines) {
        if (l.t === "row") {
          const lens = l.row.colour && !l.row.alike ? TABLE.lens : 0;
          for (const s of l.words) expect([at(name, q), said(s), TABLE.what + lens + spansWide(s) <= TABLE.across]).toEqual([at(name, q), said(s), true]);
          l.figs.forEach((f, j) => f.forEach((s) => expect([at(name, q), said(s), t.cols[3 + j]!.x + spansWide(s) <= (t.cols[4 + j]?.x ?? w + 0.01)]).toEqual([at(name, q), said(s), true])));
        } else if (l.t === "group" || l.t === "note") for (const s of l.lines) expect([at(name, q), said(s), spansWide(s) <= w]).toEqual([at(name, q), said(s), true]);
        else if (l.t === "first") for (const s of l.lines) expect([at(name, q), said(s), TABLE.what + spansWide(s) <= w]).toEqual([at(name, q), said(s), true]);
      }
      for (const s of t.say) expect([at(name, q), s, spansWide([{ text: s, b: true }]) <= TABLE.w + 0.01]).toEqual([at(name, q), s, true]);
    }));
  });
  test("bold is a heading, a figure or a tag, and nothing else", () => {
    each((name, q) => tables(q).forEach(({ t }) => {
      for (const l of t.lines) if (l.t === "row") {
        const bold = l.words.flat().filter((s) => s.b).map((s) => s.text.trim()).join(" ");
        expect([at(name, q), bold]).toEqual([at(name, q), l.row.tag ?? ""]);
        // A part's size alone, where it only stands on something, isn't worked to.
        l.figs.forEach((figs, j) => figs.flat().forEach((f) => expect([at(name, q), f.text, !!f.b]).toEqual([at(name, q), f.text, !!t.cols[3 + j]!.way && /^\d/.test(f.text)])));
      }
    }));
  });
  test("one size of text on every list in the pack: 2.4, its capitals 1.8 mm; the inventory's and the last pages' rows the one table's", () => {
    expect(PACK_T).toBe(2.4);
    for (const f of ["PackTable", "PackPrint"]) expect(/\.cell \{\s*font-size: 2\.4px;/.test(web(f))).toBe(true);
    for (const gone of ["ttitle", 'class="many"', "class=\"cell b say\"", "fitTable("]) expect([gone, web("PackPrint").includes(gone)]).toEqual([gone, false]);
    for (const [, p] of all) for (const l of inventoryPages(inventory(p)).flat()) if (l.t === "got") expect(l.tall).toBeGreaterThanOrEqual(TABLE.row);
  });
  test("words wrap at a space, never parting a figure from its unit, and keep their bold", () => {
    const w = wrapSpans([{ text: "K1-9", b: true }, { text: "· Relay for the 24 V AC control circuit of 230 V AC 16 A" }], 30);
    expect(w.map(said).join(" ")).toBe("K1-9 · Relay for the 24 V AC control circuit of 230 V AC 16 A");
    for (const l of w.slice(0, -1)) expect(said(l)).not.toMatch(/(\d|V)$/);
    expect(w.flat().filter((s) => s.b).map((s) => s.text)).toEqual(["K1-9"]);
  });
});

describe("v0.9 E935: the one drawing", () => {
  test("a thing's number is on it in its ring, once, and the same as its row's; what's on another page's grey", () => {
    each((name, q) => {
      if (!isPiece(q)) return;
      const nos = pieceNumbers(q, pieceFrame(q).k);
      const mine = nos.filter((n) => !n.light).map((n) => n.no).sort((a, b) => a - b);
      expect([at(name, q), mine]).toEqual([at(name, q), q.rows.flatMap((r) => (r.no === undefined ? [] : [r.no])).sort((a, b) => a - b)]);
      expect(new Set(nos.map((n) => n.no)).size).toBe(nos.length);
    });
  });
  test("no number's ring is over the figures round its piece, and a length left for the next page is there, dashed", () => {
    each((name, q, p) => {
      if (!isPiece(q) || !q.runs?.length) return;
      for (const n of pieceNumbers(q, pieceFrame(q).k)) expect([at(name, q), n.no, Math.min(...n.at) >= PACK_NO_R - 0.01]).toEqual([at(name, q), n.no, true]);
      if (!q.fitRuns) return;
      const runs = p.pages.flatMap((pg) => ((pg.gaItems ?? []).some((it) => it.id === q.rows[0]!.id) ? pg.gaItems! : [])).filter((it) => it.kind === "rail" || it.kind === "trunking");
      expect([at(name, q), runs.filter((it) => !q.items.some((x) => x.id === it.id)).length]).toEqual([at(name, q), 0]);
    });
  });
  test("every page's table and figures go on it", () => each((name, q) => isPiece(q) && expect([at(name, q), goes(q)]).toEqual([at(name, q), true])));
});

describe("v0.9 E937: a thing's number the same from its marking out to its fixing", () => {
  // "I've got on step, step 10 … what number 1 is" (2 Jan 2027, 05:56): a page's own numbers, from 1 each time, before.
  test("marked out, cut, fitted and screwed down by the one number, and no two things on a piece with the same", () => {
    for (const [name, p] of all) {
      const pack = packs.get(name)!;
      const by = new Map<string, number>();
      for (const q of pack.filter((x) => isPiece(x) && /^(Mark out|Rail|Screwed down)/.test(x.title))) for (const r of q.rows) {
        if (r.no === undefined) continue;
        expect([at(name, q), r.id, by.get(r.id!) ?? r.no]).toEqual([at(name, q), r.id, r.no]);
        by.set(r.id!, r.no);
      }
      expect([name, new Set(by.values()).size]).toEqual([name, by.size]);
      // A cut piece's is the cut list's; the rest go on from the last of those.
      const cut = new Map(cutPieces(p).map((c) => [c.id, c.no] as const));
      for (const [id, no] of by) expect([name, id, cut.get(id) ?? (no > cut.size ? no : 0)]).toEqual([name, id, no]);
    }
  });
  test("marking out says to write each one's number or letter by it (v0.9 E941)", () => {
    each((name, q) => {
      if (q.title !== "Mark out") return;
      const [nos, letters] = [q.rows.some((r) => r.no !== undefined), q.rows.some((r) => r.mark)];
      expect([at(name, q), q.say]).toEqual([at(name, q), `Mark these out, and write each one's ${nos && letters ? "number or letter" : nos ? "number" : "letter"} by it`]);
    });
  });
});

describe("v0.9 E940: DIN rail has its slots, trunking hasn't, so the key tells them apart", () => {
  test("drawn on a piece, in the key and on a rail's own picture", () => {
    expect(web("PackPiece")).toContain('{#if it.kind === "rail" && it.next === undefined}{@render slotsIn(it, !!it.up, it.heavy)}{/if}');
    // A slot by its middle, as `railSlots` has it, and along the rail's own way, not its shape's: none past its end.
    expect(web("PackPiece")).toContain("X(it.x + s.along - s.length / 2)");
    expect(web("PackPiece")).toContain("Y(it.y + s.along - s.length / 2)");
    for (const [name, p] of all) for (const q of buildPack(p).filter((x) => x.fitRuns)) for (const r of q.rows) {
      const it = p.pages.flatMap((pg) => pg.gaItems ?? []).find((x) => x.id === r.id)!;
      expect([at(name, q), r.no, !!q.items.find((x) => x.id === r.id)!.up]).toEqual([at(name, q), r.no, !!it.upright]);
    }
    expect(web("PackPrint")).toMatch(/g === "rail"/);
    // In the key as they're drawn: the trunking grey, the rail white (the other way round till 0.9.196).
    const fill = (f: string, rule: string) => web(f).match(new RegExp(`\\n  ${rule.replaceAll(".", "\\.")} \\{\\n    fill: (#[0-9a-f]+);`))?.[1];
    expect([fill("PackPrint", ".run.trunking"), fill("PackPrint", ".run"), fill("PackPrint", ".run.rail")]).toEqual([fill("PackPiece", ".item.trunking.heavy"), "#fff", undefined]);
    expect(fill("PackPiece", ".item.trunking.heavy")).toBe("#e4e4e4");
    for (const [, p] of all) for (const q of buildPack(p).filter((x) => x.fitRuns)) expect([...new Set(q.rows.map((r) => r.group!.replace(/:.*/, "")))].filter((g) => !["DIN rail", "Trunking", "Screwed down", "Label plates"].includes(g))).toEqual([]);
  });
});

describe("v0.9 E944: a strip's pick list is a table", () => {
  // "pick list wasn't tabled data, I'm thinking it should be" (2 Jan 2027, 06:30), on his mock-up of it.
  test("each thing a row, what goes with it under it with its own count; a rule under them together and none between", () => {
    let over = 0;
    each((name, q) => {
      const pick = q.strip?.pick;
      if (!pick) return;
      const t = layPick(pick);
      expect(t.lines.map((l) => l.row)).toEqual(pick);
      let y = t.heads + TABLE.rule;
      for (const [i, l] of t.lines.entries()) {
        expect(l.y).toBeCloseTo(y, 6);
        y += l.tall;
        const next = pick[i + 1];
        expect([name, l.row.what, l.over, l.last]).toEqual([name, l.row.what, !l.row.sub && !!next?.sub, !next?.sub]);
        // What's over others is a heading, so bold; a thing by itself is plain.
        expect(l.what.flat().every((s) => !!s.b === l.over)).toBe(true);
        if (l.over) over++;
        if (l.row.sub) expect(["Marker", "End plate", "Group marker"]).toContain(l.row.what);
      }
    });
    expect(over).toBeGreaterThan(30);
  });
  test("closed up where it's long, so where it goes is under it: then its numbers left to the list; never off its page", () => {
    for (const [name, pack] of packs) for (const q of pack.filter((x) => x.strip?.pick)) expect([name, q.title, pickOn(q.strip!.pick!).pictures, pickOn(q.strip!.pick!).foot + UNDER_PICK.gap + UNDER_PICK.tall <= PACK_BOTTOM]).toEqual([name, q.title, true, true]);
    const x31 = packs.get("KS-01")!.find((q) => /strip X31$/.test(q.title))!.strip!.pick!;
    expect(layPick(x31).foot).toBeGreaterThan(pickOn(x31).foot);
    const kinds = (n: number, long: string) => Array.from({ length: n }, (_, i) => [{ n: 40, what: `Block ${i}` }, { n: 40, what: "Marker", details: long, sub: true as const }, { n: 1, what: "End plate", sub: true as const }]).flat();
    const long = Array.from({ length: 150 }, (_, i) => `${20 + Math.floor(i / 40)}-${(i % 40) + 1}`).join(", ");
    expect(pickOn(kinds(4, long)).lines.filter((l) => l.row.sub && l.row.details).map((l) => l.row.details)).toEqual(Array(4).fill("numbered as in the list"));
    expect(pickOn(kinds(12, "1-1, 1-2")).pictures).toBe(false);
    expect(pickOn(kinds(12, "1-1, 1-2")).foot).toBeLessThan(PACK_BOTTOM);
  });
});

describe("v0.9 E945: what carries on says so", () => {
  test("a step's next page, and the next of a piece's marking out; by a strip's picture, the part of it that's on another page", () => {
    for (const [name] of all) {
      const pages = packs.get(name)!;
      pages.forEach((q, n) => {
        const next = pages[n + 1];
        const more = !!next && (next.title.endsWith(" (continued)") || (q.title === "Mark out" && next.title === "Mark out" && next.of.replace(/ \((?:part|pass) .*\)$/, "") === q.of.replace(/ \((?:part|pass) .*\)$/, "")));
        expect([name, n, carriesOn(pages, n)]).toEqual([name, n, more]);
        // A strip's first page of two has pieces still to come, and its second some that are on.
        if (q.strip && more && next.strip) expect([q.strip.pic.some((x) => x.at === "later"), next.strip.pic.some((x) => x.at === "done")]).toEqual([true, true]);
      });
    }
    expect(web("PackPrint")).toContain("words: `Continued on page ${n + 2 + front}`");
    expect(web("PackPrint")).toContain("words: `Continued from page ${n + front}`");
    expect(web("PackPrint").match(/\{@render carried\(/g)!.length).toBe(3);
  });
});

describe("v0.9 E951: a part's label goes on with it, a rail's once the whole of it's mounted", () => {
  // "is there a step for putting these labels on at the same time that the equipment is mounted …? … or would it be it's own
  // step after the entire rail has been mounted? just in case anything slides" (2 Jan 2027, 06:57 and 06:59).
  test("the last thing done to each rail with a labelled device on it, once, as many as Schedules has for it", () => {
    for (const [name, p] of all) {
      const labels = new Set(deviceLabels(p).map((l) => l.id));
      const pack = packs.get(name)!;
      for (const pg of p.pages.filter((x) => x.surface)) for (const rail of (pg.gaItems ?? []).filter((it) => it.kind === "rail")) {
        const pages = pack.filter((q) => q.rail?.id === rail.id);
        const want = pages[0]?.rail?.parts.filter((x) => labels.has(x.id)).length ?? 0;
        const rows = pages.filter((q) => q.then);
        const strips = pack.flatMap((q) => (q.strip?.lines ?? []).filter((l) => l.labels === rail.id).map((l) => ({ q, l })));
        expect([name, rail.id, rows.length + strips.length]).toEqual([name, rail.id, want ? 1 : 0]);
        // One with no label is drawn with none.
        for (const x of pages.flatMap((q) => q.rail!.parts)) if (!x.strip) expect([name, x.id, !!x.tag]).toEqual([name, x.id, labels.has(x.id)]);
        if (!want) continue;
        const words = rows[0]?.then ?? strips[0]!.l.part;
        const by = rail.upright ? "beside" : "above";
        // KS-01 has one on each as well (v0.9 E950).
        expect([name, words]).toEqual([name, labelsOnDevices(p) ? `Then label the rail: ${want === 1 ? `1 device, ${by} it` : `${want} devices, ${by} each`} and on it` : `Then label the rail: ${want}, ${want === 1 ? "" : "each "}${by} its device`]);
        // Nothing goes on the rail after it, and every label of the rail is on that page's picture, or the steps it says.
        const last = pack.lastIndexOf(pages.at(-1)!);
        if (rows[0]) expect([pack.indexOf(rows[0]), rows[0].rail!.labelled]).toEqual([last, true]);
        else {
          expect(pack.indexOf(strips[0]!.q)).toBeGreaterThan(last);
          expect(strips[0]!.l).toBe(strips[0]!.q.strip!.lines.at(-1)!);
          const steps = [...new Set(pages.filter((q) => q.rail!.parts.some((x) => x.here && !x.strip)).map((q) => q.step!))];
          expect(strips[0]!.l.do).toEqual([`As drawn at step${steps.length > 1 ? "s" : ""} ${steps.length > 1 ? `${steps.slice(0, -1).join(", ")} and ${steps.at(-1)}` : steps[0]}`]);
        }
      }
    }
  });
  test("one that's screwed down or through the door, which can't slide, has its own on with it, said over the list", () => {
    for (const [name, p] of all) {
      const labels = new Set(deviceLabels(p).map((l) => l.id));
      for (const q of packs.get(name)!.filter((x) => isPiece(x) && /^(Rail, |Screwed down|Fit|On .* stands)/.test(x.title))) {
        const has = q.rows.some((r) => labels.has(r.id!));
        // On one page with its rail and trunking (v0.9 E949), it's said over what's screwed down.
        const down = q.rows.find((r) => r.group?.startsWith("Screwed down"));
        const over = q.title.startsWith("Rail") || down ? (down?.group ?? "") : (q.say ?? "");
        expect([at(name, q), (labelsOnDevices(p) ? /its labels, above it and on it$|its label inside the door above it$/ : /its label (above it|inside the door above it)$/).test(over)]).toEqual([at(name, q), has && (q.title.startsWith("Fit") ? q.of.startsWith("Door") && !/inside/.test(q.of) : true)]);
      }
      // So each label's with something: a rail's row, or its part's.
      const on = new Set(p.pages.filter((x) => x.surface).flatMap((pg) => (pg.gaItems ?? []).filter((it) => labels.has(it.id) && !overRail(pg, it)).map((it) => it.id)));
      expect(on.size).toBeLessThanOrEqual(labels.size);
    }
  });
});
