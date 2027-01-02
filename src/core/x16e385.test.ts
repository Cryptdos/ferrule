import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { EXPORT_HEAD_H, exportDate, exportDetails } from "./titleblock";
import { PLATES_BOTTOM, PLATES_PAGE, PLATES_TOP } from "./platesheet";

const read = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.8 E385: every PDF export but the drawing set has a head of the set's details, no title block", () => {
  test("the details: Project, Date exported, Panel, Client, Revision, an empty one left out", () => {
    const p = newProject("t", "Kitchen sink");
    p.project.panelName = "KS-01 TEST PANEL";
    p.project.client = "";
    p.revisions = [{ rev: "A", date: "12/12/2026", drawnBy: "AB", status: "For approval", description: "" } as (typeof p.revisions)[number]];
    const d = exportDetails(p, new Date(2026, 11, 14));
    expect(d).toEqual([
      { label: "Project", value: "Kitchen sink" },
      { label: "Date exported", value: "14/12/2026" },
      { label: "Panel", value: "KS-01 TEST PANEL" },
      { label: "Revision", value: "A" },
      // Its serial number on every print-out since v0.9 E38.
      { label: "Serial no.", value: p.project.serialNo },
    ]);
    expect(exportDate(new Date(2027, 0, 3))).toBe("03/01/2027");
  });
  test("the head ends above where the content starts; the content runs to the border's margin", () => {
    expect(EXPORT_HEAD_H).toBeLessThan(PLATES_TOP);
    expect(PLATES_BOTTOM).toBe(PLATES_PAGE.h - 10);
  });
  test("the label plates and the build pack have the head and no title block", () => {
    // The build pack's own since v0.9 E932, its front page's with it since v0.9 E958.
    for (const [f, head] of [["PlatesPrint.svelte", "ExportHead"], ["PackPrint.svelte", "PackHead"]] as const) {
      const s = read(f);
      expect(s).toContain(`<${head} {project}`);
      expect(s).not.toContain("TitleBlock");
    }
  });
  test("the network diagram by itself: the head, its sheet drawn bare; the set's sheets keep their title block", () => {
    const pv = read("PrintView.svelte");
    expect(pv).toContain("{:else if only.length}");
    expect(pv).toContain("<Sheet {project} {page} bare />");
    expect(pv).toMatch(/\{:else\}\n\{#each pages as page \(page\.id\)\}[\s\S]*<Sheet \{project\} \{page\} \/>/);
    // Under its own border, as every export but the set is: no sheet's frame with its column numbers (v0.9 E148).
    expect(read("Sheet.svelte")).toContain("{#if !page.surface && !bare}<Frame />{/if}");
    expect(read("Sheet.svelte")).toContain("{#if !bare && !page.surface}<TitleBlock {project} {page} />{/if}");
  });
  test("the head lays out its details at the right, in two columns clear of its rule (v0.9 E107)", () => {
    const h = read("ExportHead.svelte");
    expect(h).toContain("exportDetails(project, date)");
    // Its labels' size the one table's since v0.9 E578.
    expect(h).toContain('text-anchor="end" style:font-size="{EXPORT_HEAD_T.label}px">{l.label}</text>');
    expect(h).toContain("const rows = $derived(Math.ceil(lines.length / 2));");
  });
});
