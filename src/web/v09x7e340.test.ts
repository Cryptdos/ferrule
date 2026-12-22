/** v0.9 E340: the Import window reads terminals, roles and network sheets (its window). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("./components/ImportDialog.svelte", import.meta.url), "utf8");

describe("E340: the Import window", () => {
  test("the count line, then the plan; each row's terminals as read, a help dot listing every role word", () => {
    expect(w).toContain('<p class="said">{countLine(read, plan)}. {summary}.</p>');
    expect(w).toContain('<th>Terminals <span class="help" title="Each terminal, and its role after =: {ROLE_WORD_LIST}. A terminal with no = gets no role.">?</span></th>');
    expect(w).toContain("<td>{st.terms ?? \"\"}</td>");
  });
  test("either sheet: a network sheet known by its Network column; both templates offered, both written", () => {
    expect(w).toContain('step = isNetworkSheet(heads) ? "take" : "columns";');
    expect(w).toContain('download("network template.csv", networksTemplate())');
    expect(w).toContain("networksExport(editor.project)");
    expect(w).toContain("<th>Network</th><th>Device</th>");
    expect(w).toContain("onclick={applyNetworks}>Import</button>");
  });
});
