import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E591 (ruled 28 Dec 2026, 06:57): a grid's column heads stay in view as it scrolls. Found on 0.9.160: they stuck to
// the grid's own box (`position: sticky`), so where its window scrolled the grid whole (the grid as tall as its rows, the
// Panel window's *Panel data and build notes*) they went up with it. Made to fail first in a browser: the Panel window
// scrolled 300 px, its heads 300 px above what's seen; now at its top.
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E591: a grid's heads at the top of what's seen", () => {
  test("still sticky in its own box", () => {
    expect(g).toContain("thead th {\n    position: sticky;\n    top: 0;");
  });
  test("moved down by what's gone above the top of what's seen, where a window scrolls it whole, never past its last row", () => {
    expect(g).toContain("transform: translateY(var(--head-y, 0px));");
    expect(g).toContain('style:--head-y="{headY}px"');
    expect(g).toContain("if (/(auto|scroll|overlay)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 1) top = Math.max(top, p.getBoundingClientRect().top);");
    expect(g).toContain("const y = Math.round(Math.max(0, Math.min(top - r.top, r.height - 2 * h)));");
  });
  test("followed as anything scrolls or the window's resized, and let go with the grid", () => {
    expect(g).toContain('window.addEventListener("scroll", place, true);');
    expect(g).toContain('window.removeEventListener("scroll", place, true);');
    expect(g).toContain('window.addEventListener("resize", place);');
  });
});
