import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { updateDesignPoint } from "./design";
import { newProject, type IoPoint, type Project } from "./model";
import { addPlant, tickPointPin } from "./ops";
import { commonsOffered, shareClass } from "./points";
import { ID_SYMBOLS, idsOffered } from "./termids";

// v0.9 E611, PR 4 (ruled 28 Dec 2026, 14:40 to 15:16): a point's terminals list holds its own terminals, the free ones,
// and from other points only their commons, every one offered but where mains meets ELV or a measurement return meets
// anything else; ids offered by context, with a symbol picker; an empty group shows its point's name.
const terms = readFileSync(new URL("../web/components/PointTerminals.svelte", import.meta.url), "utf8");

/** A sensor of three terminals: Point 1 an active 0–10 V reading (1 +V on nothing, 2 its Return, 3 its Signal), Point 2 a Power input with none. */
function saTt(): { p: Project; id: string; pt: (n: string) => IoPoint } {
  const p = newProject("T");
  const it = addPlant(p, "SA-TT", "Supply air temperature", ["1", "2", "3"], {
    points: [
      { name: "Point 1", form: "analogue-out", pins: ["1", "2", "3"], roles: { "2": "return", "3": "signal" } },
      { name: "Point 2", form: "supply-in", pins: [] },
    ],
  });
  return { p, id: it.id, pt: (n) => p.plant[0]!.points!.find((q) => q.name === n)! };
}

describe("v0.9 E611: a point's terminals list", () => {
  test("fail first: Point 2's list offers Point 1's Return, greyed with its role, and never its Signal", () => {
    const { p, pt } = saTt();
    const offered = commonsOffered(p, p.plant[0]!, pt("Point 2"));
    expect([...offered]).toEqual([["2", { point: "Point 1", role: "return" }]]);
    // The list's rows: the point's own, the free ones and the commons offered; 1 (no role there) and 3 (its Signal) aren't.
    expect(terms).toContain("const rows = $derived(item.terminals.filter((t) => point.pins.includes(t) || !onOther(t) || shared.has(t)));");
    expect(terms).toContain('<span class="chip on held" title="Its role on {common.point}">{ROLE_WORDS[common.role]}</span>');
    expect(terms).toContain("also {common.point} · {ROLE_WORDS[common.role]}");
  });
  test("ticked, a common is shared: kept on the point it's on; anything else ticked still moves", () => {
    const { p, id, pt } = saTt();
    tickPointPin(p, id, "Point 2", "2", true, true);
    expect(pt("Point 1").pins).toEqual(["1", "2", "3"]);
    expect(pt("Point 2").pins).toEqual(["2"]);
    expect(terms).toContain("if (!editor.apply((p) => tickPointPin(p, item.id, point.name, t, on, share))) return;");
    tickPointPin(p, id, "Point 2", "1", true);
    expect(pt("Point 1").pins).toEqual(["2", "3"]);
  });
  test("every common offered but where both have said they're mains and ELV, or a measurement meets anything else", () => {
    const p = newProject("T");
    const it = addPlant(p, "AHU", "Air handling unit", ["1", "2", "3", "4", "5", "6", "7", "8"], {
      points: [
        { name: "Mains", form: "supply-in", pins: ["1", "2"], roles: { "1": "line", "2": "neutral" } },
        { name: "Controls", form: "supply-in", pins: ["3", "4"], roles: { "3": "+v", "4": "0v" } },
        { name: "Temp", form: "analogue-out", pins: ["5", "6"], roles: { "5": "signal", "6": "return" } },
        { name: "Speed", form: "analogue-in", pins: ["7", "8"], roles: { "7": "signal", "8": "return" } },
      ],
    });
    const q = (n: string) => it.points!.find((x) => x.name === n)!;
    const offered = (n: string) => [...commonsOffered(p, it, q(n)).keys()].sort();
    // Nothing said yet: every common offered, the designer deciding.
    expect(offered("Controls")).toEqual(["2", "6", "8"]);
    updateDesignPoint(p, it.id, "Mains", { signal: "230 V AC" });
    updateDesignPoint(p, it.id, "Controls", { signal: "24 V DC" });
    updateDesignPoint(p, it.id, "Speed", { signal: "0–10 V" });
    updateDesignPoint(p, it.id, "Temp", { signal: "PT1000" });
    expect([shareClass(p, it, q("Mains")), shareClass(p, it, q("Controls")), shareClass(p, it, q("Temp")), shareClass(p, it, q("Speed"))]).toEqual(["mains", "elv", "measurement", "elv"]);
    // Mains never meets ELV; a measurement return meets none but another; ELV commons meet freely (a Y's return as a G0).
    expect(offered("Controls")).toEqual(["8"]);
    expect(offered("Mains")).toEqual([]);
    expect(offered("Speed")).toEqual(["4"]);
    expect(offered("Temp")).toEqual([]);
    // Another measurement's return is offered to a measurement.
    const it2 = addPlant(p, "DT", "Dual sensor", ["1", "2", "3"], {
      points: [
        { name: "T1", form: "analogue-out", pins: ["1", "3"], roles: { "1": "signal", "3": "return" }, signal: "NTC 10k" },
        { name: "T2", form: "analogue-out", pins: ["2"], roles: { "2": "signal" }, signal: "NTC 10k" },
      ],
    });
    expect([...commonsOffered(p, it2, it2.points![1]!).keys()]).toEqual(["3"]);
  });
  test("ids offered by context: by its role and its point's voltage, never filled in; a symbol picker", () => {
    expect(idsOffered("line", "supply-in", "24 V AC")).toEqual(["G"]);
    expect(idsOffered("neutral", "supply-in", "24 V AC")).toEqual(["G0"]);
    expect(idsOffered("line", "supply-in", "230 V AC")).toEqual(["L"]);
    expect(idsOffered("neutral", "supply-in", "230 V AC")).toEqual(["N"]);
    expect(idsOffered("line", "supply-in", "400 V AC")).toEqual(["L1", "L2", "L3"]);
    expect(idsOffered("line", "supply-out", "400 V AC")).toEqual(["U", "V", "W"]);
    expect(idsOffered("neutral", "supply-in", "400 V AC")).toEqual(["N"]);
    expect([idsOffered("+v", "supply-in", "24 V DC"), idsOffered("0v", "supply-in", "24 V DC")]).toEqual([["+"], ["−"]]);
    expect(idsOffered("earth", "supply-in", undefined)).toEqual(["E", "PE"]);
    expect(idsOffered("fe", "analogue-out", undefined)).toEqual(["FE"]);
    expect(idsOffered("signal", "analogue-out", undefined)).toEqual(["S", "Y"]);
    expect(idsOffered("return", "analogue-out", undefined)).toEqual(["C", "0V"]);
    expect(idsOffered("common", "contact", undefined)).toEqual(["C", "COM"]);
    expect(idsOffered("input", "dry-in", undefined)).toEqual(["DI"]);
    expect([idsOffered("no", "contact", undefined), idsOffered("nc", "contact", undefined)]).toEqual([["NO"], ["NC"]]);
    expect(idsOffered(undefined, "contact", undefined)).toEqual([]);
    expect(ID_SYMBOLS).toEqual(["⊥", "⏚", "~", "⎓", "+", "−", "±"]);
    // Beside its box, a button each (nothing typed for it; v0.9 E801), and the picker; a list in the terminals' grid.
    expect(terms).toContain('<span class="syms names" role="group" aria-label="Usual names">{#each ids(t) as x (x.id)}');
    const grid = readFileSync(new URL("../web/components/TermsGrid.svelte", import.meta.url), "utf8");
    expect(grid).toContain("for (const n of idsOffered(r, q.form, v)) if (!seen.has(n) && seen.add(n)) list.push({ text: n, says: ROLE_WORDS[r] });");
    expect(terms).toContain('{#each ID_SYMBOLS as y (y)}<button type="button" onmousedown={(e) => addSymbol(e, y)}>{y}</button>{/each}');
  });
});
