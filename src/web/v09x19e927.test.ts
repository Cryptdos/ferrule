// v0.9 E927, in the app: Check's press before *Confirm by hand*, the point's own line with the same press, and Controller's list
// of what's drawn to a channel looked for once the edits pause on a job big enough for that to take a moment.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(`./components/${f}.svelte`, import.meta.url), "utf8");

describe("v0.9 E927: on the wrong channel, and the press that puts it right", () => {
  test("Check: the press, then Confirm by hand; a confirmation is taken off, not put back to review", () => {
    const s = read("ChecksDialog");
    expect(s).toContain("onclick={() => editor.apply((p) => takeChannel(p, c.plant, c.point, c))}>{putSays(c).label}</button>");
    expect(s.indexOf("putSays(c).label")).toBeLessThan(s.indexOf(">Confirm by hand</button>"));
    expect(s).toContain(">Take it off</button>");
    expect(s).not.toMatch(/back to review/i);
  });
  test("the point's Wired line: what the wiring does, its press its own, not the one that takes a device's terminals", () => {
    const s = read("RowSetUp");
    expect(s).toContain('read("wired", "Wired", wiringSaid(w)');
    expect(s).toContain('{ ...putSays(wrong.put), to: "right" }');
    expect(s).toMatch(/to === "right"\) \{[^}]*takeChannel\(p, put\.plant, put\.point, put\)/s);
    expect(s.match(/to === "take"\)/g)).toHaveLength(1);
  });
  test("Controller: what's drawn to a channel, looked for after a pause where it takes more than a moment", () => {
    const s = read("ControllerSheet");
    expect(s).toContain("looked.took < 40");
    expect(s).toContain("return () => clearTimeout(later);");
  });
});
