import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// v0.9 E502: what's copied is marked in the grid till it's pasted (as drafted). Found on 0.9.153: a copy said so in a toast
// and the cells showed nothing, where a spreadsheet rings them with a moving dashed line.
const g = readFileSync(new URL("./components/DataGrid.svelte", import.meta.url), "utf8");

describe("v0.9 E502: copied cells ringed till Esc, an edit or the next copy", () => {
  test("a copy marks its cells by row and column; each copied cell's ring is drawn on the edges its neighbours don't share", () => {
    expect(g).toContain("markCopied(p);");
    expect(g).toContain("copiedCells = new Set(p.rows.flatMap((x) => p.cols.map((c) => cellKey(x.row.id, c))));");
    expect(g).toContain('return ["copied", has(i - 1, ci) ? "" : "ct", has(i + 1, ci) ? "" : "cb", has(i, ci - 1) ? "" : "cl", has(i, ci + 1) ? "" : "cr"].filter(Boolean).join(" ");');
    expect(g).toContain('class="cell {c.key} {copiedEdges(l.i, ci)}"');
  });
  test("a moving dashed line in the accent", () => {
    expect(g).toContain("animation: ants 0.6s linear infinite;");
    expect(g).toContain("linear-gradient(90deg, var(--accent) 50%, transparent 0)");
  });
  test("Esc and an edit let it go; a paste leaves it", () => {
    const esc = g.slice(g.indexOf('case "Escape":'), g.indexOf('case "Escape":') + 400);
    expect(esc).toContain("clearCopied();");
    const commit = g.slice(g.indexOf("function commit("), g.indexOf("function cancel("));
    expect(commit).toContain("clearCopied();");
    const paste = g.slice(g.indexOf("const onPaste = "), g.indexOf("const up = () =>"));
    expect(paste).not.toContain("clearCopied");
  });
});
