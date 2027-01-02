import { describe, expect, test } from "bun:test";
import { checkBadge, countFindings, findingCounts } from "./checkcount";
import type { Finding } from "../core/checks";

const f = (level: Finding["level"], n = 1): Finding[] => Array.from({ length: n }, () => ({ level, group: "Wiring", message: level, ids: [] }));

describe("Check's count (v0.6 E31)", () => {
  test("errors and warnings together, red with an error, amber with only warnings", () => {
    expect(checkBadge([...f("error", 2), ...f("warning"), ...f("info", 3)])).toEqual({ text: "3", level: "error" });
    expect(checkBadge([...f("warning", 4), ...f("info")])).toEqual({ text: "4", level: "warning" });
  });
  test("no count with only info, or nothing", () => {
    expect(checkBadge(f("info", 3))).toBeNull();
    expect(checkBadge([])).toBeNull();
  });
  test("over 99 is 99+", () => {
    expect(checkBadge(f("warning", 120))!.text).toBe("99+");
  });
  test("the hover counts all three kinds", () => {
    expect(countFindings([...f("error", 2), ...f("warning"), ...f("info", 3)])).toBe("2 errors, 1 warning, 3 info");
    expect(countFindings([])).toBe("No problems found");
    expect(findingCounts([...f("info", 2)])).toEqual({ error: 0, warning: 0, info: 2 });
  });
});
