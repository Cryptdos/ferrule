/** v0.9 E958: the build pack's front page has the head every other page of it has, titled with the panel's name. */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { PACK_HEAD, packTitle } from "./packplace";
import { PLATES_PAGE } from "./platesheet";
import { textWidth } from "./textwidth";
import { EXPORT_LOGO } from "./titleblock";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}.svelte`, import.meta.url), "utf8");
const bare = PLATES_PAGE.w - 10 - PACK_HEAD.x;
const logo = bare - EXPORT_LOGO.w - 4;

test("its title is the panel's name, or The finished panel with none, and its page says which it is", () => {
  const front = read("PackPrint").split("{#each pages as pg, n (n)}")[0]!;
  expect(front).toContain("{@const panel = project.project.panelName.trim()}");
  expect(front).toContain("<PackHead {project} title={panel || \"The finished panel\"} sub=\"Build pack{panel ? ' · the finished panel' : ''} · page 1 of {pages.length + front}\" width={PLATES_PAGE.w} />");
});

test("a name has the page's width, clear of a logo, as there are no initials on it: on one line as large as any title", () => {
  expect(read("PackHead")).toContain("packTitle(title, initial || split ? PACK_HEAD.room : width - 10 - (logo ? EXPORT_LOGO.w + 4 : 0) - PACK_HEAD.x)");
  const name = "CP-02 PLANT ROOM CONTROL PANEL";
  for (const room of [bare, logo]) expect(packTitle(name, room)).toEqual({ lines: [name], size: 5 });
  // In the room a step's title has, beside its initials, it's on two.
  expect(packTitle(name).lines).toEqual(["CP-02 PLANT ROOM", "CONTROL PANEL"]);
  // One too long for the page is on two lines, each on the page and no smaller than a step's.
  const long = `${name} AND VENTILATION SUPPLIES, EAST WING, LEVELS 1 TO 4, WITH ITS STANDBY SECTION AND METERING`;
  const two = packTitle(long, logo);
  expect([two.lines.length, two.lines.join(" ")]).toEqual([2, long]);
  for (const l of two.lines) expect(textWidth(l, two.size)).toBeLessThanOrEqual(logo + 1e-6);
  expect(two.size).toBeGreaterThanOrEqual(3.2);
});
