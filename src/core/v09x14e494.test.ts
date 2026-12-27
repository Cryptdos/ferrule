import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { DRIVES, deviceChips } from "./drives";
import { requireSymbol } from "./symbols";

// v0.9 E494: a lamp's *Test terminal (T)*, wherever it's named (as drafted: the T is a drawn terminal, so *terminal* says
// what ticking it adds). It read *Lamp test terminal (T)*, its device's chip *Lamp test*.
describe("v0.9 E494: a lamp's Test terminal (T)", () => {
  test("its Properties, its device's field and the drive that sets it", () => {
    expect(requireSymbol("lamp").params.find((x) => x.key === "testPin")!.label).toBe("Test terminal (T)");
    expect(DRIVES.find((d) => d.field === "testPin")!.label).toBe("Test terminal (T)");
    // A device's field, in its sync rundown.
    expect(readFileSync(new URL("./devices.ts", import.meta.url), "utf8")).toContain('  testPin: "Test terminal (T)",');
  });
  test("its device's chip reads Test terminal", () => {
    const chips = deviceChips({ testPin: true }, "lamp");
    expect(chips.find((c) => c.key === "testPin")!.label).toBe("Test terminal");
  });
  test("the old words are gone from the code", () => {
    for (const f of ["symbols.ts", "drives.ts", "devices.ts"]) {
      const s = readFileSync(new URL(`./${f}`, import.meta.url), "utf8");
      expect(s).not.toContain("Lamp test terminal (T)");
      expect(s).not.toContain('"Lamp test"');
    }
  });
});
