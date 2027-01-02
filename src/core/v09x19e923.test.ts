import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { checkProject, type Finding } from "./checks";
import type { Project } from "./model";
import { deleteElements } from "./ops";

/**
 * v0.9 E923: a finding is in its own group, whatever it's about is called. *Air handling unit 1 **supply** temperature's
 * signal leaves the panel … with no screen* was under *Supplies and loads*, and the others like it under *Wiring*.
 */
const named = (p: Project, words: string): Project => {
  for (const it of p.plant) {
    if (!it.module && it.description) it.description = `${it.description} ${words}`;
  }
  for (const pg of p.pages) for (const e of pg.elements) if (e.label && e.symbol !== "text") e.label = `${e.label} ${words}`;
  return p;
};
/** What's found, by its group, its level and what it's about: its words leave the name out. Longer labels do run onto more. */
const found = (fs: Finding[]) => fs.filter((f) => !/ overlaps | sits on |too big for/.test(f.message)).map((f) => `${f.group} | ${f.level} | ${[...f.ids].sort().join(" ")} | ${f.design?.plant ?? ""} ${f.design?.point ?? ""}`).sort();

describe("v0.9 E923: a finding says its group as it's made", () => {
  test("signals with no screen are all in Wiring, the supply temperatures' too: CP-02's, with its screens taken off", () => {
    const { project: p } = buildCp02(null);
    for (const pg of p.pages) deleteElements(p, pg.id, pg.elements.filter((e) => e.symbol === "screen").map((e) => e.id));
    const fs = checkProject(p).filter((f) => f.message.endsWith("with no screen"));
    expect(fs.length).toBeGreaterThan(20);
    expect(fs.filter((f) => /supply/i.test(f.message)).length).toBe(2);
    expect([...new Set(fs.map((f) => f.group))]).toEqual(["Wiring"]);
  });
  test("with every other group's words in every name, nothing moves", () => {
    for (const build of [buildCp02, buildKs01]) {
      const plain = found(checkProject(build(null).project));
      for (const words of ["supply neutral", "door plate", "network address", "controller channel", "number tag", "its device, modular"]) expect(found(checkProject(named(build(null).project, words)))).toEqual(plain);
    }
  }, 120_000);
});
