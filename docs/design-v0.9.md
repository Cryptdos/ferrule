# v0.9: the panel (11 entries, in three parts)

*Written 15 Dec 2026, from `main` at 0.8.243 (v0.8's last build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`); where it and this plan disagree, the list wins and this plan is corrected.*

What the user found reading 0.8.243's build pack as a panel builder would, and what followed from it the same morning: the pack set out by the builder's routine (cut, mark out, drill, fit), with every figure taken from one corner and checked from the other; a layout in whole millimetres; cut-outs and handles from their devices; and the panel's surfaces held apart from its sheets, with its sides and depth, seen whole, and live in Simulate. Ruled a version, not a fix build: **v0.8 is closed at 0.8.243, this is v0.9**, and what was slated for v0.9 (Verify) with v0.8's round two is v0.10's. No mock-ups: *build it and modify from the build* (the user's words).

E1 goes first and is **a build of its own**: it moves where every layout lives, and everything after it reads layouts.

*This plan takes over `design-v0.8.x17.md` (written the same morning, before the ruling, for the same entries as v0.8's E387 to E397): its reading of the code is kept in §2a, its calls in §5, but for the ones ruled since, which are said here as ruled.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R50).
2. The list, in full, before step 1: **Part A** E1; **Part B** E2 to E6; **Part C** E7 to E11. With them the v0.8 entries each names (in `docs/enhancements-v0.8.md`): E383, E385, E386 (the pack as it is), E377, E378 (a device's face, cut-out and mounting), E297 (a door device's cut-out from its device), E115 and E177 (the handle), E4 and E23 (the plates), E382 (the cut list), E22 and E223 (Simulate's clicks on a door), and v0.3's detail sheets (`docs/design-v0.3.md` §6).
3. `docs/design-v0.8.x16.md` §6: steps 14 to 17 above all (what E377, E378, E382 and E383 were built as), and its last three notes (E384 to E386).
4. `docs/functional-specification.md`: the Layout (LA-), Output and Simulate (SM-9) statements each entry's code pointers lead to.
5. **No pictures.** The user's project `ATS-01` is never in the repo: anything from it is rebuilt on KS-01 and in scratch projects.

## 2. Ground rules

- **The version** is `0.9.<n>`: `0.9.0` is step 0, and each PR after it moves the last number on by one, as v0.8's did. Releases are `v0.9.<n>`.
- **The entries are numbered from E1 in v0.9's own list.** In code, tests, the specification and commits an entry is named with its version (*v0.9 E1*), as earlier versions' are (*v0.8 E383*).
- R3, R6, R29 (a door device is its device's size: E5's face is its device's), R31 (E8's guide is offered, nothing moves by itself), R32 (E11), R36, R39 (Check gets only the findings the entries name: below), R40, R42 and R43 (the format moves; older projects aren't converted: below), R45, R46 and R48 (E5's face and cut-out, E3's ticks, E9's clearances held on the device; a part out of step takes its device's by hand), R47.
- **No rule is turned round.** Two are added to, each in the PR that builds its entry, the old line struck through in `docs/rules.md`, never deleted:
  - **R40** gains, as the entries name them: *Panel*, *Backplate*, *Door*, *Inside*, *Left side*, *Right side*, *Depth*, *Layout sheet*, *View*, *Show dimensions and notes* (a view's tick, and *Export layouts…*'s), *Export layouts…*, *One surface*, *Side by side*, *Unfolded*, *level with leaf 2* (E1, E4, E8); *Handle*, *Rotary*, *Lever*, *Length* (E7); *Mounting*'s ticks *DIN rail*, *Backplate*, *Door*, *Side* (E3); *Clear above*, *Clear below* (E9); *cut-out not set* (E5, E6); *Build inventory*, *Mark out*, *Drill*, *Screwed down*, *Rail and trunking*, *The door*, *On the rails*, *stud positions* (E10). Of v0.8 E383's pack names, *What's in the box* goes (to *Build inventory*), and the page names E10 replaces are struck.
  - **R41**: a layout's arrow keys and drags in whole millimetres (E2): *5 mm, 1 mm with Ctrl* stand; nothing moves by half a millimetre.
- **Rules that stand, where an entry came near them:** R22 (one drawing: E1's tick is on the placed view, data like any other, not a print option; the set's print and PDF still ask nothing. *Export layouts…* is an export of its own and asks its one tick, as the entry rules); R29 (a lever's arm is drawn at its device's length, not dragged); R31; R35 (E9's figures are rules of thumb, info lines only).
- **Check's new findings, and only these (R39):** a door or side device with no cut-out set (E5 and E6: **one finding**, worded once); a lever's swing over another device or a plate (E7); a part deeper than the room behind or beside it (E4, where both depths are set); a part mounted a way its device doesn't tick (E3); the three info lines of E9. Check names a surface by its name, never a sheet's number (E1).
- **The file format moves** at steps 1a (surfaces), 3 (mounting ticks, a placed part's mounting), 4 (the enclosure's depth), 6 (handle and length), 8 (clearances; the three figures) and 9a (pilot, inset, spacing). Each moves `FORMAT_VERSION` and reruns the example scripts (R42). **Older projects aren't converted** (R43, ruled again 15 Dec 2026, the user's own among them).
- **Three builds:** Build A when step 1c is merged, Build B when step 5 is merged or parked, Build C when step 10 is. Each as `CLAUDE.md`'s *Builds* says, with its own `qa-v0.9.<n>.md` in the v0.9 folder and the change log on its release.
- **A bug not yet seen failing is made to fail first** (E6 above all: KS-01's handle reads 65 × 65 today); one that can't be is parked with what was tried.

## 2a. Read against the code

Written by the builder at step 0, before step 1: for each entry, where its code is at 0.8.243 and what was found. Read for this plan on 15 Dec 2026, a start, not a design:

- **E1.** A layout is a `Page` with `ga` set (`GaSettings`, `model.ts`): its scale, enclosure, plate, `view` (backplate, door front, door back, detail), leaves or columns of panes, `behind` (a compartment's own plate) and `of` (a door view of another sheet's door: a door back is always one). `page.ga` and `gaItems` are read in 31 source files, about 276 places (`ga.ts`, `ops.ts`, `checks.ts`, `buildpack.ts`, `platemake.ts`, `schedules.ts`, `strips.ts`, `devicerows.ts`, `SheetTree.svelte`, `GaLayer.svelte`, `Canvas.svelte`, `PlacePartsDialog.svelte`, `NewGaSheetDialog.svelte`, `server/mcp-tools.ts` among them), and 28 test files; 22 of Check's messages name a layout by *Sheet n*. **A detail sheet is already a sheet of frames, each drawing part of another layout at its own scale** (`frameView`, `ga.ts`: the source redrawn at the frame's scale, its text with it; a dimension added in a frame shows only there, `frame` on a `dim`): a placed view is that frame showing a whole surface, and a layout sheet is today's detail sheet holding views as well as details. A backplate already knows the door in front of it and its offset (`plateOffset`, used by `handleTie`). **Decide at step 1a** whether a surface is today's layout page marked as one (out of the sheet list, unnumbered, unprinted) or a new thing of its own, and say why in §6; the first keeps most readers as they are.
- **E2.** Layout positions round to 0.5 mm in 34 places (`Math.round(v * 2) / 2` in `ga.ts`, `ops.ts`, `symbols.ts`, `schedules.ts`, `labeldrag.ts`, `Canvas.svelte`; `addGaItem`'s comment says *rounded to 0.5 mm*), and `dimText` writes figures *to 0.5 mm*; a drag already steps 5 mm, 1 mm with Ctrl (`snapMm`). On the examples at 0.8.243: KS-01 has 7 of 79 layout items with a corner off a whole millimetre and 37 with a centre off one; CP-02 101 of 156 and 95 (its door devices).
- **E5, E6.** `doorCutout` (`ga.ts`): its device's; else typed on the item; else 22.3 round for a lamp, push button or selector drawn from its part; else its outline. `deviceCutout` reads a device's *Cut-out* only for those three (`doorDevicePart`), never a handle, so a handle with no typed cut-out is its 65 × 65 outline; the pack lists only `doorDevicePart` items as cut-outs. A device's size already holds its depth (`devices.ts`: width × height × depth).
- **E3.** A device's `mounting` is one of `din`, `backplate`, `door` (`devices.ts`; v0.8 E378). A placed part holds none; the pack takes *on a rail* from the layout's rail row (a device whose middle is on the rail's centre line).
- **E4.** `ga.enclosure` is `{ w, h }`. No side is a layout view.
- **E7.** A handle is `part: "handle"` on the isolator's item; its size is the default handle's (`doorDeviceSize`). The device holds nothing of its form.
- **E11.** Simulate draws a door's lamps lit and takes clicks on its devices (SM-9: push buttons, selectors, the isolator's handle, an emergency stop); nothing on a backplate is drawn by state.
- **E10.** `buildPack` (`buildpack.ts`) makes v0.8 E386's steps (`stepsOf`, a few alike things a page) and dimensions from the nearest thing fitted (`dim`, `dimLevels`); `PackPrint.svelte` draws them under v0.8 E385's head (`ExportHead.svelte`, `exportDetails`).

**Where each entry's code is at 0.8.243** (read at step 0: every name each entry points to was found in `src/`; tests and fixtures left out). Each step reads its entries' code in full before building; what it finds that the entry didn't say goes in §6.

| Entry | Where |
|---|---|
| E1 | `core/model.ts` (`Page.ga`, `GaSettings`, `GaItem.frame`), `core/ga.ts` (`gaFrame`, `frameView`, `detailOf`, `doorOwner`, `plateDoor`, `drawnGaItems`), `core/ops.ts` (the layout ops), `core/checks.ts`, `core/validate.ts`, `core/buildpack.ts`, `core/platemake.ts`, `core/schedules.ts` (the cut list, the bill of materials), `core/strips.ts`, `core/devicerows.ts`, `core/runs.ts`, `core/renumber.ts`, `core/annotations.ts`, `core/testsheets.ts`, `web/components/SheetTree.svelte`, `SheetProps.svelte`, `NewGaSheetDialog.svelte`, `GaPanel.svelte`, `GaProps.svelte`, `GaLayer.svelte`, `Canvas.svelte`, `Sheet.svelte`, `EditorView.svelte`, `PlacePartsDialog.svelte`, `PrintView.svelte`, `web/benches.ts`, `web/placing.ts`, `web/partkeys.ts`, `server/app.ts`, `server/mcp-tools.ts` |
| E2 | `core/ga.ts`, `core/ops.ts`, `core/symbols.ts`, `core/schedules.ts`, `web/labeldrag.ts`, `web/components/Canvas.svelte` (the half-millimetre roundings; `dimText`) |
| E3 | `core/devices.ts` (`mounting`), `core/model.ts`, `core/ops.ts`, `core/checks.ts`, `core/buildpack.ts`, `web/components/DeviceProps.svelte`, `PlacePartsDialog.svelte`, `GaProps.svelte` |
| E4 | `core/model.ts` (`enclosure`), `core/ga.ts`, `core/checks.ts`, `core/devices.ts` (a device's depth), `web/components/GaProps.svelte`, `NewGaSheetDialog.svelte` |
| E5, E6 | `core/ga.ts` (`doorCutout`, `deviceCutout`, `doorDevicePart`, `doorDeviceSize`), `core/platemake.ts`, `core/buildpack.ts`, `core/checks.ts`, `web/components/GaLayer.svelte`, `GaProps.svelte` |
| E7 | `core/ga.ts` (`hasDoorHandle`, `doorDeviceSize`, `handleTie`), `core/devices.ts`, `core/checks.ts`, `web/components/GaLayer.svelte`, `DeviceProps.svelte`, `web/sim.svelte.ts` |
| E8 | `web/components/GaPanel.svelte`, `GaLayer.svelte`, `Canvas.svelte`, `core/snapguides.ts` |
| E9 | `core/checks.ts`, `core/ga.ts` (`railFill`, `railRow`), `core/devices.ts` |
| E10 | `core/buildpack.ts`, `web/components/PackPrint.svelte`, `ExportHead.svelte`, `core/schedules.ts` (the cut list), `core/ga.ts` (`plateRect`, `doorHoleCentre`, `plateOffset`) |
| E11 | `web/components/GaLayer.svelte` (`lit`), `web/sim.svelte.ts`, `core/sim.ts`, `core/simpanel.ts` (SM-9) |

**Where the entries meet:**

- **The order is the list's:** the entries are numbered in the order they're built. E10 reads E1, E2, E3 (*Check and the pack go by the part's*), E4 and E5. E3 comes before E4 and E5: until a device ticked *Door* or *Side* can be placed there, there's nothing but a lamp, push button, selector or handle to put through a door or on a side for them to read. E4 adds the *Side* tick E3 names.
- **Ruled 15 Dec 2026, and in the entries:** a door is one surface, its leaves and a modular door's doors parts of it (the pack marks out each by itself, E10); a surface keeps one scale, for its text and as a view's start; a layout sheet is an ordinary sheet of the set; a layout is in the set where a view is placed; *Export layouts…*; the examples' layout sheets replaced where they stand, so no sheet's number or tag moves.
- **E3 closes v0.8's step 14 call** (*Mounting: Door* for another kind of device): a device ticked *Door* is offered on a door, *Side* on a side.
- **E3 and v0.8's step 17 call** (CP-02's controller modules over rail 1 but not centred on it, listed *Screwed to the plate*). **My call (§5):** *put on a rail* is a part whose box lies over a rail's, centred or not, so CP-02's modules are on rail 1 with no redraw. Where a part is over a rail and its device ticks *Backplate* too, it's on the rail unless its Properties say otherwise (E3).
- **E5 and E6 are one Check finding.** **My call (§5):** v0.8 E297's 22.3 mm for a lamp, push button or selector drawn from its part with no device stays: it's a cut-out set by its kind, not a hole taken from its face, so it isn't warned. Anything else with none set is warned, and the pack marks *cut-out not set* at its centre.
- **E1's surfaces against what a layout holds today.** A door-back sheet's `of` becomes the door's inside. A compartment's own plate (`behind`) is a backplate surface of its own. A detail sheet becomes a layout sheet; its frames show a surface.
- **What a layout's settings are.** E10's pilot, inset and spacing and E9's figures are *settings of the project's layouts*: with layouts no longer sheets they're the project's, under *Panel* (one set, not one a surface). Say where at step 8 in §6.
- **E4's clash and the plate's standoff.** Ferrule keeps no gap between the backplate and the enclosure's back. **My call (§5):** the plate sits at the back with no standoff; a door part's depth and a backplate part's in front of it are added and compared with the enclosure's depth; a side's part is compared with what's on the plate within its depth of that edge.
- **E4 and trunking's depth** (v0.8's step 16 call, carried): trunking holds no depth, so the check passes over it. Nothing is guessed.
- **E8's *Unfolded* with a modular door:** its doors laid out in their columns beyond the backplate's hinged edge, as leaves are.
- **E11 needs E8:** Simulate shows whichever of E8's three is picked.
- **E10 supersedes v0.8 E386's two calls** (six alike things a step; dimensions from the nearest thing). v0.8 E385's head stays on every page.
- **E2 and E10's whole millimetres:** E10 writes whole figures; E2 makes them true where a builder measures. Where a real size still gives a half, E10 writes the nearest millimetre.

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | v0.9 set up: the plan, the list, the version, `CLAUDE.md`, the change log's list | None |
| **Part A** | | |
| 1a | E1: surfaces held apart from sheets, under *Panel*, worked at 1 to 1; the file; Check's naming | The examples' layout sheets leave the print set (back as layout sheets with views at 1c) |
| 1b | E1: a layout sheet; a whole surface placed as a view at its scale, with its tick; *Detail* on a surface; the print set | None of the examples (nothing placed yet); a scratch project's views |
| 1c | E1: the plates, the pack, the cut list and the bill of materials read the surfaces; *Export layouts…*; the examples and KS-01 rebuilt | Every example's former layout sheets, now layout sheets with views, in the same places: listed in §6 with what moved against 0.8.243 |
| A | **Build A** | |
| **Part B** | | |
| 2 | E2 | Every layout where a measured position was on a half millimetre: listed in §6 |
| 3 | E3 | None (Check's finding; KS-01's case) |
| 4 | E4 | KS-01's new side, where a view of it is placed |
| 5 | E5, E6 | Views of a door with a face larger than its cut-out (KS-01's meter); KS-01's handle |
| B | **Build B** | |
| **Part C** | | |
| 6 | E7 | KS-01's door, its lever |
| 7 | E8 | None printed (the panel's picture is the screen's) |
| 8 | E9 | None (Check's info lines) |
| 9a, 9b | E10: the order, *Build inventory*, the checklist, the drill and fit pages; then *Mark out* | None on a sheet (the pack is an export) |
| 10 | E11 | None |
| C | **Build C** | |

Fourteen PRs (`0.9.0` to `0.9.13`) and three builds. A step split further is a, b, and no more PRs than the table has but by a split noted in §6.

## 4. The steps

Each step: its entries as written; tests for its rules, a failing one first where it's a fix; KS-01's case in the PR that builds it; the specification, `docs/rules.md` (R40, R41) and the benchmarks moved with it; entries ticked with the PR. Only what's particular is said here.

- **Step 0.** v0.9 is set up, and nothing of Ferrule changes:
  - `design-v0.9.md` and `enhancements.md` come in from `C:\Temp\eCAD\v0.9.0 Notes\` as `docs/design-v0.9.md` and `docs/enhancements-v0.9.md`. v0.8's list in the repo is brought level with the folder's (`C:\Temp\eCAD\v0.8.0 Notes\enhancements.md`: its *Closed at 0.8.243* line; E387 to E397 were never in the repo's).
  - `package.json` to `0.9.0`.
  - `CLAUDE.md` rewritten for v0.9: *Where the work is* (v0.8 closed at 0.8.243 with its sixteen fix builds, round two and E359 gone to v0.10; v0.9, its plan, its list, its three builds, its version's counting); *The user's folder* (the table for `C:\Temp\eCAD\v0.9.0 Notes\`: `enhancements.md`, `design-v0.9.md`, `functional-specification.md`, `rules.md` out only; what never comes in: `kickoff-v0.9.md`, any `qa-*.md`, the two files left there from before, and everything `CLAUDE.md` already keeps out of v0.8's folder, which stays read-only history; `C:\Temp\eCAD\v0.10.0 Notes\` never); *How a step runs* and *Builds* as they are, with v0.9's names. Nothing of v0.8's working agreement is dropped but what named its rounds and fix builds.
  - `CLAUDE.md` keeps the sentence *The plan being built is `docs/design-v0.9.md`*, word for word: `scripts/changelog.ts` finds the plan (for *Parked*) by that sentence.
  - `scripts/changelog.ts` and the publish job read v0.9's list (and its plan's §6 for *Parked*), from the last release's tag (v0.8.243).
  - The functional specification and `docs/rules.md` are synced out to the v0.9 folder as they stand.
  - Write §2a's table from the code.
- **Step 1a, E1.** Decide what a surface is (§2a) and say why in §6. The sheet list loses the layouts; the browser's *Panel* group lists the surfaces by name (*Backplate*, *Door*, a compartment's plate, and E4's sides when they come). A door is one surface, its leaves or doors parts of it, its inside the same door from behind. A surface is worked at 1 to 1 from its own top left corner; its one scale sizes its text. Check's findings on a layout name the surface. The format moves.
- **Step 1b, E1.** A layout sheet is an ordinary sheet (today's detail sheet, holding views as well as details), numbered in its place. A view is placed on it as a detail's frame is, always the whole surface, at a scale picked from `GA_SCALES` (its surface's to start); several to a sheet; its text fitted at its own scale. Its tick shows or hides the dimensions and notes drawn on its surface. A *Detail* shows part of a surface. The print set is the sheets only.
- **Step 1c, E1.** The plates, the pack, the cut list and the bill of materials read the surfaces, placed or not: KS-01's plates and pack exported from a copy with its layout sheets deleted, in a test. *Export layouts…* on *Panel*'s bar: a surface a page under v0.8 E385's head, its scale stated, its tick. The examples and KS-01 rebuilt: each layout a surface, and a layout sheet with its view where the set had the layout, so no example's sheet count, sheet number or tag moves. Before the PR, the print pictures of every example's former layout sheets against 0.8.243's: say in §6 what moved and why (a view's frame, its caption).
- **Build A.** As `CLAUDE.md`'s *Builds*, with this plan's: from it on, check that KS-01's build pack, label plates and layouts export from the built exe with no view placed. Then carry straight on with Part B.
- **Step 2, E2.** One rounding function for every layout move and size (§2a): a device through a door or a side by its cut-out's centre, a rail, trunking, a plate and anything screwed down by its corner and length; a device's own size never rounded; rail-clipped parts untouched. `dimText` writes whole figures. The examples and KS-01 rebuilt; list in §6 every item that moved and by how much (none more than 0.5 mm).
- **Step 3, E3.** *Mounting* becomes ticks on the device (*DIN rail*, *Backplate*, *Door*; *Side* comes with step 4). A device's one mounting from v0.8 E378 becomes its one tick. A placed part holds its own mounting only where its device ticks more than one: on a rail it's the rail's, off one it's screwed down, changed by hand in its Properties. Place parts offers a device ticked *Door* on a door (§2a).
- **Step 4, E4.** The enclosure's *Depth*, set with its backplate's; its *Left side* and *Right side* surfaces, as seen from outside; *Side* added to E3's ticks. Check's depth finding (§2a's call on the plate's standoff).
- **Step 5, E5, E6.** Made to fail first: KS-01's handle's hole today is its 65 × 65 outline. Any device ticked *Door* or *Side* takes its face (its size) and its *Cut-out* from its device, drawn as its face with its cut-out inside it, and is read by the plates' holes, the pack and Check as a lamp's is. One Check finding for both entries; the 22.3 mm by kind stays (§2a). A handle's cut-out is its device's.
- **Build B,** then straight on with Part C.
- **Step 6, E7.** *Handle* (*Rotary*, *Lever*) and the lever's *Length* on the device. The arm drawn from its shaft at its length, its swing light between off and on, turned in Simulate as the rotary grip is (SM-9). Check's swing finding.
- **Step 7, E8.** *One surface*, *Side by side*, *Unfolded* on *Panel*'s bar. Each surface worked in place in all three; a door's front or inside by a switch on it; the guide across two surfaces while a part is dragged level with one on the next. Looked at at 1920 × 1080 and in a 1280 window, in each theme.
- **Step 8, E9.** *Clear above* and *Clear below* on a device; the figures (25 mm, 20 %) as the panel's settings (§2a). Info lines only.
- **Step 9a, E10.** The routine's order (inventory, checklist, mark out, drill, screwed down, rail and trunking, the door with its plates before what goes through them, on the rails a rail at a time left to right), *Build inventory* with the fixings' count, the checklist table, a drill page a bit size on each piece, the fit pages. Pilot, inset and spacing as the panel's settings (2, 20, 200). The format moves.
- **Step 9b, E10.** *Mark out*: a page a piece of steel (the backplate; each leaf or door of a door by itself; inside the door; a side), one datum each (its top left; inside a door, the top right as seen from inside), running figures across and down with their check figures in brackets from the right and the bottom, columns and rows once where rows share them, a round cut-out to its centre, a rectangle by its four corners with its face light round it, a plate's holes, rail and trunking fixings worked out (never fewer than two), two corner marks for what's screwed down, the isolator's shaft centre on the backplate (`plateOffset`), inside the door by corner marks and stud positions, the marks the page works out (*level with leaf 2*, centre lines, equals), whole millimetres, a piece too big for a page split. The figures are made by a function of their own, tested on KS-01's backplate and CP-02's door without a browser.
- **Step 10, E11.** *Panel*'s views in Simulate. On the backplate and sides: an energised coil's device lit, one flagged with its flag (v0.8 E22), a breaker, fuse and isolator body in their state; clicks go to the part, as a door's do (SM-9). Nothing changes outside Simulate (R32).
- **Build C,** then stop.

## 5. Built as drafted, to be judged in testing

1. **E1:** what a surface is in the file (step 1a's call); the tick's wording; a view's scale picked from the layout scales; how a view's text is fitted at a scale other than its surface's; a compartment's plate its own backplate surface.
2. **E2:** a rail part keeps its own width, so a part after a 22.5 mm one sits on a half; only what's marked out is whole.
3. **E3:** *put on a rail* is a part over a rail's box, centred or not (CP-02's modules on rail 1 with no redraw).
4. **E4:** the plate at the back of the enclosure with no standoff; trunking passed over (it holds no depth).
5. **E5, E6:** one finding; v0.8 E297's 22.3 mm by kind for a lamp, push button or selector with no device isn't warned.
6. **E9:** the figures held once for the panel, not a surface.
7. **E10:** the pages' order within each operation; how a split piece's parts are cut; where the check figures sit.
8. **E11:** what a breaker's, fuse's and isolator body's states look like on a backplate.

**Carried from v0.8, not this build's to settle:** the list's *Carried from v0.8, to rule* (left as built; a QA document lists one again only where its build touches it).

## 6. Changed during build

*(The builder's: each call, with its step and PR.)*

- **Step 0 (PR 441): the change log reads the list CLAUDE.md names.** `scripts/changelog.ts` takes the list from CLAUDE.md's *The list:* line and the plan from its *The plan being built is* sentence, so the script names no version and a later version's list needs no change to it. Build A's log reads from v0.8.243's tag, so it holds v0.9's entries only.

- **Step 1a (PR 442): what a surface is.** A surface is a layout page marked `surface`, not a new thing: it keeps everything a layout holds (`ga`, `gaItems`, Annotate's notes) and every reader that walks the pages for layouts (the plates, the pack, the cut list, the bill of materials, Check, strips, earth bars) finds it unchanged. **Surfaces are kept after every sheet** in `pages` (made so by the page ops and on opening a file), so a sheet's number is still its place + 1, a tag's sheet column and every cross-reference keep working, and `pages[n - 1]` is still sheet n. What counts or numbers sheets (*Sheet x of y*, `{sheets}`, the status bar, the tile's name, the DXF export, the print set, the project list's count) counts sheets only. PgUp/PgDn step within the group you're on.
- **Step 1a: a surface is drawn on screen at its own scale,** with no border and no title block, so its text is drawn as it prints at its scale (the entry's *one scale, for its text*) and the screen's zoom is the only other size; real millimetres are what's measured and shown. It isn't drawn on an endless canvas: it sits where a layout sheet drew it, which its scale was fitted to. Say if it should be.
- **Step 1a: the examples keep every sheet's number.** Each fixture's layout became a surface (*Door*, *Backplate*; KS-01's *Door*, *Backplate: C1 R1*, *Plates door*, *Door: inside*) and an empty layout sheet with the old title takes its place, so nothing after it renumbers; 1c places each surface's view on it. Between 1a and 1c those sheets print empty: the step's print pictures show only them and the detail sheets' captions moving (BMS-01 12, 13; CP-01 3, 5; CP-02 31, 32, 33; DB-01 3, 4; KS-01 12, 13, 15, 21, 22, 24), and CP-02 sheet 11's hand-off-auto junction, which settles either way from build to build (v0.8.x16 §6), not this step's.
- **Step 1a: names.** Check, a detail's caption (*DETAIL A: LAMPS, 1:1.5 (DOOR)*), a layout's title (*DOOR BACK, FROM INSIDE · DOOR*) and Properties name a surface by its title where they named a sheet's number. A rail's fill line on a surface reads *Backplate: rail 2: …* (the entry's own example); on a sheet, as before. A handle that can't follow its body says *it would go off the door* with no place.
- **Step 1a: *New surface* in place of *New GA sheet*.** It asks *Backplate*, *Door* or *Door: inside* (which door), the size, a door's leaves and the scale its text is drawn at. A door showing one leaf of a door on another sheet (*Shows*) isn't offered: a door is one surface (the entry), and a leaf on its own is a view's or a detail's to show. *Sheet type: GA* on an empty sheet makes a layout sheet. Claude's tools gain `add_surface`; `update_page`'s *ga* makes a layout sheet.
- **Step 1b (PR 443): a view is a detail frame of the whole surface.** `GaItem.surface` in place of `detail`, so moving, scaling, turning and editing through it are a frame's. It's drawn as its surface's own page draws it, with no frame round it and no caption (the surface's title above it says what it is and its scale), so at its own scale, placed at (0, 0), it prints exactly as the layout sheet did: CP-01's door and backplate and KS-01's sheet 21 are pixel for pixel 0.8.243's; KS-01 12, 13 and 22 differ only where their titles named a sheet (*DOOR ON SHEET 12* → *DOOR*; a plate's label *BACKPLATE: SHEET 13* → *BACKPLATE: C1 R1*).
- **Step 1b: *Show dimensions and notes*** is ticked to start (a placed view shows what its layout sheet did). Unticked, the view leaves out its surface's dimensions, its Annotate notes and its detail boxes. Notes are drawn with the layout at the view's scale (their text scales with it); the layout's own text (tags, legends, dimension figures, the title) is fitted again at the view's scale, as a detail frame's is.
- **Step 1b: placing a view.** Layout's panel on a layout sheet lists *Views*: each surface, the sheets it's on already, and *Place view*, which puts it at its surface's own scale at the sheet's layout origin, picked to be dragged where it goes (no click to place, as a detail's frame has: a whole surface usually wants the sheet's top left). A view's scale is picked from the layout scales and its surface's own, marked *its own*. Claude's tools gain `place_view`.
- **Step 1c (PR 444): the readers needed nothing.** The plates, the pack, the cut list and the bill of materials already walk every page with a layout, so they read the surfaces whether or not a view is placed; a test deletes every layout sheet holding a view from KS-01 and CP-02 and compares each. The one thing that moved is a plate's `sheet` in `platesToMake`, a surface's hidden place, which nothing prints.
- **Step 1c: *Export layouts…*** is on Layout's bar beside *Export build pack…*, and asks its one tick as it's exported (*With their dimensions and notes*, ticked to start). Each page is a layout sheet made for the export and never kept, its view at the largest layout scale with room under the export head for the surface's title and size. Its head reads the surface's name, *Layouts*, its scale and the page. The smoke test exports KS-01's from the built exe.
- **Step 1c: the examples.** Each layout sheet that took a layout's place holds that surface's view at the surface's own scale at the sheet's layout origin, so each prints as 0.8.243's layout sheet did but for the titles that named a sheet (§6, step 1b).
- **Step 2 (PR 445): one rule, applied after every layout op.** `wholeMm` rounds whatever an op moved, sized or added, on any layout (a handle that follows its body through the door too); the ops round only to a hundredth now, so a value isn't rounded twice (10.4 mm is 10, not 10.5 then 11). The examples moved by at most 0.5 mm: CP-01 16 items, DB-01 5, CP-02 67 (61 of them its door devices), BMS-01 10, KS-01 6 (rails, door devices, earth bars, and a detail round one of them). What's left off a whole millimetre is a part clipped to a rail and a door device's corner (its centre is whole).
- **Step 2 (PR 445): the *New surface* window on the page's body.** Opened from the sheet list (`+` beside *Panel*, or *Surface…*), it was drawn inside the browser panel and came up half off the window's left edge, as Build A's sweep showed. It's drawn on the page's body now (`portal`), as the colour lists are. Part of E1, put right with the next PR.
- **Step 2: what isn't rounded.** A detail, its frame and a view are paper, and keep the half millimetre; a dimension's line too. Text heights, hole sizes and the generic part sizes keep their 0.5 mm steps: they're sizes, not places.
- **Step 3 (PR 446): a part's own mounting is held only where it's a choice.** A placed part keeps `mount` only while its device ticks both *DIN rail* and *Backplate*; otherwise it's read from the ticks and where it is, so a device's ticks changed later never leave a part with a stale choice. Its Properties' *Mounting* has a third option, *By where it's placed: …*, to go back to reading it from where it is (the entry names only the two).
- **Step 3: KS-01's case is the 2P 20 A isolator, not a transformer.** Its device ticks *DIN rail* and *Backplate*: Q1-5 on X0's rail is on the rail, DOOR ISOLATOR's body (Q10-16) off any rail is screwed down, each right in Check and in the pack. No transformer is placed on KS-01's plate (no room clear of its older cases), and placing one would move the plate's view; nothing moved (§3).
- **Step 3: a device ticked *Door* is offered on a door, and on a backplate too** where it also ticks a rail or the backplate (`gaCandidates`' `plate`). A lamp, push button or selector stays a door's alone.

## 7. What follows

v0.9's fix builds: what testing these three builds finds, as entries E12 on, and v0.8's carried calls as they're ruled. v0.10: Verify, v0.8's round two and E359 (`C:\Temp\eCAD\v0.10.0 Notes\`).
