import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { buildPack, type PackPage } from "./buildpack";
import { panelFront, panelPlates } from "./ga";
import { PACK_T, PACK_WHERE, whereOf, wherePlace } from "./packpages";
import { textWidth } from "./textwidth";
import { exportDetails, exportHeadPlace } from "./titleblock";

/** v0.9 E239: *Where you are* says where you are: the piece's name on it, each looking like what it is, and in the step's title. */
const ks = buildKs01(null).project;
const db = buildDb01(null).project;
const cp = buildCp02(null).project;
const packs = [ks, db, cp].map(buildPack);
const said = (pg: PackPage) => {
  const q = wherePlace(pg.where!);
  return q.on?.lines.join(" ") ?? q.under;
};
const first = (pack: PackPage[], of: string) => pack.find((p) => p.of === of || p.of.startsWith(`${of} (`))!;

describe("v0.9 E239: where you are", () => {
  test("a panel with one door and one plate: the door, its inside and the plate are three pictures", () => {
    const front = panelFront(db)!;
    const plate = panelPlates(db)[0]!;
    const back = { ...front, ga: { ...front.ga!, view: "door-back" as const } };
    const [a, b, c] = [front, back, plate].map((p) => whereOf(db, p));
    expect([a!.word, b!.word, c!.word]).toEqual(["DOOR", "INSIDE THE DOOR", "BACKPLATE"]);
    expect([a!.look, b!.look, c!.look]).toEqual(["door", "door", "plate"]);
    // From inside, the other way round: its hinges at the other side.
    expect(a!.cells[0]!.hinge).not.toBe(b!.cells[0]!.hinge);
    for (const w of [a!, b!, c!]) expect(wherePlace(w).on).toBeTruthy();
  });

  test("the piece's name on every page of one, on it or under it", () => {
    for (const pack of packs) for (const pg of pack.filter((x) => x.where)) expect([pg.of, !!said(pg)]).toEqual([pg.of, true]);
    expect(["Backplate C1", "Backplate C2", "Door", "Door: inside", "Left side", "Bottom", "Wall C1|C2: left face"].map((of) => said(first(packs[0]!, of)))).toEqual([
      "BACKPLATE C1", "BACKPLATE C2", "DOOR", "INSIDE THE DOOR", "LEFT SIDE", "BOTTOM", "WALL C1|C2, LEFT FACE",
    ]);
    expect(said(first(packs[1]!, "Backplate"))).toBe("BACKPLATE");
  });

  test("a name on its piece keeps inside it, and one under it inside the picture's room", () => {
    for (const pack of packs)
      for (const pg of pack.filter((x) => x.where)) {
        const q = wherePlace(pg.where!);
        for (const l of q.on?.lines ?? []) expect(textWidth(l, PACK_T)).toBeLessThan(q.w - 4);
        if (q.under) expect([q.under, textWidth(q.under, PACK_T) <= PACK_WHERE.w]).toEqual([q.under, true]);
      }
  });

  test("a leaf of two is named; the doors mirrored from inside, each still at its own place", () => {
    const two = buildPack(buildCp01(null).project).find((p) => p.of.startsWith("Door: Leaf 2"))!;
    expect(said(two)).toBe("DOOR LEAF 2");
    expect(two.where!.cells.map((c) => c.hinge)).toEqual(["left", "right"]);
  });

  test("the step's title says the piece as well", () => {
    for (const pack of packs)
      for (const pg of pack.filter((x) => x.where)) {
        const title = (pg.head ?? pg.title).toLowerCase();
        const piece = pg.of.startsWith("Backplate") ? pg.of.replace(/ \(.*$/, "") : /^Door/.test(pg.of) ? "door" : pg.of.replace(/ \(.*$/, "").replace(": ", ", ");
        expect([pg.title, title.includes(piece.toLowerCase())]).toEqual([pg.title, true]);
      }
    const heads = new Set(packs[0]!.map((p) => p.head));
    // A rail named as the layout badges it since v0.9 E390, its cut piece beside it where the two differ; a strip's own
    // pages name the rail alone (its cut pieces are 13 and 26 since v0.9 E341's trunking and E343's M4 bar on C2; 27 since
    // v0.9 E402's rail 10 for X22, piece 20, came before it; 28 since v0.9 E584's rail 11 for X25, piece 21, did).
    for (const h of ["Screwed down on backplate C1", "On PAN1, on backplate C1: its ways", "On rail 3, on backplate C2: terminal strip X0", "Drill and cut the door", "Cut-outs in the right side", "On rail 1, cut piece 28, on the left side"]) expect(heads).toContain(h);
  });

  // Since v0.9 E578 a step's page has *Initial when done* in the head's corner, the details narrower beside it, and a
  // long title smaller, down to 3.6 mm, to clear them (5 mm always, the details 62 mm a column from the right, before).
  test("no title runs into the set's details at its right", () => {
    for (const [i, pack] of packs.entries()) {
      const lines = exportDetails([ks, db, cp][i]!, new Date());
      expect(lines.length).toBeGreaterThan(0);
      const rows = Math.ceil(lines.length / 2);
      for (const pg of pack) {
        const t = `${pg.step ? `Step ${pg.step} · ` : ""}${pg.head ?? pg.title}${pg.title.endsWith(" (continued)") && pg.head ? " (continued)" : ""}`;
        const at = exportHeadPlace(297, { logo: false, initial: !!pg.step || !!pg.inventory, title: t, labels: lines.map((l) => l.label), rows });
        const left = at.labelsAt - Math.max(...lines.slice(0, rows).map((l) => textWidth(l.label, 2.2)));
        expect(at.title).toBeGreaterThanOrEqual(3.6);
        expect([t, 10 + textWidth(t, at.title) < left]).toEqual([t, true]);
      }
    }
  });
});
