/** v0.9.x4 step 10 (E103): a block of levels whose levels are of different kinds, a fuse over a feed-through. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { stripChecks } from "./checks";
import { deviceCell, suitsKind } from "./devices";
import { newProject, type Project } from "./model";
import { addElement, addProjectDevice, setDevices, updateProjectDevice, updateElementAnywhere, addGaItem, addGaPage, placeGaDevice } from "./ops";
import { levelKinds, stripPieces, stripTerminals } from "./strips";
import { stripSize } from "./ga";
import { ratedByDevice } from "./symbols";
import { parseProject } from "./validate";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const size = () => ({ w: 5, h: 60 });

/** Strip X1 of terminals drawn as these, across a sheet. */
function strip(kinds: string[]): { p: Project; ids: string[]; keys: string[] } {
  const p = newProject("x");
  const ids = kinds.map((k, i) => addElement(p, p.pages[0]!.id, "terminal", [20 + 4 * i, 40], { params: { strip: "X1", function: k } }).id);
  return { p, ids, keys: ids.map((id) => `el:${id}`) };
}
const combo = (p: Project) => addProjectDevice(p, { name: "Combo", maker: "", part: "", d: 60, kind: "fuseTerminal", w: 6, h: 90, levels: 2, below: ["terminal"], connection: "screw" });

describe("E103: each level says its kind", () => {
  test("a device's levels, upper first: its Suits, then those under it; kept in the file only where they differ", () => {
    const { p } = strip([]);
    const d = combo(p);
    expect(levelKinds(d)).toEqual(["fuseTerminal", "terminal"]);
    expect([suitsKind(d, "fuseTerminal"), suitsKind(d, "terminal"), suitsKind(d, "earthTerminal")]).toEqual([true, true, false]);
    expect(deviceCell(d, "levels", d.kind).text).toBe("2, fused over feed-through");
    expect(parseProject(JSON.parse(JSON.stringify(p))).devices![0]!.below).toEqual(["terminal"]);
    updateProjectDevice(p, d.id, { below: ["fuseTerminal"] });
    expect(d.below).toBeUndefined();
    updateProjectDevice(p, d.id, { levels: 3, below: ["terminal", "earthTerminal"] });
    expect(levelKinds(d)).toEqual(["fuseTerminal", "terminal", "earthTerminal"]);
    updateProjectDevice(p, d.id, { levels: 1 });
    expect(d.below).toBeUndefined();
  });

  test("given to a fuse and the feed-through after it; refused the other way round, with why, changing nothing", () => {
    const { p, ids, keys } = strip(["fuse", "plain", "plain", "fuse"]);
    const d = combo(p);
    setDevices(p, keys.slice(0, 2), d.id);
    const [b] = stripPieces(p, "X1", size);
    expect([b!.terminals.map((e) => e.id), b!.levels, b!.spare]).toEqual([ids.slice(0, 2), 2, 0]);
    expect(stripChecks(p)).toEqual([]);
    expect(() => setDevices(p, keys.slice(2), d.id)).toThrow(/upper level, which is fused/);
    expect(stripTerminals(p, "X1").slice(2).map((e) => e.device)).toEqual([undefined, undefined]);
  });

  test("given to a whole strip, it goes where its kinds follow each other", () => {
    const { p } = strip(["plain", "fuse", "plain", "fuse", "fuse", "plain"]);
    const d = combo(p);
    setDevices(p, ["strip:X1"], d.id);
    expect(stripTerminals(p, "X1").map((e) => !!e.device)).toEqual([false, true, true, false, true, true]);
  });

  test("Check: a terminal changed since isn't what its level is", () => {
    const { p, ids, keys } = strip(["fuse", "plain"]);
    setDevices(p, keys, combo(p).id);
    updateElementAnywhere(p, ids[1]!, { params: { function: "disconnect" } });
    const f = stripChecks(p);
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toContain("on its device, Combo, its lower level, where it is, is a terminal");
  });
});

describe("E103: KS-01's case, the strip window and the pack", () => {
  const p = buildKs01(null).project;
  const x6 = stripPieces(p, "X6", size);
  test("X6's last two are one block; the fuse's rating is its device's", () => {
    const b = x6.at(-1)!;
    expect(b.terminals.map((e) => e.params.function ?? "plain")).toEqual(["fuse", "plain"]);
    expect(b.spare).toBe(0);
    expect(ratedByDevice(p, b.terminals[0]!)).toBe(true);
    expect(stripChecks(p).filter((f) => f.message.startsWith("Strip X6"))).toEqual([]);
  });
  test("the pack draws each level its kind on its band", () => {
    const q = buildKs01(null).project;
    const refs = stripTerminals(q, "X6").map((e) => e.id);
    const plate = addGaPage(q, "Spare plate", { view: "backplate", scale: 5, enclosure: { w: 600, h: 800 } }).id;
    const s = stripSize(q, refs);
    addGaItem(q, plate, { kind: "rail", x: 50, y: 90, w: 300, h: 35 });
    placeGaDevice(q, plate, { kind: "device", x: 60, y: 60, w: s.w, h: s.h, refs });
    const step = buildPack(q).find((pg) => pg.strip?.name === "X6")!;
    expect(step.strip!.pic.at(-1)!.kinds).toEqual(["fuseTerminal", "terminal"]);
    expect(step.strip!.lines.some((l) => /\(upper\) and .*\(lower\) in/.test(l.what))).toBe(true);
    expect(read("PackPrint.svelte")).toContain("{#each q.kinds as k, n (n)}");
  });
  test("the windows: a row each level on its device's page; its pills; the devices offered suit every level", () => {
    expect(read("DeviceProps.svelte")).toContain("{levelName(kinds.length, n)} level");
    const w = read("StripWindow.svelte");
    expect(w).toContain("levelProblem(editor.project, d, new Set(pickedIds), tagOf)");
    expect(w).toContain("TERMINAL_KIND_SHORT[k]!.toLowerCase()");
  });
});
