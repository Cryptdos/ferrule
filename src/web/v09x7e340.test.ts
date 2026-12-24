/** v0.9 E340: the Import window reads terminals, roles and network sheets (its window). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("./components/ImportDialog.svelte", import.meta.url), "utf8");

describe("E340: the Import window", () => {
  // Its count line and plan are the review's since v0.9 E422 (the matching's since E423): each row's terminals read in
  // the review, a problem's fix beside it; every role word still listed on its first screen.
  test("every role word listed; each row's terminals read in the review", () => {
    expect(w).toContain("(<code>Sig=Signal</code>: {ROLE_WORD_LIST})");
    expect(w).toContain('REVIEW_COLS.filter(([k]) => k !== "form")');
    expect(w).toContain("<ReviewTable");
  });
  test("either sheet: a network sheet known by its Network column, straight to its review; both templates offered, both written", () => {
    expect(w).toContain("if (isNetworkSheet(heads)) {");
    expect(w).toContain('download("network template.csv", networksTemplate())');
    expect(w).toContain("networksExport(editor.project)");
    expect(w).toContain("netReviewRows(snap(), netRead, edits");
    expect(w).toContain("applyNetReview(p, r, e,");
  });
});
