/** v0.9.x10 PR 4: E401's numbers saying what each does, as `v2-loose-b3.png` has them (asked in chat, 13:21). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const table = readFileSync(new URL("./components/TermTable.svelte", import.meta.url), "utf8");

describe("the Terminals window as v2-loose-b3.png lays it out: its numbers", () => {
  test("E401: what each number does, in the list and the offers (v0.9 E101)", () => {
    expect(win).toContain('<span class="ndoes" title={n.doesAll ?? ""}>{n.does ?? ""}</span>');
    expect(table).toContain("says: [n.does ?? n.potential?.name, n.at ? `on block ${n.at.said}` : \"\"].filter(Boolean).join(\" · \")");
  });
});
