/** v0.9 E868: the picked supply drawn, read from the drawing; every column in sight; one switched from another put straight after it. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Project } from "./model";
import { addSupply, addSwitchedLine, conductorsOf, supplyTree } from "./ops";
import { shareOut } from "./grid";
import { SUPPLY_COLS, fedThrough, supplyRows } from "./supplygrid";
import { supplyMap, supplyPictures, type PicPart, type SupplyPic } from "./supplypicture";

const said = (p: PicPart) => [p.tag, p.what].filter(Boolean).join(" ");
/** One as it reads: *Mains → F2-14 6A TYPE D → TX-2-14 TX1*. */
const from = (x: SupplyPic) => (x.source ? [...(x.source.of ? [x.source.of.name, ...x.source.parts.map(said)] : []), said(x.source.part)].join(" → ") : "");
const named = (p: Project) => new Map([...supplyPictures(p).values()].map((x) => [x.supply.name, x]));

describe("v0.9 E868: a supply drawn", () => {
  const p = buildCp02(null).project;
  const pics = named(p);
  test("what it's made at, and what feeds that and through what", () => {
    expect([...pics.values()].map(from)).toEqual(["Incoming supply", "Mains → F2-14 6A TYPE D → TX-2-14 TX1", "UPS → F14-19 6A TYPE D → TX-14-19 TX2", "UPS → F14-56 2A TYPE D → PSU-01 24 V DC power supply, 20 W", "Mains → UPS-01 Uninterruptible power supply, 230 V, 1 kVA"]);
  });
  test("its conductors as its rows have them, a switched one under what it's switched from, each with what it comes through", () => {
    const c = pics.get("Controls")!;
    expect(c.lines.map((l) => [l.depth, l.number, l.name, l.parts.map(said).join(" then ")])).toEqual([
      [0, "3", "CCT", "F2-14A 10A TYPE D"],
      [1, "9", "FCCT", "R2-37 then R2-50"],
      [2, "10", "PCCT", "R3-11 then R3-28"],
      [1, "11", "LT", "B2-71 LAMP TEST"],
      [0, "4", "0V", ""],
    ]);
    expect(c.lines.map((l) => l.id)).toEqual(supplyRows(p).filter((r) => r.supply.name === "Controls").map((r) => r.id));
    expect(c.lines[0]).toMatchObject({ colour: "Rd", size: "1.0", marked: false });
    expect(pics.get("UPS")!.lines.map((l) => [l.marked, l.size])).toEqual([[true, ""], [true, ""]]);
  });
  test("what's made from it, each with what it's made at", () => {
    expect(pics.get("Mains")!.feeds.map((f) => `${f.by.tag} → ${f.name}`)).toEqual(["TX-2-14 → Controls", "UPS-01 → UPS"]);
    expect(pics.get("Controls")!.feeds).toEqual([]);
  });
  test("the whole panel's, each under the one it's made from", () => {
    expect(supplyMap(supplyPictures(p)).map((x) => [x.depth, x.pic.supply.name])).toEqual([[0, "Mains"], [1, "Controls"], [1, "UPS"], [2, "Network"], [2, "24V DC"]]);
  });
  test("every example's: each supply there once, and what's missing said as its row's dot says it", () => {
    for (const q of [p, buildCp01(null).project, buildDb01(null).project, buildBms01(null).project, buildKs01(null).project]) {
      const all = supplyPictures(q);
      expect(supplyMap(all).map((x) => x.pic.supply.id).sort()).toEqual(q.supplies.map((s) => s.id).sort());
      const fed = fedThrough(q);
      for (const l of [...all.values()].flatMap((x) => x.lines)) expect(l.warn).toBe(fed.get(l.id)?.warn);
    }
    const ks = named(buildKs01(null).project);
    expect(ks.get("Mains")!.lines.find((l) => l.name === "TWO")!.warn).toContain("nothing switches it");
    // Nothing on the drawing feeds the spare one.
    expect([from(ks.get("Spare 24V")!), ks.get("Spare 24V")!.source]).toEqual(["", undefined]);
  }, 60000);
  test("one on no sheet yet has its conductors, and nothing to come from", () => {
    const q = newProject("New");
    const s = addSupply(q, { name: "Controls", system: "dc", voltage: 24 });
    const x = supplyPictures(q).get(s.id)!;
    expect([x.source, x.feeds, x.lines.map((l) => [l.parts, l.warn, l.sheets])]).toEqual([undefined, [], [[[], undefined, []], [[], undefined, []]]]);
  });
});

describe("v0.9 E868: one switched from another, where its + is", () => {
  const made = () => {
    const p = newProject("New");
    const s = addSupply(p, { name: "Controls", system: "1ph", voltage: 24 });
    return { p, s, line: conductorsOf(p, s.id)[0]!, tree: () => supplyTree(p, s.id).map((x) => x.d.name) };
  };
  test("straight after the one it's switched from, before any made from that already", () => {
    const x = made();
    addSwitchedLine(x.p, x.line.id, { name: "A", next: true });
    const b = addSwitchedLine(x.p, x.line.id, { name: "B", next: true });
    expect(x.tree()).toEqual([x.line.name, "B", "A", "N"]);
    addSwitchedLine(x.p, b.id, { name: "C", next: true });
    expect(x.tree()).toEqual([x.line.name, "B", "C", "A", "N"]);
  });
  test("several made in their order, a paste's or a template's, stay in it", () => {
    const x = made();
    for (const name of ["A", "B", "C"]) addSwitchedLine(x.p, x.line.id, { name });
    expect(x.tree()).toEqual([x.line.name, "A", "B", "C", "N"]);
  });
});

describe("v0.9 E868: every column in sight", () => {
  test("the long names on two lines; the two that are read from the drawing have the room the rest leave, no more than their words want", () => {
    expect(SUPPLY_COLS.filter((c) => c.wrap).map((c) => c.label)).toEqual(["Wire number", "Mark with name", "Number by terminal"]);
    expect(SUPPLY_COLS.filter((c) => c.gives).map((c) => [c.key, c.gives])).toEqual([["fed", "words"], ["sheets", "words"]]);
    const [fed, sheets] = [{ least: 110, want: 200 }, { least: 66, want: 90 }];
    // Room for all of it; for some of it, the shorter whole; and none, each at its least.
    expect(shareOut(400, [fed, sheets])).toEqual([200, 90]);
    expect(shareOut(250, [fed, sheets])).toEqual([160, 90]);
    expect(shareOut(20, [fed, sheets])).toEqual([110, 66]);
    // One that's typed in takes what's left.
    expect(shareOut(400, [{ least: 140, want: Infinity }, sheets])).toEqual([310, 90]);
  });
});
