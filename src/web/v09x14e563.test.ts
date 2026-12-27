/** v0.9.x14 PR 6: the Terminals window's body sits tighter (v0.9 E563, ruled 26 Dec 2026, 23:33). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const modal = readFileSync(new URL("./components/Modal.svelte", import.meta.url), "utf8");
const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E563: the Terminals window's body tighter", () => {
  test("its body's padding 10px 10px 0 10px; every other window's as now", () => {
    expect(win).toContain('<Modal title="Terminals" store="strips" width={1480} pad="10px 10px 0 10px" {onclose}>');
    expect(modal).toContain('<div class="body" style:padding={pad}>{@render children()}</div>');
    expect(modal).toContain("  .body {\n    overflow-y: auto;\n    min-height: 0;\n    padding: 10px 18px 16px;");
  });
});
