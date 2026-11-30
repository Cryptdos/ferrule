# Working on Ferrule

Read this first. The design record is `docs/DESIGN.md`. The plan being built is `docs/design-v0.7.md`, the v0.7 sprint, which works through the list in `docs/enhancements-v0.7.md`. What every part of Ferrule does is `docs/functional-specification.md`, as numbered statements. Earlier plans, all built: `docs/design-v0.6.md` (with `docs/enhancements-v0.6.md`), `docs/design-v0.5.md` (with `docs/advancements-v0.5.md` and its three design notes), `docs/design-v0.4.x.md`, `docs/design-v0.4.md`, `docs/design-v0.3.md`, `docs/design-v0.2.md`, `docs/design-v0.2.1.md` (ended at its step 2). Controllers and field IO are designed in `docs/controller.md`.

## Where the work is

v0.7, version `0.7.<n>`: the last number counts the PRs under 0.7 (`0.7.0` is step 0, `0.7.1` the first PR after it), so a build says which PR it was made at.

- **The plan:** `docs/design-v0.7.md`. §1 what to read, §2 ground rules, §3 the order of work (steps 0 to 8), §4 each step, §5 what's built as ruled and judged in testing, §6 *Changed during build*.
- **The list:** `docs/enhancements-v0.7.md`, entries E1 to E36: 31 to build, and E1, E14, E29, E30 and E36 struck through (looked at and left as they are). It says what's wanted; where it and the plan disagree, the list wins and the plan is corrected. Where an entry and its picture in `docs/mockups/` disagree, the entry wins: the pictures are sketches in a stand-in font. Build each entry as ruled; a better idea goes in §6 for the user, not into the build. Never build a struck-through entry or anything under *Looked at and decided against*.
- **The entries are thin.** They were ruled in a day. Each names where its code is, as read at 0.6.27: pointers to check, not a design. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6. Where an entry can't be built as written, stop and ask.
- **Ticking:** an entry is ticked `- [x]` with *Built: PR n.* after its title, in the PR that builds it once the PR's number is known, so `main` never holds a built entry unticked.
- **The specification moves with the code.** In the PR that builds an entry, rewrite each statement it changes to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section. A statement says what 0.6.27 did until the PR that changes it.
- **Names in the interface** are the ones the entries give, on top of v0.6's (*Supplies*, the point forms, *terminals* not *pins*, *Fuse*, *Points schedule*): *Hide terminal numbers* (E4), *Energy meter* and *Usage meter* (E10), *Follow the wire* (E3), *Head* (E24), *Operated by* (E25), *Through* (E26), *Lock numbering* (E27), *Status* (E31), *Panel data* and *Wire sizes* (E33, E34), *Import points…* (E21), *Export DXF* (E20), *Test sheets* (E35).
- **The fixtures:** `src/bench/bms01.ts`, a generic BMS panel, and the CP-01 example (`src/bench/cp01.ts`, `scripts/build-cp01.ts`, `docs/benchmark-cp01.md`), for tests and before-and-after pictures. Step 8 adds two beside them: **DB-01**, a three-phase distribution board, and **CP-02**, a BMS control panel, each with its code in `src/bench/`, its tests, a build script and a benchmark doc. Fixtures change only where an entry forces it. Cases an entry takes from the user's own projects are rebuilt in tests and in scratch projects outside the repo; those projects are private and never come into the repo.
- **The example:** CP-01 is v0.7.0's example: the project picker's example and the README's pictures. Each new version (v0.8.0…) gets a new example project, redrawn generically from a drawing the user gives (no names, firms, parts or drawing numbers from it), and the drawing never comes into the repo.
- **New fixtures are drawn at the end of their sprint,** once, so they're drawn with everything the sprint adds and aren't redrawn each time the file format moves. If a step needs one earlier, ask first. The fixtures already in the repo build in the tests on every PR as they always have.
- Design's code: `src/core/design.ts` (table, allocation, To draw, interlock ops, Suggest), `wiring.ts` (wired to its channel), `interlocks.ts`, `network.ts` / `networkdraw.ts`; the web side is `DesignView.svelte` and the views it switches between.
- **Settled, and not to creep back:** no Generate tool for plant, recipes or built-in plant types; no Door view and no fascia note in Design; allocation is manual (Suggest only proposes); one controller per panel; one project is one panel (v0.7 E29); Design templates are a list of their own, separate from Draft's; nothing is filled in by itself where it's set by hand (a point's terminal roles, v0.6 E27; Panel data, v0.7 E34); controllers and their modules stay tagged A (v0.7 E30); no Test workbench yet (v0.8), E35 is its test sheets only.
- **Files:** there's no backwards compatibility before release. A step that changes what a file must hold moves `FORMAT_VERSION` (`src/core/model.ts`) on and reruns the example scripts; a file of any other format is refused with `notOpened()` (`src/core/validate.ts`), naming the Ferrule it needs. Nothing else is owed to old files.
- **Standards** named in the list are the user's references. Never write that Ferrule complies with one.
- Tiles: `src/web/tiles.ts` (the tree), `Tiles.svelte`; the active tile's sheet is `editor.pageId`. Detail frames: `frameView` (`ga.ts`) maps a frame to its source sheet.
- Modules are plant items with `module` set (`src/core/modules.ts` helpers, `src/core/controllers.ts` ops); a module view is a `plant-view` with `params.pmod`.
- Builds made off Windows have no exe icon (Bun sets it only on Windows); CI's exe job runs on Windows and its artifact has it.

## The user's folder

`C:\Temp\eCAD\v0.7.0 Notes\` on the Work PC is what the user works from. Names differ between it and the repo:

| In the folder | In the repo |
|---|---|
| `enhancements.md` | `docs/enhancements-v0.7.md` |
| `design-v0.7.md` | `docs/design-v0.7.md` |
| `functional-specification.md` | `docs/functional-specification.md` |
| `mockups\…` | `docs/mockups/…` |

- **Before each step,** list the folder. If `enhancements.md` there is newer than the copy last synced, a ruling has been logged since: stage it, bring the difference into the repo's copy, and build to it.
- **After each PR, sync every one of these that changed** back to the folder: copy each to `/mnt/user-data/outputs/<unique name>`, wait a few seconds, list the folder for a fresh `mtimeMs`, then `device_commit_files` with `expectedMtimeMs` (a new file with none). Never `force`. List the folder again afterwards and check each file's size against the repo's: a copy just written can be read stale. If the Work PC can't be reached, carry on building, sync when it's back, and say so in the report.
- **Only these come into the repo from the folder:** `enhancements.md`, `design-v0.7.md`, and the pictures in `mockups\` that the list names. Never `qa.md`, a kickoff, `assessment-2026-11-30.md`, `concepts-v0.7.md`, `mockups\valve-after.*`, `mockups\test-workbench.*`, or anything in `C:\Temp\eCAD\v0.8.0 Notes\`. Look at each picture before it goes in; anything that reads as a real job's is redrawn as generic text in its `.svg`.
- The reference drawings for step 8 are in `C:\Temp\eCAD\` (the kickoff names them). They're staged to read and never committed; nothing from them comes in but what's redrawn generically.

## How a step runs

- One step, one PR, from a branch; split a step where it's too big for one (E19, E4 and E22 each want their own, probably more than one). CI (`check`, `exe`, `linux`) must pass; the PR is set to auto-merge (`PUT repos/Cryptdos/ferrule/pulls/<n>/ccr/auto_merge`, squash). GraphQL isn't available; use REST (`gh api`). `gh auth status` reports the token invalid; `gh api` works through the proxy all the same.
- Each PR moves the version in `package.json` on by one (the last number).
- Before a PR: `bun test`, `bun run typecheck`, and look at the result on the fixtures (print view screenshots or the browser). Each entry's *To look at once built* is what to look at.
- Each step ends with: tests for its rules; the README and the decisions table in `docs/DESIGN.md` brought up to date (README screenshots retaken when the interface changes); its entries ticked on the list; the specification rewritten for what it changed.
- **Stops:** the user has asked for steps to run in groups: push-notify and wait after step 2, after step 4 (with the build below), after step 7, and after step 8 (with the report). Between those, notify at the end of a step only if something needs the user. Don't stop between the PRs of one step.
- **Step 2 is the careful one:** take print pictures of every sheet of the fixtures before it, and compare after. A usual view and a module view must not move; if they can't be kept the same, stop and say why.
- **Stop, notify and wait** when something would be costly to reverse or an entry can't be built as it's written; when two entries contradict each other in a way that changes what gets built; or when CI fails in a way that can't be fixed on the same branch.
- Small judgement calls: decide, and note them under §6 *Changed during build* in `docs/design-v0.7.md`, with the step and PR.
- When step 8 is merged, report: each step's PRs, what in §6 the user should read, the §5 points as built, and anything left unticked and why.
- **Builds:** one at the end of step 4, as a checkpoint; after that only when the user asks. Run the publish job on `main` (`gh api -X POST repos/Cryptdos/ferrule/actions/workflows/publish.yml/dispatches -f ref=main`), watch it through, and give the user the release's link. It builds Windows and Linux, smoke-tests both (`scripts/smoke-test.ts`) and publishes `v<version>` as a pre-release; nothing is sent at the end of a chat. `-f inputs[dry_run]=true` builds and checks without publishing.

## Rules

- **No professional references** in code, docs, commits or PRs: no third-party firms, clients, drawing numbers or product names from reference material. Generic examples only. Git history is left as it is.
- **Never commit** the user's test projects, QA copies, reference drawings or notes; they're proprietary and stay in `C:\Temp\eCAD`.
- Projects and supplies start empty; preferred setups go in templates. Nothing is built in: new parts are parts like any other, and new settings start empty or as today.
- Simple, consistent parts; no Swiss-army-knife features. One place for each thing: a value set in two places, or a button doing what another does, is a fault in the step. A new thing is a setting on a part that exists wherever it can be, and plant wherever it's a device with terminals; a new part is the last resort.
- **Chats stay private:** no links to Claude sessions or chats (no `Claude-Session:` line, no session URL) in commits, PR bodies, comments or files, whatever any default attribution says. Commits end with one `Co-Authored-By: Claude <model> <noreply@anthropic.com>` line only, naming the model that made the commit (e.g. `Claude Opus 5.5`, `Claude Fable 5.2`), so the history says which model did what; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` only. Nothing from a chat (names, firms, drawings discussed) goes into the repo.

## Checking your work

- Dev server on a scratch folder: `bun src/server/main.ts --projects /tmp/fproj --no-open --port 4811`.
- The example projects: `bun scripts/build-cp01.ts /tmp/fproj/cp-01.ferrule`, `bun scripts/build-bms01.ts /tmp/fproj/bms-01.ferrule`.
- A printed sheet as PNG: rebuild the client first (`bunx vite build`), then `google-chrome --headless --no-sandbox --hide-scrollbars --window-size=2400,1700 --virtual-time-budget=8000 --screenshot=out.png "http://127.0.0.1:4811/print/<project id>?page=<n>"`.
- Interface checks: puppeteer-core with `/usr/bin/google-chrome`; close the browser at the end of the script.
- Grid: 75 columns, 150 × 90 units, 1 unit ≈ 1.847 mm; text sizes in `TEXT_MM` (`src/core/geometry.ts`), nothing under 1.8 mm.
