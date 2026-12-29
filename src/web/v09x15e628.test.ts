import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "../core/model";
import { addPlant } from "../core/ops";
import { stepHint } from "./descstep";

// v0.9 E628 (ruled 28 Dec 2026, 23:58, as on the board), the step's part (2 of 2): a description typed is its plant's
// own, the first for its shape too; under it the step offers *FCU-·-·-… has no pattern: Teach FCU-·-·-… from this
// description →*, with how many it would serve (*47 other FCU-·-·-… could be inferred from it*, *no other PSU-… yet*), and
// only that opens a pattern for review. The step's hint says so.
const step = readFileSync(join(import.meta.dir, "components", "DescFromTag.svelte"), "utf8");

describe("v0.9 E628: a pattern only when it's asked for, on the step", () => {
  test("the offer, with how many it could serve", () => {
    expect(step).toContain("{#if !pattern && !review && shape && key && plant.description}");
    expect(step).toContain('{shapeName(key)} has no pattern: <button class="link teach" onclick={teachIt}');
    expect(step).toContain(">Teach {shapeName(key)} from this description →</button>");
    expect(step).toContain("{kin ? `${kin} other ${shapeName(key)} could be inferred from it` : `no other ${shapeName(key)} yet`}");
    expect(step).toContain("if (editor.apply((p) => teachFrom(p, plant.id)))");
  });
  test("its hint: typed, a pattern only if you teach one", () => {
    const p = newProject("t");
    const a = addPlant(p, "PSU-01", "24 V DC power supply");
    expect(stepHint(p, a)).toBe("typed, it's yours: a pattern only if you teach one");
  });
  test("the line saying the first typed teaches is gone", () => {
    expect(step).not.toContain("The first description typed teaches its tag's shape");
  });
});
