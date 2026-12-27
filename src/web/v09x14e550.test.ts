/** v0.9.x14 PR 6: the window's foot says what it counts (v0.9 E550, ruled 26 Dec 2026, 23:33). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const win = readFileSync(new URL("./components/TerminalsWindow.svelte", import.meta.url), "utf8");
const foot = win.slice(win.indexOf('<footer class="status">'), win.indexOf("</footer>"));

describe("v0.9 E550: the foot says what it counts", () => {
  test("the rail's tally is its select's, not the foot's", () => {
    expect(foot).not.toContain("mm used of");
    expect(foot).not.toContain("view.name");
    expect(win).toContain("• ${room} mm free`");
  });
  test("the strip's tally in one line: its name, blocks, jumpers, markers, Draft's numbers placed or none from Draft", () => {
    expect(foot).toContain('<span>{strip}: {blocks.length} block{blocks.length === 1 ? "" : "s"}, {jumpers} jumper{jumpers === 1 ? "" : "s"}, {markers} marker{markers === 1 ? "" : "s"}, {allNumbers ? `${placedHere} of Draft\'s numbers placed` : "none from Draft"}</span>');
  });
});
