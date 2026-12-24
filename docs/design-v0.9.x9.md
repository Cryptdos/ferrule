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
| 4. The pack and Simulate | 0.9.132 | E390, E396 | KS-01's and the examples' build packs, the fitting steps that name a rail (E390); KS-01's pan sheets, 36 and 37, where the pan's rails carry PAN1, and 36's note (E396: corrected in the build, §6) |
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

### PR 1 (0.9.129): step 0 and the sweep

- **Step 0.** The three plans in; `package.json` to `0.9.129`. `bun run bun:check`: *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* The session started on Bun 1.4.5 and took 1.5.0 up to match. Read against the rules: no other rule is turned round by E380 to E396 (§2 stands).
- **E381.** Both files in as the folder had them. Counted: E1 to E425, each once between them (84 in the list, 341 in the archive, struck entries counted), and the archive's three pointers (E35, E296, E320) each at an entry open in the list; a test now counts them (`scripts/changelog.test.ts`), and the change log reads the archive beside the list (`archiveOf()`).
- **E380.** `CLAUDE.md` 27 KB to 21 KB: each earlier plan's summary, each build's PRs and releases, the folder's names for plans long built and v0.8's long never-list (now one line) go; the kickoff's three builds, the list and its archive, and the folder's names for what's still synced stay. One thing it says that the old didn't: the kickoff's *no stop*, so where it would once have stopped, an entry is parked and the build goes on.
- **E382, the families,** each copy's size at 0.9.128 and what it does differently:
  - **The two Picked pages and their lists** (`PlantList` 748 lines, `DevicesView` 416; `PickedCard` 190 with `ManyPlantProps` 142, `PartsPicked` 148). Parts' have fallen behind Equipment's (F24, F25, F33): **E383's**, ruled, so built there, on one parent each, in PR 2. Left alone here but for `PlantList`'s Compact switch (below).
  - **The pages of a plant, a part and a supply** (`PlantPage` 409, `PartPage` 278, `SuppliesDialog` 678, with `NewPlant` 167): the same head, tile, card head, *?* and ··· menu, copied. **On the stylesheet** (below); each keeps its own content. `PlantPage`'s head and card, and `NewPlant`'s card, differ from the rest, so keep their own.
  - **The set-up fly-outs** (`PlantSetUp`, `PointSetUp`, `RuleBuilder`, `DeviceSetUp`, `ControllerProps`, `SystemPick`): already on one parent (`Flyout`, `Steps`); their chips were copied. **On the stylesheet.**
  - **The windows' frames** (`Modal` 428, `FloatBox` 189, `Browser` 225): the red close was copied (**on the stylesheet**); their icon buttons and bodies differ (padding, a body that never scrolls sideways), so stay each its own.
  - **A window's list down its left** (`SuppliesDialog`, `PanelWindow` 252, `SchedulesDialog` 573): frame, head, a row's hover and picked, the line under a name. **On the stylesheet;** each row differs, so stays its own.
  - **The pickers** (`ColourSelect` 181, `ConductorSelect` 115): **merged onto `SwatchPick`**. Differences kept as settings: a conductor's box fills its line and its options sit in under their supply; a colour's box shrinks in its column and its list is 340 wide.
  - **The menu buttons** (`MenuButton` 92, `AddNetworkMenu` 73, `AddModuleMenu` 139): `AddNetworkMenu` was a copy of `MenuButton`, **merged onto it.** `AddModuleMenu` differs (a channel count, headings, saved devices; a wider frame with no height limit, its items wrapping), so it's **left** (below).
  - **The Compact switch** (`CompactSwitch` 55, a copy in `PlantList`): **merged**, `CompactSwitch` taking a hint where a list words its own.
  - **The terminals' tables** (`TerminalsBody` 479 through `TermFoot` 133; `PointTerminals` 298): already one parent each, a plant's and a module's alike. What a module's foot lacks is `PlantPage`'s working-out: **E395's**, in PR 2.
  - **The lists of files** (`BackupsDialog` 129, `DeletedDialog` 145): **on the stylesheet** (`pt-files`); each keeps its own buttons.
  - **Union-find**, four copies (`conductors.ts`, `sim.ts`, `supplies.ts`, `supplyload.ts`): **merged** into `unionfind.ts`, taking each one's behaviour (a group's root as it was; `has`, `add`, `groups`; a find that compresses its path). `wiring.ts`'s, a method of a larger class, is left.
  - **Tables in `annotations.ts`:** the revisions' and the bill's drew the same table: **merged** (`columnsTable`). The cut list's (a title row, bold totals) and the wire sizes' (sized to their text) differ, so stay.
  - **Placing to a schematic sheet** (`placing.ts`, twice): **merged** (`toSchematic`).
  - **A route's stubs** (`routing.ts`, a copy in `routescan.ts`): **merged** (the scan reads the router's `lessStubs`).
  - **Draft's and Design's template libraries** (`storage.ts`): **merged onto `TemplateFolder`**; Design's keeps its `remove`.
  - **`strips.ts`'s copy of itself** (20 lines): left, as the eleventh build's E397 rewrites the file.
  - **Small style copies between components of different jobs,** left: the foot of `ImportDialog`, `SuggestDialog` and `StartFrom` (13 to 18 lines); `DesignTable`'s and `ToDrawView`'s heads (19); `GaPanel`'s and `Palette`'s keys (14); `SharedProps`'s and `SheetProps`'s labels (15); `DuplicateDialog`'s and `SheetTree`'s icon buttons (13); `GroupedList`'s and `StripWindow`'s chips (16; the strip window goes in the eleventh build); `DeviceBox`'s and `DeviceSetUp`'s pills (12).
- **E382, the stylesheet** (`src/web/pattern.css`): a chip, an icon tile, a page's head, a card and its head, the *?*, a menu's items, Check's dots, the pills, a window's close, a window's list, a list of files. A component takes a piece by its `pt-` class; 110 identical rules came out of 22 components. **Each selector names its first class twice** (`.pt-chip.pt-chip`): Svelte weighs a component's own rule one class heavier than it's written, so a piece weighs what it did where it was, and nothing it beat or lost to before changes. `listkeys.ts` reads `.pt-items` and `.pt-phead` beside the old names.
- **E382, what's unused:** 298 exports nothing else reads no longer exported (and five names out of re-exports), ten functions read nowhere deleted, 93 unused imports, five unused values and three unused inner functions, nine style rules that matched nothing. Knip, the one-off tool that found them (run outside the repo, not added), missed two reads: `DesignLibraryEntry` (an `import()` type in `api.ts`, caught by the typecheck) and `embeddedAssets`, which `build-exe.ts` writes into the exe's entry: both stay exported. No file is unused. The tests' own unused locals (six) are left.
- **E382, copies behind their parent,** where catching up would change what's seen: listed for you, not built.
  - Network's page writes its *?* (`.q`) with no style, so it reads as a plain *?* where the other pages draw it in a circle.
  - Suggest's chips (`.chip`) have no style: they're plain buttons where every other window's are chips.
  - The Picked cards' tiles (`PickedCard`, `PartsPicked`) have no style: E383 builds that parent, and leaves them as they are.
  - Twelve components' chips and eleven cards each differ a little from the pattern's (padding, radius, size): left each its own.
  - `AddModuleMenu`'s frame (wider, no height limit, items that wrap) differs from `MenuButton`'s.
- **E382, checked:** print pictures of every sheet of the five examples, before and after: none moved. Interface screenshots of Design's four views and the pages, the Picked pages, the fly-outs (a plant's, a point's, *New plant*), the ··· menus, the windows (Devices, Check, Schedules, Import, Expectations, Suggest, Supplies, To draw, Renumber, Templates, Table, Panel…, Place parts, Backups, Deleted projects) and the open pickers, dark and light, before and after: none moved but the times they show (a fixture's saved time, Simulate's clock).

### PR 2 (0.9.130): Design's lists and pages

- **E383.** One parent list, `DesignList.svelte`: its head (the list's own actions, then *Sort by*, *Compact* and *Collapse all*), the search with its count and chips, headings that fold with a box to tick their rows, a row's tag, words, third cell and mark, Compact's columns under their names, and the keys. The plant list keeps its own on it (its systems' headings, their menus, dragging plant between them), Parts its own (its kinds' headings with what's left, a part's device as its third cell, its ticked rows' bar). One parent Picked page: `PickedHead` (*n picked* and which, its buttons at the right), `SharedCard` (*What they share*) and `PickedTable` (*Picked*); `PickedCard` and `PartsPicked` give them their cells. Made to fail first: F33 (a Shift-click down Parts' rows selected their text) and F25 (Parts' compact columns moved on a row with no mark).
  - *My calls:* Parts' compact columns are *Tag*, *What it is*, *Device*, *Check*, its mark's column 40 px where the plant list's is 20, so its name reads. `SortMenu` takes the plant list's menu as it was, so Equipment's is unchanged. F24's *Set device* and its fly-out go from Parts' head, their job done by *What they share*'s *Device*; the part page's hint says so.
  - *Checked:* Equipment's list, page, Picked page, set-up, terminals, *New plant*, menus, sort menu and wide list, dark and light, pixel for pixel as before.
- **E384.** `PartPage` holds the fly-out for the part *Set up* was pressed on, over whichever page is under it.
- **E385.** *My calls:* the row's *Terminals* folds the terminals' table (as the page's foot opens it) open under the row, across the table, its button lit while it's open. The row's ··· holds its page's three items, for that plant alone: *Duplicate ×n…* copies that one (`editor.duplicateOf`), and its copies are picked once made, as Duplicate always does, so the Picked page gives way to them; *Save as template…* saves that one; *Delete* deletes that one, the rest staying picked (one left, its own page shows). The editor's `termsAsk` went, nothing else asking for it.
- **E386.** *My call:* a plain click ticks the row it's on, as the plant list's pick is its ticks, so *1 picked · Like these · Clear* shows over the list after it, as it did for a row ticked by hand.
- **E387.** The badges in an inline box inside their cell; the dark box you saw was the cell itself drawn as a box.
- **E388.** Made to fail first in the browser: a click beside each list on its row reached the list (three on Equipment's Picked page, one on Parts'). Every page and window with a list in a label was then clicked beside each list the same way: Design's four views' pages and fly-outs, the Devices, Schedules and Supplies windows, Draft's properties for seven kinds of part, Panel's, and Settings. Only Settings had it (*Theme*, *Font*, *Buttons*, *Paper*): fixed the same way. Nothing moves on screen.
- **E389.** *Your call (§5, 2):* with several plant picked, *New device* makes it from the first picked as it's set up and gives it to them all, as one undo, as *What they share*'s *Device* gives one device to several and Draft's *New…* does (v0.9 E225). Each takes its terminals (v0.8 E267), and a line says so (*B3-23 has its device's 2 terminals*); that line now shows wherever *New…* gives plant a device. With none picked, or a system, a plain one.
- **E394.** *Your call (§5, 4):* narrow, the line under the tag wraps under it, and ··· stays at the head's right, centred on it. The description is an input as wide as its words, its border shown on hover and while it's typed in. The card under the head goes: a spare slot's line (its moves and *Remove slot*) still shows there. *Where the controller is picked without its page open, its line stays as it is:* nothing else in this build draws the controller's line, so `ControllerProps`' strip for it became the head's line; the list's heading keeps its tag, description and count as it was. R54's P4 widened in `docs/rules.md`.
- **E395.** *My call:* a module's device keeps its terminals in its model (*Save as device*), not as a plant's device does, so a module is set against that: its terminals in order, and each one's id, group and *shown as*. A module with no device says how many alone, as a plant with none does.
- **Checked:** each entry's *To look at once built*, dark and light, in the browser; the README's Design and Controller pictures retaken.
- **Seen, not built** (neither is an entry; for you to log or leave):
  - A point's *Signal* step says *only a a voltage to the plant's*: its hint puts *a* before a kind's name that has its own (`PointSetUp.svelte`, the Signal step's hint).
  - A module's page head wraps its icon buttons onto a second row under its tile where its line is long (its sheets, v0.9 E330); the controller's head (E394) keeps ··· at its right by letting its title take the room, which would serve the module's too.

### PR 3 (0.9.131): Draft and its notes

- **E391.** `###` was already a heading in the drawing; the hint is what said *### Small*. A line that starts `-# ` is small: at the labels' size where the body is Note (`TEXT_MM.tag` over `TEXT_MM.note` of it), wrapping as body text does, with no mark beside it. *My call:* no toolbar button for it, as the ruling has the hint list it apart, as not Markdown; the H3 button's hint says *Subheading (bold, at the body's size)*.
- **E392.** Made to fail first in a test (the box held to *Wrap at*). The note's width now takes its widest code block, so a note is as wide as its box.
- **E391 and E392's case.** KS-01 has no notes sheet, and a sheet added would move every sheet's *n of 42*, so both cases are on *Text on the sheet* (sheet 7), the sheet for text, in the free column between its 24V rail's end and its Wire sizes table: a note with a heading of each level and two small lines, and a code block at *Wrap at* 1, each line saying what it is. Only sheet 7 moves for them.
- **E393.**
  - *My calls:* cut in where two of the part's terminals are on one wire's run, away from its ends: where more than two are on it, the first and last along it; where two wires take it, the first on the sheet. Never a bar, a junction, a link's end, a plant or module view or a network's block.
  - *The number:* where it's printed is where it's been slid to, or the middle of its longest leg; printed on the piece that goes, it stays with the nearer piece. A leg of a larger wire leaves its number with the rest of it (as a wire's moved end does, v0.9 E233), so a line from a rail keeps the rail's on its rail side.
  - *Alt:* the ruling's *with Alt held, placed as now* is Alt+click's *place and keep placing* as it was, so Alt+click keeps placing and doesn't cut; a plain click cuts. A new row in the keys table says so on the bar: *Alt: onto a wire without cutting it in*.
  - *While it's carried:* the wire lit in the accent, the piece that goes dashed red, the two new ends dots, placing or moving.
  - *§5, 3:* a terminal is on the run when it's exactly on it (to the grid's half unit, as a tee is): the cut is shown only then.
  - *The case,* on KS-01's *In-line parts at 4 units* (sheet 9), in its free middle: a line from a contact off 24V down to a lamp, a second contact cut into it (*9-24* above it, *9-24A* below), and a line from 24V down to a coil with a lamp placed on it with Alt, the line jogging round it. Check gains *Sheet 9: P9-30 isn't connected*, deliberate, and its counts move with the new parts; the benchmark doc says so.
- **E35.** Made to fail in Chrome, through a real pick on Panel's own canvas (the ninth build's pick went through the browser's list, which has no layout items): a click beside the word *Mounting*, off the list, reached the list through the label round both, and in a screenshot opened it again. Its word alone is now its label, the list in a box laid out as before, and the same click leaves it shut. A click on the canvas shut the list in Chrome (the pick let go): the QA document asks for both in the built app.
  - **For you, not built:** every other list in a Properties panel (Panel's, Draft's, a sheet's, a channel's) sits under its word in a label as wide as the panel, so a click beside its word opens it again. Not E35's (the Mounting list) or E388's (pages): one entry would take them all, as E35 did the one.
- **Checked:** print pictures of every sheet of the five examples: only KS-01's sheets 7 and 9 moved, as §3 allows. Each entry's *To look at once built* driven in the browser, dark and light.

### PR 4 (0.9.132): the pack and Simulate

- **E390.** Made to fail first: KS-01's X0 step said *On rail 13*, its cut piece, where the layout badges the rail 3. A fitting step's head now says the rail's number on its sheet, its cut piece after it where the two differ (*On rail 1, cut piece 11, on backplate C2*). *My call:* a terminal strip's steps name the rail alone (*On rail 3, on backplate C2: terminal strip X0*): with the cut piece too, the head ran into its set's details, and the piece is said on the rail's own step. The packs of BMS-01, CP-01 and KS-01 move there; CP-02's and DB-01's don't, their rails' numbers and cut pieces being the same.
- **E396.**
  - *Which rows:* every part worked by hand, in *Operate* and *★ Pinned*: switches, breakers, isolators and RCDs, fuses, fused and knife terminals, push buttons, selectors, a socket's own switch and plant outputs; not a coil or timer to flag. Worked out in a worker, as the loads are, once a circuit: a change to the project, a pin among them, asks again, and the newest answer wins.
  - *My calls:* a part closed as things start *feeds* what goes dead when it's opened; one open as things start *switches* what comes on when it's closed; one doing both says both (*Feeds …; switches …*). Lines are named as their wires are marked (*24V 3*, the name alone where it marks them), in number order, the wires on no line counted after them. A selector has a line for each position it turns to, in the order they're on its face (*At I: switches 4-20*). A part whose working changes nothing as things start (*Q10-16 DOOR ISOLATOR*) has no line.
  - *§5, 5, a breaker with no line of its own:* its circuit's wires by number, the first six, then *and 2 more*; none numbered yet, *3 wires*.
  - *Supplies:* *Through …* under each of a supply's own lines; its switched lines keep *Switched by …*. The parts on the shortest way from its source, every switch closed, each that can open (a switch, breaker, fuse, fused terminal, a contactor's poles), named as Supplies names a switch. *My call:* a line wired straight from its source says *Straight from 400V 3PH+N 50Hz*, so every line says where it comes from.
  - *§5, 5, the pan's busbar line:* *PAN1's busbar, switched on by Q36-10 BOARD SWITCH*, the switch named as *Switched by* names it; PAN_N *PAN1's neutral, …*. A supply's own neutral, where the incomer doesn't switch it, isn't the pan's alone and isn't named.
  - *The rail's end label, which the entry says can carry PAN1:* read as *Show pan ways*' (Project details, on to start), which already puts a breaker's way by its tag. With it on, a block or rail on the pan's own line carries the pan's name, small and outermost: *16 (PAN_L1) · PAN1*, *PAN1 · (PAN_L1) 16* at the left end. No new setting, so the format doesn't move (§2). A rail drawn as a *Feed* has no end, and doesn't carry it. **§3 corrected:** KS-01's pan sheets, 36 and 37, move for it (the list wins over the plan), and 36's note gains a sentence saying where to look, moved up two units to stay clear of the boundary.
  - The search for the shortest way is shared now between what switches a switched line and what a line's fed through (`shortestWay()`), the same answers as before.
  - The README's Simulate picture retaken, each switch's line under its name.
- **Checked:** print pictures of every sheet of the five examples: only KS-01's 36 and 37 moved, as §3 now allows; of their build packs: only fitting steps' heads (E390). PR 3's set was taken again from its merged tree first: the set its PR was checked against was taken before the last change to E393's case on sheet 9, and only that differed. Simulate's *Operate* and *★ Pinned* and Supplies' pages driven on KS-01, dark and light; KS-01's whole pack looked at as pictures, every page.

## 7. What follows

- **v0.9's eleventh build, straight on:** V2, the terminals (`design-v0.9.x10.md`).
- **Then the twelfth:** N11 and N1 (`design-v0.9.x11.md`).
- The user's QA of 0.9.132, 0.9.138 and 0.9.142 as each is published.
- **v0.10:** Verify and the wiring pack (`..\v0.10.0 Notes\`).
