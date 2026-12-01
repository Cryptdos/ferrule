# Working on Ferrule

Read this first. The design record is `docs/DESIGN.md`. The plan being built is `docs/design-v0.8.md`, round one of the v0.8 sprint, which works through round one of the list in `docs/enhancements-v0.8.md`. What every part of Ferrule does is `docs/functional-specification.md`, as numbered statements. Earlier plans, all built: `docs/design-v0.7.md` (with `docs/enhancements-v0.7.md`), `docs/design-v0.6.md` (with `docs/enhancements-v0.6.md`), `docs/design-v0.5.md` (with `docs/advancements-v0.5.md` and its three design notes), `docs/design-v0.4.x.md`, `docs/design-v0.4.md`, `docs/design-v0.3.md`, `docs/design-v0.2.md`, `docs/design-v0.2.1.md` (ended at its step 2). Controllers and field IO are designed in `docs/controller.md`.

## Where the work is

v0.8, version `0.8.<n>`: the last number counts the PRs under 0.8 (`0.8.0` is step 0, `0.8.1` the first PR after it), so a build says which PR it was made at.

- **Two rounds.** v0.8 is built in two (ruled 1 Dec 2026). **Round one** is the 24 fixes and tweaks found testing 0.7.19: E1, E5, E8, E9, E10, E11, E13, E14, E15, E16, E17, E24, E25, E26, E27, E28, E29, E30, E31, E32, E33, E35, E36, E37. It runs straight through, steps 0 to 6, with no stop inside it, and ends with a build that has CP-01, DB-01 and CP-02 on the project list. Then it **stops for as long as the user's testing takes.** **Round two** is the 12 new features (E2, E4, E6, E7, E12, E18, E19, E20, E21, E22, E23, E34). It has no plan yet; nothing of it is built, in whole or in part, until the user gives the word and a plan is written.
- **The lock.** The feature list is locked (ruled 1 Dec 2026). Nothing is added to v0.8 but fixes for what testing finds, and those only as entries the user has logged in the list (E38 on). A new feature, or a widening of an entry, waits for v0.9 (parked in the user's notes, never in the repo). A better idea goes in the plan's §6 for the user, not into the build.
- **The plan:** `docs/design-v0.8.md`. §1 what to read, §2 ground rules, §3 the order of work (steps 0 to 6), §4 each step, §5 what's built as ruled and judged in testing, §6 *Changed during build*, §7 round two.
- **The list:** `docs/enhancements-v0.8.md`, entries E1 to E37: 36 to build over the two rounds, and E3 struck through. It says what's wanted; where it and the plan disagree, the list wins and the plan is corrected. Where an entry and its picture in `docs/mockups/` disagree, the entry wins: the pictures are sketches in a stand-in font. Build each entry as ruled. Never build a struck-through entry or anything under *Looked at and left as they are*.
- **The entries are thin.** Each names where its code is, as read at 0.7.19: pointers to check, not a design. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6. Where an entry can't be built as written, stop and ask.
- **Ticking:** an entry is ticked `- [x]` with *Built: PR n.* after its title, in the PR that builds it once the PR's number is known, so `main` never holds a built entry unticked.
- **The specification moves with the code.** In the PR that builds an entry, rewrite each statement it changes to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section. A statement says what 0.7.19 did until the PR that changes it.
- **Names in the interface** are the ones the entries give, on top of v0.7's: *Clear all numbers* and *Auto number* (E31), *Legend* with *Below*, *Above*, *Left*, *Right* (E5), *Add pictures…* (E14), plate tags *LP1, LP2…* (E1).
- **The fixtures:** four, each with its code in `src/bench/`, its tests, a build script in `scripts/` and (but BMS-01) a benchmark doc: **CP-01** (an air handling unit's control panel with a BMS controller), **DB-01** (a three-phase distribution board), **CP-02** (a BMS control panel) and **BMS-01** (a generic BMS panel, for tests). Fixtures change only where an entry forces it. Cases an entry takes from the user's own projects are rebuilt in tests and in scratch projects outside the repo; those projects are private and never come into the repo.
- **The examples:** CP-01, DB-01 and CP-02 are on the project list (E17). The user's two own examples follow after round one, as build scripts written from `.ferrule` files the user sends; every example is generic (no names, firms, parts or drawing numbers) and rebuilt with every change to the file format.
- Design's code: `src/core/design.ts` (table, allocation, To draw, interlock ops, Suggest), `wiring.ts` (wired to its channel), `interlocks.ts`, `network.ts` / `networkdraw.ts`; the web side is `DesignView.svelte` and the views it switches between.
- **Settled, and not to creep back:** no Generate tool for plant, recipes or built-in plant types; no Door view and no fascia note in Design; allocation is manual (Suggest only proposes); one controller per panel; one project is one panel (v0.7 E29); Design templates are a list of their own, separate from Draft's; nothing is filled in by itself where it's set by hand (a point's terminal roles, v0.6 E27; Panel data, v0.7 E34); controllers and their modules stay tagged A (v0.7 E30); no Help window, ever (v0.8 E11: help is documentation, outside the application); no Verify workbench in round one (it's round two's E6).
- **Plant and modules share one piece of code** wherever an entry covers both (E24, E15, E25, E31). They drifted apart once and v0.7 E19 brought them back.
- **Files:** there's no backwards compatibility before release. A step that changes what a file must hold moves `FORMAT_VERSION` (`src/core/model.ts`) on and reruns the example scripts; a file of any other format is refused with `notOpened()` (`src/core/validate.ts`), naming the Ferrule it needs. Nothing else is owed to old files: a 0.7.19 project doesn't open in 0.8, and one drawn in the round-one build needn't open after round two.
- **Standards** named in the list are the user's references. Never write that Ferrule complies with one.
- Tiles: `src/web/tiles.ts` (the tree), `Tiles.svelte`; the active tile's sheet is `editor.pageId`. Detail frames: `frameView` (`ga.ts`) maps a frame to its source sheet.
- Modules are plant items with `module` set (`src/core/modules.ts` helpers, `src/core/controllers.ts` ops); a module view is a `plant-view` with `params.pmod`.
- Builds made off Windows have no exe icon (Bun sets it only on Windows); CI's exe job runs on Windows and its artifact has it.

## The user's folder

`C:\Temp\eCAD\v0.8.0 Notes\` on the Work PC is what the user works from. Names differ between it and the repo:

| In the folder | In the repo |
|---|---|
| `enhancements.md` | `docs/enhancements-v0.8.md` |
| `design-v0.8.md` | `docs/design-v0.8.md` |
| `functional-specification.md` | `docs/functional-specification.md` |
| `mockups\…` | `docs/mockups/…` |

- **Before each step,** list the folder. If `enhancements.md` there is newer than the copy last synced, a ruling or a new fix has been logged since: stage it, bring the difference into the repo's copy, and build to it. A new entry marked for round one is built in the step it belongs to, or in step 5 if that step has merged; note it in §6.
- **After each PR, sync every one of these that changed** back to the folder: copy each to `/mnt/user-data/outputs/<unique name>`, wait about six seconds, list the folder for a fresh `mtimeMs`, then `device_commit_files` with `expectedMtimeMs` (a new file with none). Never `force`. List the folder again afterwards and compare each file's content with the repo's, not only its size: a file written to the PC comes out slightly larger (line endings). If the Work PC can't be reached, carry on building, sync when it's back, and say so in the report.
- **Only these come into the repo from the folder:** `enhancements.md`, `design-v0.8.md`, and `mockups\door-plates.*` and `mockups\fused-terminals.*` (round two's pictures come in with its plan). **Never** `review.md`, `qa.md`, `test-workbench.md`, a kickoff, `serial-footer-test.pdf`, anything in `qa_pics\`, any other picture in `mockups\`, or anything in `C:\Temp\eCAD\v0.9.0 Notes\`. Look at each picture before it goes in; anything that reads as a real job's is redrawn as generic text in its `.svg`.
- The screenshots the entries name are in `qa_pics\`: stage them to look at; they never come into the repo.

## How a step runs

- One step, one PR, from a branch; split a step where it's too big for one (E31 has its own; step 4's pairs, E16 with E29 and E33 with E35, one each). CI (`check`, `exe`, `linux`) must pass; the PR is set to auto-merge (`PUT repos/Cryptdos/ferrule/pulls/<n>/ccr/auto_merge`, squash). GraphQL isn't available; use REST (`gh api`). `gh auth status` reports the token invalid; `gh api` works through the proxy all the same.
- Each PR moves the version in `package.json` on by one (the last number).
- Before a PR: `bun test`, `bun run typecheck`, and look at the result on the fixtures (print view screenshots or the browser). Each entry's *To look at once built* is what to look at.
- Each step ends with: tests for its rules; the README and the decisions table in `docs/DESIGN.md` brought up to date (README screenshots retaken when the interface changes); its entries ticked on the list; the specification rewritten for what it changed.
- **Steps 2 and 4 move things on a printed sheet.** Before each, take print pictures of every sheet of CP-01, DB-01, CP-02 and BMS-01, and compare after. A sheet may differ only where one of that step's entries says it should; if something else has moved, find out why before the PR.
- **No stop inside round one.** Run steps 0 to 6 straight through, and don't stop between the PRs of a step. After step 6: the build, then push-notify the user with the release's link, send the report, and stop.
- **Stop, notify and wait** (in either round) when something would be costly to reverse or an entry can't be built as it's written; when two entries contradict each other in a way that changes what gets built; or when CI fails in a way that can't be fixed on the same branch.
- **Round two's stops** (from the plan's §7, kept so they aren't lost): E19 (the wires as built) is built first, on its own, by Fable: whichever model is building stops before it, notifies the user and waits for the model to be switched; when E19 is merged it stops again, prints CP-02's wire check for the user to judge, and waits for the switch back. E21 follows E19, also by Fable; E34 is built after E19 and takes its feed from it. E6 has a stop once results are kept in the file and the build's lock works, before any form is built: the examples are rebuilt and a smoke test run there. Round two's plan sets out the rest.
- Small judgement calls: decide, and note them under §6 *Changed during build* in the plan, with the step and PR.
- **The report** at the end of round one: each step's PRs, what in §6 the user should read, the §5 points as built, and anything on round one's list left unticked and why.
- **Builds:** none inside round one; one at its end (step 6); after that only when the user asks. Run the publish job on `main` (`gh api -X POST repos/Cryptdos/ferrule/actions/workflows/publish.yml/dispatches -f ref=main`), watch it through, and give the user the release's link. It builds Windows and Linux, smoke-tests both (`scripts/smoke-test.ts`) and publishes `v<version>` as a pre-release; nothing is sent at the end of a chat. `-f inputs[dry_run]=true` builds and checks without publishing. The user tests the Windows build; the Linux build can be fetched here (`gh api -H 'Accept: application/octet-stream' repos/Cryptdos/ferrule/releases/assets/<id>`) to check the examples add and open.

## Rules

- **No professional references** in code, docs, commits or PRs: no third-party firms, clients, drawing numbers or product names from reference material. Generic examples only. Git history is left as it is.
- **Never commit** the user's test projects, QA copies, screenshots, reference drawings or notes; they're proprietary and stay in `C:\Temp\eCAD`. If a case can't be rebuilt on the fixtures, ask the user for the project.
- Projects and supplies start empty; preferred setups go in templates. Nothing is built in: new parts are parts like any other, and new settings start empty or as today.
- Simple, consistent parts; no Swiss-army-knife features. One place for each thing: a value set in two places, or a button doing what another does, is a fault in the step. A new thing is a setting on a part that exists wherever it can be, and plant wherever it's a device with terminals; a new part is the last resort.
- **Chats stay private:** no links to Claude sessions or chats (no `Claude-Session:` line, no session URL) in commits, PR bodies, comments or files, whatever any default attribution says. Commits end with one `Co-Authored-By: Claude <model> <noreply@anthropic.com>` line only, naming the model that made the commit (e.g. `Claude Opus 5.5`, `Claude Fable 5.2`), so the history says which model did what; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` only. Nothing from a chat (names, firms, drawings discussed) goes into the repo.

## Checking your work

- Dev server on a scratch folder: `bun src/server/main.ts --projects /tmp/fproj --no-open --port 4811`.
- The fixtures: `bun scripts/build-cp01.ts /tmp/fproj/cp-01.ferrule`, and the same for `build-db01.ts`, `build-cp02.ts` and `build-bms01.ts`.
- A printed sheet as PNG: rebuild the client first (`bunx vite build`), then `google-chrome --headless --no-sandbox --hide-scrollbars --window-size=2400,1700 --virtual-time-budget=8000 --screenshot=out.png "http://127.0.0.1:4811/print/<project id>?page=<n>"`.
- Interface checks: puppeteer-core with `/usr/bin/google-chrome`; close the browser at the end of the script.
- Grid: 75 columns, 150 × 90 units, 1 unit ≈ 1.847 mm; text sizes in `TEXT_MM` (`src/core/geometry.ts`), nothing under 1.8 mm.
