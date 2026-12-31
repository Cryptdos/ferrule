/** v0.9 E840: words built in *Characters and fields*: what's clicked goes in where the cursor is, and what's in the box is what's copied. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEPT, backTo, cleared, newBox, putIn, typedIn, usedNow, type CharBox } from "./charbox";

const win = readFileSync(new URL("./components/CharsWindow.svelte", import.meta.url), "utf8");
/** Typed at the cursor, as the box gives it back. */
const type = (b: CharBox, s: string) => typedIn(b, b.text.slice(0, b.from) + s + b.text.slice(b.to), b.from + s.length, b.from + s.length);

describe("the box words are built in (v0.9 E840)", () => {
  test("the DC character, a slash typed, the AC character: built in the order they came", () => {
    const b = putIn(type(putIn(newBox(), "⎓"), "/"), "∿");
    expect([b.text, b.from]).toEqual(["⎓/∿", 3]);
  });
  test("it goes in where the cursor is, over what's picked", () => {
    const b = typedIn(newBox(), "24V supply", 3, 4);
    expect(putIn(b, " ⎓ ").text).toBe("24V ⎓ supply");
    expect(putIn(typedIn(newBox(), "ab", 0, 0), "{sheet}")).toMatchObject({ text: "{sheet}ab", from: 7, to: 7 });
  });
  test("used elsewhere, the next starts afresh and the last stays under it; a press in the box carries on with it", () => {
    const b = usedNow(putIn(type(putIn(newBox(), "⎓"), "/"), "∿"));
    expect(putIn(b, "Ω")).toEqual({ text: "Ω", from: 1, to: 1, used: false, past: ["⎓/∿"] });
    expect(putIn(typedIn(b, b.text, 3, 3), "Ω").text).toBe("⎓/∿Ω");
    // A character alone is in the list already: not kept.
    expect(putIn(usedNow(putIn(newBox(), "Ω")), "µ").past).toEqual([]);
  });
  test("the last few are kept, each once, the newest first; one had again is in the box, what was there kept", () => {
    let b = newBox();
    for (const w of ["a1", "a2", "a3", "a4", "a5", "a6", "a2"]) b = usedNow(putIn(b, w));
    b = putIn(b, "Ω");
    expect(b.past).toEqual(["a2", "a6", "a5", "a4", "a3"]);
    expect(b.past.length).toBe(KEPT);
    expect(backTo(typedIn(b, "new", 3, 3), "a5")).toEqual({ text: "a5", from: 2, to: 2, used: false, past: ["a5", "new", "a2", "a6", "a4"] });
    expect(cleared(typedIn(b, "new", 3, 3))).toMatchObject({ text: "", past: ["new", "a2", "a6", "a5", "a4"] });
  });
  test("the window: every click copies what's in the box; where the browser won't, it's picked whole for Ctrl+C", () => {
    expect(win).toContain("box = putIn(box, what);");
    expect(win).toContain("navigator.clipboard.writeText(text)");
    expect(win).toContain("then <kbd>Ctrl+C</kbd>.</p>");
    expect(win).toMatch(/onpaste=\{|"paste"/);
  });
});
