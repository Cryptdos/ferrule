# v0.9's tenth build: the QA of 0.9.128 (18 items, four PRs, one build)

*Written 23 Dec 2026, from `main` at 0.9.128 (v0.9's ninth build, PR 569). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`): its section* From the QA of 0.9.128*, **E380 to E396**, logged 23 Dec 2026 from the user's QA of 0.9.128 and ruled one by one in chat (looked into in `qa-v0.9.128-findings.md`, read in the folder, never brought in); and **E35**, carried in as a fix. It's the first of three builds in one kickoff (`kickoff-v0.9.x9.md`): the eleventh, V2's terminals (`design-v0.9.x10.md`), and the twelfth, N11 and N1 (`design-v0.9.x11.md`), follow straight on.*

**Started on the user's word, once his QA of 0.9.128 was ruled.** Anything more he wants in it is logged from E426 and marked for it; an entry so marked is brought in at the next PR.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54).
2. The list: the section *From the QA of 0.9.128* in full, with its note, and E35 under *Open from earlier builds*. **Ruled** is the user's word. **As drafted** is a proposal he has seen: build it as written. Pointers are as read at 0.9.128; most were checked against its code in chat (§4a).
3. **The archive,** `docs/enhancements-v0.9-built.md` (`enhancements-built.md` in the folder): E1 to E344. Search it with the list whenever an entry touches earlier work (E383 meets E311, E318, E325, E364 and E367; E385 meets E364; E394 meets E312 and E327; E395 meets E136).
4. `ux-review-design.md` §2 and `design-review.md` §1: R54's pattern, P1 to P23, which E383 to E389 keep and E394 widens (P4).
5. `docs/functional-specification.md`: the statements each entry leads to.

**No mock-ups for this build.** The user's pictures of the QA (Parts' Shift-click, the controller's head and his sketch of it) are screenshots: read in chat, never brought in.

**Read from the folder, never brought in:** `qa-v0.9.128-findings.md`, every `qa-*.md`, every `ref-*-not-for-repo` file and folder (R45), and every kickoff.

## 2. Ground rules

### How the PRs go (as the ninth build's)

- **Four PRs, by theme** (§3), in order.
- **Each entry is a commit of its own in its PR,** named for it (*v0.9 E383: Parts on Equipment's list and Picked page*), with its tests, its specification and its KS-01 case in the same commit. E382's families are a commit each (*v0.9 E382: the Picked pages on one parent*). Each PR is merged with a **merge commit**, not squashed.
- **The whole test run is done here once before each PR goes up,** with `bun run typecheck`. While an entry is being built, only its own tests and those near it.
- The version moves on by one a PR. The documents are synced to the v0.9 folder after each PR, through the mtime guard, never forced.

### Rules

- **The version** goes on from `0.9.128`: PR 1 is `0.9.129`, so the build is `v0.9.132`.
- **No rule is added.** **R54's P4 is widened** by E394: a page whose settings are few and short holds them in its head. Its line in `docs/rules.md` says so, in E394's commit.
- **R40, the new names:** *New device* on Equipment's head (E389); *Through …* on a Supplies line and *Feeds …* and *Switches …* in Simulate (E396); *…'s busbar, switched on by …* (E396); *### Subheading* and the `-# ` line in the note's hint (E391). **Gone:** *Devices* from Parts' head (E389), *Set device* from Parts' list head (E383), *### Small* (E391).
- **R41:** Alt while placing a part (E393) is listed in `keys.ts`.
- **Entries turned round,** each by the one that says so: v0.9 E312's settings card under the controller's head (E394); E364's *Set up*, *Terminals* and ··· picking one plant alone (E385); E367's Parts beside the plant list, now on its parent (E383); v0.8 E348's *Set device* in Parts' list head (E383).
- **The file format doesn't move** in this build.
- **R45, hard:** no maker's name, number, mark or distinctive look; none of the user's pictures.
- **No library is added.** E382's scan was a one-off tool, run outside the repo; nothing of it comes in.

## 2a. Where the entries meet

- **Step 0's documents first:** E381's split is done in the folder already; step 0 brings both files in as they are, and E380 trims `CLAUDE.md` in the same PR, naming the archive.
- **E382 before the rest:** the sweep lands first, so every later entry (this build's, and the eleventh's and twelfth's) is built on the shared parents and stylesheet. Its §6 list is the user's to read in the report.
- **Design's lists and pages:** E383 (one parent list and one parent Picked page: F24, F25 and F33 with it), then E384, E385 and E386 on it, then E387 and E388, each landing on both Picked pages. E389's heads and E394's controller head go after. E395 is a family of E382's (the terminals' tables) and its own fix.
- **Simulate and Supplies:** E396's lines are worked out once from `switchings()` and its feeds, read by both.
- **Draft:** E393 meets E233 (a wire's end dropped on a wire makes a tee): a part's terminals land on a wire's run, a wire's end on a wire.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Step 0 and the sweep | 0.9.129 | Step 0, E381, E380, E382 | None |
| 2. Design's lists and pages | 0.9.130 | E383, E384, E385, E386, E387, E388, E389, E394, E395 | None |
| 3. Draft and its notes | 0.9.131 | E391, E392, E393, E35 | KS-01's notes sheet, where its cases are added (E391, E392); KS-01's new case for E393 |
| 4. The pack and Simulate | 0.9.132 | E390, E396 | KS-01's and the examples' build packs, the fitting steps that name a rail (E390) |
| — | **Build v0.9.132** | | |

## 4. The work

### PR 1. Step 0 and the sweep

- **Step 0.** This plan in as `docs/design-v0.9.x9.md`, with `design-v0.9.x10.md` and `design-v0.9.x11.md` (the next two builds' plans) beside it; the list and its archive in as they are in the folder (E381), and `scripts/changelog.ts` reading both; `package.json` to `0.9.129`; `bun run bun:check`, said in §6. Read the rules against the entries, and correct §2 if another is turned round.
- **E381.** The two files' entries counted (E1 to E425, each once, the archive's three pointers apart); the change log run on this PR.
- **E380.** `CLAUDE.md` trimmed (its ruling's lines): it names the three builds of this kickoff and their plans, the list and its archive, and keeps `kickoff-v0.9.x9.md` and `qa-v0.9.128-findings.md` among what never comes in. Read it through once trimmed.
- **E382.** The sweep, in its order:
  1. the families listed in §6, each copy's size and what it does differently, the terminals' tables among them (E395);
  2. the shared stylesheet, the copies of its rules taken out, a commit;
  3. each family whose copies do the same merged onto one parent, a commit each; where copies differ, the parent takes each one's own behaviour;
  4. what's unused taken out, a commit;
  5. a copy behind its parent, where catching up would change what's seen, listed in §6 and left.
  Print pictures before and after: none moves. Interface screenshots of Design's views and the windows, dark and light, before and after.

### PR 2. Design's lists and pages

- **E383** on E382's parents: Parts and Equipment on one parent list and one parent Picked page. Fail first for F33: a Shift-click down Parts' rows leaves a text selection; for F25, Parts' compact columns move on a row with no mark.
- **E384, E385, E386** on it.
- **E387**, fail first: the badges' cell doesn't reach its row's height.
- **E388**, fail first: a click on *Device*'s row, off its open list, opens it again.
- **E389, E394.** P4's line in `docs/rules.md` with E394.
- **E395**, fail first: a module whose terminals differ from its device's says only how many.
- Interface screenshots, dark and light, of every Design view, before and after.

### PR 3. Draft and its notes

- **E391, E392,** each a KS-01 case on its notes sheet.
- **E393.** Fail first: a contact dropped on a wire's run joins nothing. KS-01's case: a line drawn, a contact cut into it, a lamp placed with Alt beside it.
- **E35.** Made to fail in Chrome with the list opened through the editor's pick, else parked again with what was tried, and in the QA document for the user.

### PR 4. The pack and Simulate

- **E390.** Fail first: KS-01's X0 fitting step says *On rail 13*.
- **E396,** its lines tried on KS-01 against the findings' table (its entry).
- KS-01's whole pack looked at as a PDF, every page.

## 4a. Checked against 0.9.128 in chat, before the build

- **E382:** a scan of `main` (tests and fixtures left out): 468 sources, 70,262 lines, 55 clones, 819 lines copied (1.2 %), 719 of them styles. The largest: `PartsPicked`/`PickedCard` 65 lines; `NewPlant`/`SuppliesDialog` 50; `DevicesView`/`PlantList` 50; `PartPage`/`SuppliesDialog` 42; `ColourSelect`/`ConductorSelect` 40; `PlantPage`/`SuppliesDialog` 38; `PanelWindow`/`SuppliesDialog` 37. No component is never imported.
- **E383:** `PlantList.svelte` 748 lines, `DevicesView.svelte` 416; `PickedCard.svelte` 190 with `ManyPlantProps.svelte` 142, `PartsPicked.svelte` 148; they share `listkeys.ts` and `keys.ts` only. Plant rows are `draggable` (to move plant between systems); Parts' aren't, and no list sets `user-select`. In Chrome, Shift-clicking down plain rows selected their text; down draggable rows, nothing.
- **E383, editing in place:** `PickedCard.svelte` edits a plant's tag, description and device in its row; `PartsPicked.svelte` its device only; `PartPage.svelte` edits only a part's device.
- **E389:** Parts' *New device* (`EditorView.svelte`, `newDevice()`) makes one from the picked row as drawn (E225), or a plain one; `newDevice(editor, keys)` (`newdevice.ts`) takes `plant:` keys too, so a plant's works the same way.
- **E393:** Ctrl+D copies in Panel (`EditorView.svelte`, v0.8 E191); nothing in the list or the specification asks for a part to be cut into a wire.
- **E394:** `ControllerView.svelte`'s head (*the panel's controller · N modules*) and, under it, `ControllerProps.svelte`'s strip (*Description*, *Spare IO wanted*, *Module views*).
- **E395:** `TermFoot.svelte` is used by `PlantPage.svelte` (with `auto`, `warn`, `flag`) and `ControllerView.svelte` (the count alone); `TerminalsBody.svelte` by `TermFoot.svelte`; `PointTerminals.svelte` by `PointSetUp.svelte` and `ControllerProps.svelte`.
- **E35:** parked in the ninth build (its plan's §6): the pick couldn't be made from a script.

## 5. Built as drafted, to be judged in testing

1. **E382:** each family's parent, and what's taken out as unused.
2. **E389:** *New device* with several plant picked.
3. **E393:** how near a wire's run a part's terminals must be to cut in, and the cut's look while carried.
4. **E394:** the head's layout when narrow.
5. **E396:** the line's wording for a breaker with no line of its own, and the pan's busbar line.
6. **E35:** if it fails, how; if it's parked, what was tried.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

## 7. What follows

- **v0.9's eleventh build, straight on:** V2, the terminals (`design-v0.9.x10.md`).
- **Then the twelfth:** N11 and N1 (`design-v0.9.x11.md`).
- The user's QA of 0.9.132, 0.9.138 and 0.9.142 as each is published.
- **v0.10:** Verify and the wiring pack (`..\v0.10.0 Notes\`).
