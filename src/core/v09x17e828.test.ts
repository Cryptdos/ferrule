import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { feedSideColours } from "./feed";
import type { Project } from "./model";

// E828: the colours a wire's supply side has were kept by the plant list they were read from, which an operation changes in
// place: a point changed after they'd first been asked for, a paste of several cells, left the last ones printed until the
// next edit (found 31 Dec 2026, 52 of 480 changes tried).

const text = JSON.stringify(buildKs01(null).project);

describe("a wire's printed colours", () => {
  test("follow a point changed after they were first asked for, in the same act", () => {
    let told = 0;
    for (const it of (JSON.parse(text) as Project).plant) {
      if (!it.points?.length) continue;
      const p = JSON.parse(text) as Project;
      const was = JSON.stringify([...feedSideColours(p)]);
      for (const q of p.plant.find((x) => x.id === it.id)!.points!) q.form = "none";
      const now = JSON.stringify([...feedSideColours(p)]);
      expect(now).toBe(JSON.stringify([...feedSideColours(JSON.parse(JSON.stringify(p)) as Project)]));
      if (now !== was) told++;
    }
    expect(told).toBeGreaterThan(0);
  });
});
