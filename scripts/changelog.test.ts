import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { builtEntries, changeLog, listOf, parked, prsInLog } from "./changelog-lib";

const LIST = [
  "- [x] **E1. A fix in this build.** *Built: PR 410.* *Fix. CK-1. Raised 14 Dec 2026.*",
  "- [x] **E2. A feature in this build.** *Built: PR 411.* *Feature. Turns round R33 (loads), as R34 did. Ruled 13 Dec 2026.*",
  "- [x] **E3. A tweak.** *Built: PR 412.* *Tweak. Ruled 13 Dec 2026.*",
  "- [x] **E4. Missing until now.** *Built: PR 413.* *Missing. Ruled 13 Dec 2026.*",
  "- [x] **E8. Both.** *Built: PR 413.* *Fix and tweak. Ruled 13 Dec 2026.*",
  "- [x] **E9. Split in two.** *Built: PRs 412, 413.* *Feature. Ruled 14 Dec 2026.*",
  "- [x] **E5. From an earlier build.** *Built: PR 300.* *Fix.*",
  "- [ ] **E6. Not built yet.** *Fix.*",
  "- ~~**E7. Withdrawn.**~~ *Withdrawn.*",
].join("\n");

const PLAN = [
  "## 5. Built as drafted",
  "- **Parked** isn't this.",
  "## 6. Changed during build",
  "- Step 1 (PR 410): a call, not parked.",
  "- **Parked: E361** (step 10): couldn't be made to fail in a browser here.",
  "## 7. What follows",
  "- **Parked** isn't this either.",
].join("\n");

describe("change log (step 0 of v0.8.x16)", () => {
  test("reads the PRs from squash-merged subjects", () => {
    expect(prsInLog("v0.8: one (#410)\nv0.8: two (#411)\nno number here\nv0.8: one again (#410)")).toEqual([410, 411]);
  });

  test("and from a merge commit's, whose entries keep a commit each (v0.9 E212)", () => {
    const log = "Merge pull request #552 from Cryptdos/v0.9.x6-pr-1\nv0.9 E212: fewer red runs\nv0.9 E211: Bun fixed\nv0.9.x5 step 19 (0.9.110) (#551)\nMerge branch 'main' into x";
    expect(prsInLog(log)).toEqual([551, 552]);
    const got = builtEntries("- [x] **E211. Bun fixed.** *Built: PR 552.* *Tweak.*\n- [x] **E202. Tiles.** *Built: PR 551.* *Fix.*\n- [ ] **E213. Not yet.** *Tweak.*", prsInLog(log));
    expect(got.map((e) => [e.id, e.kind])).toEqual([
      ["E211", "Tweaks"],
      ["E202", "Fixes"],
    ]);
  });

  test("takes only the entries ticked in the build's PRs, filed by kind", () => {
    const got = builtEntries(LIST, [410, 411, 412, 413]);
    expect(got.map((e) => [e.id, e.kind])).toEqual([
      ["E1", "Fixes"],
      ["E2", "Features"],
      ["E3", "Tweaks"],
      ["E4", "Features"],
      ["E8", "Fixes"],
      ["E9", "Features"],
    ]);
    // A step split in two (v0.8.x16, E363): both its PRs read, the entry once.
    expect(got.find((e) => e.id === "E9")!.prs).toEqual([412, 413]);
    expect(got[1].rules).toEqual(["R33"]);
  });

  test("the parked bullets come from §6 only", () => {
    expect(parked(PLAN)).toEqual(["**Parked: E361** (step 10): couldn't be made to fail in a browser here."]);
  });

  test("titles only, in Features, Tweaks, Fixes, then Parked and the rules turned round", () => {
    const log = changeLog(builtEntries(LIST, [410, 411, 412, 413]), parked(PLAN));
    expect(log).toBe(
      [
        "### Features",
        "",
        "- E2: A feature in this build. (#411)",
        "- E4: Missing until now. (#413)",
        "- E9: Split in two. (#412, #413)",
        "",
        "### Tweaks",
        "",
        "- E3: A tweak. (#412)",
        "",
        "### Fixes",
        "",
        "- E1: A fix in this build. (#410)",
        "- E8: Both. (#413)",
        "",
        "### Parked",
        "",
        "- **Parked: E361** (step 10): couldn't be made to fail in a browser here.",
        "",
        "### Rules turned round",
        "",
        "- R33, by E2",
      ].join("\n"),
    );
    expect(log).not.toContain("Raised");
  });
});

describe("v0.9 step 0: the list and plan CLAUDE.md names", () => {
  test("CLAUDE.md names v0.9's list and the seventh build's plan (v0.9.x6 step 0), and both exist", () => {
    const claude = readFileSync("CLAUDE.md", "utf8");
    expect(listOf(claude)).toBe("docs/enhancements-v0.9.md");
    expect(existsSync(listOf(claude))).toBe(true);
    const plan = /The plan being built is `(docs\/design-[^`]+\.md)`/.exec(claude)?.[1];
    expect(plan).toBe("docs/design-v0.9.x6.md");
    expect(existsSync(plan!)).toBe(true);
  });
  test("no list named is an error, not a silent empty log", () => {
    expect(() => listOf("nothing here")).toThrow();
  });
});
