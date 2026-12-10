# Ferrule v0.8.x10: the plan for the tenth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Nine fix builds followed, the ninth on 8 and 9 December (`design-v0.8.x9.md`, PRs 321 to 337, build 0.8.141). **This plan is the tenth:** E234 to E267, raised by the user on 9 December testing build 0.8.141 and talking through what it showed, ruled the same evening.

**32 entries to build** (E249 and E256 are withdrawn; E246 and E258 are done by others and ticked with them), **in two halves.**

**Fixes and tweaks:**

- **Speed:** an edit holds a full sheet up for half a second and more (E234). **Built first, in a PR of its own.**
- **Wire text:** a number on its wire's left or along it, never the right, and settable (E238); the colour under its number where there's no room over it (E239); a link end's *Label width* (E235); a wire straight from an incoming supply is a field core (E261).
- **Drawing:** a plant view's side terminals at its bottom edge (E245), its *Text width* written down and *Delete* (E248), a feed's wire point on the terminals' grid (E250), *Generic* read from the device (E247).
- **Simulate:** a rail with nothing wired to it lit by its line (E244), a door selector turning to its position (E255), *This sheet* on a door sheet (E259).
- **Layout:** a DIN rail is 35 mm (E251), rails and trunking under devices (E252), a rail moves what's on it (E253), distances kept through a detail (E257), a legend's box (E243), an earth bar from its hole size and count (E254).
- **Keys and hints:** mouse actions in the hint box, the right key named, *R* only where a part turns (E236); Ctrl+click on a picked part (E237).

**The interface:**

- **Colours:** one palette, dark a theme of its own, Solarized Light and Dark (E260, taking in E258).
- **Toasts and Check:** a card over the hint box, gone by itself (E240); only errors toast (E241); *New* is since Check was last open, each finding listed once (E242).
- **Devices:** a plant device has terminals, and giving it to a plant brings them (E267); a lamp's device can set its colour (E264); the Devices window as a list and a page, devices made, copied and deleted in it (E266).
- **Design:** *Equipment*, plant and parts in one view, in place of the Plant and Devices views (E265, taking in E246); the views drawn as tabs (E263); *To draw* a window from Draft and Design, Draft's *Plant* window gone (E262).

**The user's QA of 0.8.141 stops here.** It isn't carried on: this build's QA starts from scratch (§4, step 11).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/rules.md`: the standing rules, R1 to R45. Each is cited by its number.
3. `docs/enhancements-v0.8.md`: the list, 267 entries. Read the head's bullet *Found testing build 0.8.141*, then E234 to E267, every one, before step 1.
4. `docs/functional-specification.md`: what build 0.8.141 does.
5. `design-v0.8.x9.md` §6: what the ninth build decided.
6. In the folder, staged to look at and never brought into the repo: `next-session.md` (what's still to rule) and `e234-trial.patch` (step 1's trial).

**There are mock-ups, on a design canvas, not in the folder:** *Ferrule mock-ups: Design views and toasts*, its last row, *Agreed 9 Dec: to verify against*: Equipment on Plant, Equipment on Parts, the Devices window, and the To draw window, drawn in dark (its pairing window was dropped: E267). The session can't be counted on to open it, so **each entry says in words everything its board shows**, and the entry is what's built. Where the user gives pictures of the boards, they're staged to look at and never brought into the repo. Toast B is on the same canvas, its *Toasts* board.

**Each entry names where its code is, as read at 0.8.141.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **The rules stand** (`docs/rules.md`). This build adds to them and turns round rulings that aren't numbered rules; a step that finds it must turn a numbered rule round stops that PR and says so in §6.
  - **New rules, written into `docs/rules.md` in the PR that builds each:**
    - *With a device, the device's data governs a part; with none, what Draft sets stands* (E264's lamp colour, E247's *Generic*, E267's terminals). Under B, beside R14.
    - *A plant never changes a device. A device is changed in the Devices window; a plant out of step takes its device's, by hand* (E267, E266). Under B, beside R12.
    - *The interface's colours come from the palette; a component's style writes none in place. The sheet isn't themed* (E260). Under G.
  - **R40 gains names:** *Equipment*; *New system*, *New plant*, *New point*; *Plant* and *Parts* (Equipment's lists); *Auto*, *Across*, *Along* (a wire's *Number*); *Take the device's*; *To draw*; *Light*, *Dark*, *Solarized Light*, *Solarized Dark*.
  - **Rulings turned round, none of them a numbered rule:** E139's *Generic* tick (E247); E211's toast for a warning (E241); E210's stay-until-the-next-edit for Check's toast (E240); E212's finding shown under *New* and in its group, and *new* meaning since the last edit (E242); E226's and E192's middle-on-the-plate test (E243); E229's three times the thread (E254); E223's call that a selector's knob isn't drawn at its position (E255); E220's right of the wire as a place for a number (E238); v0.5 A67's Plant window in Draft and A70's Devices view (E262, E265).
- **This build is E234 to E267, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E12, E18, E19 beyond its feed, E20, E21, E23. Nor E6, E3, E110, E168, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **E234 is seen slow before it's fixed,** timed in a browser on CP-02 sheet 12, and timed again after. The times go in §6.
- **A bug is seen failing before it's fixed:** E244 on CP-02 sheet 3; E237, E245, E250, E252 and E257 on KS-01; E238's `99-99A` on three poles on a KS-01 case made for it. One that can't be made to fail is parked, with what was tried in §6.
- **One drawing, in black and white** (R22). E260 themes the interface only: paper, ink, Colour check's and Simulate's colours are the drawing's and don't change. Prints must not move for step 7; the pixel-diff proves it.
- **Red is a fault, amber a warning** (R36), in every theme.
- **Nothing moves by itself; it's offered** (R31). E253's kit moves because the user moved its rail. E267 overwrites a plant's terminals only when the user gives it a device or presses *Take the device's*; a toast says what was done.
- **Nothing syncs by itself** (R12). A plant keeps its own terminals once given; its device line says when they differ.
- **Check gets no finding the list doesn't ask for** (R39). E261 must add none. E267's point short of a terminal is the finding there today.
- **No Help window** (R21). E236's rows are in E206's one table.
- **Simulate changes nothing outside Simulate** (R32). E255's knob and E244's rails are Simulate's drawing only.
- **Plant and modules share one piece of code** (R8) wherever an entry covers both: E245, E248 and E262's lines. A module's model carrying its points is left as it is; a plant device carries none (ruled).
- **Nothing is dropped by the new views.** Everything Design's Plant table, its Devices view, Draft's Plant window and the Devices window's Project tab do today is still done somewhere after steps 9 and 10. Each of those PRs lists, in §6, every action and column of what it replaces and where it now is.
- **`docs/rules.md` is the repo's.** It's synced out to the folder and never brought in from it.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is parked, the reason in §6, and the build carries on with what doesn't depend on it.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **No professional references,** and no links to chats or sessions in the repo.

## 2a. What was read before this plan, and what wasn't

Read or run at 0.8.141 while the entries were logged (9 Dec 2026):

- **E234.** Run in a headless browser on CP-02 sheet 12, one lamp nudged. 0.5 to 0.7 s an edit, then two pauses of about 0.08 s. About 0.48 s is `withElementIndex` work in the redraw: `elementTexts` (`tags.ts`) calls `wireLabelOf` for each link end, which calls `legLabels` for the whole sheet and `earthConductors` for the whole project, in three passes (`Canvas.svelte` geoms, `Sheet.svelte`, `wireroom.ts` `obstacles`), all read through the reactive project. About 0.2 s is three snapshots (`apply`, `saveNow`, `runCheck`). The core edit itself (clone, route, `refreshConductors`, the GA syncs) is about 25 ms; `checkProject` is 385 ms but in its worker. `e234-trial.patch` memoises `legLabels` and `earthConductors` beside E84's index: the redraw's text goes to 0.17 s, the pause to 0.26 to 0.42 s. Hovering gave one 86 ms task in sixty moves.
- **E237.** `Canvas.svelte`, the press on a part: with `select-add` held, a picked part is filtered out of the selection on the press, before any drag.
- **E238, E239.** `wireroom.ts` (`sheetWireTexts`, `WIRE_CLEAR`), `wires.ts` (`labelAround`, `wireTexts`): left, else right, else along, by `room`.
- **E240 to E242.** `editor.svelte.ts`: `gotFindings` compares the list after an edit with the one before; `newFindings` is replaced on each edit's check; a toast with an action stays until `edits` moves. `ChecksDialog.svelte` lists `fresh` and then every group in full.
- **E243.** `ga.ts` `plateUnder`: the item's centre inside a label plate.
- **E244.** Run on CP-02: FCCT and PCCT rails on sheets 3 to 8 and 13 have no conductor on them (nothing wired), while sheet 2's are on conductors 9 and 10. A rail's glow follows a conductor.
- **E246.** `editor.svelte.ts` `goToDevice`: `showDevice("")` (Design's Devices view) and `open.devices`.
- **E247.** `DesignProps.svelte`: the tick writes `plant.generic`. `symbols.ts`: a view prints its description, `maker` and `pinfo`.
- **E249.** Withdrawn. `ops.ts` fills `pinfo` from the plant's `info`; the box takes its text on `change`, as you click out.
- **E251, E254.** `GaProps.svelte`: a rail's width is a typed box; an earth bar has width and thickness boxes; `thick` is read only by the bill of materials (`schedules.ts`). `model.ts` `EARTH_BAR` is 345 × 15 × 5, 20 points, M5.
- **E253.** `ops.ts` `moveGaItems` moves only the ids given.
- **E254's M10 pitch,** checked by a script: *(ways + 2) × 37 mm* taken up to the kit table's stock lengths gives that table for every even count from 4 to 30. The M6 figures are the threaded bar sheet's: 25 mm centres, 15 to 32 mm wide, 5 thick.
- **E256.** Withdrawn. `sim.ts`'s backup rule needs one source's + and − across an input, in E174's code and E214's alike.
- **E258, E260.** `style.css`: dark is `filter: invert(1) hue-rotate(180deg) contrast(0.82)` on a list of panels, with pictures turned back; `.hints` isn't on the list. Counted: 792 colours written in place across 68 component files and `style.css`, 184 different, the top 25 making 546 of the uses; about 120 are in `Canvas.svelte`, `Sheet.svelte`, `GaLayer.svelte` and `ElementView.svelte`.
- **E259.** `Canvas.svelte` `doorInputs`: a door-front sheet's devices and those seen through a frame, each with its schematic part.
- **E261.** `wires.ts` `isFieldWire`: `seg.field` if set, else an end in the external zone or on a boundary terminal's field side. An incoming supply above the boundary gives a panel wire.
- **E262.** `ToDrawView.svelte` (Design's view: plant and modules not on a sheet, then those drawn) and `PlantDialog.svelte` (Draft's window).
- **E264.** `ga.ts`: a door lamp's code is the lamp's `params.colour`; a push button's is its device's.
- **E265.** `design.ts`: `addSystem`, `renameSystem`, `moveSystem`, `deleteSystem` (its plant stays, with no system). `DesignProps.svelte`: a system is renamed, moved and deleted from Properties, with its heading picked.
- **E267.** `devices.ts`: a module's model already holds `terminals`, `pins` and points; a plant's device holds none.

**Not read, to be read by their steps:** E235 (where a link end's label is drawn), E236's full set of double-clicks (four were found in `onDblClick`), E245 and E250 (the geometry), E248, E255, E257, E263, E266 (the window's present layout beyond its screenshot).

## 3. The order of work

One step, one PR, but where a step lists parts (a, b, c): each part is a PR. The version moves on by one a PR; `main` stands at 0.8.141, so step 0 is 0.8.142.

| Step | Entries | Format | What may move on a print |
|---|---|---|---|
| 0 | The list, this plan, `CLAUDE.md` | no | nothing |
| 1 | E234 | no | nothing: the pixel-diff proves it |
| 2 | (a) E238, E272, E271, E235 (E239, E269 withdrawn); (b) E261, E268, E270, E273 | yes (a) | every upright number and every colour (E272), numbers at 2.3 mm; a link end's wrapped label; every incomer's wires; colours where a wire's feed has the same; numbers on wires into terminals of the same number |
| 3 | E245, E248, E250, E247 | yes (E247) | plant views with side terminals; names written down with a width set; feeds under terminals; every plant view's maker line |
| 4 | E244, E255, E259 | no | nothing (Simulate isn't printed) |
| 5 | (a) E251, E252, E253, E257, E243; (b) E254 | yes (b) | rails of another width; legends part on a plate; every earth bar, and the backplates they're on |
| 6 | E236, E237 | no | nothing |
| 7 | (a) E260's palette, dark, the filter gone (E258 ticked); (b) Solarized Light and Dark, the four in Settings | no | nothing: the pixel-diff proves it |
| 8 | E240, E241, E242 | no | nothing |
| 9 | (a) E267, E264; (b) E266 | yes (a) | a lamp whose device has a colour; plant given a device in the examples |
| 10 | (a) E265, E263 (E246 ticked); (b) E262 | no | nothing |
| 11 | The build | | |

**Why this order.** Step 1 is first because nothing else can be judged on a build that lags. Steps 2 to 5 are the drawing, Simulate and the layout, each in one pass over its code. Step 6's key rows go in before step 10 adds any. Step 7 puts the palette in before anything new is drawn (steps 8 to 10), so toasts, the Devices window, Equipment and its tabs are built on names, not recoloured after. Step 9 gives devices their terminals and the window its page before step 10's Equipment links to them.

## 4. The steps

**Step 0.** Bring the folder's `enhancements.md` in as `docs/enhancements-v0.8.md` and this plan as `docs/design-v0.8.x10.md`. Bring `CLAUDE.md` up to date: *Where the work is* (the tenth fix build, E234 to E267, from PR 338, version 0.8.142; the list 267 entries); this plan's §3 table in place of x9's; the folder's table gains `design-v0.8.x10.md`, and `kickoff-v0.8.x10.md` and `e234-trial.patch` join what never comes in; **the QA document at a build's end is short and from scratch** (ruled 9 Dec 2026: step 11 says how), in place of *what's left unticked of the last QA list as a section of its own*.

**Step 1.** E234. Time it first, as §2a did. Then: a sheet's labels and the project's earth wires worked out once a redraw (the trial is a start, not the answer: read it, then do it properly beside E84's index); one copy of the project an edit, the project held plain and replaced whole, with `togglePin` and `markSeen` replacing it too; a test that times one nudge on CP-02 sheet 12 and fails over a figure set from the result. Times before and after in §6. Then try CP-02 sheets 15 to 19 (link ends on every wire), where the first cause is worst.

**Step 2.** (a) E238: left, else along; the wire's *Number* setting (*Auto*, *Across*, *Along*), with CK-85 still saying where one set by hand sits on something. E239: the colour over its number, else under it, the two kept together. E235. KS-01 gains three poles 3 units apart with six-character numbers, and a short wire between a contact and a terminal. (b) E261: the rule, *Kind* greyed, no new finding; every example's incomer re-read; KS-01 gains a supply wired straight onto a rail.

**Step 3.** Four small changes to plant views and feeds. E247 takes `generic` out of the file and moves the format on.

**Step 4.** Simulate. E244 seen failing on CP-02 sheet 3, then a rail lit by its line. E255: the knob by E192's directions. E259: *This sheet* on a layout sheet, through frames too.

**Step 5.** The layout. (a) the rail's width, the draw order, a rail carrying its kit (dragged, nudged, placed by a typed distance; Alt and a drag moves it alone), distances through a detail, the legend's test. (b) E254: the thread and the ways picked, pitch, width and length worked out, no size box, no handle; CK-84 reads the ways; KS-01's, DB-01's, CP-01's and CP-02's bars and backplates rebuilt to it, and E208's pair looked at with the wider bar.

**Step 6.** E236's rows (read every double-click the canvas handles first, and list them in §6) and E237's release.

**Step 7.** The palette. (a) Name the colours from what's there: gather the 184, fold near-duplicates, and settle on about twenty names; every component reads a name; the test that fails on a colour written in place (the sheet's drawing code exempt, by file); dark as its own set, the filter and its list gone. The two pictures the user gave (the Devices window, a warning toast) are the cases dark must fix: quiet text readable, amber and red chosen for a dark ground. (b) Solarized Light and Dark from the published Solarized values; *Theme* in Settings with the four, in place of the dark tick. One sweep of screenshots of every window in each theme, looked through together, before (b) merges.

**Step 8.** Toasts and Check. E240's card, bottom right over the hint box, with its time bar; E241; E242's *New* since Check was last open, each finding once.

**Step 9.** Devices. (a) E267: a plant device's terminals table; giving a device, which overwrites the plant's terminals in order (no rundown, nothing paired); *Take the device's*; the library's rundown showing terminals. E264: a lamp device's *Colour*. One format move for both. The examples' plant with devices are re-read; KS-01 gains a sensor given a device with terminals T1 and T2, and a lamp whose device sets its colour. (b) E266: the window as a list and a page. §6 lists everything the window does today and where it is after.

**Step 10.** Design. (a) E265: *Equipment*, its two lists and its three columns; systems managed from the list; Design's Plant and Devices views gone, every job of theirs listed in §6 with where it now is. E263's tabs. (b) E262: *To draw* as a tiling window on Draft's and Design's bars; Draft's *Plant* window gone, its job listed in §6.

**Step 11.** The build, as `CLAUDE.md` now says: the five fixtures rebuilt; one sweep of screenshots of every interface entry, in dark and in light; publish; CP-01, DB-01, CP-02 and KS-01 added and opened in the built exe; **`qa-v0.8.<n>.md` written in the folder, short and from scratch:** one line an entry that adds or changes something to try (not one for each fix that simply now works: those are a single line each under *Fixed, to confirm*), no section carried over from `qa-v0.8.141.md` or any earlier list, and a *Calls for you* section holding §5 and only those §6 calls the user must rule on. Two pages at most. One push notification with the release's link; the report.

## 5. Built as drafted, to be judged in testing

- **E234:** how it feels on the user's own machine and projects, not only the timed case.
- **E238:** how sheets read with nothing on the right.
- **E254:** pitch 3 × thread + 7 and width 3 × thread against real bars; M5 and M8 are interpolated.
- **E260:** the dark set, by eye, on the user's screen; the two Solarized sets.
- **E264:** only a lamp's colour is governed by its device in this build; the rule is written for what follows.
- **E267:** terminals overwritten in order, by place; a wire or point on one removed from the end is left loose or short, and Check says so.

## 6. Changed during build

### Step 1 (PR 339): E234

- **Times, before and after** (a headless browser on the build machine, CP-02, one part nudged with an arrow key, six nudges each; the machine is slower than the one §2a measured on):
  - **Sheet 12, a lamp:** before, 0.83 to 1.26 s held up, then two more pauses of 0.13 to 0.26 s (undo copy, save and Check); after, **0.10 to 0.15 s**, one pause, nothing after it.
  - **Sheet 16, a plant view:** before, 0.30 to 0.53 s, then two pauses of 0.13 to 0.27 s; after, **0.07 to 0.12 s**.
  - The first nudge after a sheet opens is slower both before and after (0.27 to 0.35 s after), while the router warms.
- **What's left is routing the sheet** (`routePage` in `apply`, about two thirds of what remains): every edit reroutes the sheet's wires, as it always has. Routing only what moved would change routes on the prints, so it's left. *For you:* if a large sheet still feels slow, that's the next thing to look at.
- **Done more widely than the trial.** The trial kept work only while one index was in force, so each of the redraw's three passes still worked it out once. Here the editor holds its project plain and replaces it whole with every change (`$state.raw`), so work from it is kept for that project across all three passes and every redraw until the next change (`projectMemo`). Kept: a sheet's labels, the project's earth wires, each part's texts, what wire text keeps clear of, and a sheet's wire text, the last three only while nothing is dragged. An operation runs on a copy that's never marked, so it never meets work kept from before it.
- **One write-out a change.** The project is written out once (`projectJson`), and that text is the undo step, the save's body and what Check's worker reads. A pin (`togglePin`), a sheet seen (`markSeen`), an undo's pins and a reload from the server all replace the project now, never change it in place.
- **CP-02 sheets 15 to 19 have one link end between them** (sheets 28 and 30 have the most, 6 and 12), so the link-end cause was worst on sheet 12, not there. Sheet 16 is timed above.
- **The timing test** (`v08x10step1.test.ts`) nudges CP-02 sheet 12's lamp as the editor does and redraws it as the screen does: 87 to 103 ms here; it fails over 400 ms. It can't see the reactive copy's cost (no browser in the tests), so a second test checks the editor holds its project plain and writes it out once.
- **Prints:** the pixel-diff moved nothing on any sheet of the five examples.

## 7. What follows

The user's QA of this build, from scratch: their own testing first, the short list for what's new. What it finds is E268 on. Round two starts only on the user's word, with a plan of its own. Still to rule: `next-session.md` in the folder.

### The list after the kickoff (9 Dec 2026, 22:18)

- **E268 to E273 were added for this build** while step 2 was being built, with E239 and E269 withdrawn in favour of E272. Brought in with step 2a's PR. **Step 2a** builds E238, E272, E271 and E235; **step 2b** builds E261 with E268, E270 and E273, which are about what prints and what Check says. No PR is added to §3's table. E239 was half built as drafted (the colour stacked over the number) and E272 replaced it before the PR: nothing of E239 is kept.

### Step 2a (PR 340): E238, E272, E271, E235

- **E238.** Beside an upright run a number goes on the left where it has room anywhere along the wire (as E153 searched, the right side taken out), else **along the wire where that's clear**, then upright where its number is clear, then along where its number is, then the middle (CK-85). Along comes before *number clear* because E238 says the left first, then along. *Across* searches only upright on the left, *Along* only along. A wire's *Number* is kept on its leg as `numberWay` (unset is *Auto*); the format moves to 52.
- **E272.** The colour is placed after the number, beside the same point: right of an upright run at the number's distance from the wire, under a level run at the number's distance over it. Its own search is along the wire's runs on its own side, longest first; nowhere clear, it stays and CK-85 says so. A size or a cable stays with the number (E272 says nothing of them).
- **E271.** One size, 2.3 mm. *My call:* E220's 0.4 mm clearance from a neighbouring upright wire is now 0.15 mm (`WIRE_CLEAR` 0.08 units), so a four-character number (4.5 mm) still reads across between poles 3 units apart, as the entry expects. Five characters (5.7 mm) go along.
- **Found and changed with it (my call):** with the right side gone, two numbers on CP-02 sheet 8 went to the left and across a run of their own wire and a contact's lead. **A wire's text now keeps off its own wire's other runs, and off a part's lines outside its body** (a contact's leads), in the room test only; CK-85's own test is unchanged. *For you:* say if you'd rather the room test stayed as it was.
- **What CK-85 says now.** On CP-02: 12-29's number and colour no longer sit on anything. 2-61's and 2-66's colours do: they're on the right of a wire 1 unit from another, all along it, and a colour never crosses to its number's side. 8-46A's and 11-38's numbers do too: no room on their wires' left or along them. On KS-01: two colour codes, on sheets 1 and 3. **The 1-52 meander under FAULT on KS-01 sheet 1** fits nowhere on its left; it sits across FAULT's label. *For you:* judge it on the print; *Across* or *Along* on that wire, or sliding it, settles it there.
- **KS-01 gains sheet 16, *Wire text*,** after the GA sheets so nothing before it moves: two three-pole breakers on 24V, one over the other, poles 3 units apart (`16-21A`, six characters), and SHORT's contact on a short wire to a boundary terminal. Fuses were tried first, but three fuses 3 units apart print their tags on top of each other.
- **E235.** A link end's one line wraps at its *Label width*: a downward end's last line stays level with the tip and the lines above it; an upward end's first line level with its tip and the rest under it; a sideways end's lines centred on the wire.
- **Prints:** 81 sheets moved: every upright number, every colour, sizes, and KS-01's new sheet. KS-01 looked through; CP-02 sheets 2, 8 and 11 checked.

### Step 2b (PR 341): E261, E268, E270, E273

- **E261.** `isFieldWire` reads a wire with an end on an Incoming supply as a field core before its *Kind*; `fieldEnd` takes the arrow as a field end, so a file is read the same way. *Kind* is greyed with a line saying why. Check gains nothing from it. Every example's incomer changes on its print (dashed, no number or colour). KS-01 sheet 16 gains *Direct*, a 230 V supply of its own straight onto two rails. *My call:* a supply of its own, as using Mains twice or the spare 24 V would change other sheets' cases. Its two rails add two rows to sheet 7's wire sizes table, moved up and right to stay on the sheet.
- **E268.** A feed's supply side is read from the feed E34 already finds (`feed.ts`): the part current comes through, and its other side's terminals (across a plant's own pins, which are nodes of their own). That side's colour is the colour of the panel legs on those terminals, else of the panel legs of the wire they're on (so a wire back from a plant's contact through a field loop reads the panel's colour carried out, E43). One colour, the same as the leg's: no colour printed. None, or more than one: it prints. *My calls:* the comparison is by colour code, a colour set by hand included (the same as its feed, it doesn't print); it's kept between edits while the wiring and colours are unchanged (a nudge doesn't compile the circuit again), so E234's timing holds (CP-02 sheet 12: 95 to 165 ms a nudge after the first).
- **E270.** A conductor whose number is the tag of a terminal (the terminal part: a strip's or the boundary block's) it lands on, on that sheet, prints no number there unless a leg's *Show number* is ticked.
- **E273.** A warning once a conductor, *Sheet n: wire 4-11 has no colour*, in *Numbering and tags* (CK-88). **Found with it:** CP-01 had 73 panel wires with no colour, CP-02 72 and BMS-01 32 (signals between the controller and plant, volt-free loops, a power supply's outputs). *My call, for you to judge:* the three fixtures colour every wire left without, after they're built (`src/bench/colours.ts`): a wire on a supply its conductor's colour, any other pink, the signal colour you use. DB-01 had none. **KS-01 keeps its twelve** as deliberate warnings, listed in its benchmark doc.
- **Tests:** a wire's feed colour is worked out once a sheet, not once a leg; one test that asked for a sheet's labels once a leg now asks once a sheet.
- **Prints:** 71 sheets moved: colours gone where they're their feed's, numbers gone on wires into terminals that say them, every incomer dashed, CP-01's, CP-02's and BMS-01's signals pink where they print.

### Step 3 (PR 342): E245, E248, E250, E247

- **E245, seen failing first** on KS-01 sheet 11's router fed from the side: its second terminal's box sat on the bottom edge (gap 0 below, 1 unit above). Rounding the side runs onto the grid pushed them down half a unit. The box is now made deeper, by the half units needed, until the last box keeps the gap to the bottom that the first keeps to the top.
- **E250, seen failing first** on KS-01 sheet 11's router fed from below: its bottom terminals sat at 41.5 and 44.5, the feeds at 42 and 45, so each wire jogged. The cause: a view whose own side holds none of its terminals (all moved to other sides), or whose own side is its left or right, takes its left or right edge as its origin, and that edge could be on a half unit. That edge is now put on a whole unit, the box moved left by the half; its terminals are at 42 and 45 and the wires are straight. A view with its own side on the bottom and terminals down its sides has its height on a whole unit too.
- **E248.** With *Down*, *Text width* wraps each of the description, maker and information lines into columns beside each other; the tag and label stay one column each. The box's label reads *Text width (units down, 0: one line each)* with *Down* set. *Delete* is on a row of its own after *Text*, *Test feed* and *Flip*.
- **E247.** `makerModel` reads the device: its maker and model, else *Generic*. The tick is gone from plant and from a module's Properties (R8: plant and modules alike); the format moves to 53. **R46 written** (rules, section B): with a device, the device's data governs a part; with none, what Draft sets stands. *Seen with it:* the fixtures' module devices are made by a maker called *Generic*, so their titles now read *Generic DO-8X*, their device's maker and model, where they read *Generic* before; some module titles wrap onto another line.
- **Prints:** 38 sheets moved: module titles and plant views' maker lines, KS-01 sheets 5 and 11 (E245, E250).

### Step 4 (PR 343): E244, E255, E259

- **E244, seen failing first** on CP-02 in a browser: at rest FCCT and PCCT are dead on sheets 2 and 3 alike (their relays are out). With K2-37 and K2-50 flagged, sheet 2 lights its rails and sheet 3 lit two rails at 0.8.142 and three with this build (its FCCT, which has nothing wired to it on sheet 3). The canvas works out the live lines once (every rail on a live conductor, by its distribution) and lights any rail of those lines.
- **E255.** `selectorAngle` (`ga.ts`) gives the knob's direction from Simulate's position, by E192's angles. Every selector's position is handed to the layout (through details too). *Seen with it:* a two-position selector at rest, off, points 45° left where the drawing has it straight up: that's its first position's direction, as E192 has it.
- **E259.** `doorSheetParts` (`ga.ts`): a door front's device parts and those of the door devices a detail on the sheet shows (anywhere in the detail's box). *This sheet* on a layout sheet lists those rows; on KS-01's door, *Operate* lists five and *Watch* six.
- **Prints:** nothing moved (Simulate isn't printed).

### Step 5a (PR 344): E251, E252, E253, E257, E243

- **E251.** `DIN_RAIL_MM` (35, `ga.ts`). A rail's Properties show *Width 35 mm* fixed and a *Length*; its handles drag only its length, and a width set any other way is put back to 35. The fixtures' rails were 35 mm already; nothing moved.
- **E252.** `drawnGaItems` draws by rank, not by the order added: label plates, then trunking, rails and earth bars, then devices and strips, then the rest. A plate's words are drawn in a second pass after the devices, so a plate under a device keeps its engraving readable.
- **E253.** `withRailKit` (`ga.ts`) adds what `railFill` reads as on a rail to a move of it: dragged, nudged with the arrows, or placed by a typed distance. **Called:** `Alt` held while dragging moves the rail alone (the preview shows it alone too); a key row for it comes in step 6 with the hint rows. A nudge moves the kit with the rail rather than holding it to the plate.
- **E257, seen failing first** in a browser on KS-01's door detail: at 0.8.142 a device picked through the frame showed its distances while dragged and none after the click (0 shown); with this build it shows four. The picked gaps are worked out through the frame (`frameView`), from the frame that shows the device, and a distance typed is in its own sheet's mm.
- **E243.** `plateUnder` asks that the device and its legend lie wholly inside the plate, where it asked for the device's middle; a selector's words are judged with its legend plate's square. KS-01's cases were wholly covered or wholly clear already.
- **Prints:** nothing moved.

### Step 5b (PR 345): E254

- **E254.** An earth bar is its **Thread** (M5, M6, M8, M10, a list) and its **Ways** (2 to 40); `earthBarPitch`, `earthBarWidth` and `earthBarLength` (`ga.ts`) work out the rest by the entry's figures, and a script-free test holds the entry's table. `fitEarthBar` sets length and width alike on every op and on a file read, so a size typed or dragged doesn't stick. Thickness is gone from the file (format 54). Its Properties: X, Y, Thread, Ways, and a line, *270 × 15 mm, from its thread and ways: 10 holes 22 mm apart, a fixing slot at each end*. No corner handle.
- **Called:** the fixing slot is drawn midway between the bar's end and its first hole, as long as twice the thread (less where the end is short) and the thread + 1 mm across. A thread typed in lower case (*m8*) is taken as M8.
- **Called:** CK-84 and the bar's Properties say *ways* where they said *points* (*the layout's bars have 10 ways*), and Design's Devices row reads *Earth bar · M5, 10 ways, 270 × 15 mm*, the entry's name for them throughout (R40).
- **Seen with it:** the fixtures' bars all started at the old default (20 points at M5, 345 mm); they now start at the new one, M5, 10 ways, 270 × 15 mm, and still have the ways their earth connections need (CP-01 3, CP-02 5, DB-01 3). KS-01's are 3 ways M6 (130 × 20) and 2 ways M5 (90 × 15), 10 mm apart; detail E still fits round the first. E208's pair is held midway with the bar's width as it now is (a test with an M10 bar, 30 mm wide).
- **Prints:** four sheets moved, as the plan has it: the backplate each bar is on (CP-01 sheet 5, CP-02 sheet 33, DB-01 sheet 4, KS-01 sheet 13). Nothing else.

### Step 6 (PR 346): E236, E237

- **E236, every double-click read first.** The canvas's `onDblClick` reads five: a plant view's break words (to the other section), a row of a coil's contact table (to its contact), a contact or other part with a coil (to its coil), a link end (to its partner), and with the polygon tool, closing it; the dimension tool's double-click (the line) is read on its press, and the wire tool's (a link end on bare paper) was a row already. Off the sheet: a sheet's name in Sheets (its settings) and a window's title bar (folded). Each is a row of the one table now (`dbl-…`), with its own context, so the hint box shows it over what it acts on; the two off the sheet are rows in the table and the specification's, never in the hint box. The file browser's double-click on a folder does what its click does, so it isn't a row. In Simulate a contact and a link end show their rows, as double-clicks are read there as in Draft (SM-7).
- **E236, the key named.** *Shift or Ctrl+click*, and **called:** *Shift or Ctrl+drag* for Draft's adding box, as both keys work it too. On a layout the two rows that said the same thing (*Shift+click* and *Ctrl+click*) are one, *Shift or Ctrl+click*.
- **E236, R.** The *turn* row shows while placing a part that `canRotate` says turns, or an earth block (R switches it), as the R key itself decides; a contact or a coil shows none.
- **Called:** the hint box is one grid now, its key column as wide as its longest key, which never wraps (*Double-click a row of its table* is the longest); the box may be 440 px wide, from 340.
- **Added, from step 5a:** *Alt+drag: move the rail alone* shows over a DIN rail on a layout.
- **E237, seen failing first** on KS-01 sheet 8 in a browser: pick lamp P8-16, Ctrl+click P8-22, then with Ctrl held drag P8-16: at 0.8.142 one was left picked (P8-16 dropped on the press, nothing dragged); with this build both stay picked and both move, and a Ctrl+click with no drag takes it out. On a layout (Ctrl) and through a detail the same; Shift on a layout was already a box on release.
- **Prints:** nothing moved.

### Step 7a (PR 347): E260's palette and dark, E258

- **Gathered first:** 741 colours written in place in 62 components (the sheet's own seven left out: Sheet, GaLayer, ElementView, Prims, TitleBlock, Frame, PrintView) and 19 in `style.css`. Each was named by what it does where it is (its property, its selector, its lightness and hue): a ground, a line, text at three strengths, the accent, picked, a tone and its ground.
- **The palette** (`src/web/palette.css`): 27 names, more than the entry's *about twenty*: the entry's (desk, panel, raised, lines, text, quiet text, accent, picked, button, field, error, warning, good, their text) and, **called**, a secondary text, `hover`, `lit` and `violet` with their grounds (a lamp lit and the fourth signal type, DI/DO/AI/AO, needed a tone each), `guide`, `tip` and `on-tip`, and `shadow`. Each theme is one set; light keeps 0.8.142's look within a shade (each colour folded onto its nearest name; quiet text settles on one grey, where there were eight).
- **Called:** what's drawn over the sheet (selection, the box, handles, outlines, the stamp, a jump's highlight) is a wash of the palette's colour (`color-mix`), so it stays see-through on paper in either theme. Snap guides read `guide`, pink as before; a selection reads the accent.
- **Simulate's marks on the canvas** (pins, rings, the countdown, live rails) are the drawing's colours, named in `drawing.css` and read by name, unthemed (design-v0.2 §10). The sheet's own components are left out of the test by file, as the plan has it.
- **Dark** is its own set, the filter and its list of panels gone (E258 with them: the hint box reads the palette). Quiet text, amber, red and green are held at 4.5:1 or more on their grounds by the test; a warning's ground is dark with amber text, not a mustard slab; toasts read `tip` and `on-tip`. Native controls follow (`color-scheme`).
- **R47 written** (rules, section G): the interface's colours come from the palette; a component's style writes none in place; the sheet isn't themed.
- **Seen with it:** in light, a few greys and blues moved a shade as near-duplicates were folded (182 colours onto 27 names); nothing moved on a print. README screenshots are retaken with step 10's views.
- **Prints:** nothing moved.

### Step 7b (PR 348): E260's Solarized Light and Dark

- **Settings:** *Theme*, a list of four (Light, Dark, Solarized Light, Solarized Dark), in place of the dark tick; a dark tick kept from before opens as *Dark*.
- **The Solarized sets** take only the sixteen published Solarized colours (a test holds every hex in them to that list); **called:** a ground the palette needs that Solarized doesn't publish (a picked row, an error's or warning's ground, a raised panel in the dark set) is mixed from them (`color-mix`). Solarized Light's text is base02 with base01 and base00 for the quieter two; Solarized Dark's base2, base1 and base0. Warnings are orange in the light set and yellow in the dark, where Solarized's orange reads too dim.
- **Seen with it:** Solarized keeps its low contrast by design: quiet text and red on Solarized Dark's base02 come to about 3:1, under the 4.5:1 the test holds dark to. For you to judge on your screen (§5).
- **Screenshots** of every view in each theme are taken at step 11's sweep, with step 8's toasts.
- **Prints:** nothing moved.

### Step 8 (PR 349): E240, E241, E242

- **E240.** Every toast is the card: bottom right, 12 px in, over the hint box (z-index above it), 340 px wide; a heading by its tone (*New error*, red; a plain message has none), the message, its sheet where it has one (*Sheet 8*), *Show* or its button, a ✕ on every toast (it was only on those with a button), and a 3 px bar running its time down. **Called:** the tone is a 4 px edge on the card's left and the heading's and bar's colour, on the panel's ground, so a long message stays readable in every theme. A toast that goes by itself shows 6 s (`TOAST_MS`; it was 5 s); Check's goes by itself, *Show* on it or not; *Close up* stays to the next edit and has no bar.
- **E241.** Only a new error toasts; a warning, new or not, moves the Check button's count and sits under *New*. Seen in a browser on KS-01: a lamp deleted (a warning) toasts nothing; two supplies given the same tag (an error) toasts *New error*.
- **E242.** *New* is everything not among the findings there when Check last closed, or when the project's first check came back: opening it acknowledges nothing, closing it does (`checksClosed`, from the window's `onDestroy`). Left open, docked or in a tile, it gathers. A finding under *New* isn't repeated in its group; the group's heading counts it, and a group all of whose findings are new shows its heading alone. **Called:** the entry's first bullet (*after the next edit it's in its group*) is read as superseded by its later ruling (it leaves *New* only when the window closes). Seen in a browser: *New 1 error, 2 warnings*, and none after closing and opening again.
- **Prints:** nothing moved.

### Step 9a (PR 350): E267, E264

- **E267.** A device that suits plant has `terminals`, a row each (`n`, `id`, `group`, `shownAs`), read, synced and shown in the library's rundown (*2 terminals: 1 T1, 2 T2*); its Properties have a table with *New terminal* (the next number after the highest). `setDevices` gives a plant (not a module) a device with terminals and `takeDeviceTerminals` overwrites by place: the extra ones go first (as `deletePin` does), then each kept one is renamed through a key of its own, so numbers that swap places never clash, and the device's rows beyond are added. **Called:** a plant common stays the plant's (it's the plant's wiring, not the datasheet's), as does a comms port's mark. *Take the device's* shows on the plant's device line in Design's Properties only when they differ (number, id, group or shown as, in order). The toast is the entry's: *B3-36 has its device's 2 terminals; 1 removed*; several at once, *3 plant took their device's terminals: …*. **R48 written** (rules, section B, beside R12).
- **E264.** A lamp device's *Colour* (empty, or a lamp colour); `lampColourOf` (`ga.ts`) is the device's where set, else the lamp's own. The schematic (the lamp's text, through its `GeometryText`), the door's lens code, its glow and Simulate's all read it; Draft's *Colour* is greyed with *(its device's)*. **Called:** the device's colour list is the lamp's five (Rd, Ye, Gn, Bu, Wh); a push button's stays its six with black.
- **Format 55.** R46 (written in step 3) covers both; nothing else turned round.
- **KS-01:** LAMP 2 on sheet 1 is given a device that sets Rd (its own Wh kept), said in the sheet's top note; sheet 3's temperature sensor is given a device with 1 T1 and 2 T2, said in its note.
- **Prints:** KS-01 sheets 1, 3 and the door (LAMP 2's code), as the plan has it.

### Step 9b (PR 351): E266

- **The window as a list and a page** (`DevicesWindow.svelte`). Everything it did at 0.8.153, and where it is now:
  - *Project* and *Library* tabs: the list's head, as before.
  - Search, kind drop-down, filter (*Used*, *Not used*, *Differs…*; in the library *In this project*, *Not in this project*, *Differs*): the list's head; *Something not set* added to both (a value its kind says left unset).
  - The table's columns (name, maker · part, size, the kind's columns under each group's heading, *Used*, the library's status): each **line** now has them, as name, then maker · part · size, then its kind's values (*Takes 24 V AC · Draw 5 VA*), with how many use it and its status on its right. **Called:** the per-column sort (a click on any heading, a kind's column within its group) is gone with the table's headings; the list sorts *By name* or *Most used*, as the entry asks.
  - Groups by kind, folding, ticking a whole group: as before; *Collapse all* (*Open all*) added.
  - *+ Device*, *Duplicate*, *Delete*: on the page's bar, as *New device*, *Duplicate*, *Delete*.
  - *To library*, *Sync to the library…*, *Use in this project*, *Sync to this project…*: on the page's bar, by tab; *To library…* now with its dots, as the entry names it. The rundown stays a pop-up (E222).
  - The picked device's fields (E160, under the table): the page, beside the list.
  - *Show where it's used* (ticked the rows in Design's Devices view): gone, **replaced by *Used by*** on the page, each thing that has it a link to it on the drawing (a plant's first view, a strip's first terminal, an earth bar on its layout). Design's Devices view itself goes with step 10a (E265).
  - *Delete* from the project with things using it asked to confirm and left them with none: now **refused, naming them**, in an amber toast headed *Not deleted* (*Lamp 24 V AC, red is used by P1-28: give it another device or none first, then delete it*). An unused one is deleted without asking (Ctrl+Z undoes it). The library's delete is as before.
  - Opened on a device from outside (*Devices →*, *Go to device*), scrolled into view, group unfolded; devices listed first on opening (E164): as before.
- **Prints:** nothing moved.

### Step 10a (PR 352): E265, E263, E246

- **Equipment** (`DesignView.svelte`): three columns, the list (`PlantList.svelte` or, for *Parts*, `DevicesView.svelte` made a list), the page (`PlantPage.svelte`, `PartPage.svelte`) and Properties (`DesignProps`, or for a part its device's `DeviceProps`). The list's *Plant* and *Parts* are tabs at its head; switching lets go of what's picked.
- **Nothing dropped, and where each thing is now:** *+ System*, *+ Plant* → *New system*, *New plant* on the list's head; *+ Point* → *New point* on the plant's page; a system's rename, move and delete → its menu (⋯) and, as before, Properties; *Duplicate ×n…*, *Templates…*, *Import points…* → Design's row, as before, and *Duplicate ×n…* on the page; the plant table's rows → each plant's **Points** table on its page (the same table, `DesignTable` with `only`), its channel drop-down allocating there, *By* and *this panel only* kept; several plant picked (Shift or Ctrl) → *Move to*, *Duplicate ×n…*, *Save as template…*, *Delete* on the page and in Properties; the Devices view's rows, ticks, group ticks, *Set picked to…*, *Pick by type*, *Untick all*, *+ Device* → *Parts* and Design's row (*New device*); its Properties (the row's device) → the Properties column; *Needs / Have / Spare* → the foot, as before.
- **Called:** plant's device is picked on its page (its *Parts* line is gone, so plant isn't listed twice); a module's device stays in the Controller view's Properties, and modules stay in *Parts* as they were in the Devices view. *Not placed* is a part with nothing of it on a layout (an earth bar always is). A system's *Rename* edits its name in place in the list. *Go to plant* (Draft), Check's *Show* and *Devices →* open Equipment on the plant or the part.
- **E263.** The views are tabs at the foot of Design's row, the picked one open into the view under it; *Check*, *Points schedule* and the rest stay buttons. *To draw* stays a tab until step 10b makes it a window.
- **E246.** *Go to device* and *Edit in Devices* open the Devices window alone: it has a pick of its own (`devicePick`), so Design, and what's picked there, stays where it is.
- **Prints:** nothing moved.

### Step 10b (PR 353): E262

- ***To draw…*** is a window (`ToDrawView` in a `Modal`, store `todraw`), tiling as Devices does (`DOCKABLE`), on Draft's row where *Plant* was and on Design's beside *Check*; it leaves Design's tabs, which are now *Equipment*, *Controller* and *Network*. Picked from Design, placing goes to Draft on the sheet last open, as before; its *Show* for a comms plant opens Design's Network view.
- **Draft's Plant window is gone** (`PlantDialog.svelte` removed): everything it did (each plant, the sheets it's on, *Place view*) *To draw* does, what's not drawn first, then what's drawn, each placeable where it has another view to give. **Called:** the window stays open after a placing (a run of plant can be placed from it); its ✕ or Esc closes it.
- **README screenshots retaken** (Design's Equipment on BMS-01, the Devices window on KS-01, the Controller and Network views with their tabs); the others show no part of the interface this build changed beyond a shade of the palette and a button's name.
- **Prints:** nothing moved.
