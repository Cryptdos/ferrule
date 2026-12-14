# v0.8.x16: the sixteenth fix build of round one (43 entries, in three parts)

*Written 14 Dec 2026, from `main` at 0.8.212 (the user tested 0.8.204). The list is `docs/enhancements-v0.8.md` (`enhancements.md` in the folder); where it and this plan disagree, the list wins and this plan is corrected.*

What the user found drafting a real panel on 0.8.204, a changeover board fed from the mains and from an inverter: faults in the export, the wires and their text; contacts that belong to a switch; label plates; and what a builder needs from a layout. With them, what was ruled on 12 and 13 Dec: a controller's outputs and analogue checks, and Design set out one way. It's one build, by the user's ruling of 14 Dec 2026 (every entry its own PR or step, so any can be rolled back), in three parts in the order they depend on each other, with a build published at the end of each part so there's always the latest to test.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R49).
2. The list, in full, before step 1: **Part A** E343, E345, E349, E351 to E354, E356 to E358, E360, E361, E364 to E368, E370, E371, E380; **Part B** E362, E363, E369, E372 to E379, E381 to E383; **Part C** E338 to E342, E346 to E348, E350. With them the built entries each names.
3. **Not in this build:** E359, benched until the numbering is workshopped (`numbering-workshop.md` in the folder, never in the repo); E355, withdrawn.
4. `docs/design-v0.8.x15.md` §6, and `docs/design-wire-numbering.md` if it's in the repo (the supply's tag ends at the first part: E353 and E354 don't change it).
5. `docs/functional-specification.md`: the statements each entry's code pointers lead to.
6. The pictures: `mockups\x16\` in the folder, a PNG a board of the design canvas (the point's set-up, the points table, interlocks and expectations, Design's four views, New plant, Check, Supplies, a selector's positions). Stage them to look at; **none comes into the repo**, nor the canvas's link. Where a picture and its entry disagree the entry wins: the pictures show Controller's tiles purple and E348 says `accent`. The user's project, `ATS-01`, is never in the repo: its cases are rebuilt on KS-01 and in scratch projects.

## 2. Ground rules

- R3 (generate, don't type: E372), R6, R32, R36, R39 (Check gets only the findings the entries name), R40, R42 and R43 (the format moves where a step changes what a file holds; the examples rebuilt), R45, R47.
- **Rules and built calls turned round, each by its entry:** R33 (loads and ratings are Simulate's alone: E338, E339; struck through in `docs/rules.md` with their numbers); v0.7 E4 and v0.8 E15 (a terminal's id in its box: E352); E337's *Columns* (E345: only *Rows*); E265 (Parts a tab of Equipment: E348). A field wire is still a field wire by where it's drawn; E353 adds plant that isn't in the panel.
- **Rules reworded or added to, each by its entry and in the PR that builds it** (the sweep of 14 Dec 2026; the old line struck through in `docs/rules.md`, never deleted): **R13** (a door device's text: its *Legend* where typed, E375); **R49** and **R12** (Design's fly-out on every view; the library read when *Parts*' *Library* opens: E348); **R41** gains two rows (a Text dragged freely, E357; Shift and a click steps a selector back in Simulate, E365, with its reason); **R9** has one exception by entry (a new contactor's 2 poles, E369); **R33**'s replacement takes the next number, R50.
- **Rules that stand, where an entry came near them:** R22 (E381's *Names* and E378's arrow are the screen's: a layout prints as it did, and there's no print tick); R23 (E363's poles by their number, E369's pole names held and not drawn); R26; R6 (a door device is one by its part: E378); R15, R19, R21 (E348); R31 (E376: a detail is its item's); R46 and R48 (E338's and E339's limits and E363's table can be held on the device; taken by hand).
- **A supply's tag still ends at the first part.** Nothing in this build carries a tag through an isolator or a fuse: that's E359, benched.
- **Three builds** (this plan's own, for this build only): one when each part's last step is merged or parked. Each as `CLAUDE.md`'s *Builds* says, with its own `qa-v0.8.<n>.md`.
- **A change log with each release, from here on** (ruled 12 Dec 2026): step 0 adds it.
- **A bug not yet seen failing is made to fail first** (E361, E371, E374 above all); one that can't be is parked with what was tried.
- **A stepped fly-out is for a set-up where each answer narrows the next** (a point, a channel, a plant, a part's device, a network); a short form stays a form (E350's *New supply*; ruled 13 Dec 2026).
- **R40 gains,** as the entries name them: E346's and E347's steps; E348's *Start from*, *Like these*, *Built in*; *Primary at*; *Normally closed main poles*; *Range*, *Separate AC and DC*; *Legend*; *Has its own legend plate*; *Mounting* and its three; *Names*; *Cut list*; *Export build pack…*; *Driven by* (a contact's, in place of *Driven by coil*, from E363) and a selector's positions table. *Changeover* (E291's) is struck.

## 2a. Read against the code

Written by the builder at step 0, before step 1: for each entry, where its code is at 0.8.212 and what was found, as the fifteenth's §2a. The entries' own pointers were read on 13 and 14 Dec 2026 and are a start, not a design. Known already:

- **E371.** `pdf.ts` looks for the file the moment the browser's process ends; the same project's plates PDF is made on Linux. On the user's PC every export fails (*stopped with code 0 without writing a file*). Cause not confirmed: found on CI's Windows job first.
- **E349.** `PlantPage.svelte` takes `designPick.plant` with no test for a module; `setPlantDesign`, `updateDesignPoint` and `deleteDesignPoint` don't refuse one (`addDesignPoint` does).
- **E351.** `DeviceProps.svelte`: the kind is saved only where there's a voltage (`dev.takes && setTakes(…)`).
- **E354.** `ops.ts`, `setConductorNumber`: locked only where it has a number. `renumber.ts` numbers every conductor, field wires too.
- **E358.** `pairLinkEnds` fills no colours; `fillColours` runs when a wire is drawn.
- **E360.** `showsColourByDefault`: prints where the feed's colour differs **or can't be told**, leg by leg.
- **E353.** `fieldEnd` (`wires.ts`): by a part's `zone`, never by `PlantItem.inPanel`.
- **E352.** `symbols.ts` about line 4516: with numbers hidden, the id goes in the box at the number's size.
- **E357.** `moveElements` snaps every part to whole units; a Text is a part.
- **E369.** *Main poles* already takes 1 to 4 for every function, starting at 3 (`symbols.ts`, line 1218, since the first milestone). The user hadn't tried a four pole one: a test, not a hunt.
- **E378.** A door device is one by its part's kind (`doorDevicePart`, `ga.ts`): lamp, push button, selector, handle. A device holds no mounting today.
- **E363.** A selector's device holds *Positions* and *Changeover* (`devices.ts`, E291); its part `pole1` to `pole4`.
- **E348.** The library is read in `DevicesWindow.svelte`, when it opens (R12).

**Where each entry's code is at 0.8.212** (read at step 0, PR 409: every name each entry points to was found in `src/`; the fixtures an entry touches are left out, as cases, not code). Each step reads its entries' code in full before building; what it finds that the entry didn't say goes in §6.

| Entry | Where |
|---|---|
| E371 | `server/app.ts`, `server/pdf.ts` |
| E349 | `core/design.ts`, `web/components/ChecksDialog.svelte`, `web/components/DesignView.svelte`, `web/components/PlantPage.svelte`, `web/editor.svelte.ts` |
| E351 | `web/components/DeviceProps.svelte` |
| E370 | `web/components/DeviceProps.svelte` |
| E354 | `core/locks.ts`, `core/ops.ts`, `core/renumber.ts`, `web/components/Props.svelte` |
| E358 | `core/legcolours.ts`, `core/ops.ts` |
| E360 | `core/feed.ts`, `core/wires.ts` |
| E356 | `core/wires.ts` |
| E353 | `core/ops.ts`, `core/schedules.ts`, `core/wires.ts` |
| E352 | `core/symbols.ts`, `core/terminals.ts` |
| E357 | `core/ops.ts`, `web/components/Canvas.svelte` |
| E367 | `core/ops.ts` |
| E366 | `core/ops.ts` |
| E364 | `core/symbols.ts` |
| E368 | `core/symbols.ts` |
| E365 | `core/sim.ts` (a selector's positions in the order it steps, about line 80; the click at about line 1044), `web/components/SimPanel.svelte` |
| E343 | `core/fields.ts`, `core/symbols.ts` |
| E345 | `core/annotations.ts`, `core/runs.ts`, `core/symbols.ts`, `web/components/Props.svelte` |
| E361 | `core/symbols.ts`, `web/components/Dockable.svelte`, `web/components/FloatBox.svelte`, `web/components/Props.svelte` |
| E380 | `web/components/Tiles.svelte`, `web/tiles.ts` |
| E369 | `core/symbols.ts` |
| E362 | `core/symbols.ts`, `core/xref.ts`, `web/components/Props.svelte` |
| E363 | `core/devices.ts`, `core/drives.ts`, `core/symbols.ts`, `core/xref.ts` |
| E372 | `core/model.ts`, `core/ops.ts`, `core/validate.ts` |
| E373 | `core/ga.ts` |
| E374 | `core/ga.ts` |
| E375 | `core/ga.ts`, `core/platemake.ts`, `core/model.ts` (a legend is read from the part's label today) |
| E376 | `core/ga.ts`, `core/model.ts`, `core/ops.ts`, `core/validate.ts` |
| E377 | `core/ga.ts`, `core/platemake.ts` |
| E378 | `core/ga.ts`, `core/devices.ts`, `core/model.ts` (a device's size; DIN rail placing in Layout) |
| E379 | `core/ga.ts`, `core/ops.ts`, `web/components/Canvas.svelte` (a rail's and a trunking's drag handles) |
| E381 | `core/ga.ts`, `web/components/Canvas.svelte`, `web/components/Props.svelte` (what a layout prints by a device) |
| E382 | `core/model.ts`, `core/ops.ts`, `core/validate.ts` |
| E383 | `core/model.ts`, `core/ops.ts`, `core/validate.ts`, `server/pdf.ts` |
| E340 | `core/design.ts`, `core/devices.ts`, `core/drives.ts`, `core/modules.ts`, `core/ops.ts`, `server/devices.ts`, `web/components/DeviceProps.svelte` |
| E341 | `core/checks.ts`, `core/conductors.ts`, `core/devices.ts`, `core/model.ts`, `core/points.ts`, `core/sim.ts`, `server/devices.ts` |
| E338 | `core/checks.ts`, `core/controllers.ts`, `core/devices.ts`, `core/equipment.ts`, `core/model.ts`, `core/modules.ts`, `core/simpanel.ts`, `core/supplyload.ts`, `server/devices.ts`, `server/mcp-tools.ts` |
| E339 | `core/controllers.ts`, `core/supplyload.ts` |
| E342 | `core/checks.ts`, `core/model.ts`, `core/ops.ts`, `core/symbols.ts`, `core/templates.ts` |
| E348 | `core/design.ts`, `web/components/ChecksDialog.svelte`, `web/components/ColourSelect.svelte`, `web/components/ControllerProps.svelte`, `web/components/ControllerView.svelte`, `web/components/DesignProps.svelte`, `web/components/DesignTemplatesDialog.svelte`, `web/components/DesignView.svelte`, `web/components/DevicesView.svelte`, `web/components/ExpectationsDialog.svelte`, `web/components/ImportPointsDialog.svelte`, `web/components/NeedsLine.svelte`, `web/components/NetworkView.svelte`, `web/components/PartPage.svelte`, `web/components/PlantList.svelte`, `web/components/PlantPage.svelte`, `web/components/PointPanel.svelte`, `web/components/Props.svelte`, `web/components/SchedulesDialog.svelte`, `web/components/ToDrawView.svelte` |
| E346 | `core/checks.ts`, `core/design.ts`, `web/components/ControllerView.svelte`, `web/components/DesignProps.svelte`, `web/components/PlantPage.svelte`, `web/components/PointPanel.svelte`, `web/components/PointTerminals.svelte` |
| E347 | `core/design.ts`, `core/interlocks.ts`, `core/points.ts`, `web/components/Conditions.svelte`, `web/components/DesignProps.svelte`, `web/components/ExpectationCard.svelte` |
| E350 | `web/components/ColourSelect.svelte`, `web/components/Modal.svelte`, `web/components/SuppliesDialog.svelte` |

**Where entries meet**

- **E371 before E383** (the build pack is a PDF export) and before either build's own check of exports.
- **E360 before E356:** fewer colours print, then the gap is set on what's left.
- **E351 with E370:** both are a device's *Takes*; one PR.
- **E366 before E363:** wires that survive a terminal's renaming come first.
- **E369 before E362 and E363:** a contactor's poles, then what's printed by its contacts.
- **E362 and E363** both add text by a contact: its coil's label (E362, a contact driven by a coil only) and its position's short code beside it (E363, a contact driven by a switch only). No contact has both.
- **E361 before E363:** E363 takes the selector's *Pole* lists away; E361's fix and its test are on lists that stay.
- **E365 and E363:** the click in Simulate is the switch's; from E363 its contacts on every sheet follow it.
- **E375 before E377, E381 and E383:** a legend's text, then where it's read.
- **E378 and E382 before E383.** **E375 before E381** (*Names* reads a legend). **E373 before E374** (a height that seems to do nothing may be the fit).
- **E353 and E354:** a wire to field plant becomes a field wire and keeps its number; one locked blank stays blank.
- **E340 and E341 before E346:** the point's *Sensor* step and a channel's *why not* come from them. **E338 and E339** with them: a channel's settings are in E348's Controller page.
- **E348 before E346, E347 and E350:** the frame, then what's in its fly-out; E350 takes E348's colour and cards. **E349** (Part A) is E348's rule for a pick, built first on today's views.
- **E351 and E370 before E348's part's device set-up:** *Takes* as they leave it.

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The plan, the list, `CLAUDE.md`, the change log's script and the publish job | None |
| **Part A** | | |
| 1 | E371 | None |
| 2 | E349 | None |
| 3 | E351, E370 | None (schedules where a device's *Takes* reads as a range: KS-01's case only) |
| 4 | E354, E358 | KS-01's new cases; any sheet where a link end's far leg takes its colour |
| 5 | E360, then E356 | Every sheet with wire colours printed: listed in §6 with the count before and after |
| 6 | E353 | Sheets with field plant drawn above a boundary or on a sheet without one: listed in §6 |
| 7 | E352 | Sheets with a view that hides its numbers |
| 8 | E357, E367, E366 | KS-01's cases |
| 9 | E364, E368, E365 | KS-01's cases; a timer with a wrapped label |
| 10 | E343, E345, E361, E380 | E345: a set's block where its rows change it |
| A | **Build A** | |
| **Part B** | | |
| 11 | E369, E362 | Sheets with main contacts driven by a labelled coil |
| 12a, 12b | E363: a contact driven by a switch; then the positions, the table and the cross-references | KS-01's new sheet; a selector of more than two positions gains its table |
| 13 | E372, E373, E374, E375, E376 | Layouts with a plate or a legend whose text didn't fit |
| 14 | E377, E378 | Layouts with a door device with a cut-out; an upright rail's devices |
| 15 | E379, E381 | None printed |
| 16 | E382 | KS-01's and CP-02's new sheet, where placed |
| 17 | E383 | None (a new export) |
| B | **Build B** | |
| **Part C** | | |
| 18 | E340, E341 | None (Check's findings; KS-01's cases) |
| 19 | E338, E339 | None |
| 20 | E342 | None |
| 21a, 21b, 21c | E348: the four views, the bar and each view's pick; lists and pages; the set-ups, the windows folded in, colours shown as colours | None printed |
| 22 | E346 | None |
| 23 | E347 | None |
| 24 | E350 | None |
| C | **Build C** | |

Twenty-eight PRs and three builds. A step split in two is a, b, and no more PRs than the table has but by a split noted in §6.

## 4. The steps

Each step: its entries as written; tests for its rules, a failing one first where it's a fix; KS-01's case in the PR that builds it; the specification, `docs/rules.md` (R40) and the benchmarks moved with it; entries ticked with the PR. Only what's particular is said here.

- **Step 0.** Bring in this plan and the list (E345 to E383). `CLAUDE.md` brought up to date: the sixteenth build, its plan, its three builds, the entries' count, the folder table (`design-v0.8.x16.md`; `kickoff-v0.8.x16.md` and `numbering-workshop.md` never brought in), and under *Builds*: **each release carries a change log**. A script, `scripts/changelog.ts`, reads the list for the entries ticked *Built: PR n* within the build's PRs and writes, under the release's first line: *Features*, *Tweaks*, *Fixes* (a line an entry: its number, its title, its PR), *Parked* with why, and any rule turned round. Titles only: no remarks, no names. The publish job puts it in the release's notes. Write §2a.
- **Step 1, E371.** First, CI's Windows job runs Ferrule's own command against KS-01 and shows the fault, or doesn't. Then one difference at a time (§2a). The failure's message carries the command. The way round opens what was asked for. CI's Windows job then makes a sheets, a network and a plates PDF each run. If it can't be made to fail on CI: build the wait for the file, `--no-proxy-server`, the message with its command and the right way round; say in §6 that the cause is unconfirmed; and ask the user for the command's result on his PC in the QA document.
- **Step 4, E354.** A wire locked with no number: decide in §6 whether the file's format moves (a `locked` conductor with no number may already be valid).
- **Step 5.** Count the colours printed on each example before and after; put the counts in §6.
- **Step 8, E366.** Before building: the table in §6 of every setting on every part that renames or removes a terminal, and what becomes of its wires.
- **Step 10, E361.** Parked if it can't be made to fail in a browser here; the QA document asks which browser and which lists.
- **Step 12, E363.** As ruled 14 Dec 2026: the switch drawn once with its head on its first pole; further contacts ordinary Contacts driven by it; nothing new for a contactor but its Properties saying so and Check's count. 12a moves the format.
- **Step 17, E383.** The pack reads the layouts and changes none. Its dimensions are made by a function of its own, tested on KS-01's backplate without a browser.
- **Step 18.** The format moves (a channel's capabilities on its device; a point's sensor kind). Every new finding E341 raises on the examples is listed in §6, and each is right or the check is wrong.
- **Step 19.** R33 is struck through in `docs/rules.md` with E338 and E339, and its replacement written as R50. The limits can be held on the module's device (R46).
- **Steps 13, 21.** R13 (step 13, E375), then R49 and R12 (step 21, E348) are struck through and reworded as their entries say.
- **Step 21, E348.** 21a: `DesignView`'s four views and bar, each view keeping its pick (E349's, carried over), nothing else moved. 21b: each view's list and page (type badges, cards, the plant's terminals still folded). 21c: the set-ups as steps, the windows folded in one at a time (each its own commit, so one can be backed out), the colour swatches. Looked at at 1920 × 1080 and in a 1280 window, in each theme, after each.
- **Steps 22 and 23.** In E348's fly-out. The old point panel and the Expectations window go only when their replacements pass their entries' *To look at*.

## 5. Built as drafted, to be judged in testing

*Part C's:* E348's fly-out beside the page from about 1460 px and over it below; Check in the fly-out's place; Schedules still a window; the order of each set-up's steps; E338's and E339's findings and what Simulate shows; E341's three checks on the examples (the plan's §6 lists every new finding they raise on CP-01, CP-02 and KS-01).

1. **E371:** whatever is built if the cause isn't confirmed on CI.
2. **E360:** a wire's colour once a sheet, on the leg with its number; none where it's its feed's colour.
3. **E353:** wires to field plant dashed, and still numbered.
4. **E362:** main contacts print their coil's label where their own is empty; no setting.
5. **E363:** the short code beside each pole (I, II, 0 + II), on the switch and on a contact apart alike; the table on the sheet, read only; the same table in Properties to set it. With it, the symbol follows the dots: closed in the rest position is drawn normally closed.
6. **E365:** a click turns back at the end; Shift-click the other way (Shift, not R41's Alt: say if it should be Alt).
7. **E373:** text that still won't fit is drawn, amber, with its line in Properties and Check.
8. **E378:** the three mountings (*Door* read from the part for a lamp, push button, selector and handle); the arrow on screen and in the build pack, not on a layout's print.
9. **E381:** *Names* is the screen's; print and PDF are with tags, always.
10. **E383:** the pages' order, and where each dimension is taken from.
11. **E369:** a new contactor's 2 poles (3 today).
12. **E338, E339:** their limits held on the module's device where it has them.

## 6. Changed during build

*(The builder's: each call, with its step and PR.)*

- **Step 0 (PR 409): the change log's kinds.** An entry's kind files it: *Feature* and *Missing* under *Features*, *Tweak* under *Tweaks*, *Fix*, *Bug* and *Docs* under *Fixes* (the first word decides: *Fix and tweak* is a fix; a fixture or a test case goes under *Tweaks*). *Parked* takes the bullets in this section that start `**Parked` (so a parked entry is written here as `- **Parked: E361** (step 10, PR n): why.`), and *Rules turned round* takes each built entry that says *Turns round R<n>*. The job reads from the last release's tag, so Build A's log also holds E344 (PR 408), built after 0.8.211.
- **Step 0 and step 1 (PRs 409, 411): the folder's later word.** The plan and the list were swept in the folder at 06:28 on 14 Dec 2026, after step 0 had brought them in (E362 with no setting; E363's poles by number and its table; E369's four poles a test; R13, R49, R12, R41 and R50). Step 1's PR brings both in again, the list as the folder has it and this plan with §2a's table and this section kept.

- **Step 1 (PR 411; PR 410, a draft opened to see the fault on CI first and closed, since a draft can't be made ready without GraphQL): E371's cause isn't confirmed.** Made to fail first twice. **On CI's Windows job** (Edge, the built exe, KS-01): the sheets (28 pages), the network diagram (1) and the label plates (25) all made their PDFs, before any fix, so the fault isn't the runner's. **In a test** (`src/server/pdf.test.ts`), a browser that ends with code 0 and writes its file a second later gave your message word for word (*… stopped with code 0 without writing a file*). Built as the plan's step 1 says: the file waited for until it's there and has stopped growing (the time left, and no more than 30 s after the browser ends); `--no-proxy-server`; the message says what it was making and carries the command in full, with *Copy command*; *Print → Save as PDF* opens the plates' or the network's print view where that was asked for. The smoke test now makes all three PDFs from KS-01 in the built exe on Windows and Linux. **Whether the wait was the cause on your PC** is for Build A's QA: if it still fails, the window now shows the command to run by hand.

- **Step 2 (PR 412): E349, Controller's own op for a channel.** Controller set a channel's signal through `updateDesignPoint`, the op the entry has refuse a module; so Controller has its own, `updateChannel` (a module only, the same edit), and v0.5's adapter test (`v05step8.test.ts`), which set an adapter's point by Equipment's op, now sets it by Controller's. Each view's pick is kept by one change in the editor (`designPick` the showing view's), so nothing that sets a pick moved.

- **Step 3 (PR 413): E351 and E370 as built.** The order of a kind and a voltage is in two pure functions (`editTakes`, `editGives`, tested), the boxes holding a kind picked first until the voltage is typed. *Range* and *Separate AC and DC* are small ticks under *Takes*; *Range* ticked with no top yet shows its *to* box, empty. A top not over the bottom isn't held. A range's plain *Either* reads *AC/DC*; one voltage's still reads *AC or DC*, as before, so no schedule moves but KS-01's. **KS-01's case:** sheet 17's TIMED B timer device is now *Timer relay 12-240 V, interval*, taking 12 to 240 V Either: no *takes* finding on its 24 V, and Check's *loads don't say* count goes from 50 to 49 (the snapshot moved with it). The file holds a range as optional fields of *Takes*: nothing it must hold changed, so the format doesn't move.

- **Step 4 (PR 414): E354.** A locked blank wire is a conductor `locked` with `number` empty: the file already held that, so the format doesn't move. `keepsNumber` keeps it, Renumber gives it no place, `wireMarkers` makes none for it. **A part's *Tag fixed*** had the same fault (ticked with no tag, nothing held; Renumber numbers it all the same): its box is greyed until there's a tag, so it never shows what isn't held. Parts aren't locked blank: a part with no tag is numbered. **KS-01's cases for E354 and E358 are a new last sheet, 29, *Locked blank, a link's colour*,** not on *Numbers* and *Field wires and colour*: both are full, and a last sheet moves nothing before it (every KS-01 sheet's *n of 29* moves, and Check's counts by its three parts).
- **Step 4 (PR 414): E358, what joins legs after they're drawn.** Looked for: `pairLinkEnds` is the only place two legs are joined after both were drawn (linking a contact to its coil joins no wires; a part dropped onto a wire already fills, `ops.ts`; deleting a link end is E367's). Joining fills the *Auto* legs with no colour, as drawing would; parting refollows (E92). **The test of *Auto* against the drawing** over the five fixtures: CP-01 had five legs across its link ends drawn other than Properties' *Auto* before; now none. **CP-01 sheets 8, 26, 28 and 29 move**: legs through link ends take the colour across them. **To look at: sheet 28's FAULT legs now read Wh where they read Pk.** White reaches them across the link, which is what Properties already said. Say if pink was meant: it would be set by hand.
- **Step 4 (PR 414), a call for you: KS-01 sheet 16's four legs.** The three poles from the 24 V rail into UPPER, and SLIDE's feed, are drawn red (filled from the rail before the legs past them were set orange by hand), while Properties says *Auto · none*, as two colours reach them. The two rules disagree: a refill fills from rails first (E92), Properties weighs a rail and a leg set by hand alike. Left as it is and pinned in the test; to rule: should Properties give a rail first (they'd read *Auto · Rd*), or should they be none?

- **Step 5 (PR 415): E360, colours printed, before and after** (by default, every schematic sheet): **CP-01 141 → 93, DB-01 1 → 0, CP-02 170 → 56, BMS-01 64 → 34, KS-01 39 → 12.** A colour prints once a *run* a sheet: the legs of one colour joined at their ends through tees, terminals, poles and link ends (`colourRuns`, from the colour graph Properties' *Auto* uses), on the leg its number's on, else the first, and none where a block, rail or arrow of that colour is on the run. Two of v0.6's colour tests (`v06step4.test.ts`) held the old every-leg printing and now hold the new. **Sheets that move:** every one where a colour printed on more than one leg: BMS-01 1, 3, 4, 5, 7, 8; CP-01 8, 10, 12 to 20, 26, 28, 29; CP-02 2, 7 to 12, 14, 20 to 30; DB-01 11; KS-01 1, 3, 9, 10, 14, 20, 25, 29.
- **Step 5 (PR 415): E356, the gap is one line of the other text** (its own height, about 1.7 mm for a 2.3 mm number), above and below, against labels placed before it on the sheet; only for a label placed by itself, and where nowhere on the wire has it, the nearest clear place as before. **KS-01's cases for E360 and E356 are on sheet 29 too** (a brown rail, three drops and a tee; SIDE's two poles' wires side by side), as step 4's were: *Field wires and colour* and *Wire text* are full.

- **Step 6 (PR 416): E353.** A plant view carries `pfield` (set by `syncPlantViews` for plant, not a module, that isn't *In the panel*), read by `fieldEnd`; `setPlantDesign` resyncs on *In the panel*. Such a view is out of the panel for `isFieldLink` too, so a wire straight from a module to field plant stays one conductor (nine older tests drew exactly that and caught it; a tenth, v0.7's E26 colour through a *Through* point, now ticks its meter *In the panel*, since field plant's wires take no colour by themselves). **Sheets that move:** KS-01 5 (M5-34's wires from its module, dashed now; Check's two *no colour* warnings for them go, as a field core needs none) and 29 (its case, OUT and IN; IN's two uncoloured panel wires gain that warning). No other example has field plant wired above a boundary or on a sheet with none.

- **Step 7 (PR 417): E352.** No example or KS-01 sheet hid its numbers, so no print moved but KS-01 29's new case (*METERS*: a meter's view shown and its twin hidden, COM1, L and a terminal with none, on the top edge; the view's other edges use the same code, read in the test). v0.7's and v0.8 E15's tests of the id in the box (`v07step3`, `v08step2`) now hold E352's rule. *To look at* asks for all four edges on *Plant and module views*: the case is on sheet 29 with the others, top edge only, as a view's edges are drawn by one rule.

- **Step 8 (PR 418): the table E366 asked for, from the code** (every setting of every part tried in turn, terminals compared by name and place): **renamed in place, wires carried:** a contact's *Contact* (NO → NC: 13-14 → 21-22; changeover: 13 → 14), a push button's *Pole 1* (NO → NC: 13-14 → 11-12), a selector's pole (*NC in I*: 13-14 → 11-12) and its *Changeover* (13 → 14). **Gone, wire left with a free end (a link end) where the terminal was:** an isolator's *Main poles* made fewer, a plug and socket's *Ways* 2 → 1, a motor's *Phases* 3 → 1, a rail's or busbar's *Length* made shorter or *Draws as: feed*. A coil's kind, a timer's function and a lamp's colour rename none. **Every wire on the part is carried by place, not only those whose name went:** a changeover's 14 (top) is NO's 13, and its 11 (bottom) NO's 14, so a wire keeping its name 14 would have moved with the name to the bottom; by place it stays at the top, on 13. Where a terminal's place is gone it falls back to its name, then a free end. v0.8 E76's two contact cases (`v08x3step3b.test.ts`) and A27's *goes when its wire does* (`v05step7.test.ts`) now hold E366 and E367; v0.4.x's stamping test takes its link ends off with `deleteElements`. E369's four poles and E363's poles go through the same carry when they're built.
- **Step 8 (PR 418): E357, E367 as built.** A Text by itself is held to a hundredth and nudged by the arrows in half units (*as they nudge a label*: a label has no nudge, so half a unit, its fine step); dragged with a symbol, whole units. R41 is struck through and reworded with it in `docs/rules.md`. **E367:** a wire deleted leaves its link end; deleting a part still takes a link end left with no wire (A27), as before: the entry names only a wire. Check: *Sheet n: a link end has no wire* (the finding E367 names). **KS-01:** E357, E366 and E367 are things done with the mouse, not things drawn: their cases are the tests (`x16step8.test.ts`), and nothing on a KS-01 sheet changes.

- **Step 9 (PR 419): E364, E368, E365.** *Primary at* moves the transformer's terminals; with E366, its wires stay where they're drawn and simply change names, so turning a transformer fed from below is one pick. *T… looks fed backwards* is CK-99: another supply on the secondary and none on the primary, and the distributions its primary's side would say *nothing supplies* are left out. A timer's line is a rating-like text (`rating: true`), placed under the label's wrapped lines; dragging it starts from the label's offset where it followed the label. **KS-01's cases are a new last sheet, 30, *From below, a timer's line*** (sheets 29 and *Supplies* full): a transformer fed from below onto two local rails named L24 and L0 (not a supply of their own: a new supply grew sheet 7's wire-sizes table off the sheet); POS1 ESTABLISHED wrapped; ENABLE's line dragged. Check's counts move by its parts, its two timers *have no contacts* and its two rails *are on no supply* (both said, as they are). Every KS-01 sheet's *n of 30* moves. **R41** gains E365's Shift+click (struck through and reworded, after E357's). **E365's first step:** a selector not yet stepped goes from 0 to I first, as it always has, then on along its face (I, 0, II, 0, I), so v0.2.1's, v0.5's and the audit's selector tests, which clicked I then II, now click I, 0, II, and CP-02's hand-off-auto test goes Hand, Off, Auto. Sheet 30's mains rails are on L and N with no incomer of their own (a second incomer on them is two sources on one conductor, a short in Simulate, which E174's test caught); FROM BELOW has the 230/24 V device (E118's test lists the transformers with none). E124's and E152's tests now leave out sheet 30's local rails, which are on no supply.
- **Step 10 (PR 420): E343, E345, E380.** *places* gives the tag and its places in brackets, as the view's tag line, and the tag alone for plant drawn nowhere; KS-01's Fields note uses the one code and reads as before. *Rows* replaces *Columns*: a whole number from 1, no top (a set past a few hundred is its own concern), empty 12, shown as the box's placeholder; the file's `list` now holds rows, so `FORMAT_VERSION` moves to 73. KS-01's VAV block is at three rows and draws as before. A tiled Place parts stays off a layout, greyed with *Pick a layout to place on* above its own lists and inert; a floating one still closes (A59), as the entry speaks only of the tile. No print picture moves (a first set taken while the suite ran showed sheet 13's X0 strip shifted; built again it's the same as step 9's, every time).
- **Step 11 (PR 421): E369, E362.** A four pole contactor already drew, wired and placed; the test of it found nothing to fix. *Normally closed main poles* is a contactor's setting (0 to its poles), its last poles named R1-R2, R3-R4, drawn as closed contacts with the contactor's arc kept, made with the coil off in Simulate; the device's field of that name (in Devices for a contactor) is compared by Check on the coil's main contacts: *Normally closed main poles drawn n, its device, … has m*. **A new one's poles:** "last set" is read as the last isolator of that function in the project, sheets in order (nothing kept besides the drawing), 2 where there's none. The palette places an *Isolator*, so a contactor is made by changing *Function*: that change brings the poles last set for the new function, only while the part has no wire (a wired one keeps its poles, and its wires). The fixtures' scripts are unchanged (they give their poles). **E362's prints:** only KS-01 sheet 1 has main contacts driven by a labelled coil (K1-30 now prints RUN); CP-01, DB-01, CP-02 and BMS-01 have none. **KS-01 sheet 8** gains Q8-31's two main contacts under its 0 V rail, unwired (three poles printing CONTACTOR; four, the last two closed, printing OWN LABEL), a line on its note, and Q8-31's table two *Main* rows.
- **Step 12 (PRs 422, 423): E363.** Split as the plan has it, but by layer: 12a the core (driven by a switch, the positions table as `made`, its table on the sheet, its device, Check, the fixtures and format 74), 12b its Properties and Devices, the specification and the tick. **The model:** a selector's poles are one `made` param (`1;0,2`), a pole's positions by Simulate's index; a pole made in its rest position (0, or 1 on a 4 position) is normally closed (*n*1/*n*2), otherwise open (*n*3/*n*4). *Changeover* goes with *Pole 1* to *Pole 4*'s lists, from the part and the device: a selector no longer flips (only a changeover flipped it). A contact apart keeps its own `made` and is NO or NC by it; changing either carries its wires (E366). **Codes:** beside each pole where a terminal number would be (a closed pole's further right, clear of its fixed contact); *0 + II* with its spaces, which on poles 3 apart can reach the next pole: looked at on KS-01 and found clear. **The legend** gives each position's code and its name (*I MAINS · 0 OFF · II GEN*), a code alone where there's no name; in Simulate the one it's in is boxed, as before. **The table on the sheet**: `table`, ticked by `addElement` where a new selector has more than two positions. A push button drives contacts apart too, as the entry says, with a coil's kind of table (a row a contact apart). **Its device:** *Poles* on a selector's or push button's device now count its contacts on it and apart (Check's), no longer a setting it gives the part; its *Positions table* is edited as a grid in Devices (the empty last row adds a pole). **Check's count for a contactor** now takes its NC auxiliaries too (it counted NO only); no fixture's findings moved by it. **CP-02:** each hand-off-auto is two poles fed together, I to Hand and II to Auto, unflipped (wired top to bottom), and **its positions table left off** (`table: false`): on sheets 7 to 12 the tables sat over the links to the BMS. HP-02's heating or cooling selector is a pole closed in 0 to heating and one open in I to cooling. CP-02's info notes: *wire 11-38's number sits on a wire* became *wire 12-29's*. **KS-01:** sheet 31, *Contacts of a switch* (every sheet's *n of 31* moves); SOURCE's contacts apart are on sheet 30 under its note, **unwired** (Check: *S# isn't connected*, twice): wired between its local rails, their lamps' numbers sat on ENABLE's and a lamp's labels.
- **Step 12, a call for you: CP-02's hand-off-autos without their table.** Say if they should show it (it's ticked by default past two positions); the sheets would need room made beside each one.
- **Step 13 (PR 424): E372 to E376.** **E372** was built already (the tag given and never reused since E1, a read-only box): what was wrong was that it looked like a box to type in; it's now a line, *Tag: LP3 (given, never reused)*, and Check says two plates with one tag (CK-100). **E374, made to fail first:** on a layout every plate line was drawn at no less than 1.8 mm on paper, so at 1:3.5 a 3, 5 or 8 mm line all drew at 1.8: the floor was what hid the heights. **Plate words are now drawn to scale on a layout, under 1.8 mm on paper where the layout is small** (a 5 mm line prints 1.4 mm at 1:3.5), and its tag is no longer drawn in their place: a call for you below. **E373:** a plate's typed lines wrap at their spaces to its room (inside its holes, past its symbol: the room Check has judged by since E312), each piece at its line's height; still too big, it's drawn as it is, amber on screen and black in print, and said in Properties, in Check (CK-94, now after wrapping, saying what it needs and what would fit) and in the export's note for the plate. A door device's legend was already sized to its words (it grows), so it's never too big; at a small scale its words were drawn only where 1.8 mm on paper allowed (E184), and that stands: the legends on KS-01's sheet 21 and CP-01's doors have their words. **E375:** *Legend* under *Label* for a lamp, push button and selector; `doorLegendText` reads it, so the door, a detail, a selector's plate and the export follow. **E376:** a detail made by a click keeps `around` (the format moves to 75); moved with its item it stays its, moved alone or sized it's its own. **KS-01 sheet 21:** under the symbols, BUS ENERGISED (wraps), UNINTERRUPTIBLE (too big, amber), three plates at 3, 5 and 8 mm with second lines half that, and WIDENED made wider after its detail G (its frame on sheet 24 wider with it); MAIN CONTROL PANEL, too small since v0.8.x12, now wraps to three lines and is drawn amber where its tag stood; AVAILABLE, sheet 31's lamp labelled POS2 SUPPLY AVAILABLE, at the top right. FILTERS's detail is its plate's too.
- **Step 13, a call for you: plate words to scale under 1.8 mm.** On a layout at 1:3.5 a 5 mm engraving prints 1.4 mm, and the plates' symbols' words are smaller than they were. Say if a layout should keep 1.8 mm as its least (every line then drawn larger by the same factor, which shows the heights against each other but not the plate as made), or if its tag should stand for words this small, as before.
- **Steps 13 and 14 (PRs 424, 425), their print pictures:** a corner of one wire at a hand-off-auto's junction on CP-02 (sheet 12 at step 13, sheet 11 at step 14) settles one way or the other from one build to the next: it isn't these steps' (they touch no schematic), and looks like a tie in routing broken by the parts' ids, which are new each build. Left for the numbering workshop's look at routing; said here so the diff isn't read as theirs.
- **Step 14 (PR 425): E377, E378.** **E377:** the knob, lens or cap is drawn at the cut-out's size, never larger than the face, so a 22 mm device with its 22.3 mm cut-out draws as before; a face larger than its cut-out is outlined. *Has its own legend plate* is on the device (lamps, push buttons, selectors), with the cut-out. **E378:** *Mounting* is on the device; a lamp's, push button's or selector's reads *Door*, not set. *Door* for another kind is kept and shown, and does nothing more yet: Place parts still offers it by its part (a call below). A device on an upright rail is stored turned (`upright` on the item, its sizes changed over): placing works out the rail's places as on a level rail with the sheet turned about its diagonal, so pushing along, closing up and the rest are one rule. *Close up* and the arrow keys still work along level rails only. Each device's arrow is drawn on screen and hidden in a layout's print; the build pack (E383, step 17) draws it. **KS-01 sheet 13:** an upright rail at the top beside Q10-16 with K8-8 and K8-54 on it, turned. T30-21's transformer's device says *Backplate*, but it isn't placed: no room on the plate clear of the older cases' tests (E115's handle placed again, E287's new runs); E378's test places it on a scratch copy. **Sheet 21:** SOURCE, a 64 mm cam switch with a 30 mm cut-out and its own plate, top right.
- **Step 14, a call for you: *Mounting: Door* for another kind of device.** Kept and shown; should Place parts then offer it on a door sheet (it offers what's a door device by its part today)?
- **Step 15 (PR 426): E379, E381.** **E379:** a second handle at a rail's or trunking's start, in the sheet's own view (not yet through a detail's frame, where the far handle is as before); pulled, it changes the start and the length together, so nothing on the rail moves. **E381:** *Names* is the editor's, as colour check is, **kept for the project on this computer** (in the browser's storage by the project's id) rather than in the file: it's how the screen shows it, and the file's format doesn't move for it. Print and PDF draw without it. A door device keeps its text either way; text typed on a device without a part (its *Tag*) is shown either way.
- **Step 16 (PR 427): E382.** The cut list is worked out, nothing stored: by section and length, a row each, its pieces' numbers as ranges (*13–14*), then a total a section. Trunking's section is its width across (Ferrule keeps no depth for trunking: a call below); an earth bar's is its thread and ways, its length as it's made. A piece's number is drawn on the layout **on screen only**, so no layout's print moves for it. **New sheets:** KS-01 sheet 32, *Cut list*, with a note; CP-02 sheet 34, *Cut list* (every CP-02 sheet's *n of 34* moves). KS-01 gains two 150 mm rails inside the door (sheet 22) so two of one length are counted together.
- **Step 16, a call for you: trunking's depth.** The cut list says a run by its width (*Trunking 40 mm wide*). Say if trunking should carry a depth (40 × 60), set in its Properties, for the list and the bill of materials.
- **Step 17 (PR 428): E383.** The build pack is worked out from the layouts each time, nothing stored, and no layout sheet moves for it. Its pages are the entry's order; a rail's parts are a page a rail where a layout has more than three rails with parts on them, else one *On the rails* page. **What counts as on a rail** is the layout's own rail row (E195: a device whose middle is on the rail's centre line); anything else, and a device whose *Mounting* is *Backplate*, is *Screwed to the plate*. A rail is placed below the trunking over it where there is one, else from the plate's edges; a figure can be negative where a layout's part runs past the plate's edge (KS-01's runs do). A list is two columns of nine lines; a longer one carries on, on a page of its own with *(continued)* and the same drawing (CP-02's door runs to four pages of cut-outs). A plate's fields are filled in. **Dimensions drawn on a layout aren't shown on the pack**, and there's no tick yet to show them: the entry's *unless ticked* has no switch to hang on, so I left it for testing. The smoke test adds CP-02 and exports its pack as well as KS-01's.
- **Step 17, a call for you: CP-02's controller.** Its modules sit on rail 1 but not centred on it (their tops line up, not their middles), so the pack lists them under *Screwed to the plate*. Say if a part over a rail at all should count as on it for the pack, or if CP-02's controller should be moved onto its rail's centre.
- **Seen in step 17's print pictures, not of this build: CP-02's cover.** Its *Wire sizes* table has grown (the UPS's and the 24 V supplies' rows, and the two rows kept by hand) down over the *Rails* and *Construction notes* text under it. It's the same in every print set back to 0.8.212, so it isn't from this build, and fixtures change only where an entry forces it: log an entry if you want the notes moved below the table.
- **Parked: E361** (step 10, PR 420): not made to fail. In Chrome 158 here, headless and headed (on a virtual screen), with Properties floating and a part's list open, a click on Properties' blank space closed the list (`:open` false after it) and so did Esc. Nothing in Ferrule takes the click (the window's capture handler only blurs a text box). The QA asks which browser you test in (Edge's app window?), which list, Properties docked or floating, and where you clicked; with that it's built in the next build it can be made to fail in.

## 7. What follows

The seventeenth fix build: what testing these three builds finds. E359 when the numbering is ruled. Round one closes on the user's word.
