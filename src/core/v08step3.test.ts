/** v0.8 round one, step 3: the Terminals window (design-v0.8.md §4). */
import { describe, expect, test } from "bun:test";
import { FORMAT_VERSION, newProject, type PinInfo } from "./model";
import { addPlant, autoNumberTerminals, clearTerminalNumbers, connect, movePin, placePlantView, setQuickEntry, updatePin } from "./ops";
import { checkProject } from "./checks";
import { formatQuickEntry } from "./points";
import { terminalLabel, terminalName } from "./terminals";
import { localGeometry, viewLayout } from "./symbols";
import { elementTexts } from "./tags";
import { parseProject } from "./validate";
import { addController, addModule } from "./controllers";
import { endName } from "./schedules";

/** A plant with eight wired terminals, 7 and 8 added last. */
function eight() {
  const p = newProject("t");
  const pg = p.pages[0]!.id;
  const pins: Record<string, PinInfo> = { "1": { id: "L", group: "MAINS" }, "2": { id: "N", group: "MAINS" }, "7": { id: "C", group: "RUN" }, "8": { id: "NO", group: "RUN" } };
  const fan = addPlant(p, "U1", "Fan", ["1", "2", "3", "4", "5", "6", "7", "8"], { pins, points: [{ name: "Run", form: "contact", pins: ["7", "8"] }] });
  const v = placePlantView(p, pg, fan.id, [20, 30]);
  const k1 = placePlantView(p, pg, addPlant(p, "U2", "Other", ["1", "2"]).id, [60, 30]);
  connect(p, pg, [v.id, "1"], [k1.id, "1"]);
  connect(p, pg, [v.id, "7"], [k1.id, "2"]);
  return { p, pg, fan, v };
}

describe("v0.8 E31: a number in use swaps; Clear all numbers and Auto number", () => {
  test("7 and 8 dragged to the top and typed over as 1 and 2: the numbers swap, everything else stays", () => {
    const { p, pg, fan, v } = eight();
    movePin(p, fan.id, "7", 0);
    movePin(p, fan.id, "8", 1);
    updatePin(p, fan.id, "7", { number: "1" });
    updatePin(p, fan.id, "8", { number: "2" });
    // The list's order is kept; the two that were 1 and 2 are now 7 and 8.
    expect(fan.terminals).toEqual(["1", "2", "7", "8", "3", "4", "5", "6"]);
    // Each terminal kept its id, group and point.
    expect([fan.pins!["1"]!.id, fan.pins!["2"]!.id, fan.pins!["7"]!.id, fan.pins!["8"]!.id]).toEqual(["C", "NO", "L", "N"]);
    expect(fan.points![0]!.pins).toEqual(["1", "2"]);
    // The wires stay on their terminals: what was 1 (L) is 7, what was 7 (C) is 1.
    const ends = p.pages[0]!.segments.map((s) => (s.from[0] === v.id ? s.from[1] : s.to[1])).sort();
    expect(ends).toEqual(["1", "7"]);
    const page = p.pages[0]!;
    expect(page.segments.some((s) => (s.from[0] === v.id && s.from[1] === "7") || (s.to[0] === v.id && s.to[1] === "7"))).toBe(true);
    void pg;
  });

  test("fourteen cleared, 10 typed on the fifth and 25 on the tenth: auto number gives 1–4, 10–14, 25–29", () => {
    const p = newProject("t");
    const it = addPlant(p, "U1", "", Array.from({ length: 14 }, (_, i) => String(i + 1)));
    clearTerminalNumbers(p, it.id);
    expect(it.terminals.every((t) => t.startsWith("~#"))).toBe(true);
    updatePin(p, it.id, it.terminals[4]!, { number: "10" });
    updatePin(p, it.id, it.terminals[9]!, { number: "25" });
    autoNumberTerminals(p, it.id);
    expect(it.terminals).toEqual(["1", "2", "3", "4", "10", "11", "12", "13", "14", "25", "26", "27", "28", "29"]);
  });

  test("Auto number changes nothing where it would reach a number in use, and says which", () => {
    const p = newProject("t");
    const it = addPlant(p, "U1", "", ["1", "2", "3", "4"]);
    clearTerminalNumbers(p, it.id);
    updatePin(p, it.id, it.terminals[3]!, { number: "3" });
    const before = [...it.terminals];
    expect(() => autoNumberTerminals(p, it.id)).toThrow("Auto number would give 3, which another terminal has");
    expect(it.terminals).toEqual(before);
  });

  test("a port has no number: Clear and Auto number pass over it, a number can't be put on it, one it had goes", () => {
    const p = newProject("t");
    const c = addController(p);
    const host = addModule(p, c.id, { type: "di", channels: 4 });
    const t = host.terminals[0]!;
    updatePin(p, host.id, t, { id: "ETH0", shownAs: "ethernet" });
    const port = host.terminals.find((k) => host.pins?.[k]?.shownAs)!;
    expect(port).toBe("~ETH0");
    expect(() => updatePin(p, host.id, port, { number: "40" })).toThrow("A port has no number");
    // A port made with a number loses it.
    const sw = addPlant(p, "NS1", "Switch", ["1", "2"], { pins: { "2": { id: "P1", shownAs: "ethernet" } } });
    expect(sw.terminals).toEqual(["1", "~P1"]);
    clearTerminalNumbers(p, sw.id);
    expect(sw.terminals[1]).toBe("~P1");
    expect(sw.terminals[0]!.startsWith("~#")).toBe(true);
    autoNumberTerminals(p, sw.id);
    expect(sw.terminals).toEqual(["1", "~P1"]);
    // A module with a port among its terminals, cleared and auto numbered.
    const n = host.terminals.length;
    clearTerminalNumbers(p, host.id);
    autoNumberTerminals(p, host.id);
    expect(host.terminals.filter((k) => /^\d+$/.test(k)).map(Number)).toEqual(Array.from({ length: n - 1 }, (_, i) => i + 1));
    expect(host.terminals).toContain("~ETH0");
  });

  test("a terminal left with no number: a dash, no number on a view, an error in Check; its id, point and wires stay", () => {
    const { p, fan, v } = eight();
    updatePin(p, fan.id, "7", { number: "" });
    const blank = fan.terminals.find((t) => t.startsWith("~#"))!;
    expect(fan.terminals.indexOf(blank)).toBe(6);
    expect(fan.pins![blank]!.id).toBe("C");
    expect(fan.points![0]!.pins).toContain(blank);
    expect(p.pages[0]!.segments.some((s) => s.from[1] === blank || s.to[1] === blank)).toBe(true);
    // Its id prints; no number does.
    const ts = localGeometry(v, elementTexts(v, p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(ts).toContain("C");
    expect(ts.some((x) => x.includes("~") || x.includes("#"))).toBe(false);
    expect(viewLayout(v).terms.find((t) => t.id === blank)!.name).toBe("");
    // With no id it's a dash in Check and the schedules, and prints nothing at the terminal.
    updatePin(p, fan.id, "3", { number: "" });
    const bare = fan.terminals.find((t) => t.startsWith("~#") && t !== blank)!;
    expect([terminalLabel(fan, bare), terminalName(fan, bare)]).toEqual(["–", ""]);
    expect(checkProject(p).filter((f) => /with no number/.test(f.message)).map((f) => [f.level, f.message])).toEqual([["error", "U1 has 2 terminals with no number"]]);
    expect(endName(p, v, blank)).toBe("U1:C");
    // Quick entry gives it back as it is.
    const line = formatQuickEntry(fan);
    setQuickEntry(p, fan.id, line);
    expect(fan.terminals).toContain(blank);
    expect(fan.terminals).toContain(bare);
    // Saved and opened: kept, in this format.
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.plant[0]!.terminals).toContain(blank);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(31);
  });

  test("letters in Number are still refused, and the project is as it was", () => {
    const { p, fan } = eight();
    const before = JSON.stringify(fan);
    expect(() => updatePin(p, fan.id, "3", { number: "X" })).toThrow("whole number");
    expect(JSON.stringify(fan)).toBe(before);
  });
});
