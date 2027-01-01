/** v0.9 E869: every sheet as a picture: where the pointer puts one, the card a key goes to, and which pictures are drawn first. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "../core/model";
import { addSheets, moveSheets, setSheetCell, sheetsOf } from "../core/sheetlist";
import { KEYS, type KeyRow } from "./keys";
import { acrossOf, cardBy, gapAt, nextDrawn } from "./sheetcards";

const src = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
/** Seven cards, three to a row, 100 by 80 with 20 between. */
const cards = Array.from({ length: 7 }, (_, i) => ({ left: 120 * (i % 3), right: 120 * (i % 3) + 100, top: 100 * Math.floor(i / 3), bottom: 100 * Math.floor(i / 3) + 80 }));

describe("v0.9 E869: where one goes", () => {
  test("before or after the card the pointer's over, by which half of it", () => {
    expect(gapAt(cards, 130, 40)).toEqual({ at: 1, card: 1, side: "l" });
    expect(gapAt(cards, 200, 40)).toEqual({ at: 2, card: 1, side: "r" });
  });
  test("between two, at the nearer; past a row's end, after its last, and not at the start of the next", () => {
    expect(gapAt(cards, 104, 40)).toEqual({ at: 1, card: 0, side: "r" });
    expect(gapAt(cards, 116, 40)).toEqual({ at: 1, card: 1, side: "l" });
    expect(gapAt(cards, 420, 70)).toEqual({ at: 3, card: 2, side: "r" });
    // Under the last row, and with none at all.
    expect(gapAt(cards, 300, 400)).toMatchObject({ card: 6, side: "r", at: 7 });
    expect(gapAt([], 10, 10)).toBeNull();
  });
  test("what it says is where it lands: put in there, or those dragged there", () => {
    const p = newProject("New");
    setSheetCell(p, sheetsOf(p)[0]!.id, "title", "A");
    addSheets(p, ["B", "C", "D"].map((title) => ({ title })), sheetsOf(p)[0]!.id);
    const names = () => sheetsOf(p).map((s) => s.title).join("");
    expect(names()).toBe("ABCD");
    const at = (n: number) => (n <= 0 ? "first" : sheetsOf(p)[n - 1]!.id);
    addSheets(p, [{ title: "x" }], at(2));
    addSheets(p, [{ title: "y" }], at(0));
    expect(names()).toBe("yABxCD");
    // B and D, at the gap before y.
    moveSheets(p, sheetsOf(p).filter((s) => ["B", "D"].includes(s.title)).map((s) => s.id), sheetsOf(p)[0]!.id);
    expect(names()).toBe("BDyAxC");
    moveSheets(p, [sheetsOf(p)[0]!.id], sheetsOf(p)[6]?.id ?? null);
    expect(names()).toBe("DyAxCB");
  });
});

describe("v0.9 E869: by its keys", () => {
  test("an arrow goes to the one beside, over or under it, by how many are on a row, and never off the end", () => {
    expect(acrossOf(cards)).toBe(3);
    expect(["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].map((k) => cardBy(k, 4, 3, 7))).toEqual([5, 3, 6, 1]);
    expect([cardBy("ArrowLeft", 0, 3, 7), cardBy("ArrowDown", 6, 3, 7), cardBy("Enter", 4, 3, 7)]).toEqual([0, 6, undefined]);
  });
  test("each is on the keys' one list", () => {
    expect((KEYS as readonly KeyRow[]).filter((k) => k.on.includes("sheets")).map((k) => k.key)).toEqual(["Enter", "Ctrl+click", "Shift+click", "F2", "Ctrl+D", "Ctrl+wheel"]);
  });
});

describe("v0.9 E869: the pictures", () => {
  test("those waiting, the nearest to the sheet being worked on first, a few at a time", () => {
    const order = [..."abcdefgh"];
    expect(nextDrawn(new Set(order), order, "d", 4)).toEqual(["d", "c", "e", "b"]);
    expect(nextDrawn(new Set(["h", "a"]), order, "d", 4)).toEqual(["a", "h"]);
    expect(nextDrawn(new Set(), order, "d", 4)).toEqual([]);
  });
});

describe("v0.9 E869: how it's reached", () => {
  test("the sheet list's + asks where; its ▾ has one after this one, and every sheet, which asks nothing", () => {
    const tree = src("components/SheetTree.svelte");
    for (const s of ["onclick={() => editor.showSheets(true)}", ">Sheet after this one</button>", "editor.showSheets(false))}", ">Every sheet…</button>"]) expect(tree.includes(s)).toBe(true);
  });
  test("it's a window as any is: it goes in a tile, and is kept there once one's been put in", () => {
    const docks = src("docking.svelte.ts");
    expect([/DOCKABLE = \[[^\]]*"sheets"/.test(docks), docks.includes('sheets: "Sheets",')]).toEqual([true, true]);
    const w = src("components/SheetsWindow.svelte");
    expect(w.includes('if (!editor.windowTile("sheets")) onclose();')).toBe(true);
    // A new one and its title are one act, and the next one another.
    expect([w.split("{ merge: merge() }").length - 1, w.split("act++;").length - 1]).toEqual([2, 2]);
  });
});
