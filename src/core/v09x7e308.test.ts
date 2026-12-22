/** v0.9 E308: Hide terminal numbers in the one line. */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addPlant, getPlant, setQuickEntry, updatePlant } from "./ops";
import { formatQuickEntry, parseQuickEntry, quickEntrySettings } from "./points";
import { numbersHidden } from "./terminals";

describe("E308: [hide numbers] at the line's end", () => {
  test("written whenever the box is ticked, so a line copied from one fan carries it to the next", () => {
    const p = newProject("t");
    const a = addPlant(p, "EF-1", "Extract fan 1");
    setQuickEntry(p, a.id, "Enable: Sig Ret | Fault: C NO");
    updatePlant(p, a.id, { hideNumbers: true });
    const line = formatQuickEntry(getPlant(p, a.id));
    expect(line).toBe("Enable: Sig Ret | Fault: C NO [hide numbers]");
    const b = addPlant(p, "EF-2", "Extract fan 2");
    setQuickEntry(p, b.id, line);
    expect(getPlant(p, b.id).hideNumbers).toBe(true);
    expect(numbersHidden(getPlant(p, b.id))).toBe(true);
  });
  test("deleted, it unticks the box; brackets at the end are never terminals", () => {
    const p = newProject("t");
    const a = addPlant(p, "EF-1", "Extract fan 1");
    setQuickEntry(p, a.id, "Enable: Sig Ret [hide numbers]");
    expect(getPlant(p, a.id).terminals).toHaveLength(2);
    setQuickEntry(p, a.id, "Enable: Sig Ret");
    expect(getPlant(p, a.id).hideNumbers).toBeUndefined();
    expect(parseQuickEntry("Run: 1 2 [Hide  Numbers]").terminals).toEqual(["1", "2"]);
    expect(quickEntrySettings("Run: 1 2 [Hide  Numbers]")).toEqual({ body: "Run: 1 2", hideNumbers: true });
  });
  test("with a bare number in the line, the terminals are set and the setting waits, as the box does", () => {
    const p = newProject("t");
    const a = addPlant(p, "EF-1", "Extract fan 1");
    setQuickEntry(p, a.id, "Fault: 3 4 [hide numbers]");
    const it = getPlant(p, a.id);
    expect(it.terminals).toEqual(["3", "4"]);
    expect(it.hideNumbers).toBe(true);
    expect(numbersHidden(it)).toBe(false);
  });
});
