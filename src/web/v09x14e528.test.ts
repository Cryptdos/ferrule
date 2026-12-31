import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { KEYS } from "./keys";

// v0.9 E528: a right-click menu in the grids (ruled 21:45), made once in the grid so every grid has it (E512). Found on
// 0.9.153: a right-click in a grid did nothing.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const g = src("DataGrid.svelte");
const menu = g.slice(g.indexOf("const menuList = $derived.by("), g.indexOf("/** Its menu's *Copy*"));

describe("v0.9 E528: the grid's right-click menu", () => {
  test("on every cell; a cell not picked is picked first, as a spreadsheet's", () => {
    expect(g).toContain("oncontextmenu={(e) => onMenu(e, l.i, ci)}");
    expect(g).toContain("if (!inRange(i, c) && !deadAt(i, c)) pick(i, c);");
  });
  test("Copy, Paste, Clear, Sort A to Z and Z to A, Filter to this value, Find…, Go to it ↗, each with its key", () => {
    // Whole rows picked, *Delete* in *Clear*'s place, as its key does (v0.9 E735).
    for (const w of ['key: "Ctrl+C", run: menuCopy', 'label: "Paste", key: "Ctrl+V"', 'label: "Clear", key: "Delete"', "label: `Sort A to Z by ${c.label}`", "label: `Sort Z to A by ${c.label}`", "label: `Filter to “${v || \"(blank)\"}”`", 'label: "Find…", key: "Ctrl+F"', 'label: "Go to it ↗"']) expect(menu).toContain(w);
    expect(src("ContextMenu.svelte")).toContain("{#if m.key}<kbd>{m.key}</kbd>{/if}");
  });
  test("a read-only grid offers Copy, Sort, Filter and Find; nothing that edits", () => {
    // A value of several pastes into its own fields since v0.9 E568, whatever the grid's paste.
    expect(menu).toContain("if (!readonly && (onpaste || r.cells[c.key]?.fields)) out.push");
    expect(menu).toContain("if (!readonly && onsetmany) {");
    expect(g).toContain('{#if onsetmany && !readonly}<input type="text" placeholder="Replace with"');
  });
  test("Clear empties what can be emptied: a cell typed in, or a drop-down's none", () => {
    expect(g).toContain('const none = c.list.find((o) => o.text === "" || /^none/i.test(o.text));');
    // One whose list is only offered (a size, a colour) can be typed empty, so it clears (v0.9 E815).
    expect(g).toContain('return none ? none.text : c.strict ? null : "";');
  });
  test("the Table's and Parts' Fix tag and Unfix on it", () => {
    for (const f of ["TableView", "DevicesView"]) {
      const s = src(`${f}.svelte`);
      expect(s).toContain('label: "Fix tag"');
      expect(s).toContain("{menuItems} ");
    }
    expect(KEYS.some((k) => k.id === "grid-menu")).toBe(true);
  });
  test("Esc closes the menu alone, as every menu of Ferrule's own (2 of 2)", () => {
    // Found driving the sheet's menu (E497): a listener on the window let Esc reach what was under it first.
    expect(src("ContextMenu.svelte")).toContain('<div class="cmenu" use:dismiss={{ isOpen: () => true, close: onclose }} use:portal');
    expect(src("ContextMenu.svelte")).not.toContain("svelte:window");
  });
  test("Paste reads the clipboard where it may, else what a grid copied here last", () => {
    expect(g).toContain("const text = await clipboardText();");
  });
});
