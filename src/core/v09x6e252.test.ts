/**
 * v0.9.x6 PR 4: *Tick when done* (E252), at the foot of a step's last page, the project's *Finishing checks* each where it
 * belonged. **Turned round by v0.9 E578** (ruled 27 Dec 2026, 08:43): no tick list at a step's foot, the foot given to
 * the page; each page a builder works through is initialled in its head when all its steps are done as stated, and the
 * finishing checks are signed off on the pack's last page (v0.9 E256).
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";
import { finishPages } from "./packend";
import { footOf } from "./packpages";

const ks = buildKs01(null).project;
const print = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");

describe("v0.9 E252: tick when done, turned round by v0.9 E578", () => {
  test("no step has a tick list at its foot: every page's foot is its own", () => {
    for (const p of [ks, buildCp02(null).project]) for (const pg of buildPack(p)) expect("done" in pg).toBe(false);
    // To its border, the set's details in its head (v0.9 E932, 22:22).
    expect(footOf({})).toBe(203);
    expect(print).not.toContain("Tick when done");
  });
  test("the finishing checks still on the last page, to sign off, the project's own list", () => {
    const words = finishPages(ks).flat().flatMap((l) => (l.t === "row" ? [l.words.join(" ")] : []));
    for (const l of [...ks.finishingChecks.drilling, ...ks.finishingChecks.runs, ...ks.finishingChecks.parts]) expect(words).toContain(l);
  });
});
