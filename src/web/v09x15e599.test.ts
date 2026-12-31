import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { leftSaid, markOf } from "./checkdots";

// v0.9 E599 (ruled 28 Dec 2026, 23:58, as drafted): a mark's hover, a line for each thing it counts: its first line names
// it and how many are left (*FCU-04-N-001-TT Value: 4 still to set*), then a line a step (*What kind*, *Signal*,
// *Channel*, *Terminals*), then a line for each of Check's findings, as before (*Check: …*). Every mark made by these.
// Found at 0.9.160: the four steps left shared one line after the point's name, and Check's finding a second.
const src = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");
const four = ["What kind", "Signal", "Channel", "Terminals"];

describe("v0.9 E599: a mark's hover, a line a thing", () => {
  test("its name and how many on its first line, then a step a line", () => {
    expect(leftSaid(four, "FCU-04-N-001-TT Value")).toBe("FCU-04-N-001-TT Value: 4 still to set\nWhat kind\nSignal\nChannel\nTerminals");
    expect(leftSaid(["Signal"])).toBe("1 still to set\nSignal");
  });
  test("then Check's findings, a line each; the count still the steps left", () => {
    const mk = markOf(four.length, [leftSaid(four, "FCU-04-N-001-TT Value")], { level: "warning", said: "no channel for its signal" })!;
    expect(mk.text).toBe("4");
    expect(mk.said.split("\n")).toEqual(["FCU-04-N-001-TT Value: 4 still to set", "What kind", "Signal", "Channel", "Terminals", "Check: no channel for its signal"]);
    expect(markOf(0, [], { level: "error", said: "a\nb" })!.said).toBe("Check: a\nCheck: b");
  });
  test("every mark made by these names what it's on", () => {
    const status = src("pointstatus.ts");
    expect(status).toContain('add(p.id, 1, leftSaid(["Description"], plantLabel(p)));');
    expect(status).toContain("const said = leftSaid(s.names, `${plantLabel(p)} ${q.name}`);");
    // A network marks nothing left to set since v0.9 E637: its mark is Check's alone, with no line of its own.
    expect(src("components/NetworkView.svelte")).not.toContain("leftSaid(");
    expect(src("components/DevicesWindow.svelte")).toContain("title: leftSaid(unset.map((c) => c.label), l.name), dot: true");
  });
});
