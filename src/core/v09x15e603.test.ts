import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { letterKey, paramKeyOf, paramRows } from "./partpage";
import { buildKs01 } from "../bench/ks01";

// v0.9 E603 (ruled 29 Dec 2026, 01:16, as drafted; turning round where v0.9 E430's build put it): the setting that
// decides a part's letters first under General, above what hangs on it. Found on 0.9.160: an isolator's Function headed
// Tag and text, below its poles, Operator and Worked by.
const props = readFileSync(new URL("../web/components/Props.svelte", import.meta.url), "utf8");
const { project } = buildKs01(null);
const els = project.pages.flatMap((pg) => pg.elements);

describe("v0.9 E603: its letters' setting first under General", () => {
  test("first among one part's own settings, the rest after it as they were", () => {
    // After what works a contact, since v0.9 E878: which one it is decides whether it has the other.
    expect(props).toMatch(/const lr = lk \? own\.find\(\(r\) => paramKeyOf\(r\.id\) === lk\) : undefined;\n[^\n]*E878[^\n]*\n\s*if \(el\.symbol === "contact"\) out\.push\(\.\.\.workedRows\([^\n]*\n\s*out\.push\(\.\.\.\(lr \? \[lr, \.\.\.own\.filter\(\(r\) => r !== lr\)\] : own\)\);/);
    // An isolator's poles, Operator and Worked by come after it.
    const iso = els.find((e) => e.symbol === "isolator")!;
    expect(letterKey(iso)).toBe("function");
    const own = paramRows(project, iso, "General");
    expect(own.some((r) => paramKeyOf(r.id) === "function")).toBe(true);
    expect(props.indexOf('out.push(...(lr ? [lr, ...own.filter((r) => r !== lr)] : own));')).toBeLessThan(props.indexOf('id: "workedBy",'));
  });
  test("Tag and text keeps the tag, Tag fixed and its label; the tag's hover says its letters follow it", () => {
    expect(props).not.toContain("if (lr) add({ ...lr, category: c });");
    expect(props).toContain("why: `Given by Renumber: its letters and its sheet-column${lr ? `, its letters following its ${lr.label} (General)` : \"\"}.");
  });
  test("several of one kind the same, under Common", () => {
    expect(props).toContain("const lr = lk ? shared.find((r) => paramKeyOf(r.id) === lk) : undefined;\n    out.push(...(lr ? [lr, ...shared.filter((r) => r !== lr)] : shared));");
    expect(props).not.toContain("if (lr) out.push({ ...lr, category: c });");
  });
  test("every kind with one: an isolator's Function, a coil's Type, a push button's Head, a contact's Worked by", () => {
    expect(["isolator", "coil", "pushbutton", "contact"].map((symbol) => letterKey({ symbol }))).toEqual(["function", "type", "head", "operatedBy"]);
  });
});
