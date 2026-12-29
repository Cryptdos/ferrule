// v0.9 E671 (ruled 28 Dec 2026, 23:58, as on the board; its addresses gone with E678): a set's tags made as Duplicate ×n
// makes a set's copies, by ranges. Its *Tags* takes its first tag, counted on by *How many*, or its tags by ranges
// (*VAV-[N|S]-[001..020]*: a part in brackets a range, [01..20/2] or [A..D], or a list, [N|S]; several between semicolons),
// *How many* then read from them; *Its tags* every one, one already taken marked; *Ranges…* opens the Duplicate window for
// the set, its tags alone, *Set its n tags* writing them back.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant } from "./ops";
import { addNetwork } from "./network";
import { addNetSet, expandTags, pasteNetSetNames, setNetSetTags, setSetPattern, setSetTags, setTagList, setTags, takenTags, updateNetSet, updateNetSetName } from "./runs";
import { joinParts, rangeRows, rangesOfPattern, setRanges, tagParts } from "./tagranges";
import { parseProject } from "./validate";

function rig() {
  const p = newProject("t");
  const bus = addNetwork(p, "bus", "BACnet MS/TP");
  const set = addNetSet(p, bus.id, { device: "VAV box", count: 3, tagFrom: "VAV-S-1-01", description: "VAV box, south" });
  return { p, bus, set };
}
const tagsOfRanges = (first: string, set: { pattern?: string; count: number }) => {
  const b = tagParts(first);
  return setRanges(b, set).flatMap((r) => rangeRows(b, r).map((x) => joinParts(x.parts)));
};

describe("v0.9 E671: a set's tags by ranges", () => {
  test("ranges as Duplicate's: a range, a stepped range, letters, a list; several between semicolons", () => {
    expect(expandTags("VAV-N-[001..003]").tags).toEqual(["VAV-N-001", "VAV-N-002", "VAV-N-003"]);
    expect(expandTags("VAV-[01..05/2]").tags).toEqual(["VAV-01", "VAV-03", "VAV-05"]);
    expect(expandTags("FCU-[A..C]").tags).toEqual(["FCU-A", "FCU-B", "FCU-C"]);
    expect(expandTags("vav-[n|s]-[01..02]").tags).toEqual(["VAV-N-01", "VAV-N-02", "VAV-S-01", "VAV-S-02"]);
    expect(expandTags("HM-[01..02]; WM-[01..01]").tags).toEqual(["HM-01", "HM-02", "WM-01"]);
    expect(expandTags("X-[]").error).toBe("Nothing in []");
  });
  test("*Tags* typed as ranges: kept as typed, How many read from them, every tag the set's", () => {
    const { p, bus, set } = rig();
    setSetPattern(p, bus.id, set.id, "VAV-S-[1|2]-[01..10]");
    expect(set.pattern).toBe("VAV-S-[1|2]-[01..10]");
    expect(set.count).toBe(20);
    expect(setTagList(set)[0]).toBe("VAV-S-1-01");
    expect(setTagList(set)[19]).toBe("VAV-S-2-10");
    expect(setTags(set)).toBe("VAV-S-1-01 … VAV-S-2-10");
  });
  test("a plain tag is its first, How many counting on from it; ranges giving none refused, saying why", () => {
    const { p, bus, set } = rig();
    setSetPattern(p, bus.id, set.id, "VAV-S-[1|2]-[01..10]");
    setSetPattern(p, bus.id, set.id, "vav-n-001");
    expect(set.pattern).toBeUndefined();
    expect(set.names).toBeUndefined();
    // How many as its ranges left it, counted on from its first.
    expect(setTagList(set).length).toBe(20);
    expect(setTags(set)).toBe("VAV-N-001 to VAV-N-020");
    expect(() => setSetPattern(p, bus.id, set.id, "")).toThrow("A set needs its first tag");
    expect(() => setSetPattern(p, bus.id, set.id, "VAV-[]")).toThrow("Nothing in []");
  });
  test("How many or its first changed, its ranges go; its list's rows edited, the same", () => {
    const { p, bus, set } = rig();
    // Ranges that count on by one hold no list: How many can be changed, and its ranges go.
    setSetPattern(p, bus.id, set.id, "VAV-N-[001..004]");
    expect(set.names).toBeUndefined();
    updateNetSet(p, bus.id, set.id, { count: 5 });
    expect(set.pattern).toBeUndefined();
    // Ranges that don't hold a list, a row each: How many is its list's.
    setSetPattern(p, bus.id, set.id, "VAV-[N|S]-[01..02]");
    expect(() => updateNetSet(p, bus.id, set.id, { count: 5 })).toThrow("A named set has as many as its list");
    setSetPattern(p, bus.id, set.id, "VAV-[N|S]-[01..02]");
    updateNetSetName(p, bus.id, set.id, 0, { tag: "VAV-X-01" });
    expect(set.pattern).toBeUndefined();
    setSetPattern(p, bus.id, set.id, "VAV-[N|S]-[01..02]");
    pasteNetSetNames(p, bus.id, set.id, "A-01\nA-02");
    expect(set.pattern).toBeUndefined();
  });
  test("by ranges is counted already; made named, its tags stand a row each, its ranges gone", () => {
    const { p, bus, set } = rig();
    setSetPattern(p, bus.id, set.id, "VAV-[N|S]-[01..02]");
    setNetSetTags(p, bus.id, set.id, false);
    expect(set.pattern).toBe("VAV-[N|S]-[01..02]");
    setNetSetTags(p, bus.id, set.id, true);
    expect(set.pattern).toBeUndefined();
    expect(set.names?.map((n) => n.tag)).toEqual(["VAV-N-01", "VAV-N-02", "VAV-S-01", "VAV-S-02"]);
  });
  test("the Duplicate window's tags written back: its tags alone", () => {
    const { p, bus, set } = rig();
    setSetTags(p, bus.id, set.id, ["vav-s-1-01", "VAV-S-1-02", "VAV-S-2-01"]);
    expect(set.count).toBe(3);
    expect(setTagList(set)).toEqual(["VAV-S-1-01", "VAV-S-1-02", "VAV-S-2-01"]);
    setSetTags(p, bus.id, set.id, ["VAV-S-1-01", "VAV-S-1-02"]);
    expect(set.names).toBeUndefined();
    expect(() => setSetTags(p, bus.id, set.id, [])).toThrow("A set has at least one");
  });
  test("tags taken already: a plant's, or another set's, never its own", () => {
    const { p, bus, set } = rig();
    addPlant(p, "VAV-S-1-02", "A VAV", [], {});
    const other = addNetSet(p, bus.id, { device: "VAV box", count: 2, tagFrom: "VAV-S-1-03", description: "VAV box" });
    const taken = takenTags(p, set.id);
    expect(setTagList(set).filter((t) => taken.has(t))).toEqual(["VAV-S-1-02", "VAV-S-1-03"]);
    expect(takenTags(p, other.id).has("VAV-S-1-04")).toBe(false);
  });
  test("its ranges kept in the file", () => {
    const { p, bus, set } = rig();
    setSetPattern(p, bus.id, set.id, "VAV-S-[1|2]-[01..10]");
    expect(parseProject(JSON.parse(JSON.stringify(p))).networks![0]!.sets![0]).toMatchObject({ pattern: "VAV-S-[1|2]-[01..10]", count: 20 });
  });
});

describe("v0.9 E671: the Duplicate window opens on a set's ranges", () => {
  test("its ranges as typed, split at its first tag's hyphens: a range for each value of a list, the last bracket counting", () => {
    expect(tagsOfRanges("VAV-S-1-01", { pattern: "VAV-S-[1|2]-[01..02]", count: 4 })).toEqual(["VAV-S-1-01", "VAV-S-1-02", "VAV-S-2-01", "VAV-S-2-02"]);
    expect(rangesOfPattern(tagParts("VAV-S-1-01"), "VAV-S-[1|2]-[01..02]")?.length).toBe(2);
    expect(tagsOfRanges("VAV-N-001", { pattern: "VAV-N-[001..002]; VAV-S-[001..001]", count: 3 })).toEqual(["VAV-N-001", "VAV-N-002", "VAV-S-001"]);
  });
  test("with none, or ranges that don't split at its hyphens, it counts on from its first for as many as it has", () => {
    expect(tagsOfRanges("VAV-N-001", { count: 3 })).toEqual(["VAV-N-001", "VAV-N-002", "VAV-N-003"]);
    expect(rangesOfPattern(tagParts("VAV1-01"), "VAV[1|2]-[01..02]")).toBeUndefined();
    expect(tagsOfRanges("VAV1-01", { pattern: "VAV[1|2]-[01..02]", count: 2 })).toEqual(["VAV1-01", "VAV1-02"]);
  });
  test("the window for a set: its tags alone, *Set its n tags*; the set's Properties: Tags, Ranges…, Its tags", () => {
    const dlg = readFileSync(join(import.meta.dir, "../web/components/DuplicateDialog.svelte"), "utf8");
    expect(dlg).toContain("Set its {made} tag{made === 1 ? \"\" : \"s\"}");
    expect(dlg).toContain("setSetTags(p, at.net, at.id, tags)");
    expect(dlg).toContain("takenTags(editor.project, theSet.id)");
    // On the set's card till v0.9 E652 put what's picked on the concept in its Properties (the board's).
    const props = readFileSync(join(import.meta.dir, "../web/components/NetProps.svelte"), "utf8");
    expect(props).toContain('after: { label: "Ranges…", to: "set:dup"');
    expect(props).toContain('label: "Its tags",');
    expect(props).toContain('if (id === "stags") setSetPattern(p, at.net, at.id, value);');
    expect(props).toContain("editor.duplicateSet = { net: pick.net, id: pick.id };");
  });
});
