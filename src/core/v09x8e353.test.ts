/** v0.9.x8 PR 1: the controller's settings show on its page (E353). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

describe("v0.9 E353", () => {
  test("nothing on the controller's page is squeezed: its settings' card keeps its height and the page scrolls", () => {
    const s = readFileSync("src/web/components/ControllerView.svelte", "utf8");
    // The page is a scrolling column; its settings' card hides its overflow, so it must never shrink.
    expect(s).toMatch(/\.cpage \{[^}]*flex-direction: column;[^}]*overflow: auto;/);
    expect(s).toMatch(/\.card \{[^}]*overflow: hidden;/);
    expect(s).toMatch(/\.cpage > :global\(\*\) \{\s*flex-shrink: 0;\s*\}/);
    // Its settings are there whatever was picked before: on the controller's page, in its head since v0.9 E394.
    expect(s).toContain('{#if ctrlPage}');
    expect(s).toContain('<span class="pt-sub hline"><ControllerProps {editor} part="head" id={c.id} /></span>');
  });
});
