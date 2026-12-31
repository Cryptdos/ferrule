/** v0.9 E809 (ruled 30 Dec 2026, 18:56): *when* something is so, as the property list's rows: one or two things, each on or off. */
import { describe, expect, test } from "bun:test";
import type { Thing } from "./points";
import { setWhen, whenRows } from "./whenrows";

const list: Thing[] = [
  { ref: "a", name: "R1", onWord: "energised", offWord: "de-energised", kind: "part", tag: "R1" },
  { ref: "b", name: "FS-01 Flow", onWord: "on", offWord: "off", kind: "plant", tag: "FS-01", point: "Flow", form: "contact" },
];
const o = { label: "When", none: "Nothing", why: "" };

describe("v0.9 E809: when, as rows", () => {
  test("nothing yet: one row to pick from; one picked: its own words, and another offered; two: joined", () => {
    expect(whenRows(list, [], "and", o).map((r) => r.id)).toEqual(["when0"]);
    const one = whenRows(list, [{ ref: "a", on: true }], "and", o);
    expect(one.map((r) => [r.id, r.label])).toEqual([["when0", "When"], ["is0", "Is"], ["when1", "And another"]]);
    expect(one[1]!.editor).toMatchObject({ options: [{ label: "energised" }, { label: "de-energised" }] });
    expect(whenRows(list, [{ ref: "a", on: true }, { ref: "b", on: false }], "or", o).map((r) => [r.id, r.value])).toEqual([["when0", "a"], ["is0", "1"], ["join", "or"], ["when1", "b"], ["is1", "0"]]);
    expect(whenRows(list, [{ ref: "a", on: true }], "and", { ...o, most: 1 }).map((r) => r.id)).toEqual(["when0", "is0"]);
  });
  test("what's named already isn't offered twice; one that's gone is an error", () => {
    const rows = whenRows(list, [{ ref: "a", on: true }], "and", o);
    const e = rows[2]!.editor;
    expect(e.kind === "pick" && e.from().map((x) => x.value)).toEqual(["", "b"]);
    expect(whenRows(list, [{ ref: "z", on: true }], "and", o)[0]!.check?.level).toBe("error");
  });
  test("set: picked, turned, joined, and taken off", () => {
    const a = [{ ref: "a", on: true }];
    expect(setWhen([], "and", "when0", "a")).toEqual({ when: a, join: "and" });
    expect(setWhen(a, "and", "is0", "0")!.when).toEqual([{ ref: "a", on: false }]);
    expect(setWhen(a, "and", "when1", "b")!.when).toEqual([...a, { ref: "b", on: true }]);
    expect(setWhen([...a, { ref: "b", on: true }], "and", "join", "or")!.join).toBe("or");
    expect(setWhen([...a, { ref: "b", on: true }], "and", "when0", "")!.when).toEqual([{ ref: "b", on: true }]);
    expect(setWhen(a, "and", "delay", "2")).toBeUndefined();
  });
});
