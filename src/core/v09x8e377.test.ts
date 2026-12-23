import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { REVISION_STATUSES, asStatus, newProject } from "./model";
import { addRevision, updateRevision } from "./ops";
import { parseProject } from "./validate";
import { cutDescriptions, fitDescription, issueRuns, titleBlock, DESC_MM } from "./titleblock";
import { textWidth } from "./textwidth";
import { cutDescriptionChecks } from "./checks";

const tb = readFileSync(new URL("../web/components/TitleBlock.svelte", import.meta.url), "utf8");

describe("v0.9 E377: the title block's status as dots", () => {
  test("five statuses, a set process; a new revision is Provisional", () => {
    expect(REVISION_STATUSES).toEqual(["Provisional", "For approval", "Issued for construction", "As built", "As fitted"]);
    const p = newProject("t");
    expect(p.revisions[0]!.status).toBe("Provisional");
    addRevision(p, {});
    expect(p.revisions[1]!.status).toBe("Provisional");
    expect(() => updateRevision(p, 0, { status: "For comment" as never })).toThrow(/one of/);
  });

  test("an old file's text is mapped as it opens: For construction, else Provisional with its words in the description", () => {
    expect(asStatus("For construction")).toEqual({ status: "Issued for construction" });
    expect(asStatus("as built")).toEqual({ status: "As built" });
    expect(asStatus("")).toEqual({ status: "Provisional" });
    expect(asStatus("For tender")).toEqual({ status: "Provisional", kept: "For tender" });
    const p = newProject("t");
    const raw = JSON.parse(JSON.stringify(p));
    raw.revisions = [{ rev: "A", date: "", drawnBy: "", description: "First issue", status: "For tender", clouds: [] }];
    const q = parseProject(raw);
    expect(q.revisions[0]).toMatchObject({ status: "Provisional", description: "First issue · For tender" });
  });

  test("the column: 30 mm, a dot a status, the latest filled, its issues as runs by the list's order", () => {
    const p = newProject("t");
    updateRevision(p, 0, { status: "Provisional" });
    for (const s of ["Provisional", "For approval", "Issued for construction", "Issued for construction", "Issued for construction", "Issued for construction", "As built", "Issued for construction"] as const) addRevision(p, { status: s });
    // A B Provisional; C For approval; D–G Issued; H As built; I Issued again.
    expect(issueRuns(p.revisions, "Issued for construction")).toBe("D–G, I");
    expect(issueRuns(p.revisions, "Provisional")).toBe("A, B");
    const t = titleBlock(p, p.pages[0]!);
    expect(t.status.w).toBe(30);
    expect(t.status.dots.map((d) => d.status)).toEqual([...REVISION_STATUSES]);
    expect(t.status.dots.filter((d) => d.filled).map((d) => d.status)).toEqual(["Issued for construction"]);
    expect(t.status.dots.find((d) => d.status === "As fitted")!.issues).toBe("");
    // Issues by their order in the list, not the alphabet.
    expect(issueRuns(["C", "A", "B"].map((rev) => ({ rev, status: "x" })), "x")).toBe("C–B");
  });

  test("the revisions: five rows of 3.6 mm, Issue 6, Date 14, Drawn 7, Description 28; Project 80", () => {
    const p = newProject("t");
    for (let i = 0; i < 6; i++) addRevision(p, { description: `Issue ${i}` });
    const t = titleBlock(p, p.pages[0]!);
    expect(t.revisions.rows.length).toBe(5);
    expect(t.revisions.rows[4]![3]).toBe("Issue 5");
    expect(t.revisions.rowH).toBe(3.6);
    expect(t.revisions.cols).toEqual([
      { label: "Issue", w: 6 },
      { label: "Date", w: 14 },
      { label: "Drawn", w: 7 },
      { label: "Description", w: 28 },
    ]);
    expect(t.revisions.x + t.revisions.w).toBeCloseTo(t.w);
    expect(t.cells.find((c) => c.label === "Project")!.w).toBe(80);
  });

  test("a description: 1.8 mm, squeezed by a fifth at most, else cut at a word with …; Check warns", () => {
    expect(DESC_MM).toBe(1.8);
    expect(fitDescription("First issue")).toEqual({ text: "First issue", cut: false });
    const long = "Issued for construction after the client's comments on the door layout and schedules";
    const f = fitDescription(long);
    expect(f.cut).toBe(true);
    expect(f.text.endsWith("…")).toBe(true);
    expect(textWidth(f.text, DESC_MM)).toBeLessThanOrEqual(26.4 * 1.25 + 1e-6);
    const p = newProject("t");
    updateRevision(p, 0, { description: long });
    expect(cutDescriptions(p)).toEqual(["A"]);
    expect(cutDescriptionChecks(p)[0]!.message).toMatch(/^Revision A: its description is cut short/);
  });

  test("KS-01's case: eight issues across the five, one cut", async () => {
    const { buildKs01 } = await import("../bench/ks01");
    const { project } = buildKs01(null);
    const t = titleBlock(project, project.pages[0]!);
    expect(t.status.dots.map((d) => d.issues)).toEqual(["A", "B", "C–E, G", "F", "H"]);
    expect(t.status.dots.filter((d) => d.filled).map((d) => d.status)).toEqual(["As fitted"]);
    expect(cutDescriptions(project)).toEqual(["H"]);
  });

  test("drawn: an open dot each, the latest filled, the band gone", () => {
    expect(tb).toContain('class="dot" class:filled={d.filled}');
    expect(tb).not.toContain("statusH");
    expect(tb).toContain('{#if col.label === "Description"}');
  });
});
