/** v0.9 E210: *Opening…* over everything while a project opens. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { takeInput } from "./takeinput";

const read = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

describe("v0.9 E210: while a project opens, the mouse and the keys do nothing", () => {
  const rig = () => {
    const on = new Map<string, { f: (e: Event) => void; opts: unknown }>();
    let up = true;
    takeInput({ addEventListener: ((t: string, f: (e: Event) => void, opts: unknown) => void on.set(t, { f, opts })) as Window["addEventListener"] }, () => up);
    const send = (type: string, key?: string) => {
      const did: string[] = [];
      on.get(type)!.f({ key, stopImmediatePropagation: () => did.push("stopped"), preventDefault: () => did.push("prevented") } as unknown as Event);
      return did;
    };
    return { on, send, down: () => (up = false) };
  };

  test("every click and key is stopped ahead of anything that reads it, Esc's too; a function key is the browser's", () => {
    const { on, send, down } = rig();
    for (const t of ["click", "dblclick", "pointerdown", "keydown", "keyup", "wheel", "paste", "drop", "submit"]) {
      expect(on.get(t)!.opts).toEqual({ capture: true, passive: false });
      expect(send(t, "a")).toEqual(["stopped", "prevented"]);
    }
    expect(send("keydown", "Escape")).toEqual(["stopped", "prevented"]);
    expect(send("keydown", "F5")).toEqual(["stopped"]);
    down();
    expect(send("click")).toEqual([]);
  });

  test("it's put on as the page starts, before the app; over every other thing; with no Cancel", () => {
    const main = read("main.ts");
    expect(main.indexOf("takeInput(window")).toBeGreaterThan(0);
    expect(main.indexOf("takeInput(window")).toBeLessThan(main.indexOf("installNumberWheel();"));
    const notice = read("components/OpeningNotice.svelte");
    expect(notice).toContain("var(--z-ask)");
    expect(notice).not.toMatch(/<button|animation|onclick/);
  });

  test("every way a project opens goes through it, up from the click", () => {
    const app = read("App.svelte");
    expect(app).toMatch(/opening\.during\(name \? `Opening \$\{name\}…` : "Opening…"/);
    const picker = read("components/Picker.svelte");
    // The example's made, the file's read and the project's made inside it, not before.
    for (const s of ["opening.during(`Making ${what}…`", "opening.during(`Opening ${said(path)}…`", "opening.during(`Opening ${what}…`"]) expect(picker).toContain(s);
    expect(picker.match(/onopen\(/g)!.length).toBe(4);
  });
});
