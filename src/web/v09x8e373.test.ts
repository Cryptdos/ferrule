import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E373: the generic part's hint names no operator screen", () => {
  test("its tool hint and the two notes name a drawing pocket and a louvre, and no screen", () => {
    const hint = read("./partkeys.ts").split("\n").find((l) => l.includes('name: "Generic part"'))!;
    expect(hint).toContain("a drawing pocket, a louvre");
    expect(hint).not.toMatch(/screen/);
    expect(read("../core/stands.ts")).toContain("a drawing pocket, a\n * louvre; never an operator screen");
    expect(read("../core/ops.ts")).toContain("drawing pocket, a louvre and the like (never an operator screen");
  });
});
