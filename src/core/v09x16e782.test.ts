/**
 * v0.9 E782: a knife or fused terminal is a terminal all the same. It opens in Simulate, and the wire goes straight
 * through it: a point wired through one is wired, whichever way round its contact is.
 */
import { expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import type { Project } from "./model";
import { Nets, wiringOf } from "./wiring";

const said = (p: Project) => {
  const nets = new Nets(p);
  return p.plant.flatMap((it) => (it.points ?? []).filter((q) => q.channel).map((q) => `${it.id} ${q.name}: ${JSON.stringify(wiringOf(p, it, q, nets))}`));
};
for (const [name, build] of [["CP-01", buildCp01], ["CP-02", buildCp02]] as const)
  for (const fn of ["disconnect", "fuse"])
    test(`${name}: every terminal made a ${fn === "fuse" ? "fused" : "knife"} one, and each point's wired as it was`, () => {
      const p = build(null).project;
      const was = said(p);
      let n = 0;
      for (const pg of p.pages) for (const e of pg.elements) if (e.symbol === "terminal" && (e.params.function ?? "plain") === "plain") { e.params.function = fn; n++; }
      expect(n).toBeGreaterThan(50);
      expect(said(p)).toEqual(was);
    });
