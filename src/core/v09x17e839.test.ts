/** v0.9 E839: the panel's strips are worked out once for a drawing that hasn't changed, not at every step of a zoom. */
import { expect, spyOn, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildCp02 } from "../bench/cp02";
import { settleProject } from "./elementindex";
import { placedStrips } from "./strips";
import { termFigures } from "./termrules";
import { stripClear } from "./termtable";
import * as models from "./termmodels3d";

await AvoidLib.load();
const p = buildCp02(AvoidLib.getInstance()).project;
const bare = (page?: (typeof p.pages)[number]) => placedStrips(p, page).map(({ page: pg, ...ps }) => ({ ...ps, on: pg.id }));
const loose = structuredClone([bare(), ...p.pages.filter((x) => x.surface).map((x) => bare(x))]);

test("asked again for the same drawing, the strips are the ones already worked out, and the same as before", () => {
  const q = structuredClone(p);
  settleProject(q);
  const back = q.pages.find((x) => x.surface && placedStrips(q, x).length > 2)!;
  const first = placedStrips(q, back);
  const profile = spyOn(models, "profileOf");
  expect(placedStrips(q, back)).toBe(first);
  for (const ps of first) stripClear(q, ps);
  // Shown at another scale, as Panel shows it: the same strips, on the page as it's shown.
  const shown = { ...back, ga: { ...back.ga!, scale: 1 } };
  const there = placedStrips(q, shown);
  expect(there.map((x) => x.pieces)).toEqual(first.map((x) => x.pieces));
  expect(there.every((x) => x.page === shown)).toBe(true);
  expect(profile).not.toHaveBeenCalled();
  profile.mockRestore();
  expect(placedStrips(q)).toBe(placedStrips(q));
  expect(termFigures(q)).toBe(termFigures(q));
  // Exactly what's worked out each time while a drawing's being changed.
  const kept = [placedStrips(q), ...q.pages.filter((x) => x.surface).map((x) => placedStrips(q, x))].map((l) => l.map(({ page: pg, ...ps }) => ({ ...ps, on: pg.id })));
  expect(kept).toEqual(loose);
});

test("a surface as it would be, a part of it moved, is worked out as it would be", () => {
  const q = structuredClone(p);
  settleProject(q);
  const back = q.pages.find((x) => x.surface && placedStrips(q, x).length > 2)!;
  const was = placedStrips(q, back)[0]!;
  const moved = { ...back, gaItems: back.gaItems!.map((it) => (it.id === was.rail.id ? { ...it, x: it.x + 40 } : it)) };
  expect(placedStrips(q, moved).find((x) => x.rs.strip === was.rs.strip)!.x).toBeCloseTo(was.x + 40, 6);
  expect(placedStrips(q, back)[0]!.x).toBe(was.x);
});

test("while a drawing's being changed, its strips are as it is now", () => {
  const q = structuredClone(p);
  const back = q.pages.find((x) => x.surface && placedStrips(q, x).length > 2)!;
  const was = placedStrips(q, back)[0]!;
  was.rail.x += 25;
  expect(placedStrips(q, back)[0]!.x).toBeCloseTo(was.x + 25, 6);
});
