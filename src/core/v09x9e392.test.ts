import { describe, expect, test } from "bun:test";
import { notesLayout } from "./annotations";
import { textWidth } from "./textwidth";

describe("v0.9 E392: a code block's box takes its lines' width", () => {
  test("at Wrap at 1 the box is as wide as its longest line, as code doesn't wrap", () => {
    const size = 2.5;
    const code = ["L1 -> F1 -> K1", "K1 -> LAMP"];
    const n = notesLayout("```\n" + code.join("\n") + "\n```", size, 1);
    const box = n.prims.find((p) => p.t === "line")!;
    const xs = (box as { pts: [number, number][] }).pts.map((q) => q[0]);
    const w = Math.max(...xs) - Math.min(...xs);
    const longest = Math.max(...code.map((c) => textWidth(c, size)));
    expect(w).toBeGreaterThanOrEqual(longest);
    // The note is as wide as its box.
    expect(n.w).toBeGreaterThanOrEqual(w);
  });
  test("Wrap at goes on applying to the rest", () => {
    const n = notesLayout("one two three\n```\nX\n```", 2.5, 1);
    const lines = n.prims.filter((p) => p.t === "text").map((p) => (p as { text: string }).text);
    // The words still wrap (to the narrowest a line may be), the code doesn't.
    expect(lines.slice(0, 2)).toEqual(["one two", "three"]);
    expect(lines[2]).toBe("X");
  });
});
