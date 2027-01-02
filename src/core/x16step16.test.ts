import { sheetsOf, surfacesOf } from "./panel";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { addGaItem } from "./ops";
import { cutList, cutPieces, pieceNumbers } from "./schedules";
import { localGeometry, type Prim } from "./symbols";
import { elementTexts } from "./tags";

const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
const texts = (prims: Prim[]) => (prims.filter((q) => q.t === "text") as Extract<Prim, { t: "text" }>[]).map((q) => q.text);

describe("E382: a cut list", () => {
  test("KS-01: by section and length, in the order the pieces are numbered, two rails of one length counted together, a total a section", () => {
    const { project: p } = buildKs01(null);
    const list = cutList(p);
    const two = list.rows.find((r) => r.section === "DIN rail 35 mm" && r.length === 150)!;
    // Three since v0.9 E361's X19 on a rail of its own; two since v0.9 E401 and E406 made that rail 200 mm.
    expect(two.count).toBe(2);
    // An M4 bar's since v0.9 E343.
    expect(list.totals.map((t) => t.section)).toEqual(["Trunking 40 wide × 60 deep", "DIN rail 35 mm", "Trunking 30 wide, depth not set", "Trunking 40 wide, depth not set", "Earth bar M6, 3 ways", "Earth bar M5, 2 ways", "Earth bar M4, 2 ways"]);
    const rails = list.rows.filter((r) => r.section === "DIN rail 35 mm");
    expect(list.totals.find((t) => t.section === "DIN rail 35 mm")!.length).toBe(rails.reduce((a, r) => a + r.length * r.count, 0));
  });
  test("each piece numbered in build order: trunking, then rails, then earth bars, a sheet at a time", () => {
    const { project: p } = buildKs01(null);
    const ps = cutPieces(p);
    expect(ps.map((x) => x.no)).toEqual(ps.map((_x, i) => i + 1));
    const first = ps.filter((x) => x.sheet === ps[0]!.sheet).map((x) => x.section.split(" ")[0]);
    expect(first).toEqual([...first].sort((a, b) => ["Trunking", "DIN", "Earth"].indexOf(a!) - ["Trunking", "DIN", "Earth"].indexOf(b!)));
    expect(pieceNumbers([1, 2, 3, 7, 9, 10])).toBe("1–3, 7, 9–10");
  });
  test("kept up as the layouts change: a rail added comes in", () => {
    const { project: p } = buildKs01(null);
    const plate = surfacesOf(p).find((pg) => pg.title === "Door: inside")!;
    addGaItem(p, plate.id, { kind: "rail", x: 220, y: 300, w: 150, h: 35 });
    expect(cutList(p).rows.find((r) => r.section === "DIN rail 35 mm" && r.length === 150)!.count).toBe(3);
  });
  test("a sheet that can be placed: KS-01's and CP-02's *Cut list* sheets", { timeout: 60000 }, () => {
    const { project: p, parts } = buildKs01(null);
    const t = texts(localGeometry(parts.cutList!, elementTexts(parts.cutList!, p)).prims);
    // 23–24 since v0.9 E361's rail for X19 (19) came before them; 19 apart since v0.9 E401 and E406 made it 200 mm;
    // 24–25 since v0.9 E402's rail for X22 (20) came before them too, 25–26 since v0.9 E584's for X25 (21).
    expect(t).toEqual(expect.arrayContaining(["CUT LIST", "SECTION", "25–26", "TOTAL DIN rail 35 mm"]));
    expect(t).not.toContain("19, 25–26");
    const cp = buildCp02(null).project;
    const sheet = sheetsOf(cp).at(-1)!;
    expect(sheet.title).toBe("Cut list");
    const el = sheet.elements.find((e) => e.symbol === "cutlist")!;
    expect(texts(localGeometry(el, elementTexts(el, cp)).prims)).toEqual(expect.arrayContaining(["830", "6", "1–6"]));
  });
  test("Schedules has *Cut list*, downloaded as CSV; each piece's number on the layout, on screen", () => {
    const sch = src("components/SchedulesDialog.svelte");
    // A row of the list since v0.9 E332 (a tab before).
    expect(sch).toContain('{ key: "cut", name: "Cut list"');
    expect(sch).toContain('table("cut list", ');
    // A rail's number on screen in its place since v0.9 E17; the cut number is the cut list's alone.
    expect(src("components/GaLayer.svelte")).toContain(':global(body.printing) .ga .railno');
  });
});
