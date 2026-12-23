import { describe, expect, test } from "bun:test";
import { DEFAULT_INSPECTION_CHECKS, newProject } from "./model";
import { testSheets } from "./testsheets";
import { buildKs01 } from "../bench/ks01";

describe("v0.9 E374: the QC line on power and signal wiring says what's checked", () => {
  const line = "Every wire and cable rated for the highest voltage in its trunking, or kept apart";
  test("a new project starts with the new words; the old line's gone", () => {
    expect(DEFAULT_INSPECTION_CHECKS).toContain(line);
    expect(DEFAULT_INSPECTION_CHECKS).not.toContain("Power and signal wiring kept apart");
    expect(JSON.stringify(newProject("t"))).toContain(line);
  });
  test("KS-01's Inspection sheet has it", () => {
    const { project } = buildKs01(null);
    expect(JSON.stringify(testSheets(project))).toContain(line);
  });
});
