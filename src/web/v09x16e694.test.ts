/** v0.9 E694 (30 Dec 2026, 08:38): leaving Ferrule for another window doesn't finish a box being typed in. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { awayRule, typedIn } from "./away";

type Seen = [string, boolean];
function world() {
  let here = true;
  const said: unknown[] = [];
  const rule = awayRule(() => here, (b) => said.push(b));
  const box = { tagName: "INPUT", type: "text", value: "AHU-01" } as unknown as EventTarget & { value: string };
  const other = { tagName: "INPUT", type: "text" } as unknown as EventTarget;
  /** An event heard: whether it's passed on to the box's own listeners. */
  const hear = (type: string, target: EventTarget = box, key?: string): boolean => {
    let through = true;
    rule({ type, target, ...(key ? { key } : {}), stopImmediatePropagation: () => void (through = false) });
    return through;
  };
  return { said, box, other, hear, go: (h: boolean) => void (here = h) };
}

describe("v0.9 E694: a box being typed in, and another window", () => {
  test("changed and left as the window goes: neither is passed on, nor its coming back as a new entry", () => {
    const w = world();
    w.go(false);
    const out: Seen[] = ["change", "blur", "focusout"].map((t) => [t, w.hear(t)]);
    w.go(true);
    const back: Seen[] = ["focus", "focusin"].map((t) => [t, w.hear(t)]);
    expect([...out, ...back]).toEqual([["change", false], ["blur", false], ["focusout", false], ["focus", false], ["focusin", false]]);
    expect(w.said).toEqual([]);
  });
  test("really left, or Enter in it: its change is said then, once, and its leaving passed on", () => {
    for (const end of ["blur", "keydown"]) {
      const w = world();
      w.go(false), w.hear("change"), w.hear("blur"), w.go(true), w.hear("focus");
      expect(w.hear(end, w.box, "Enter")).toBe(true);
      expect(w.said).toEqual([w.box]);
      expect(w.hear("blur")).toBe(true);
      expect(w.said.length).toBe(1);
    }
  });
  test("typed in again since, the browser says its change itself: not twice", () => {
    for (const end of ["blur", "keydown"]) {
      const w = world();
      w.go(false), w.hear("change"), w.hear("blur"), w.go(true), w.hear("focus");
      w.box.value = "AHU-012";
      // Enter is heard before the change the browser says for it, Tab's leaving after.
      if (end === "keydown") w.hear("keydown", w.box, "Enter");
      expect([w.hear("change"), w.hear("blur")]).toEqual([true, true]);
      expect(w.said).toEqual([]);
    }
  });
  test("typed on and put back as it was, the browser says nothing: said for it", () => {
    const w = world();
    w.go(false), w.hear("change"), w.hear("blur"), w.go(true), w.hear("focus");
    w.box.value = "AHU-012", w.box.value = "AHU-01";
    w.hear("blur");
    expect(w.said).toEqual([w.box]);
  });
  test("nothing typed, nothing said; another box, a tick and a list are none of its business", () => {
    const w = world();
    w.go(false), w.hear("blur"), w.go(true), w.hear("focus");
    expect(w.hear("blur")).toBe(true);
    expect(w.said).toEqual([]);
    expect([w.hear("change", w.other), w.hear("blur", w.other), w.hear("focus", w.other)]).toEqual([true, true, true]);
    expect([{ tagName: "INPUT", type: "text" }, { tagName: "INPUT", type: "number" }, { tagName: "TEXTAREA" }, { tagName: "DIV", isContentEditable: true }].map(typedIn)).toEqual([true, true, true, true]);
    expect([{ tagName: "INPUT", type: "checkbox" }, { tagName: "SELECT" }, { tagName: "INPUT", type: "range" }, { tagName: "BUTTON" }, null].map(typedIn)).toEqual([false, false, false, false, false]);
  });
  test("it's put on the window as the page starts", () => {
    expect(readFileSync(new URL("./main.ts", import.meta.url), "utf8")).toContain("installAway();");
  });
});
