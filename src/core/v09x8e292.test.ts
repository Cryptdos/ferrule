/** v0.9.x8 PR 2: a one-line edit that would delete a point asks first (E292, ruled 22 Dec 2026 on 0.9.123). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addPlant, quickEntryDrops, setQuickEntry, updatePoint } from "./ops";

const make = () => {
  const p = newProject("T");
  const it = addPlant(p, "FAI-04", "Fire alarm interface", []);
  setQuickEntry(p, it.id, "Alarm: C NO | Supply: L N");
  updatePoint(p, it.id, "Alarm", { form: "contact", label: "FIRE" });
  return { p, id: it.id };
};

describe("v0.9 E292: a one-line edit that would delete a point", () => {
  test("is found before it's made: the points the line leaves out, by name", () => {
    const { p, id } = make();
    expect(quickEntryDrops(p, id, "Supply: L N")).toEqual(["Alarm"]);
    expect(quickEntryDrops(p, id, "Alarm: C NO | Supply: L N")).toEqual([]);
  });
  test("*Keep*: the point stays, everything set on it kept, its terminals gone; *Delete*: it goes", () => {
    const a = make();
    setQuickEntry(a.p, a.id, "Supply: L N", true);
    const kept = a.p.plant.find((x) => x.id === a.id)!.points!.find((q) => q.name === "Alarm")!;
    expect(kept.pins).toEqual([]);
    expect(kept.form).toBe("contact");
    expect(kept.label).toBe("FIRE");
    const b = make();
    setQuickEntry(b.p, b.id, "Supply: L N");
    expect(b.p.plant.find((x) => x.id === b.id)!.points!.some((q) => q.name === "Alarm")).toBe(false);
  });
  test("the one line asks first, naming the point, *Keep* the first answer", () => {
    const s = readFileSync("src/web/components/TerminalsBody.svelte", "utf8");
    expect(s).toContain("onchange={(e) => oneLine(e.currentTarget.value)}");
    expect(s).toMatch(/answers: \[\s*\{ label: "Keep", run: \(\) => editor\.apply\(\(p\) => setQuickEntry\(p, id, spec, true\)\) \},\s*\{ label: "Delete"/);
  });
});
