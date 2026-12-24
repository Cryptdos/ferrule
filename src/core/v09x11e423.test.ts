// v0.9 E423: the import's matching (N1's board 6, ruled 22 Dec 2026 20:11 to 20:57 and 23 Dec 18:57, as drawn): a points
// list laid out its own way read into Ferrule's fields, matched afresh for each file.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { headingField, matchFile, matchedRows, matchSummary, readValue, valueCounts } from "./importmatch";
import { reviewRows } from "./review";

const ks = () => structuredClone(buildKs01(null).project) as Project;

/** A points list as a takeoff makes one: a title over its headings, section titles, a plant's later rows' tag empty. */
const LIST = [
  "Points list,,,,,,,,",
  "Example Business Centre,,,,,,,,",
  "Outstation,Plant Ref,Plant Description,Point Description,Pt Type,Signal,Address,System,Comments",
  "VENTILATION,,,,,,,,",
  "OS-01,AHU-01,Air Handling Unit 1,Air Handling Unit 1 Enable,DO,VFC,1/DO1,Ventilation,by others",
  "OS-01,,,Air Handling Unit 1 Status,DI,VFC,1/DI1,Ventilation,",
  "OS-01,,,Air Handling Unit 1 Supply Air Temp,AI,NTC10K,1/UI3,Ventilation,",
  "OS-01,AHU-01-SF,Supply fan,Supply fan Speed,AO,0-10V,tbc,Ventilation,",
  ",FAN COILS,,,,,,,",
  "OS-01,FCU-2E-01,Fan Coil 2E-01,Fan Coil 2E-01 Room Temp,AI,4-20mA,,Fan coils,",
].join("\n");

describe("v0.9 E423: its columns to Ferrule's", () => {
  test("headings found under the list's title; each column suggested from its heading, with its note", () => {
    const p = ks();
    const m = matchFile(p, LIST);
    expect(m.head).toBe(2);
    expect(m.cols.map((c) => [c.heading, c.field])).toEqual([
      ["Outstation", "controller"],
      ["Plant Ref", "tag"],
      ["Plant Description", "description"],
      ["Point Description", "point"],
      ["Pt Type", "type"],
      ["Signal", "kindSignal"],
      ["Address", "channel"],
      ["System", "system"],
      ["Comments", ""],
    ]);
    const note = (h: string) => m.cols.find((c) => c.heading === h)!.note;
    expect(note("Outstation")).toBe("not taken: one controller here");
    expect(note("Comments")).toBe("not taken");
    expect(note("Point Description")).toBe("the words after the plant's: Enable, …");
    expect(note("Address")).toMatch(/^1\/ dropped: module 1 is /);
    expect(note("Signal")).toBe("5 values to match, below");
    expect(headingField("I/O Type")).toBe("type");
    expect(headingField("Something else")).toBe("");
  });
});

describe("v0.9 E423: its values to Ferrule's words", () => {
  test("a volt-free contact by its side, a range by its family, an NTC 10k asked as a curve", () => {
    expect(readValue("VFC", "DO")).toMatchObject({ form: "dry-in", signal: "Volt-free" });
    expect(readValue("VFC", "DI")).toMatchObject({ form: "contact", signal: "Volt-free" });
    expect(readValue("0-10V", "AO")).toMatchObject({ form: "analogue-in", signal: "0–10 V" });
    expect(readValue("4-20mA", "AI")).toMatchObject({ form: "analogue-out", signal: "4–20 mA" });
    expect(readValue("24vdc", "DI")).toMatchObject({ form: "powered-out", signal: "24 V DC" });
    const ntc = readValue("NTC10K", "AI")!;
    expect(ntc.ask).toBe("an NTC 10k is a curve: which?");
    expect(ntc.options).toEqual(["NTC 10k", "10K3A1", "10K4A1"]);
  });
  test("the file's values listed once each, an unclear one to answer; the foot's count", () => {
    const p = ks();
    const m = matchFile(p, LIST);
    expect(m.values.map((v) => `${v.text} with ${v.with}`)).toEqual(["VFC with DO", "VFC with DI", "NTC10K with AI", "0-10V with AO", "4-20mA with AI"]);
    expect(valueCounts(m)).toEqual({ matched: 4, toAnswer: 1 });
    expect(matchSummary(m)).toBe("9 columns, 7 taken · 4 values matched, 1 to answer");
    m.values.find((v) => v.text === "NTC10K")!.answer = "10K4A1";
    expect(valueCounts(m)).toEqual({ matched: 5, toAnswer: 0 });
  });
});

describe("v0.9 E423: its rows", () => {
  test("section titles left out, a plant's later rows taking the tag above, the point after the plant's words, tbc no channel", () => {
    const p = ks();
    const m = matchFile(p, LIST);
    const { rows, note } = matchedRows(p, m);
    expect(note.headRow).toBe(3);
    expect(note.title).toBe(2);
    expect(note.sections).toEqual(["VENTILATION", "FAN COILS"]);
    expect(note.carried).toBe(2);
    expect(note.tbc).toBe(1);
    expect(rows.map((r) => [r.line, r.cells.tag, r.cells.point, r.cells.type, r.cells.form, r.cells.signal])).toEqual([
      [5, "AHU-01", "Enable", "DO", "dry input", "Volt-free"],
      [6, "AHU-01", "Status", "DI", "volt-free contact", "Volt-free"],
      [7, "AHU-01", "Supply Air Temp", "AI", "analogue output", "10K3A1"],
      [8, "AHU-01-SF", "Speed", "AO", "analogue input", "0–10 V"],
      [10, "FCU-2E-01", "Room Temp", "AI", "analogue output", "4–20 mA"],
    ]);
    expect(rows[0]!.cells.description).toBe("Air Handling Unit 1");
    expect(rows[1]!.cells.description).toBe("Air Handling Unit 1");
    expect(rows[3]!.cells.channel).toBeUndefined();
    expect(rows[0]!.cells.channel).toMatch(/ DO1$/);
  });
  test("a column holding two things split by a character, or taken whole", () => {
    const p = ks();
    const m = matchFile(p, "Tag,Description,Point\nAHU-01,Air handling unit,AHU-01: Enable\n");
    m.split = { how: "char", char: ":" };
    expect(matchedRows(p, m).rows[0]!.cells.point).toBe("Enable");
    m.split = { how: "whole" };
    expect(matchedRows(p, m).rows[0]!.cells.point).toBe("AHU-01: Enable");
  });
  test("what's read goes on to the review: its rows adds, as nothing of it is in KS-01", () => {
    const p = ks();
    const m = matchFile(p, LIST);
    const rows = reviewRows(p, matchedRows(p, m).rows);
    expect(rows.map((r) => r.kind)).toEqual(["add", "add", "add", "add", "add"]);
  });
});
