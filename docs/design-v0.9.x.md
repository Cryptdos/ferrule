# v0.9's second build: fixes, Design, the pack and the panel's canvas (54 entries, in four parts)

*Written 15 Dec 2026 by the acting planner, from `main` at 0.9.14 (v0.9's first build, published as v0.9.13, and the docs PR 455 that brought the second build's list and Design's review in). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E12 to E65**; Design's review is `docs/design-review-v0.9.md` (`design-review.md` in the folder). Where the list and this plan disagree, the list wins and this plan is corrected.*

What the user found testing 0.9.13 on the evening of 15 Dec 2026, and ruled the same evening: the plain fixes; Design brought up to Equipment's level (the review's pattern, P1 to P10, and the Supplies window as a second model); the build pack and the label plates as a builder reads them; the door's parts; and **the panel on one 1 to 1 canvas**, with a 3D view of it for review. No mock-ups: *build it and modify from the build*.

**Four parts, each ending in a published build:** **Part A** the fixes, so testing isn't held up by them; **Part B** Design; **Part C** the pack, the plates and the door's parts; **Part D** the panel's canvas, last, since it moves the file the most and touches the most code. Run straight through all four (ruled 15 Dec 2026: *run through all builds as per normal*).

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R50).
2. The list, E12 to E65, in full, before step 1, and the entries of v0.9's first build and of v0.8 each names (`docs/enhancements-v0.9.md` E1 to E11; `docs/enhancements-v0.8.md`: E341, E348, E361, E373, E374, E375, E381, E382, E385, E386, E338).
3. `docs/design-review-v0.9.md`: Equipment's pattern (P1 to P10), the Supplies window as a second model, and each Design view against them. E41 to E58, E60 and E63 cite it.
4. `docs/design-v0.9.md` §6: what v0.9's first build was built as (E1's surfaces as layout pages marked `surface`, kept after the sheets; E8's picture; E10's pack).
5. `docs/functional-specification.md`: the Design (DE-), Layout (LA-), Check (CK-), Output and Simulate (SM-) statements each entry leads to.
6. **The signal hierarchy** the user ruled on in a sheet (*Ferrule: point signal hierarchy*, in chat) is written into E61 and E62 in full: build from the entries, which hold every ruling.
7. **No pictures.** Nothing from the user's own projects comes into the repo.

## 2. Ground rules

- **The version** goes on from `0.9.14`: step 0 is `0.9.15`, and each PR after it moves the last number on by one. Releases are `v0.9.<n>`.
- **Entries are named with their version** in code, tests, the specification and commits (*v0.9 E41*).
- **Rules that stand, where an entry comes near them:** R3, R6, R9 (E25's Ø3.2 is a new plate's default hole, not a part built in), R10 (E61: nothing fills in a point's roles; a role the hierarchy no longer offers is cleared, not guessed), R12 (reworded, below), R13 (E28: a door device's text is its *Legend*, or its label where that's empty), R22 (E13's export is an export of its own, as *Export layouts…* is), R29 (E26: a handle's positions are its device's), R31 (E12's *Arrange as net* moves only when asked), R32 (E18 and E60 change nothing outside their own views), R36, R39 (Check's findings: below), R40, R42 and R43 (the format moves; older projects aren't converted), R45 (below), R46, R48 (E40, E44: what's the device's is changed on the device), R47.
- **Rules turned round or reworded,** each in the PR that builds its entry, the old line struck through in `docs/rules.md`, never deleted:
  - **R12** reworded by E43: in Design the devices are the Devices window, opened from Design's bar (not *Parts' Devices*).
  - **R49** turned round in part by E54: network equipment's ports are edited in place on its page, with no fly-out for them. The rest of R49 stands.
  - **R40** gains the entries' names as each is built (E14's *Panel* window and its tabs; E12's *Arrange as net*, *Lock*; E16's *Names*, *Guides*; E20's passes; E21's *at … mm centres*; E26's positions; E60's channel expectations; E61's *Measures*, *Potentiometer*; E63's warning trail; E59's *···*).
  - **v0.8 E348's calls** (in the list's *Carried*) are closed by E41 to E43 and E57, as the list says; **v0.8 E341's *never forced*** is turned round by E61.
- **R45, and E25's rivet:** the list names the rivet generically (*push rivet, white nylon, Ø3.1–3.2 hole, 3.0–4.0 mm grip*); no maker, part number or stock number goes into code, tests, docs or commits.
- **Check's new findings, and only these (R39):** E62 rewords v0.8 E341's loop-supply finding (an active sensor's power is its plant's power point); E61 may add a finding where a point holds a choice the hierarchy no longer allows (one finding, worded once, only if a file can hold one: older files aren't converted, so it's only reachable by an op). Nothing else: E63 marks findings that exist, E17 and E18 show, they don't check.
- **The file format moves** at steps 16 (E61: a point's *Measures* and *Type*, the potentiometer family, *Other*, analogue points' *Supply* role gone; a DO's output kinds and a DI's wetting on a channel's device), 17 (E60: an expectation on a channel), 20 (E26: a handle's positions), 21 (E27, E28: a legend plate's features; a legend following its label), 24 (E25: a plate's default hole), 29a (E12: the canvas: each surface's place on it and its lock), 31 (E14: the panel data and build notes held once on the project, off the door surface; ruled 15 Dec 2026 before step 0), 33 (E18: trunking's depth, v0.8 E382; ruled the same). Each moves `FORMAT_VERSION` and reruns the example scripts (R42). **Older projects aren't converted** (R43).
- **One new library, for E18 alone:** a 3D renderer (three.js, bundled, offline), loaded only when the 3D view opens. Nothing else is added to `package.json`'s dependencies.
- **Four builds:** Build A when step 8 is merged, Build B when step 18 is, Build C when step 28 is, Build D when step 33 is. Each as `CLAUDE.md`'s *Builds* says, with its own `qa-v0.9.<n>.md` in the v0.9 folder and the change log on its release.
- **A bug not yet seen failing is made to fail first** (E44 above all: KS-01's isolator's page shows no *Handle* today); one that can't be is parked with what was tried.

## 2a. Read against the code

Written by the builder at step 0, before step 1: for each entry, where its code is at 0.9.14 and what was found. Every file and name the entries point to was found at 0.9.14 (`main` at 0.9.14: 2,131 tests pass, typecheck clean). Pointers, not a design: each step reads its own code again.

| Entry | Where at 0.9.14 | Found |
|---|---|---|
| E12 | `panelview.ts` (`panelPicture`, line 65; PANEL_GAP), `ga.ts` (`frameView`, 1745), `tiles.ts`, `Tiles.svelte`, `GaProps.svelte` (E8's *Side by side*) | A surface is a layout page marked `surface`; E8 draws the others round the one worked on. No place on a canvas, no lock. |
| E13 | `EditorView.svelte` (*Export layouts…*, 424), `App.svelte` (23) | A surface a page, from the pages as drawn. |
| E14 | `ga.enclosure` (`model.ts`, 266: a backplate page's), `project.layoutRules` (`model.ts`, 1317; edited in `GaProps.svelte`, 29), Panel data and build notes as `paneldata` tables on the door surface (`annotations.ts`, 386; KS-01 `ks01.ts` 1294, 1297; CP-02 `cp02.ts` 1160; DB-01 `db01.ts` 384) | Three places; panel data and build notes are elements on a surface. Moving them to the project moves the format (§2, ruled). |
| E15, E16 | `tiles.ts`, `Tiles.svelte` (the browser's groups); *Names* (v0.8 E381) and E8's level guide | — |
| E17 | `GaLayer.svelte` (`pieceno`, 704) | The badge is the piece's cut number, on screen only. |
| E18 | `ga.ts` (`enclosureBoxes`, 2382; `leverSwing`, 2477), `ga.enclosure.d`, a device's depth (`devices.ts`) | Trunking holds no depth (`model.ts`, 348, 397): §5's item 2, ruled. No 3D library. |
| E19 | `PackPrint.svelte` (*Holes*, 131) | Side by side. |
| E20, E21 | `buildpack.ts` (`marksOf` 249, `runsOf` 323, *equal pitches* 320, `splitOf`) | One pass; *equal pitches N*. |
| E22 | `buildpack.ts` (`stepsOf`, 157) | Grouped by one measurement down. |
| E23, E25 | `buildpack.ts` (*label plates* step, 562; `fixingsCount` 378, `fixingsAlong`), `platemake.ts` (`holes: { d: 4 }`, 193, 232, 259) | Holes Ø4, written on the plate when it's made. |
| E24 | `buildpack.ts` (the last step), `StripWindow.svelte` (the pieces) | One step for every strip. |
| E26 | `ga.ts` (`SELECTOR_ANGLES`, 2006: 2 at ±45°, 3 at −45°, 0°, +45°, 4 at ±22.5°, ±67.5°; `selectorAngle`) | Fixed by count. 7.5° steps keep every default (ruled). |
| E27 | `plates.ts` (`legendPlate`, 187) | Colour, text colour, fixing only. |
| E28, E29, E40 | `GaProps.svelte` | A label typed on the layout; no link to the body; type and length on the device only. |
| E30, E31 | `PlatesPrint.svelte` (Ø callouts, 69) | — |
| E32, E49 | `devicerows.ts` (`deviceSuits`, 142), `DeviceSetUp.svelte` (31), `NetworkView.svelte` (`eqDevices`, 33), `StripWindow.svelte` (`suiting`, 45) | Four copies of the rule; a device with no kind suits every part. |
| E33 | `ga.ts` (`gaItemDevice`, 582) | Nothing for an item with `part`. |
| E34 | `GaProps.svelte` (*Door cut-out*, 418) | Falls back to a typed field. |
| E35 | `GaProps.svelte` (*Mounting*, a native `<select>`) | v0.8 E361's case: to be made to fail. |
| E36 | `fields.ts` (`resolveFields`, 73), `GaLayer.svelte` | Plates' words only. |
| E37 | `GaLayer.svelte` (`ga-lens-hatch`, 224), `GaProps.svelte` (*largest layout scale*, 182), `frameView` | Two of three cases as the planner read them; the third to find. |
| E38 | `PrintView.svelte`, `PlatesPrint.svelte`, `PackPrint.svelte` (the condensed head, v0.8 E385); `project.serialNo` | Not in the heads. |
| E39 | `GaLayer.svelte` (a rotary handle) | — |
| E41, E42, E43 | `DesignView.svelte` (`checkfly` 91, `partsShow` 68), `ChecksDialog.svelte`, `DevicesWindow.svelte` | — |
| E44 | `DeviceProps.svelte` (`kindBlock`, 213) | The section shown only for some kinds. |
| E45 | `ga.ts` (`SUITS`, 527) | One flat list. |
| E46 | Design's lists; `DevicesWindow.svelte` | — |
| E47, E48 | `ControllerView.svelte` (*Pick a module…*, 360) | No overview; the module's actions under its fly-out's steps. |
| E50, E55, E56 | `PlantSetUp.svelte` (*Other…*, 152; *Mark*) | — |
| E51 to E54 | `NetworkView.svelte` (*Devices on it*, *Kind*, *Ports*, *+ Add equipment…* 189) | — |
| E57 | `DesignView.svelte` and its views; `SuppliesDialog.svelte` (the model) | — |
| E58 | `PointSetUp.svelte` (128) | The space dropped inside `{#if pdev}`. |
| E59 | `tiles.ts`, `Tiles.svelte` (`min-width: 0`, 163, 172) | No least size. |
| E60 | `ops.ts` (`setExpectation`, 2302), `sim.ts` (`judge`, 1170; `timersFor`), `ExpectationsDialog.svelte`, `ExpectationCard.svelte` | A plant's points only. |
| E61 | `design.ts` (`sensorKindsFor` 152, `channelCaps` 111), `model.ts` (`POINT_ROLES` 836, `READ_SIGNALS`, `DRIVEN_SIGNALS`, `DIGITAL_SIGNALS`, `OutputType` 985: relay or transistor) | A DO's kind is relay or transistor; the DI's wetting isn't held. Both move the format at step 16 (§2). |
| E62 | `checks.ts` (1531) | KS-01's M5-34 *Feedback* doesn't warn as built: its sensor kind isn't *Active voltage*. The case is set on KS-01 to make it fail first (§6). |
| E63, E65 | `PointSetUp.svelte`, `PlantSetUp.svelte`, the set-up fly-outs | — |
| E64 | `ColourSelect.svelte` (`z-index: 60`, 133), `Modal.svelte` (`topZ`, 3) | As the entry says. |

The planner's reading, kept:

- **E44.** `DeviceProps.svelte`: the section named for a device's kind is wrapped in `{#if kindBlock.length || lamp || pushbutton || selector || earthBar || plant || !kind}`; E7's *Handle* (`dev.kind === "isolator"`), E3's *Mountings* and E9's *Clear above*, *below* are inside it, so an isolator's, an MCB's or a relay's page never shows them. KS-01's lever is set by its build script.
- **E49, E32.** A device with no kind is *Anything*, and suits every part by design: `deviceSuits` (`devicerows.ts`), `DeviceSetUp.svelte` (`!kind || d.kind === kind || !d.kind`), `NetworkView.svelte` (`eqDevices`), `StripWindow.svelte` (`suiting`). KS-01's filter fan and energy meter devices are *Anything*. Make one helper.
- **E33.** `gaItemDevice` (`ga.ts`) returns nothing for an item with `part` set, so the handle's *Devices →* does nothing. **E34**: `GaProps.svelte`'s *Door cut-out* falls back to a typed field where the device has none.
- **E64.** `ColourSelect.svelte`'s lists are `portal`ed at `z-index: 60`; `Modal.svelte` raises a window with `++topZ` from 40 on every focus, unbounded. Find every portalled list, menu and tip with a fixed height and give them one ladder.
- **E36.** `resolveFields` (`fields.ts`) is applied to a plate's words (`GaLayer.svelte`) but not to a layout's text.
- **E62.** `checks.ts` (v0.8 E341's loop supply): an *Active voltage* or *Active current* point warns unless one of its own pins has the *Supply* role and is fed.
- **E37.** A placed view is a frame (`frameView`, `ga.ts`), which redraws its surface with `ga.scale` set to the frame's scale, so its text is fitted again at that scale; *Export layouts…* places each surface at *the largest layout scale that fits*, not its own, so its legends wrap and size differently from the surface on screen. The lens hatch is a `userSpaceOnUse` pattern (`ga-lens-hatch`, 0.45 units) that doesn't scale with the part. That's two of E37's three cases; find the third (SOURCE's words) and make each fail first.
- **E61.** `sensorKindsFor` (`design.ts`) offers every kind, those its signal says first; `POINT_ROLES` gives analogue points a *Supply* role; `READ_SIGNALS`, `DRIVEN_SIGNALS`, `DIGITAL_SIGNALS` (`model.ts`); a channel's caps (`channelCaps`).
- **E60.** Expectations are `setExpectation`, judged by `judge` and `timersFor` (`sim.ts`); a point's *Exp* in Equipment and *Expectations…* on Draft's bar.
- **E47, E48.** `ControllerView.svelte`: the rail as tiles, a module's page, *Pick a module…* with none picked; a module's *← Move*, *Move →*, *Terminals…* and *Delete* under its fly-out's steps.
- **E41 to E43.** `DesignView.svelte`: Check as `checkfly` (v0.8 E348), the bar's buttons pushed right, `partsShow === "devices"` (Parts' tabs).
- **E12.** v0.9's first build: a surface is a layout page marked `surface`, kept after the sheets; E8's picture (`panelview.ts`: `panelPicture`, PANEL_GAP 100) draws the others round the one worked on; a placed view is a frame of a whole surface. E12 keeps a surface as that page (every reader stays), and adds its place on the canvas and its lock.
- **E18.** E4's enclosure depth (`ga.enclosure.d`), a device's depth (`devices.ts`), `enclosureBoxes` (`ga.ts`: each part's box in the enclosure, built for E4's clash), E7's `leverSwing`. Trunking holds no depth (v0.8 E382: below).

**Where the entries meet:**

- **E44 first.** E7's handle (and E3's, E9's settings) can't be set without it, and E40 shows what E44 lets be set.
- **E49 holds E32.** One filter for every *Device* list; E32's strip is one case of it.
- **E61 holds E62's ruling** (an active sensor's power is its plant's power point; an analogue point has no *Supply* role). E62 is Check's side and goes in Part A so Check stops warning while testing; E61 removes the role in Part B.
- **E43 and E57 take the Supplies window as their model** (the review's §1); E60's window too.
- **E63 and E65 are one fly-out's:** build them in one step.
- **E37 comes before E12** and E12 keeps it true: whatever the canvas draws at a scale is what a view of it prints at that scale.
- **E17's badges and E12:** a rail's number is shown on the canvas and on a view; a part's cut number on neither (the pack's alone).
- **E13 reads E12:** the layouts export is generated from the surfaces as the canvas holds them, not from layout pages; E1's *Export layouts…* is replaced.
- **E14 holds E9's figures, E10's pilot, inset and spacing, E4's enclosure and Annotate's panel data and build notes**, moved out of a surface's settings into the *Panel* window; E13 prints the notes on a sheet of their own.
- **E15 and E16 are the bar and the browser of E12:** the *Panel* group in the browser goes for a *Panel* button.
- **E18 reads E4, E7 and E12:** each part a block of its size and depth on its surface; v0.8 E382's trunking depth (below).
- **E20, E21 and E22 rework E10's 9b and 9a pages; E23 and E25 its plate step; E24 its rail pages.**
- **E25 and E23:** the rivet is the plate fixing the pack names (E23) and counts (E10's fixings).

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The second build set up: the plan, the list, the review, the version, `CLAUDE.md`, the change log reading from v0.9.13 | None |
| **Part A, the fixes** | | |
| 1 | E44 | None |
| 2 | E49, E32 | None |
| 3 | E33, E34 | None |
| 4 | E35, E64 | None |
| 5 | E36, E31 | Any layout text holding a short code (listed in §6); the plates export's callouts (an export) |
| 6 | E55, E58 | None |
| 7 | E59 | None |
| 8 | E62 | None (Check: KS-01's snapshot loses M5-34's warning) |
| A | **Build A** | |
| **Part B, Design** | | |
| 9 | E41 | None |
| 10 | E42, E43 | None |
| 11 | E45, E46 | None |
| 12 | E65, E63 | None |
| 13 | E47, E48 | None |
| 14 | E50, E56 | None (E56's tiles draw each mark as the sheet does: the sheet doesn't move) |
| 15 | E51, E52, E53, E54 | None |
| 16 | E61 | Any sheet that draws an analogue point's *Supply* role (listed in §6) |
| 17 | E60 | None |
| 18 | E57 | None |
| B | **Build B** | |
| **Part C, the pack, the plates and the door** | | |
| 19 | E17 | None (the badges are on screen only, as the cut numbers were) |
| 20 | E26, E39, E40 | Every door view with a rotary handle (E39's drawing): CP-01, DB-01, CP-02, KS-01 |
| 21 | E27, E28 | KS-01's legend cases |
| 22 | E29, E30, E38 | None on a sheet (the exports' heads, the plates' pages) |
| 23 | E37 | Layout views whose text was fitted again (listed in §6) |
| 24 | E25, E23 | Every layout view of a plate with holes (Ø4 to Ø3.2) |
| 25 | E19, E21 | None (the pack) |
| 26 | E20 | None (the pack) |
| 27 | E22 | None (the pack) |
| 28 | E24 | None (the pack) |
| C | **Build C** | |
| **Part D, the panel's canvas** | | |
| 29a, 29b | E12 | None: a view on a sheet prints as before (a: the canvas; b: the net, the lock, the door's inside, Simulate) |
| 30 | E15, E16 | None |
| 31 | E14 | Any view of a door with a *Panel data* table on its surface (CP-02, DB-01, KS-01): the tables come off it, held on the project (ruled 15 Dec 2026). The rest: none (settings moved, not changed) |
| 32 | E13 | None on a sheet (the layouts export, generated) |
| 33 | E18 | None |
| D | **Build D** | |

Thirty-five PRs (`0.9.15` to `0.9.49`) and four builds. A step split further is a, b, and no more PRs than the table has but by a split noted in §6.

## 4. The steps

Each step: its entries as written; tests for its rules, a failing one first where it's a fix; KS-01's case in the PR that builds it; the specification, `docs/rules.md` and the benchmarks moved with it; entries ticked with the PR. Only what's particular is said here.

- **Step 0.** The second build set up; nothing of Ferrule changes:
  - `design-v0.9.x.md` comes in from the v0.9 folder as `docs/design-v0.9.x.md`; `enhancements.md` and `design-review.md` are brought level with the folder's (`docs/enhancements-v0.9.md`, `docs/design-review-v0.9.md`).
  - `CLAUDE.md`: *The plan being built is `docs/design-v0.9.x.md`* (the change log finds the plan by that sentence, word for word); *Where the work is* says the first build is done (E1 to E11, v0.9.13) and this build is E12 to E65 in four parts; the folder's table gains `design-v0.9.x.md`; `kickoff-v0.9.x.md` never comes in; the builds' line reads four builds, A after step 8, B after 18, C after 28, D after 33.
  - `package.json` to `0.9.15`. The change log reads from the v0.9.13 tag.
  - Write §2a's table from the code.
- **Step 1, E44.** Made to fail first: KS-01's *Isolator 2P 20 A* page has no *Handle*. Every kind's section shows, with what its kind sets on its part; a kind with nothing to set shows none.
- **Step 2, E49, E32.** One filter for every *Device* list (`deviceSuits` and its copies, §2a): a terminal, a module and network equipment are offered their own kind only, never an *Anything* device; *Anything* stays for parts with no kind to match. KS-01's fan and meter devices set to suit a plant.
- **Step 3, E33, E34.** The handle's *Devices →* opens its isolator's device. A part with a device: its cut-out read only, *Not set: set it in Devices →* where the device has none.
- **Step 4, E35, E64.** Made to fail first: a window brought forward thirty times, its colour list behind it (E64); the *Mounting* list open after a click beside it (E35; v0.8 E361's case: try Properties docked and floating). One ladder of heights: a window's raise never passes what opens from it.
- **Step 5, E36, E31.** Short codes filled in on a layout's text, on screen and in print. A cut-out's size callout placed clear of a plate's engraving (try each side; a leader where none is clear).
- **Step 6, E55, E58.** *Other…*'s prefix box; the two sentences spaced.
- **Step 7, E59.** A tile's least is 100 × 100 px (a split or drag stops there); its controls in a *···* menu, always in sight; its sheet's name cut first.
- **Step 8, E62.** Made to fail first: KS-01's M5-34 feedback warns today. Check takes an active sensor's power from its plant's power point and warns only where that isn't powered. KS-01's snapshot moves by that one finding.
- **Build A,** then straight on with Part B.
- **Step 9, E41.** Check a window everywhere, with the side bar's look (coloured chips with counts, *Hide info*); the side bar's code goes; *Show* and *← Back to Check* as before.
- **Step 10, E42, E43.** Design's bar: the views, then *Check*, *Schedules*, *Devices*, *Place as sheet*, *Export PDF*, from the left. *Devices* opens the Devices window; Parts' tabs go. R12 reworded.
- **Step 11, E45, E46.** *Suits* alphabetical under headings (the review §4 suggests six); the window's filter the same. A list's scroll area a shade lighter than its panel, both themes.
- **Step 12, E65, E63.** A step's header folds it. A warning marks every level above it in amber: the step's row (with its words, shortened), the point's or channel's row icon, the plant's or module's list row (its badge counts warnings), in Equipment, Controller and Network.
- **Step 13, E47, E48.** The controller's overview: with the controller or nothing picked, every module side by side in rail order, each with its channels and points; a module's head with *Set up*, *Terminals*, *← Move*, *Move →*, and *Delete* in its *···*.
- **Step 14, E50, E56.** A plant's *Device* list sorted with a search; *Mark* as tiles, each drawn as the sheet draws it.
- **Step 15, E51 to E54.** *Devices on it* fits its rows; *+ Add equipment* at the list's head; a network's *Kind* by its protocol (set and skipped where one fits, as E61 rules for a step with one choice); equipment's ports a card under the diagram, edited in place, no fly-out for them (R49 in part).
- **Step 16, E61.** The hierarchy as the entry rules it, each step offering only what the steps before allow; the signal picked from a list grouped by family; the potentiometer family; *Other* at the end of each group (checked only as far as its group goes); *Measures* and a free-text *Type* on a reading point, for reference, shown in the schedules; a step with one choice set and skipped; analogue points' *Supply* role gone (a pin holding it is left with no role, R10); a digital voltage point offered its channel's voltages; a DO channel's output kind from its device (relay changeover *IN*, *NO*, *NC*; relay *NO*; transistor; triac; solid-state relay). The format moves.
- **Step 17, E60.** A channel's fly-out has *Expectations*; *Expectations…* lists every one by plant and channel, with links; the window built to the Supplies window's model. The format moves.
- **Step 18, E57.** The review's pattern swept across Design's views past what steps 9 to 17 did (heads, cards, one way to do a thing, lists one width), then one sweep of every view beside Equipment's, dark and light.
- **Build B,** then straight on with Part C.
- **Step 19, E17.** A rail's number as a badge on it, on the canvas and on a view; a part's cut number off the layout.
- **Step 20, E26, E39, E40.** A selector's and a rotary handle's positions as clock angles on its device, defaults as now (`SELECTOR_ANGLES`: a selector's ±45° and its three at −45°, 0°, +45°; a rotary handle's 0 at 12, I at 3); its drawing, its plate's words and Simulate's from them. E39's drawing (a square dark base, the grip across it in the handle's colour, a pointer): generic. A handle's Properties show its type and a lever's length from its device, with *Devices →*. The format moves.
- **Step 21, E27, E28.** A legend plate takes a label plate's features (symbols, text sizes, a second line, the rest) and is read by the plates export as one. A legend follows its schematic label until typed over, with a link back to the label; a device's label isn't typed on a layout (*Names* switches labels and tags). The format moves.
- **Step 22, E29, E30, E38.** A handle's link to its isolator's body and back; the plates' drawings from a fresh page after the table; the project's serial number a line in every export's head.
- **Step 23, E37.** Made to fail first: KS-01's door on screen against its export, diffed (the three cases). The rule as §5 drafts it.
- **Step 24, E25, E23.** A new plate's fixing hole Ø3.2; the pack counts the rivets with the fixings and names them in the plate's step, with the holes they go in. The format moves.
- **Step 25, E19, E21.** The checklist's tables stacked, full width, larger headings, nothing cut with *…*; *n at m mm centres* for *equal pitches*.
- **Step 26, E20.** Marking out in passes, figures at least 5 mm apart on a pass (across and down both), later passes showing earlier marks greyed without figures.
- **Step 27, E22.** Fitting jobs that are alike and don't depend on each other grouped up to four a step, the table wider, the drawing to its right.
- **Step 28, E24.** Each strip built up a piece at a time, in order along its rail, as its strip window has it (a run of one piece one line with its count), its end clamps and marker carrier in place.
- **Build C,** then straight on with Part D.
- **Step 29a, E12.** The canvas: one 1 to 1 canvas holding every surface where it's placed, each a layout page as now with its place and lock added; worked on in place, no switching between views (E8's bar goes); a view of part or all of it placed on a sheet as a *Detail* is. The examples and KS-01 rebuilt with their surfaces laid out as E8's *Unfolded* laid them. The format moves.
- **Step 29b, E12.** *Arrange as net*; a surface locked in place (its parts still edited); the door's inside edited from either side, drawn mirrored from inside; Simulate (E11) on the canvas.
- **Step 30, E15, E16.** The browser: *Panel* at its top opening the canvas, *Sheets* with its border dragged up to 75% of the browser's height (kept with the project's view), *Parts* below. *Names* beside *Symbols*; *Guides* beside Select.
- **Step 31, E14.** The *Panel* window from Layout's bar, built to the Supplies window's model: the enclosure, the rules of thumb (E9's, E10's figures), the panel data and build notes; moved out of a surface's settings. The panel data and build notes are held once on the project (ruled 15 Dec 2026), no longer tables on the door surface; a *Panel data* table placed on a drawing sheet reads the project's. The format moves.
- **Step 32, E13.** The layouts export generated from the canvas as an orthographic set split across pages to fit, each at a stated scale; the panel data and build notes on a sheet of their own. E1's *Export layouts…* is replaced by it (the smoke test exports it).
- **Step 33, E18.** The 3D view, from the canvas's bar: each part a block of its size and depth on its surface (trunking at v0.8 E382's depth, §5), the walls translucent by a slider, the door shut or open; orbit, pan, zoom; nothing edited, no Simulate. Trunking's depth set beside its width (ruled 15 Dec 2026). The format moves.
- **Build D,** then stop.

## 5. Built as drafted, to be judged in testing

1. **E37, the one rule for text at a scale** (the user asked for it set out, 15 Dec 2026). Two kinds of text are on a layout:
   - **what's on the panel** (a plate's or a legend's engraving, a device's face, a lens's hatch): drawn **to scale everywhere**, the same on the canvas and in any view or export at any scale, never fitted again, never wrapped differently. At a small scale it's small; a *Detail* at a larger scale is how it's shown legibly. This closes **v0.8 E374** (*plate words under 1.8 mm*): they're drawn to scale, not raised to 1.8 mm and not swapped for the tag.
   - **Ferrule's own annotation** (tags, dimension figures, titles, notes): drawn at its paper size, never under 1.8 mm on paper, at the view's scale; on the canvas at the surface's text scale (E1's *one scale, for its text*). So what's on screen at a surface's scale is what prints at that scale, pixel for pixel; at another scale only the annotation is resized, never the panel.
   - The lens hatch is drawn in the part's own units, so it scales with it.
2. **v0.8 E382, trunking's depth** (E18 needs one to draw trunking as a block, and E4's clash passes over trunking until it has one; ruled settable 15 Dec 2026 before step 0, the format moving at step 33): trunking takes a depth beside its width (the cut list gives *40 × 60*), set where its width is; with none set, E18 draws it 60 mm deep and dashed, and E4's clash still passes over it.
3. **E12:** each example's surfaces laid out as E8's *Unfolded* laid them; the backplate locked to start; a view placed before E12 prints as before.
4. **E14:** the window's tabs: *Enclosure*, *Rules of thumb*, *Panel data and build notes*.
5. **E17:** a rail's badge is its number in a circle at its left end, on screen only, as the cut number was.
6. **E20:** a figure goes on the first pass where it's 5 mm or more from every figure on it; a mark's two figures on one pass.
7. **E22:** alike means the same kind of part, the same mounting, no fixings of its own and nothing that has to go in first.
8. **E26:** each position's angle set in degrees from straight up, in steps of 7.5° (ruled 15 Dec 2026 before step 0: 15° would leave a four-position selector's defaults, ±22.5° and ±67.5°, off its steps), with its clock position beside it (*−45°, about 10:30*).
9. **E39:** the base 1.3 times the grip's length; the grip in the device's colour, else black.
10. **E41:** Check's window opens where it was last, at the side bar's width.
11. **E57:** the list's width across Design's views: Equipment's (360 px).
12. **E59:** 100 px is a tile's least, the browser's own width apart.
13. **E61:** the signal's list groups: *Voltage*, *Current*, *Resistance (passive)*, *Potentiometer*, each ending with *Other*.
14. **E63:** the amber is Check's warning colour; an error's trail is red.
15. **E49:** *Anything* (a device with no kind) is kept, offered only to parts with no kind of their own to match; a terminal, a module and network equipment take their own kind only.

**Carried from v0.8, not this build's to settle** beyond what the list closes: the list's *Carried from v0.8, to rule* (left as built; a QA document lists one again only where its build touches it).

## 6. Changed during build

*(The builder's: each call, with its step and PR.)*

- **Step 0, ruled before the build (15 Dec 2026):** E14's panel data and build notes held once on the project, the format moving at step 31 and the door's tables coming off CP-02's, DB-01's and KS-01's door surfaces; E26's angles in 7.5° steps; v0.8 E382's trunking depth settable, the format moving at step 33. Written into §2, §3, §4 and §5 above.
- **Step 0:** E61's reading point's *Type* named a maker's thermistor curve code as its example; made generic in the repo's list (*a curve code or a part number*, R45) and synced out.
- **Step 0:** E61's new fields (a DO's output kinds, a DI's wetting on a channel's device) move the format at step 16 with the rest of E61; added to §2's list.
- **Step 0, a reading for step 16:** E61's *IN*, *NO*, *NC* are a relay DO's terminals' roles in the interface (a changeover's *Common* is shown as *IN*), not their terminal ids: no sheet moves for them.
- **Step 0, for step 8:** KS-01 as built doesn't warn on M5-34's *Feedback* (its sensor kind isn't *Active voltage*); the warning the user saw comes from setting it. Step 8 sets that kind on KS-01 as E62's case, so it fails first, and KS-01's *Active sensor, unpowered* case (B33-5) takes E62's new words where its plant's power point isn't powered. §3's *loses M5-34's warning* reads: gains the case, then loses its warning.
- **Step 0, for step 12:** E63's *To look at once built* uses M5-34's warning, which step 8 clears first; E63 is shown on another standing warning (KS-01's unpowered active sensor, B33-5).
- **Step 1, E44 (PR 457):** the section's rows are listed by one helper, `kindSection` (`drives.ts`), and shown whenever it lists anything, which every kind now does (its mountings, cut-out and, off the door, clearances). No kind is left with none, so §4's *a kind with nothing to set shows none* has no case today; the helper keeps it true for one added later.
- **Step 1, found while diffing (not this step's):** CP-02's sheets 11 and 12 print wires 11-16 and 11-50 (each where a selector's feed forks) one of two ways from one build of the fixture to the next, on the same code (two builds of 0.9.15's tree differ; 0.9.15's own builds match one of them). It's the fixture's routing, already so before this build; the print diffs set those two sheets' forks aside, and the report names it. Not an entry.
- **Step 2, E49 (PR 458), as §5's item 15 drafts it:** a device suiting *Anything* is offered only to a part with no kind of its own, and every part that takes a device has a kind (`deviceKeySuits` gives none otherwise), so *Anything* is now offered to no part: a device must say what it suits to be given. This reads the entry's title (*offered only devices of its kind*) and its *which this entry forces* (KS-01's fan and meter set to suit a plant). The op (`setDevices`) refuses the same, so the lists and the op agree; v0.7 step 6's test, which gave an *Anything* device to a controller, gives it the controller's kind. **A call for you:** keep *Anything* as a device's *Suits* (a device not yet sorted), or take it off the list.
- **Step 3, E33, E34 (PR 459):** a handle's device is its isolator's through a new `partDevice` rather than `gaItemDevice`, which stays as it is (a handle is no thing on the bill, and its size and mounting read `gaItemDevice`). A lamp, push button or selector whose device has no cut-out is still drawn at 22.3 (LA-81's standard), its Properties showing *22.3*, read only, with *Not set: set it in Devices →*; a handle or a part through a side whose device has none shows the note with no figure. **Fixtures:** CP-01's and CP-02's touchscreens had their cut-outs typed on the part with a device that had none; E34 moves them onto the touchscreens' devices, so their doors print as before. v0.8 E297's test (a typed cut-out back when the device says none) now expects the 22.3 standard.
- **Step 4, E64 (PR 460):** made to fail first in the app: KS-01's Supplies and Expectations windows brought forward in turn thirty times each, then Supplies' *Core colour* list opened behind its window (its height 60, the window's past it). One ladder (`src/web/layers.ts`): windows in a band from 40, renumbered in their order before passing 800; what's put on the page's body (the colour and conductor lists, the add menus, the drawing's menu) at 900; the dock's guides and pickers at 1000; a question at 10000. Lists inside a window or a fly-out keep their own small heights, being drawn in it. v0.8 E260's palette test learns the `--z-*` names from `layers.ts`.
- **Parked: E35, the *Mounting* list that won't close on a click beside it** (step 4). Not made to fail, as v0.8 E361 wasn't: in Chrome (the engine of Edge, which the built app opens in) a native list closes on any click outside it, and nothing in Ferrule can keep it open: the canvas takes the pointer on its own press (`setPointerCapture`), and a window raises itself on a press, but neither reaches a list's popup, which the browser draws and closes. Tried with Properties docked and floating, clicking the canvas and elsewhere in Properties. **For you:** where it happens (Properties docked or floating; Edge or another browser; clicking where), or a short screen recording. If it's wanted regardless, the list can be made one Ferrule draws and closes itself, as its colour lists are, without a cause found.
- **Step 5, E36, E31 (PR 461):** the layout text that kept its short codes was a layout item's own words: a device with no schematic part's *Tag (printed on it)* and *Name*, and a detail's title (`label()` in `GaLayer`, `frameCaption`, the pack's and Check's names, the bill of materials), each now through `gaWords`; a text placed on a surface, a plate's words and a legend had them filled already. KS-01's case: detail B's title holds the panel's name as a short code (its caption prints *LAMPS, KS-01 TEST PANEL*; the Details sheet's note says so). E31: made to fail on KS-01's LP24, whose selector's Ø lay over its words; the callout tries inside the hole, then each corner on a short leader, then twice as far, and takes the first clear of the engraving (`engravingBoxes`).
- **Step 6, E55, E58 (PR 462):** both made to fail first in the app. E55 on KS-01's U1-51 with its prefix set to *None*: *Other…* showed no box (U1-51's own *U* isn't a class's letter, so its box showed all along; the entry's case is a plant with none, or a class's letter). Picking *Other…* now shows the box, a class's letter cleared for the letters typed; typed *LA*, it's tagged *LA?* by Renumber. E58: U1-8's Power point read *…230 V.Set on its device*; now *230 V. Set on its device*. v0.8 E279's test, which pinned the old text, moves on.
- **Step 7, E59 (PR 463):** made to fail first in the app: four tiles across a 1,000 px window, the first divider dragged hard left: the first tile went to 100 px (the old 10%) with its close cut off. A tile's least is 100 px each way: a divider's drag stops there (and at 10% and 90%, as before), and *Split* is greyed in the *···* menu where the tile can't take two. **Every control is in the *···*** (split right, split down, close), as the entry says, so a wide tile's close is two clicks where it was one; judged in testing. In a 760 px window a fourth tile across is refused.
- **Step 8, E62 (PR 464):** KS-01's M5-34 *Feedback* set to an active 0–10 V sensor (its case), which warned under E341's rule (*none of its terminals is its Supply*) and now doesn't: its plant's *Power* is powered. A *Supply* terminal of the sensor's own that's fed still counts, so no sheet that powers a sensor that way warns until E61 takes the role away at step 16 (KS-01's IO2 is one). With its plant's power input unwired, Check names it (*its plant's Power isn't powered, and powers it*); with none, *its plant has no power input to power it* (KS-01's B33-5, its one finding in the snapshot reworded). Sheet 5's note isn't given a line for the case, so no sheet moves (§3); the benchmark doc names it.
- **Step 9, E41 (PR 465):** Check's window is titled *Check* (it was *Checks* outside Design, the side bar *Check*), one name everywhere. Its 400 px is the side bar's width (§5's item 10); it can be widened as any window. Fly-outs are no longer hidden while Check is open: Esc closes the window on top first, then a fly-out, as everywhere. v0.8 E348's test moves on.
- **Step 10, E42, E43 (PR 466):** the bar's *Devices* is the window's toggle, as on Simulate's bar; *Place as sheet* and *Export PDF* are greyed off Network or with no network made, with a tip saying so, and are plain buttons (the page's *Place as sheet* was primary). R12 reworded (old line struck through). v0.8 E282's and E348's tests move on.
- **Step 11, E45, E46 (PR 467):** the six headings are the entry's own; *Panel switch worked by a quantity* is under *Protection and switching*, *Earth block* under *Terminals and strip parts*, *Earth bar* and *Motor* under *Power*, *Connector*, *Controller module*, *Network equipment* and *Plant* under *Other*. E46's tint is a mix of the palette's *raised* and *panel* (60:40), not a new name, since v0.8 E260 caps the palette at thirty names and it's at thirty: in the dark themes a shade lighter than the panel, in the light ones (whose panel is white, so can't go lighter) a shade off white.
- **Step 12, E65, E63 (PR 468):** shown on KS-01's B33-5 (the unpowered active sensor), M5-34 being clear since step 8. A folded step's warning words are its finding's reason (after the point's own name), cut at about 48 characters with *…*. The *Set up* mark is a small square *!* at its foot, the count of steps to set staying at its top. E62's new words named no terminal, so the finding is put on the point's *Sensor* step. Already there before this step and kept: a plant's list row and a channel's own findings.
- **Step 13, E47, E48 (PR 469):** the overview's cards wrap as many across as fit (210 px least), in rail order; a spare slot is a dashed card. With the controller picked its settings card stays above the overview. A spare slot picked shows its own settings, as before. In the head, *Terminals* is an icon button (it lights while its window is open), *← Move* and *Move →* small text buttons; *Save as device* went into the *···* with *Delete*, both being now and then. A module's fly-out (its *Set up*) no longer repeats the moves, *Terminals*, *Save as device* or *Delete*.
- **Step 14, E50, E56 (PR 470):** the Device step's list was sorted by name already at 0.9.14; E50 adds the search, shown where more than one device suits, over name, maker and part number. A mark's tile draws it with the sheet's own `markPrims`, so it can't drift from the sheet; *Other* shows *AB* until letters are typed, then them; *None* a short dash.
- **Step 15, E51 to E54 (PR 471):** *Devices on it* already fitted its rows at 0.9.14 (it was a flex card that could stretch, not a set height): it's now sized by its rows with a least height of 96 px, so it never stretches. *+ Add equipment* reads without its *…* beside *+ Network*. E53's kinds by protocol: BACnet/IP, Modbus TCP, OPC UA and MQTT a LAN; BACnet MS/TP, Modbus RTU, M-Bus, DALI and LonWorks a bus; KNX (TP and IP) and a protocol typed under *Other…* either; a protocol picked that can't be the network's kind sets it, and the op refuses a kind its protocol can't be. E54: the ports card sits under the diagram, as *Devices on it* does on a network's page (the equipment's page has the whole diagram above it, as a network's does); R49 reworded in part.
- **Step 16, E61 (PR 472):** built as the entry rules. Calls made: the signal's groups each end with an *Other* held as *Other voltage* (*Other current*, *Other resistance*, *Other potentiometer*, *Other pulse*, *Other DC*, *Other AC*) and shown in its group as *Other*; a channel's device never ticks an *Other* (its *Universal channels* list the named ones), and an *Other* is refused only where its channel takes nothing of its family (*doesn't read a voltage*). The *Potentiometer* group is *Potentiometer* and its *Other*, both passive. The digital voltages are grouped *DC* and *AC*, so the list's order moves (24 V AC after the DC ones). *Measures* is typed with suggestions (temperature, humidity, pressure, differential pressure, CO₂, air quality, flow, level, light, position), as *Type* is free text; both a plant's analogue output's only, in one step under *Sensor*. In the points schedule they're *Measures* and *Sensor type* (the schedule's *Type* is already DI, DO, AI or AO), after the seven columns an import reads. A form with one signal is given it by the op (a volt-free contact and a dry input *Volt-free*), and a signal with one sensor kind sets it, so a step with one choice is set and folded wherever it's made. A DO's kinds: *Relay, changeover* is the old *Relay* (its stored value kept), with *Relay, NO only*, *Transistor*, *Triac* and *Solid-state relay*; only a changeover offers *NC*, and a kind not said offers all three; *IN* is a contact's *Common* shown so on a module's output. A DI's *Inputs* on a module device's page (wets at, reads) and in a module's *Set up* where its device doesn't say, held on the module. **Simulate:** an active sensor's signal, and a plant's analogue input, is there only while its plant's power input is powered (in place of the Supply terminal); a plant with no power input works on its signal alone. **Not added:** no Check finding for a triac switching DC (R39 allows E61 a finding only for a choice the hierarchy no longer allows, reachable only by an op; none was needed: the op refuses such a choice). KS-01's sheet 33: its 3-wire sensors are each a plant with a *Power* point and its *Value*, the loop transmitter's + left with no role; its note says so. The format moves to 84.
- **Step 17, E60 (PR 473):** **the format doesn't move** (the plan said it would): a channel is a module's point, and an expectation names it as it names a plant's (`plant:<module>:<channel>`), which a file already held (KS-01's sheet 5 has one, *A5-6:IO8 should be on when A5-6:IO7 on*, since v0.8 E126); E60 is the channel's fly-out and the window. A channel's fly-out has *Set up* and *Expectations* tabs, sharing the point fly-out's tab; a module's point that isn't a channel keeps its fly-out without tabs. The window: *All*, *By plant*, *By channel* and, for one that names no point, *Other*; what an expectation is about is a *should*'s input, else a *never*'s first point. Its *Go to* icon is the point's or the channel's icon (there's no *go to* icon), and closes the window. KS-01 gains a *never* on sheet 5's actuator's own points (its feedback on while its control is off) so the window shows one by plant beside IO8's by channel; nothing prints for it.
- **Step 18, E57 (PR 474):** past steps 9 to 17, what was left of the review's gaps: Parts' page head has *Set up* and *···* (*Go to it on the drawing* in it, greyed where the part isn't drawn), and its card's *Set up* link goes; Network's diagram is a titled card, *Diagram*, with its count of networks and *?*, and no action of its own (*Place as sheet* and *Export PDF* are the bar's, E42: one way to do a thing); Controller's and Network's lists are Equipment's width (at most 360 px). Every other head and card already followed P4 and P6 after steps 9 to 17. The sweep of every view beside Equipment's, dark and light, is Build B's.
- **Step 19, E17 (PR 475):** the badge is the one the cut number used (a circle at the piece's top left, on screen only), now on each DIN rail with `railNumber()`, the number Check's capacity lines use, on its own surface and on any view of it. No sheet moves: it was never printed.
- **Step 20, E26, E39, E40 (PR 476):** the angles are the device's (`angles`), a selector's left to right as its words are listed, a handle's 0 then I, each a drop-down of the 49 steps from −180° to +180° with its clock position (*about 10:30*; a whole hour bare, *3*); a selector's are read only where its device holds one for each of the part's positions (its count set on the part otherwise falls back to the usual). A lever's swing is the wedge between its two angles, not always a quarter. E39's grip takes the isolator's device's *Colour*, which an isolator's device page now offers (*Not said (black)*, then the push buttons' six); the base is dark grey (#3a3a3a) so a black grip still shows, and a white pointer; the 0 and I marks sit outside the base. E40's handle Properties are read only with *Devices →*, as its cut-out is, and say where 0 and I point. KS-01's SOURCE selector and its handles are left at the usual (their cases are tried in the app, as the entry's *To look at* says). The format moves to 85.
- **Step 21, E27, E28 (PR 477):** E27's features on a legend plate are a label plate's that make sense on one: *Engraved text height*, *Second line* (the second line of its words as laid out, at its own height), *Symbol* and an arrow's way, beside its colour, fixing and hole; not *Text position* (a legend's words are centred on its device's side, E5). Its symbol sits at its left, two thirds of its height, and the box grows for it, on the door and on the plate to make. A legend on a label plate is engraved at its own height too. On KS-01's *Legend plates* sheet the yellow NOT THROUGH plate gains a warning symbol and 6 mm words (its case). E28: a legend already followed its label until typed (v0.8 E375); the layout's Properties now show its words, typed over there or followed, with *Back to its label*; a device's *Label (instead of its tag)* goes, and a label kept from before is ignored. The format moves to 86.
- **Step 22, E29, E30, E38 (PR 478):** E29's link is under the handle and body's in-line block in Properties, naming where the other is (*Show its body on the backplate →*), and goes there as *Show it* does. E30: the drawings always start on the page after the schedule's last, even where room was left under it. E38: *Serial no.* is the head's last line, so every export with a head (the label plates, the build pack, the layouts, the network diagram) has it; the drawing set keeps it in its title block. No sheet moves.
- **Step 23, E37 (PR 479):** made to fail first on KS-01 (`v09xstep23.test.ts`): a legend's box at the door's 1:5 against a view's 1:2 (PRE FILTER and every lamp's), a selector's words and plate (SOURCE), and the lens hatch in sheet units. The cause of all three: `legendText()` raised what's engraved to 1.8 mm on paper (v0.8 E184), so each scale fitted it again; and the hatch's pattern was in the sheet's units. Now a legend and a selector's words are their engraving everywhere (§5's rule), and the hatch is in the lens's own units. **Layout views whose text was fitted again, and so move:** every door or plate view drawn at a scale where E184 raised it: KS-01's sheets 12, 15, 21, 24, 36, 38; CP-01's 3 and 38; CP-02's 31, 32 and 35; BMS-01's 13 and 15. On them a legend's words are smaller, at their engraved size to scale, and wrap as they do on the plate; a *Detail* at a larger scale shows them legibly. Label plates were already drawn to scale (v0.8 E374). Annotation (tags, dimensions, titles) is unchanged.
- **Step 24, E25, E23 (PR 480):** a new plate's hole is Ø3.2, its holes' centres twice that in (6.4 mm, from 8), so every plate with holes moves a little on a layout (§3). A hole of 3.1 to 3.2 takes the rivet; any other is *Fixings to suit Ø… holes*, so a plate typed to Ø4 isn't given rivets it won't take. The inventory's *Label plates* line counts every plate's holes, a legend plate's with holes too; the plate's row in *The door: label plates* says its fixings and holes (*2 × push rivet, white nylon, Ø3.1–3.2 hole, 3.0–4.0 mm grip, head Ø6.4, in its 2 holes Ø3.2*). KS-01's BUS ENERGISED plate is typed to Ø4 so its words still wrap as v0.8 E373's case (with Ø3.2 they'd fit one line); v0.8 E23's and E307's tests move on. The format moves to 87.
- **Step 25, E19, E21 (PR 481):** the checklist's tables are stacked full width under 4.2 mm headings; a long cell (a list of tags) goes onto more lines at its column's width, broken after a comma, so nothing is cut with *…*, and a table carries on to the next page with its heading and head row, by lines not rows. The inventory's *Fixings* do the same for their *What*, so E25's rivet is named whole. E21: *3 at 145 mm centres*, the count of marks in the row and the gap; R40's *equal pitches …* struck through for it.
- **Step 26, E20 (PR 482):** a pass is a page of its own (*(pass 2 of 3)* after the piece's name, with *part n of m* where a big piece is split too), its figures and notes (*CL*, *n at m mm centres*, *level with*) worked out from its own marks; earlier passes' marks drawn grey, without figures. A mark's figures are whole millimetres, so 5 mm apart means a difference of 5 or more. A rectangle narrower than 5 mm still goes on a pass alone, its two sides less than 5 apart (they're its own). v0.9 E5's, E6's and E10's tests read a piece's mark-out across its passes.
- **Step 27, E22 (PR 483):** alike is *the same kind of part* as `alikeKey` had it (its device, or a plate's words, with its size and whether it's upright), and where a part has no device, its tag's letters stand in (so KS-01's lamp P9-49 and push buttons S9-41, S4-20 and S6-34, none with a device, aren't one step: they were, side by side). Grouped wherever they are on the surface, not only in a row, in fitting order: a fifth alike starts a new step. *Fixings of its own*: what's screwed down, rails, trunking and a label plate with holes (each a step); *has to go in first*: a handle (its isolator's shaft). Parts on a rail keep their run (only alike ones next to each other). The box is 118 mm wide (it was 100), and the drawing takes the page's right, from the box's top down. v0.8 E386's grouping test moved on (along a rail, `inOrder`).
- **Step 28, E24 (PR PRNUM28):** the strip's step is its *On rail* step, in the rail's order (not a step at the pack's end): a strip goes on its rail in its place among the rail's parts. Its lines are `stripRows` (the strip window's), the terminals named by the same tags the window shows; with more than three in a run, how many and the first and last, so a line fits the box. The drawing is the surface with the strip heavy, unnumbered (its lines are numbered instead). A long strip carries on, on the next page, *(continued)*, under the same step's number, at the inventory's 38 lines a page.

## 7. What follows

v0.9's fix builds: what testing these four builds finds, as entries E66 on. v0.10: Verify, v0.8's round two and E359 (`C:\Temp\eCAD\v0.10.0 Notes\`).
