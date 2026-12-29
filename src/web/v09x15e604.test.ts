import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E604 (ruled 29 Dec 2026, 01:04, as drafted): an item clicked in a box's list in Properties is taken. Found on
// 0.9.160: pressing B6A in a breaker's Rating list took the focus from the box before the item's own press could keep
// it (the window's press blurs a text box unless what's pressed is in [data-keep-edit]), so the list closed and the
// click took nothing; ↓ and Enter took it. Driven in a browser on KS-01's F9-49: before the fix, B6A clicked left the
// rating empty and the list closed; with it, B6A taken and the list closed. (This repo's tests don't mount components.)
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const grid = src("./components/PropGrid.svelte");
const app = src("./App.svelte");

describe("v0.9 E604: a box's list in Properties is the box's own", () => {
  test("its list is kept out of the window's press, as the plant grid's drop-down is", () => {
    expect(grid).toContain('<div class="combolist" id="{comboId(r)}-list" role="listbox" aria-label="{r.label}: its list" style={popAt(anchor, 260)} data-keep-edit use:portal use:keepIn>');
    expect(app).toContain('const own = e.target instanceof Element && !!e.target.closest("[data-keep-edit]");');
  });
  test("an item clicked is taken; its press keeps the box's focus", () => {
    expect(grid).toContain('tabindex="-1" onmousedown={(ev) => ev.preventDefault()} onclick={() => pickOne(r, o)}>{o.label}</button>');
  });
  test("what's typed and not picked is still kept as the box is left", () => {
    expect(grid).toContain("function leave(r: GridRow) {\n    if (dropped === r.id) dropped = \"\";\n  }");
  });
});
