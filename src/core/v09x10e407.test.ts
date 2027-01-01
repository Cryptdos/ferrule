import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project } from "./model";
import { generateFromNumbers, setStripSettings } from "./ops";
import { placedStrips, stripBlocks, type PlacedStrip } from "./strips";
import { generatedBlocks, stripNumbers } from "./termnums";
import { pushIn } from "./pushin.testkit";

/** v0.9 E407: Generate from numbers…, common blocks only (ruled 11:24, 13:33, 14:16, 15:36 to 15:54). */
const ks = pushIn(buildKs01(null).project);
const strip = (p: Project, name: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === name)!;
const where = (p: Project, name: string) => ({ page: strip(p, name).page.id, rail: strip(p, name).rail.id });

describe("v0.9 E407: Generate from numbers… proposes a common block a number", () => {
  test("from the strip's unplaced numbers, a block each in number order, at the strip's connection and size, by its generic name", () => {
    const g = generatedBlocks(ks, "X0");
    expect(g.map((b) => b.tag)).toEqual(["16-21", "16-22", "16-24", "16-34"]);
    expect(g.every((b) => b.fn === "feed" && b.size === 2.5 && !b.from)).toBe(true);
    expect(g[0]!.name).toBe("Terminal block, push-in, 2.5 mm², feed-through");
  });
  test("from the numbers picked instead, placed ones said where they move from; a fused one at 4 mm² (V22)", () => {
    const ns = stripNumbers(ks, "X0");
    const fused = ns.find((n) => n.tag === "1-68")!;
    const g = generatedBlocks(ks, "X0", [fused.id, ns.find((n) => n.tag === "16-22")!.id]);
    expect(g.map((b) => [b.tag, b.fn, b.size, b.from ?? ""])).toEqual([
      ["1-68", "fuse", 4, "10"],
      ["16-22", "feed", 2.5, ""],
    ]);
  });
  test("common blocks only (15:36): a function with no common block at the strip's connection and size isn't proposed", () => {
    const p = clone(ks);
    setStripSettings(p, "X19", { size: 35 });
    const g = generatedBlocks(p, "X19", stripNumbers(p, "X19").map((n) => n.id));
    expect(g.some((b) => b.fn === "disconnect")).toBe(false);
    expect(g.length).toBeLessThan(stripNumbers(p, "X19").length);
  });
});

describe("v0.9 E407: what's ticked goes in at the strip's foot, one undo", () => {
  test("each with its number on, in number order, standard beige whatever the strip's colour; the strip's then the designer's", () => {
    const p = clone(ks);
    setStripSettings(p, "X0", { colour: "Gy" });
    const w = where(p, "X0");
    const before = stripBlocks(strip(p, "X0").rs).length;
    const ids = generatedBlocks(p, "X0").map((b) => b.id);
    const made = generateFromNumbers(p, w.page, w.rail, "X0", [ids[2]!, ids[0]!]);
    const bs = stripBlocks(strip(p, "X0").rs);
    expect(bs.length).toBe(before + 2);
    expect(bs.slice(-2).map((b) => b.id)).toEqual(made.map((b) => b.id));
    expect(bs.slice(-2).map((b) => b.levels[0]!.on)).toEqual([ids[0], ids[2]]);
    expect(bs.slice(-2).map((b) => b.colour)).toEqual(["Be", "Be"]);
    expect(stripNumbers(p, "X0").filter((n) => !n.at).map((n) => n.tag)).toEqual(["16-22", "16-34"]);
  });
  test("a number placed already moves onto its new block; nothing to take is refused", () => {
    const p = clone(ks);
    const w = where(p, "X0");
    const n = stripNumbers(p, "X0").find((x) => x.tag === "1-68")!;
    generateFromNumbers(p, w.page, w.rail, "X0", [n.id]);
    const bs = stripBlocks(strip(p, "X0").rs);
    expect(bs[9]!.levels[0]!.on).toBeUndefined();
    expect(bs.at(-1)!.levels[0]).toMatchObject({ fn: "fuse", on: n.id });
    expect(bs.at(-1)!.size).toBe(4);
    expect(() => generateFromNumbers(p, w.page, w.rail, "X0", [])).toThrow("Nothing to generate");
  });
});
