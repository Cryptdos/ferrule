/** v0.9.x10 PR 1: terminals as data on their rail; terminal devices go (v0.9 E397). */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { parseDeviceEntry, parseProjectDevices } from "./devices";
import { nextOnRail, railFill, SUITS } from "./ga";
import { checkProject } from "./checks";
import { FORMAT_VERSION, newProject, type Project, type TermBlock } from "./model";
import { addElement, addGaItem, addGaPage, layStrip, placeGaDevice, setStripSettings } from "./ops";
import { panel3d } from "./panel3d";
import { billOfMaterials } from "./schedules";
import { blockWidth, builtExtent, levelConns, levelNumbers, placedStrips, stripBuilt, stripItem, syncStripNumbers } from "./strips";
import { displayTag } from "./tags";
import { parseProject } from "./validate";
import { ownNumbers } from "./ownnumbers.testkit";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

/** Strip X1 of `n` terminals on a sheet, and a backplate with a rail 400 mm long at (50, 100). */
function rig(n: number) {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const ts = Array.from({ length: n }, (_, i) => addElement(p, pg, "terminal", [20 + 4 * i, 40], { params: { strip: "X1" } }));
  const plate = addGaPage(p, "Backplate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
  const rail = addGaItem(p, plate, { kind: "rail", x: 50, y: 100, w: 400, h: 35 });
  return { p, pg, ts, plate, rail };
}
const blocksOf = (p: Project, strip: string) => placedStrips(p).find((q) => q.rs.strip === strip)!.rs.pieces.filter((q): q is TermBlock => q.kind === "block");

describe("v0.9 E397: a rail holds its strips' pieces in rail order", () => {
  test("the format moves on: 126 (on since: v0.9 E419's 127); a file of 125 is refused, naming the Ferrule it needs", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(126);
    const old = JSON.parse(JSON.stringify(newProject("t")));
    old.version = 125;
    expect(() => parseProject(old)).toThrow(/Ferrule/);
  });
  test("laid from Draft's numbers: a block each, its level's function the terminal's, its number on a connection", () => {
    const { p, ts, plate, rail } = rig(4);
    ts[1]!.params.function = "fuse";
    ts[3]!.params.function = "earth";
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), { at: 10 });
    const rs = rail.strips![0]!;
    expect([rs.strip, rs.at]).toEqual(["X1", 10]);
    expect(rs.pieces.map((b) => (b.kind === "block" ? b.levels.map((l) => l.fn).join("/") : b.kind))).toEqual(["feed", "fuse", "feed", "earth"]);
    expect(rs.pieces.map((b) => (b.kind === "block" ? levelNumbers(b.levels[0]!) : []))).toEqual(ts.map((t) => [t.id]));
  });
  test("brackets at each run's ends, end plates where the profile changes and at a run's right end, the tolerance a block (E406's rule)", () => {
    const { p, ts, plate, rail } = rig(4);
    ts[2]!.params.function = "fuse";
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id));
    const ps = placedStrips(p)[0]!;
    expect(ps.pieces.map((q) => q.kind)).toEqual(["bracket", "block", "block", "plate", "block", "plate", "block", "plate", "bracket"]);
    // Its length: brackets, plates, and each block's width and the 0.2 mm tolerance (its fused block's wider, 6.1 at
    // 2.5 mm² push-in since v0.9 E485).
    const [w, wf] = [blocksOf(p, "X1")[0]!, blocksOf(p, "X1")[2]!].map((b) => blockWidth(p, "X1", b)) as [number, number];
    expect(wf).toBe(6.1);
    expect(ps.w).toBeCloseTo(8 * 2 + 1.5 * 3 + 3 * (w + 0.2) + (wf + 0.2), 6);
    expect([ps.x, ps.upright]).toEqual([50, false]);
  });
  test("a gap closes one run and starts the next, each with its own brackets and its own end plate", () => {
    const { p, ts, plate, rail } = rig(4);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), { gapsAfter: { 1: 20 } });
    expect(placedStrips(p)[0]!.pieces.map((q) => q.kind)).toEqual(["bracket", "block", "block", "plate", "bracket", "gap", "bracket", "block", "block", "plate", "bracket"]);
  });
  test("a block holds its levels (one to three, any function), each level's connections (2, 3 or 4, Two on a side), the number on each, its size, connection, colour, cover, note, linked levels and part; kept in the file", () => {
    const { p, ts, plate, rail } = rig(3);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), { levels: [3] });
    const b = rail.strips![0]!.pieces[0] as TermBlock;
    // Its one cover, a flash cover, since v0.9 E476.
    // Its note a spare's note for the builder since v0.9 E553 (its *Note* gone).
    Object.assign(b, { size: 4, connection: "screw", colour: "Gy", flash: true, builderNote: "Spare", linked: true, part: "TB-4" } satisfies Partial<TermBlock>);
    b.levels[0] = { fn: "disconnect", conns: 3, twoOn: "panel", on: { f1: ts[0]!.id, p2: ts[0]!.id } };
    b.levels[2]!.fn = "earth";
    expect(levelConns(b.levels[0]!)).toEqual(["f1", "p1", "p2"]);
    expect(levelConns({ conns: 4 })).toEqual(["f1", "f2", "p1", "p2"]);
    expect(levelConns({})).toEqual(["f1", "p1"]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    const got = back.pages.find((x) => x.id === plate)!.gaItems!.find((x) => x.id === rail.id)!.strips![0]!.pieces[0];
    expect(got).toEqual(b);
  });
  test("a strip's settings are held once, by its name; a block's own wins over its strip's", () => {
    const { p, ts, plate, rail } = rig(2);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id));
    setStripSettings(p, "X1", { connection: "screw", size: 6 });
    expect(p.strips).toEqual({ X1: { connection: "screw", size: 6 } });
    const [a, b] = blocksOf(p, "X1");
    b!.size = 2.5;
    expect([blockWidth(p, "X1", a!), blockWidth(p, "X1", b!)]).toEqual([7.9, 5.1]);
    setStripSettings(p, "X1", { connection: null, size: null });
    expect(p.strips).toBeUndefined();
  });
  test("read once from the rail by the layout's fill, the pack, 3D and the bill", () => {
    const { p, ts, plate, rail } = rig(3);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id));
    const ps = placedStrips(p)[0]!;
    const pack = buildPack(p).find((q) => q.strip?.name === "X1")!;
    expect(pack.strip!.lines).toHaveLength(ps.pieces.length);
    const m = panel3d(p)!;
    expect(m.blocks.some((b) => b.id === stripItem(ps).id)).toBe(true);
    // Its full name, its colour said, since v0.9 E565 (its short code first from v0.9 E490).
    expect(billOfMaterials(p).find((r) => r.item === "Push-in, feed-through, 2.5 mm², beige")).toMatchObject({ quantity: 3 });
    expect(billOfMaterials(p).find((r) => r.item === "End bracket, 8 mm")).toMatchObject({ quantity: 2 });
    expect(builtExtent(stripBuilt(p, ps.rs)).w).toBeCloseTo(ps.w, 6);
  });
  test("a terminal deleted in Draft leaves its connection empty and its block where it is (E401's rule, with the model)", () => {
    const { p, pg, ts, plate, rail } = rig(3);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id));
    const before = placedStrips(p)[0]!.pieces.map((q) => `${q.kind}@${q.at}`);
    p.pages.find((x) => x.id === pg)!.elements = p.pages.find((x) => x.id === pg)!.elements.filter((e) => e.id !== ts[1]!.id);
    expect(syncStripNumbers(p)).toBe(true);
    expect(blocksOf(p, "X1").map((b) => levelNumbers(b.levels[0]!))).toEqual([[ts[0]!.id], [], [ts[2]!.id]]);
    expect(placedStrips(p)[0]!.pieces.map((q) => `${q.kind}@${q.at}`)).toEqual(before);
  });
});

describe("v0.9 E397: terminal devices go", () => {
  test("the terminal and strip-part kinds aren't kinds of device; the shared library's suit nothing now, a note saying what they were", () => {
    const gone = ["terminal", "fuseTerminal", "disconnectTerminal", "earthTerminal", "endPlate", "endClamp", "markerCarrier", "jumper"];
    for (const k of gone) expect(SUITS.map((x) => x.key)).not.toContain(k);
    const read = parseProjectDevices(gone.map((kind, i) => ({ id: `d${i}`, name: kind, kind, w: 5, h: 60, d: 40 })));
    expect(read.map((d) => d.kind)).toEqual(gone.map(() => ""));
    // The library outlives any project, so its device says what it was (v0.9 E216's way).
    const lib = parseDeviceEntry({ id: "l1", serial: "ABCD1234", name: "Feed-through", maker: "", part: "", kind: "terminal", w: 5, h: 60, d: 40 });
    expect([lib.kind, lib.notes]).toEqual(["", "Was a terminal strip part (terminal): a strip's blocks are set up in the Terminals window now"]);
  });
  test("the strip window, Layout's strip parts and Draft's jumpers are gone; Layout draws a rail's strips", () => {
    expect(existsSync(new URL("../web/components/StripWindow.svelte", import.meta.url))).toBe(false);
    const layer = read("web/components/GaLayer.svelte");
    expect(layer).toContain("placedStrips(project, page).map(");
    expect(read("web/components/GaProps.svelte")).not.toContain("stripName");
  });
});

describe("v0.9 E397: a strip on its rail is counted as what's on it", () => {
  test("rail fill counts its length and names it; one over a device or off the rail's end is said by its name, Show its rail", () => {
    const { p, ts, plate, rail } = rig(4);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), { at: 10 });
    const ps = placedStrips(p)[0]!;
    const fill = railFill(p.pages.find((x) => x.id === plate)!, p)[0]!;
    expect([fill.used, fill.devices.length, fill.strips.length]).toEqual([Math.round(ps.w * 10) / 10, 0, 1]);
    const said = () => checkProject(p).map((f) => [f.message, f.ids]).filter(([m]) => /rail 1:/.test(String(m)));
    expect(said()).toContainEqual([`Backplate: rail 1: ${Math.round(ps.w * 10) / 10} of 400 mm used (${Math.round((ps.w / 400) * 100)}%), 1 strip`, [rail.id]]);
    // A device laid over it, and the strip pushed off the rail's end.
    const dev = addGaItem(p, plate, { kind: "device", x: 70, y: 85, w: 20, h: 65, refs: [] });
    expect(said().map(([m]) => m)).toContain("Backplate: rail 1: strip X1 and a device overlap");
    expect(said().find(([m]) => String(m).endsWith("overlap"))![1]).toEqual([rail.id, dev.id]);
    rail.strips![0]!.at = 390;
    expect(said().map(([m]) => m)).toContain("Backplate: rail 1: strip X1 runs off the end of the rail");
    expect(said().find(([m]) => String(m).endsWith("off the end of the rail"))![1]).toEqual([rail.id]);
  });
  test("a part is put against a strip as against a part, and a part never pushes one along", () => {
    const { p, ts, plate, rail } = rig(4);
    layStrip(p, plate, rail.id, "X1", ts.map((t) => t.id), { at: 100 });
    const ps = placedStrips(p)[0]!;
    // Dropped just short of it: against its first bracket.
    const a = placeGaDevice(p, plate, { kind: "device", x: ps.x - 22, y: 77.5, w: 18, h: 80, refs: [] });
    expect(a.x + a.w).toBeCloseTo(ps.x, 6);
    // Dropped between that part and the strip, where it would push the strip along: refused, saying why.
    expect(() => placeGaDevice(p, plate, { kind: "device", x: a.x + 10, y: 77.5, w: 18, h: 80, refs: [] })).toThrow("No room on the rail: strip X1 is in the way, and a part doesn't push it along");
    // The next part offered after one that touches the strip: none, it's full there.
    expect(nextOnRail(p.pages.find((x) => x.id === plate)!, a, { w: 18, h: 80 }, p)).toEqual({ full: true });
  });
});

describe("v0.9 E397: the examples rebuilt, each strip as it stood at 0.9.128", () => {
  const tags = (p: Project, strip: string) => blocksOf(p, strip).map((b) => b.levels.map((l) => levelNumbers(l).map((id) => displayTag(p.pages.flatMap((x) => x.elements).find((e) => e.id === id)!, p)).join("+")).join(" / "));
  test("KS-01: X5, X19, X6 and X7 laid, their blocks and numbers as they were, their jumpers the strips'", () => {
    // Every supply ticked Number by terminal (v0.9 E483's opt-out): the terminals keep the sheet-columns read here.
    const ks = ownNumbers(buildKs01(null).project);
    expect(tags(ks, "X5")).toEqual(["25-37", "25-40", "25-42", "25-45", "25-48", "25-51 / 25-53", "25-56 / 25-59", "25-62", "25-64"]);
    expect(tags(ks, "X19")).toEqual(["41-9 / 41-14 / 41-19", "41-24"]);
    expect(tags(ks, "X6")).toEqual(["28-31", "28-40", "28-49", "28-58", "28-66 / 28-66A"]);
    expect(tags(ks, "X7")).toEqual(["28-8 / 28-13", "28-18 / 28-23"]);
    expect(blocksOf(ks, "X0").length).toBe(28);
    // v0.9 E402: X22, laid on a rail of its own, its three jumpers made on it.
    expect(tags(ks, "X22")).toEqual(["41-10", "41-13", "41-16", "41-25 / 41-25A", "41-28 / 41-28A"]);
    // X30's and X32's since v0.9 E453 (every block family on strips, on backplate C1, laid first); X34's since v0.9 E552
    // (over an earth between, on the wall's rail); X21's since v0.9 E577 (across its two blocks of three connections).
    expect(placedStrips(ks).flatMap((q) => (q.rs.jumpers ?? []).map((j) => `${q.rs.strip}:${j.level}`))).toEqual(["X30:0", "X32:0", "X5:0", "X6:0", "X7:0", "X21:0", "X22:0", "X22:0", "X22:1", "X34:0"]);
  });
  test("CP-02: every strip on its rail, a block a number, in Draft's order", () => {
    const { project: cp } = buildCp02(null);
    const strips = placedStrips(cp);
    expect(strips.map((q) => q.rs.strip).sort()).toEqual(["X1", "X2", "X3", "X4", "X5", "X6", "X7"]);
    for (const q of strips) for (const b of q.rs.pieces) expect(b.kind === "block" && b.levels.length === 1 && levelNumbers(b.levels[0]!).length === 1).toBe(true);
    for (const q of strips) expect(q.x + q.w).toBeLessThanOrEqual(q.rail.x + q.rail.w);
  }, 60000);
});
