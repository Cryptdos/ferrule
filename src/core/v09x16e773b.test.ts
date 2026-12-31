/** To draw's cables (E773): a network's, listed once both its ends are on a sheet, ticked as they're wired. */
import { expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { netCables } from "./nettopo";

test("a cable's listed where both its ends are on a sheet, and says whether it's wired", () => {
  const p = buildCp02(null).project;
  const c = netCables(p);
  expect(c.map((x) => x.word)).toEqual(["to wire"]);
  expect(c[0]!.wired).toBe(false);
  // Where to go to wire it is the far end's own view.
  expect(p.pages.some((pg) => pg.elements.some((e) => e.id === c[0]!.el))).toBe(true);
});

test("an end taken off its sheet takes its cables with it: that's To draw's own to say", () => {
  const p = buildCp02(null).project;
  const [c] = netCables(p);
  for (const pg of p.pages) pg.elements = pg.elements.filter((e) => e.id !== c!.el);
  expect(netCables(p)).toEqual([]);
});

test("the kitchen sink's: each once, wired or still to be", () => {
  const c = netCables(buildKs01(null).project);
  expect(new Set(c.map((x) => x.key)).size).toBe(c.length);
  expect(c.filter((x) => x.wired).length).toBeGreaterThan(4);
  // The M-Bus block's, and the site's LAN's to its controller (sheet 46).
  expect(c.filter((x) => !x.wired).map((x) => [x.net.name, x.word])).toEqual([["M-Bus from the gateway", "to wire"], ["Site LAN", "to wire"]]);
});
