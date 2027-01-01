import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject, findingKey, renamedFindings, type Finding } from "./checks";
import { clone } from "./model";
import { updateSupply } from "./ops";

const errors = (l: Finding[]) => l.filter((f) => f.level === "error");

describe("v0.9 E874: an error isn't new because a name in it changed", () => {
  test("a name in an error typed a letter at a time: the same error at each, and never another", () => {
    const p = clone(buildKs01(null).project);
    const s = p.supplies.find((x) => x.name === "Spare 24V")!;
    let had = checkProject(p);
    expect(errors(had).some((f) => f.message.includes("Spare 24V S24 is joined to Spare 24V S0V"))).toBe(true);
    for (const name of ["Spare 24V ", "Spare 24V D", "Spare 24V DC", "Spares 24V DC", "Standby 24V DC"].map((x) => x.trim())) {
      updateSupply(p, s.id, { name });
      const now = checkProject(p);
      const was = renamedFindings(had, now);
      const before = new Set(had.map(findingKey));
      expect(errors(now).filter((f) => !before.has(findingKey(f)) && !was.has(findingKey(f)))).toEqual([]);
      expect(errors(now)).toHaveLength(errors(had).length);
      had = now;
    }
  });
  const f = (message: string, ids: string[] = ["a"], level: Finding["level"] = "error"): Finding => ({ level, group: "Wiring", message, ids });
  test("another error on the same part is new, and so is the same one on another part", () => {
    const was = f("Sheet 4: FCU-01 Run is an output, and nothing supplies it");
    expect(renamedFindings([was], [f("Sheet 4: FCU-01 Start is an output, and nothing supplies it")]).size).toBe(1);
    expect(renamedFindings([was], [f("Sheet 4: FCU-01's terminals 1 and 2 are wired together")]).size).toBe(0);
    expect(renamedFindings([was], [f("Sheet 4: FCU-02 Run is an output, and nothing supplies it", ["b"])]).size).toBe(0);
    expect(renamedFindings([was], [f("Sheet 4: FCU-01 Run is an output, and nothing supplies it", ["a"], "warning")]).size).toBe(0);
    // About no part of the sheet's, there's only its words to go by, so they're to be the same.
    expect(renamedFindings([f("Supplies CCT and G have the same wire number, 3", [])], [f("Supplies CCT and G have the same wire number, 4", [])]).size).toBe(0);
  });
  test("still there under its old name, it wasn't renamed; one that went is one error now, not two", () => {
    const was = f("Sheet 4: FCU-01 Run is an output, and nothing supplies it");
    const now = [f("Sheet 4: FCU-01 Start is an output, and nothing supplies it"), f("Sheet 4: FCU-01 Stop is an output, and nothing supplies it")];
    expect(renamedFindings([was], [was, now[0]!]).size).toBe(0);
    expect(renamedFindings([was], now).size).toBe(1);
  });
  test("the editor holds it as the one it was: seen where that was, and no notice", () => {
    const s = readFileSync(new URL("../web/editor.svelte.ts", import.meta.url), "utf8");
    expect(s).toContain("const was = renamedFindings(this.findings, list);\n    this.findings = list;");
    expect(s).toContain("for (const [k, g] of was) if (seen.has(findingKey(g))) seen.add(k);");
    expect(s).toContain('f.level === "error" && !before.has(findingKey(f)) && !was.has(findingKey(f)));');
  });
});
