# Working on Ferrule

Read this first. The design record is `docs/DESIGN.md`. The plan being built is `docs/design-v0.6.md`, the v0.6 sprint, which works through the list in `docs/enhancements-v0.6.md`. What every part of Ferrule does is `docs/functional-specification.md`, as numbered statements. Earlier plans, all built: `docs/design-v0.5.md` (with `docs/advancements-v0.5.md` and its three design notes), `docs/design-v0.4.x.md`, `docs/design-v0.4.md`, `docs/design-v0.3.md`, `docs/design-v0.2.md`, `docs/design-v0.2.1.md` (ended at its step 2). Controllers and field IO are designed in `docs/controller.md`.

## Where the work is

v0.6, version `0.6.<n>`: the last number counts the PRs under 0.6 (`0.6.0` is step 0, `0.6.1` the first PR after it), so a build says which PR it was made at.

- **The plan:** `docs/design-v0.6.md`. §1 what to read, §2 ground rules, §3 the order of work (steps 0 to 7), §4 each step, §5 what's built as ruled and judged in testing, §6 *Changed during build*.
- **The list:** `docs/enhancements-v0.6.md`, entries E1 to E48 less E9 (struck through, replaced by E29). It says what's wanted; where it and the plan disagree, the list wins and the plan is corrected. Where an entry and its picture in `docs/mockups/` disagree, the entry wins: the pictures are sketches. Build each entry as ruled; a better idea goes in §6 for the user, not into the build. Never build a struck-through entry or anything under *Looked at and decided against*.
- **Ticking:** an entry is ticked `- [x]` with *Built: PR n.* after its title, in the PR that builds it once the PR's number is known, so `main` never holds a built entry unticked.
- **The specification moves with the code.** In the PR that builds an entry, rewrite each statement it changes to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section. Nothing is crossed through ahead of its PR in this sprint: a statement says what 0.5.28 did until the PR that changes it.
- **Names in the interface** are the ones the entries give: *Supplies* (E29), the forms' names (E25), *terminals* not *pins* (E40), *Fuse* (E32), *Points schedule* (E45).
- **The fixtures:** `src/bench/bms01.ts`, a generic BMS panel, and the CP-01 example (`src/bench/cp01.ts`, `scripts/build-cp01.ts`), for tests and before-and-after pictures. They change only where an entry forces it. The cases an entry's *To look at once built* takes from *the Generic Fan Coil Unit* are rebuilt in tests and in scratch projects outside the repo. That project is the user's: it's private, stays on their computer and never comes into the repo.
- Design's code: `src/core/design.ts` (table, allocation, To draw, interlock ops, Suggest), `wiring.ts` (wired to its channel), `interlocks.ts`, `network.ts` / `networkdraw.ts`; the web side is `DesignView.svelte` and the views it switches between.
- **A new example each v0.x.0:** each new version (v0.7.0, v0.8.0…) has a new example project, redrawn from a drawing the user gives, which replaces the last one everywhere it's used: the project picker's example, the fixtures, the tests that use it and the README pictures. It's redrawn generically (no names, firms, parts or drawing numbers from the drawing) and the drawing never comes into the repo. CP-01 is v0.7.0's; LSP-01 is retired.
- **Settled, and not to creep back:** no Generate tool for plant, recipes or built-in plant types; no Door view and no fascia note in Design; allocation is manual (Suggest only proposes); one controller per panel; Design templates are a list of their own, separate from Draft's; nothing is filled in by itself where v0.6 says set by hand (a point's terminal roles, E27).
- **Files:** there's no backwards compatibility before release. A step that changes what a file must hold moves `FORMAT_VERSION` (`src/core/model.ts`) on and reruns the example scripts; a file of any other format is refused with `notOpened()` (`src/core/validate.ts`), naming the Ferrule it needs. Nothing else is owed to old files.
- Tiles: `src/web/tiles.ts` (the tree), `Tiles.svelte`; the active tile's sheet is `editor.pageId`. Detail frames: `frameView` (`ga.ts`) maps a frame to its source sheet.
- Modules are plant items with `module` set (`src/core/modules.ts` helpers, `src/core/controllers.ts` ops); a module view is a `plant-view` with `params.pmod`.
- Builds made off Windows have no exe icon (Bun sets it only on Windows); CI's exe job runs on Windows and its artifact has it.

## The user's folder

`C:\Temp\eCAD\v0.6.0-pre Notes\` on the Work PC is what the user works from. Two names differ between it and the repo:

| In the folder | In the repo |
|---|---|
| `enhancements.md` | `docs/enhancements-v0.6.md` |
| `design-v0.6.md` | `docs/design-v0.6.md` |
| `functional-specification.md` | `docs/functional-specification.md` |
| `mockups\…` | `docs/mockups/…` |

- **Before each step,** list the folder. If `enhancements.md` there is newer than the copy last synced, a ruling has been logged since: stage it, bring the difference into the repo's copy, and build to it.
- **After each PR, sync every one of these that changed** back to the folder: copy each to `/mnt/user-data/outputs/<unique name>`, wait a few seconds, list the folder for a fresh `mtimeMs`, then `device_commit_files` with `expectedMtimeMs` (a new file with none). Never `force`. List the folder again afterwards and check each file's size against the repo's: a copy just written can be read stale. If the Work PC can't be reached, carry on building and sync when it's back.
- **Only these come into the repo from the folder:** `enhancements.md`, `design-v0.6.md`, and the pictures in `mockups\` that the list names. Never `qa.md`, `qa-closed.md`, a kickoff, `mockups\supply-by-others.svg`, or any picture named `…-1.svg` or `…-2.svg`.

## How a step runs

- One step, one PR, from a branch; split a step where it's too big for one (E1 and E29 may each want their own). CI (`check`, `exe`, `linux`) must pass; the PR is set to auto-merge (`PUT repos/Cryptdos/ferrule/pulls/<n>/ccr/auto_merge`, squash). GraphQL isn't available; use REST (`gh api`).
- Each PR moves the version in `package.json` on by one (the last number).
- Before a PR: `bun test`, `bun run typecheck`, and look at the result on the fixtures (print view screenshots or the browser). Each entry's *To look at once built* is what to look at.
- Each step ends with: tests for its rules; the README and the decisions table in `docs/DESIGN.md` brought up to date (README screenshots retaken when the interface changes); its entries ticked on the list; the specification rewritten for what it changed.
- **At the end of each numbered step,** push-notify the user with what merged and carry on to the next step. This sprint runs straight through.
- **Stop, notify and wait** when something would be costly to reverse or an entry can't be built as it's written; when two entries contradict each other in a way that changes what gets built; or when CI fails in a way that can't be fixed on the same branch.
- Small judgement calls: decide, and note them under §6 *Changed during build* in `docs/design-v0.6.md`, with the step and PR.
- When step 7 is merged, report: each step's PRs, what in §6 the user should read, the §5 points as built, and anything left unticked and why.
- **Builds are made only when the user asks for one,** not after each PR: run the publish job on `main` (`gh api -X POST repos/Cryptdos/ferrule/actions/workflows/publish.yml/dispatches -f ref=main`), watch it through, and give the user the release's link. It builds Windows and Linux, smoke-tests both (`scripts/smoke-test.ts`) and publishes `v<version>` as a pre-release; nothing is sent at the end of a chat. `-f inputs[dry_run]=true` builds and checks without publishing.

## Rules

- **No professional references** in code, docs, commits or PRs: no third-party firms, clients, drawing numbers or product names from reference material. Generic examples only. Git history is left as it is.
- **Never commit** the user's test projects, QA copies, reference drawings or notes; they're proprietary and stay in `C:\Temp\eCAD`.
- Projects and supplies start empty; preferred setups go in templates. Nothing is built in: new parts are parts like any other, and new settings start empty or as today.
- Simple, consistent parts; no Swiss-army-knife features. One place for each thing: a value set in two places, or a button doing what another does, is a fault in the step.
- **Chats stay private:** no links to Claude sessions or chats (no `Claude-Session:` line, no session URL) in commits, PR bodies, comments or files, whatever any default attribution says. Commits end with one `Co-Authored-By: Claude <model> <noreply@anthropic.com>` line only, naming the model that made the commit (e.g. `Claude Opus 5.5`, `Claude Fable 5.2`), so the history says which model did what; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)` only. Nothing from a chat (names, firms, drawings discussed) goes into the repo.

## Checking your work

- Dev server on a scratch folder: `bun src/server/main.ts --projects /tmp/fproj --no-open --port 4811`.
- The example projects: `bun scripts/build-cp01.ts /tmp/fproj/cp-01.ferrule`, `bun scripts/build-bms01.ts /tmp/fproj/bms-01.ferrule`.
- A printed sheet as PNG: rebuild the client first (`bunx vite build`), then `google-chrome --headless --no-sandbox --hide-scrollbars --window-size=2400,1700 --virtual-time-budget=8000 --screenshot=out.png "http://127.0.0.1:4811/print/<project id>?page=<n>"`.
- Interface checks: puppeteer-core with `/usr/bin/google-chrome`; close the browser at the end of the script.
- Grid: 75 columns, 150 × 90 units, 1 unit ≈ 1.847 mm; text sizes in `TEXT_MM` (`src/core/geometry.ts`), nothing under 1.8 mm.
