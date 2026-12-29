import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ICONS } from "./icons";

// v0.9 E590 (ruled 28 Dec 2026, 06:53, its size 06:54): a column's filter a funnel as tall as the ▲▼ beside it and in
// line with them, in the accent while it filters. Found on 0.9.160: a ▾ 9 px high, too small to see (failed first in a
// browser: the head's ▾ at 9 px; now a funnel 9 px tall, its middle the ▲▼'s).
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E590: the filter a funnel", () => {
  test("a funnel in the app's own icons, not a ▾", () => {
    expect(ICONS.funnel).toContain("<path");
    expect(g).toContain('onclick={(e) => (e.stopPropagation(), openFilter(c.key, e))}><Icon name="funnel" size={9} /></button>');
    expect(g).not.toContain("openFilter(c.key, e))}>▾</button>");
  });
  test("as tall as the ▲▼ and in line with them; shown hovered and where it's in use", () => {
    expect(g).toContain(".hb.flt :global(svg) {\n    width: 9px;\n    height: 9px;");
    expect(g).toContain("th:hover .hb.flt,\n  th:focus-within .hb.flt,\n  .hb.flt.on {");
  });
  test("filtering, its heading in the accent with it, hovered or not", () => {
    expect(g).toContain("thead th.filtered {\n    box-shadow: inset 0 -2px 0 var(--accent);");
    expect(g).toContain("    color: var(--accent);\n  }\n  /* The funnel (v0.9 E590");
  });
});
