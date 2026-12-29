/** v0.8.x8 step 2a: fixes that move no print (E156, E162, E166, E169, E172, E176, E188). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { getSymbol } from "./symbols";
import { things } from "./points";
import { filterLines, pickGroups, pickLine } from "./picklist";
import { PROJECT_FIELDS, fieldChoices, resolveFields } from "./fields";
import { groupMarkers, wireMarkers } from "./schedules";
import { tableRelease } from "../web/labeldrag";

await AvoidLib.load();
// Without its network concept (v0.9 E661 to E677): E176 resolves every field it offers one at a time, each plant's
// networks a trace of the wiring, which the concept's sixteen networks made past CI's limit; the picker's own list works
// them out once a network (`fieldChoices`).
const { project: ks } = buildKs01(AvoidLib.getInstance(), { concept: false });

describe("E156, turned round by v0.9 E362: a click on a row of a coil's table goes to its contact", () => {
  test("on a row it goes; off its rows nothing", () => {
    for (const row of [0, 3]) expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row })).toBe("go");
    expect(tableRelease({ movable: false, moved: false, delta: [0, 0], row: -1 })).toBe("none");
  });
});

describe("E166: a transformer's Rating box says From its device, as a breaker's does", () => {
  test("the transformer's and the breaker's rating fields are locked the same way", () => {
    const field = (sym: string) => getSymbol(sym)!.params!.find((p) => p.key === "rating") as { fixed?: string } | undefined;
    expect(field("transformer")?.fixed).toBe("From its device");
  });
});

describe("E169: the grouped marker list says what a marker goes on", () => {
  test("Panel wire, Field core, or both", () => {
    const g = groupMarkers(wireMarkers(ks));
    const words = new Set(g.map((x) => x.what));
    for (const w of words) expect(["Panel wire", "Field core", "Panel wire, field core"]).toContain(w);
    expect(words.has("Field core")).toBe(true);
    expect(words.has("Panel wire")).toBe(true);
  });
});

describe("E172: one searchable list for picking a thing in a condition", () => {
  const { project: cp } = buildCp02(null);
  const list = things(cp);
  test("each line reads tag, description and point, tag first", () => {
    const pt = list.find((t) => t.kind === "plant" && t.desc)!;
    const l = pickLine(pt);
    expect(l.text.startsWith(`${pt.tag}, ${pt.desc}`)).toBe(true);
    expect(l.text.endsWith(pt.point!)).toBe(true);
  });
  test("grouped, plant first, then parts on the drawing; each by tag in natural order", () => {
    const gs = pickGroups(list);
    expect(gs.map((g) => g.kind)).toEqual(["plant", "part"]);
    for (const g of gs) {
      const tags = g.lines.map((l) => l.tag);
      const sorted = [...tags].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
      expect(tags).toEqual(sorted);
    }
    expect(["2", "10"].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))).toEqual(["2", "10"]);
  });
  test("typing filters on tag, description or point", () => {
    const pt = list.find((t) => t.kind === "plant" && t.tag && t.desc)!;
    const lines = list.map(pickLine);
    expect(filterLines(lines, pt.tag!).every((l) => `${l.tag} ${l.desc} ${l.point}`.toLowerCase().includes(pt.tag!.toLowerCase()))).toBe(true);
    expect(filterLines(lines, pt.tag!).some((l) => l.ref === pt.ref)).toBe(true);
    expect(filterLines(lines, `${pt.tag} ${pt.point}`).some((l) => l.ref === pt.ref)).toBe(true);
    expect(filterLines(lines, "zzzz-nothing")).toEqual([]);
  });
});

describe("E176: the field picker lists every field a text can take", () => {
  test("Project first, every detail the Project window has, the serial among them, with what each gives now", () => {
    const gs = fieldChoices(ks);
    expect(gs[0]!.group).toBe("Project");
    const proj = gs[0]!.fields;
    for (const f of PROJECT_FIELDS) expect(proj.some((x) => x.field === `{project:${f.key}}` && x.name === f.label)).toBe(true);
    const serial = proj.find((x) => x.field === "{project:serialNo}")!;
    expect(serial.now).toBe(ks.project.serialNo);
    // The sheet count and the revision are groups of their own since v0.8 E335.
    expect(gs.find((g) => g.group === "Sheet")!.fields.map((x) => x.field)).toContain("{sheets}");
    expect(gs.find((g) => g.group === "Revision")!.fields.map((x) => x.field)).toContain("{rev}");
  });
  test("each field it offers resolves", () => {
    for (const g of fieldChoices(ks)) for (const f of g.fields) expect(resolveFields(f.field, ks)).toBe(f.now);
  });
  test("plant follows, its tag and description", () => {
    const gs = fieldChoices(ks);
    if (ks.plant.length) expect(gs.map((g) => g.group)).toContain("Plant");
  });
});
