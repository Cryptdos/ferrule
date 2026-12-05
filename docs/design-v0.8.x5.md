# Ferrule v0.8.x5: the plan for the fifth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Four fix builds followed: 0.8.20, 0.8.33, 0.8.48 and, on 4 December, the fourth (`design-v0.8.x4.md`, PRs 244 to 253, build 0.8.58). **This plan is the fifth:** E96 to E115 but E110, logged and ruled on 5 December 2026 from testing 0.8.58.

**The lock is lifted** (ruled 5 Dec 2026): v0.8.x is to be rock solid and well featured before v0.9 and Verify. So this build carries features as well as fixes: loads and ratings in Simulate (E100 to E107, E111), a motor that simulates (E106), Simulate's panel redesigned (E113), devices managed in one window and synced with the library by hand (E114), a plant's power as a section (E112), and an isolator's body and handle kept together on a GA (E115). **It's all in one build** (ruled 5 Dec 2026).

**Files aren't kept from build to build before release.** Several steps move the file format on: a 0.8.58 project doesn't open in this build, and the examples and KS-01 are rebuilt.

**How it runs is for the kickoff to say.** This plan is written to run straight through with no stop inside it. Anything that would stop the build is parked and carried past (§2).

What each entry wants is in the list, not here. Two entries have a design note each, which says more: `docs/design-simulate-panel.md` (E113) and `docs/design-device-management.md` (E114).

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 115 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read E96 to E115 and the head's two paragraphs of 5 December (*The lock is lifted*; *The fifth fix build*).
3. `docs/functional-specification.md`: what build 0.8.58 does.
4. The two design notes, brought in at step 0 from the folder's `simulate-panel.md` and `device-management.md`.
5. `design-v0.8.x4.md` §6: what the fourth build decided.
6. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `qa-v0.8.58.md` (the user's run so far), `x5-readiness.md` (the check that came before this plan), and `ferrule-windows-v0.8.58\projects\KS-01.ferrule` (the user's own test copy of KS-01, with a lamp device, three lamps on a three-phase supply and a motor: what step 3 rebuilds in KS-01's script).

**Each entry names where its code is, as read at 0.8.58.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan. Where an entry and its design note disagree, the entry wins.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user.
- **This build is E96 to E109 and E111 to E115, and nothing else.** E110 is replaced by E114 and isn't built. Round two isn't built, in whole or in part: E2, E4, E7, E12, E18, E19 beyond its feed, E20, E21, E23. Nor is E6 (moved to v0.9), E3, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **A new entry logged while this runs** (E116 on), marked for this build, is built in the step it belongs to, or in a last step before the build if that step has merged; noted in §6.
- **Loads and ratings are Simulate's** (ruled 5 Dec 2026). They're worked out only in Simulate, off the drawing's thread, and kept until the drawing or the simulation changes. Nothing in Draft, Layout or Check calls them: Check's CK-18 is withdrawn (E107). **Check gets no finding the list doesn't ask for:** E104's line is the only new one.
- ***Max* is everything a thing can reach, all on at once** (ruled 5 Dec 2026): every switch closed, no diversity, no inrush. The specification says so, and its *Not in this version* says what isn't checked: cable sizes, discrimination, fault levels, volt drop.
- **Red is a fault; amber is a warning** (ruled 5 Dec 2026). A load over a rating is never red.
- **One place for each thing.** A rating is its device's where the device has one, the part's typed text where it hasn't (E107). A part's terminals are joined where its `bridged` says, read by `flow.ts` as by `conductors.ts` (E99). A power input's load and its current are one piece of code for plant, motors and sockets (E106, E111).
- **Later entries win over earlier ones,** and the earlier statements are rewritten: E97 for DR-36 and SM-7; E98 for v0.6 E27's *said in Properties only*; E107 for CK-18 and SM-22's red; E112 for E88's plant on one view; E113 for SM-10 to SM-12; E114 for DE-87's *Devices not used yet* and DE-90's *From the library…*.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is left open and unmerged, the reason written in §6, and the build carries on with what doesn't depend on it. Nothing costly to reverse is done unasked. One push notification, at the end.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **KS-01 gains each entry's case** in the PR that builds it; its pinned findings and `docs/benchmark-ks01.md` move with the PR that moves them.
- **No professional references,** and no links to chats, sessions or the mock-up canvas in the repo.

## 2a. The cross-check, done before this plan

The nineteen read against each other and against 0.8.58, 5 Dec 2026 (`x5-readiness.md` has the detail):

- **Every entry's fault or gap was found in the code where the entry says.** E96: `NO_MID`, `NC_MID` and `lastMid` never read `op`. E97: `linkedTarget`'s last step. E99: `vertex` in `flow.ts`. E100: `feedOf` and the `f !== s.el` test. E104: in the user's test file, L3's junction at (95, 12) sits on L1's run. E106: no device row, no load.
- **Tested for E106:** a three-wire, three-phase plant power input already draws current in on all three lines and nothing back. The motor shares that code; nothing new is needed for *in on each phase*.
- **E102 needs one new system and nothing else.** AC or DC is the system's own flag (`SUPPLY_SYSTEMS`), and every check reads it there.
- **Only a fuse has a *Rating* box today** (an overload relay has *Setting*; a transformer and a motor have their own). E107 gives one to every function of the isolator part. It starts empty, so no print moves until one is typed or a device gives a rated current.
- **A terminal's device is its strip's,** so a fused terminal has no rated current: it shows its load and is never checked (ruled).
- **The loads build on each other, in this order:** E100 (a transformer's load reaches its supply), E103 (how a figure is written, the unit switch), E101 (three phase), E106 and E111 (new loads), then E107 (a figure at each device), then E113's Power tab, which lists them as a tree. `supplyLoads` grows a total for each device and a record of what feeds what; the tree reads that, and isn't worked out twice.
- **Speed.** A max for every device is a pass over the circuit each. It runs only in Simulate, off the drawing's thread, as Check was moved in E84. Step 4 measures CP-02: time to enter Simulate and time for a click to settle, before and after, written in §6.
- **The file format moves on** in steps 2 (E102, a new system), 5 (E114, serials), 6 (E113, pins) and 7 (E112, *Power* in place of `powerByOthers`; a view's *Shows*), and in 4 if the rule in `CLAUDE.md` says E107's new fields do. Each rebuilds the examples.
- **E114 and E107 both add to a device.** E107's *Rated current* and *Prints* come first (step 4); E114's serial and table read every field a device has by then, so its rundown lists them without a list of its own to keep up.
- **E113 reads E98, E103, E106, E107 and E111,** so it's built after them all. Its *Figures* switch and *Amps / VA* (E103) sit together in the clock bar: step 2 puts *Amps / VA* in the panel as it is, and step 6 moves it into the new clock bar.
- **E112 widens E88 by sections,** never by terminals: a view shows whole sections, and E88's drawn-once rule, its Ctrl+D message and E86's Check line are reworded for sections as E94's were for a module's runs. A plant's load (SM-20) is counted through its ticked power points.
- **E115 changes nothing on a GA already placed.** A body and handle found out of line when a file is opened or built are treated as freed (as if *Free its handle* were ticked), so no example's GA moves.
- **What else reads what these change:** Claude's tools (`simulate`, `schedules`, the device tools) and `docs/mcp.md` move with E103, E107 and E114; the specification's keyboard and mouse table with E97; its *Not in this version* with E106 (motors) and the *max* line above; `docs/benchmark-ks01.md` with every KS-01 case.

## 3. The order of work

| Step | What | PRs | What may move on a print |
|---|---|---|---|
| 0 | Set up: the list, this plan, the two design notes, `CLAUDE.md` | 1 | nothing |
| 1 | Small fixes: E96, E97, E99, E105; then E98, E104 | 2 | nothing (E96 moves only a part drawn operated); KS-01's new cases |
| 2 | Supplies: E102; then E100, E103, E101 | 2 | KS-01's Controls rails, now AC control |
| 3 | New loads: E106, E111, and KS-01's devices | 1 | KS-01's new motor case |
| 4 | The load at each device: E107 | 1 | KS-01's ratings printed from devices |
| 5 | Devices: E108, E109; then E114 | 2 | nothing |
| 6 | Simulate's panel: E113 | 1 or 2 | nothing |
| 7 | A plant's power: E112 | 1 | KS-01's supply fan, its power on sheet 1 and its controls on sheet 5 |
| 8 | An isolator's body and handle: E115 | 1 | nothing on a GA already placed; a new case |
| 9 | The build | 0 | |

`main` stands at `0.8.58`: step 0 is `0.8.59`.

## 4. Each step

**Step 0.** Bring the folder's `enhancements.md` into `docs/enhancements-v0.8.md`; this plan into `docs/design-v0.8.x5.md`; `simulate-panel.md` into `docs/design-simulate-panel.md` and `device-management.md` into `docs/design-device-management.md`, each without its line linking to the mock-up canvas. Rewrite `CLAUDE.md`: the lock lifted (5 Dec 2026) and what it now says of new features; this plan in place of the fourth's as the one being built; the list at 115 entries; the folder table and *Only these come into the repo* with the two design notes added and `x5-readiness.md`, `kickoff-v0.8.x5.md` and the user's `.ferrule` test files named as never coming in; the print pictures and steps of this build in *How a step runs*; *Settled, and not to creep back* gaining: loads and ratings are Simulate's alone; red for faults, amber for warnings; a device is edited where it lives and synced only by hand; a plant view shows whole sections.

**Step 1.** Two PRs. The first is drawing and clicks: E96, E97, E99, E105. The second is E98 and E104, each with its KS-01 case (the temperature sensor is E98's already; E104 needs a junction on a foreign wire, which Check then pins).

**Step 2.** E102 first (the format moves). KS-01's Controls supply becomes AC control, as it's fed from a transformer. Then E100, E103 and E101 in one PR, in that order. *Amps / VA* goes in the panel as it stands; step 6 moves it.

**Step 3.** E106 and E111. KS-01's build script gains devices, as the user's test copy has them: a lamp, a relay, a transformer with its rating, a socket; and on sheet 1, three lamps one a phase and a motor behind a contactor on the three-phase supply. Generic names and parts only.

**Step 4.** E107. KS-01's breakers and isolator gain devices with rated currents, one of them over. CK-18 is withdrawn. Measure CP-02 as §2a says.

**Step 5.** E108 and E109 in one PR. Then E114 (the format moves): the window and its two tabs, serials, the rundown, *Create new*. E110 is not built.

**Step 6.** E113, in one PR or two (the tabs, filters and tree; then pins, *Figures* and the loads' own figures). The format moves for pins.

**Step 7.** E112 (the format moves). KS-01's supply fan becomes *From the panel*, its power input ticked: its Power on sheet 1, its Controls on sheet 5.

**Step 8.** E115. Its case needs a door and a backplate behind it: on whichever example has both, or a small one added to KS-01 if none does.

**Step 9.** The build, as the kickoff says.

## 5. Built as ruled, to be judged in testing

- **E107's wording:** *is over its rating* when live is over, *can go over its rating* when only its max is.
- **Amps from the supply's voltage** where a device doesn't say (E103): proposed with the entry and not objected to.
- **CK-18 withdrawn** (E107): Check no longer warns of a supply's load over its rating; Simulate does, in amber.
- **A load fed two ways** counts in full through each device that can feed it, for the max.
- **A load's own draw under it** in Simulate, shown by *Figures* (E113).
- **E115's *Free its handle* and *Line up again*,** and a pair already out of line read as freed.
- **KS-01's Controls as AC control** (E102).
- **The rundown field by field, the *Same / Differs* column worked out only while the window is open** (E114): as mocked up.

## 6. Changed during build

*(Written as it's built: each step and PR, what was decided, what the user should read.)*

**Step 0 (PR 254).** The list, this plan and the two design notes brought in; `docs/design-simulate-panel.md` without its sentence naming the mock-up canvas, and both notes' last lines pointing at the repo's names. `CLAUDE.md` rewritten: the lock lifted, this plan the one being built, the list at 115, the folder table and what never comes in, this build's prints, speed and interface checks, and four more things settled.

**Step 1a (PR 255): E96, E97, E99, E105.**
- *E96:* each blade's free end is one constant, at rest and operated, and the linkage's end is worked out from it where the blade crosses mid-height; at rest the old midpoints stand, so nothing at rest moves. **A judgement call:** a timed contact's delay mark (its double stem to the blade) follows the operated blade the same way, as it's the same fault on the same blade; it moves only in Simulate.
- *E99:* which terminals are one point is read from each part's `bridged`, as `conductors.ts` reads it; a block or rail stays one point (its taps aren't `bridged`, as each tap is its own conductor), and a junction and a link end have one terminal each. KS-01 sheet 1's case is *TIED*, a motor on short 24V and 0V rails top middle: a tee off the rail feeds V and *TIED LAMP*, and W goes to the lamp's +V too. Electrically daft, on purpose: before E99 its wires showed current through the motor.
- *E97:* the Simulate hint now says a coil's contact table goes to each of its contacts.

**Step 1b (PR 256): E98, E104.**
- *E98:* the crosses are worked out by `deadPins` beside `roleProblems` in `points.ts`, one piece of code for plant and modules, worded as Properties words it. **A judgement call:** a terminal in no point at all isn't crossed (the entry lists a point's terminals; a fan's U, V, W in no point would otherwise all be crossed); and a terminal with a role its own isn't crossed for the whole point's fault when it's the role that's at fault, it says its own. The X is drawn over the terminal's box, red, with a hover saying why.
- *E104:* Check's new line is CK-79, run per sheet over junction parts only (a dot where three wires meet a terminal is a join by the drawing). *Joined* is read as on one conductor. No other fixture gives it. KS-01 sheet 6's case: JOINED's junction on the run of CROSSED's feed from a push button, routed by hand through it; its number slid clear of the dot.

**Step 2a (PR 257): E102.**
- *AC control* is one more row of `SUPPLY_SYSTEMS` (roles +V and 0V, `ac: true`); the Incoming supply's hidden system list and Claude's `add_supply` take it. `FORMAT_VERSION` 37. KS-01's Controls supply is AC control; its prints don't move (the rails are named and drawn as before), and as its loads have no devices yet, Check's findings don't move either.
- Step 1 should have added its rows to `docs/DESIGN.md`'s decisions table; this PR adds them with its own.

**Step 2b (PR 258): E100, E103, E101.**
- *E100:* a transformer's secondary total now passes to its primary (the test that skipped a supply feeding itself is gone; the recursion was already guarded), divided by its device's efficiency, 100% when unset.
- *E103:* *Amps / VA* is two buttons at the head of the panel's Supplies section, the editor's (`simUnit`), not the file's; step 6 moves it into the clock bar. Amps at a supply's device's voltage, or else the voltage of the supply its phase conductor is on. **Built now, ahead of E107's step:** a figure over its rating is amber, on the sheet and in the panel, by the kickoff's rule that a load over a rating is never red. CK-18 still runs until step 4 withdraws it; its wording says *max*.
- *E101:* **A judgement call, on the sheet's wording:** a three-phase supply prints two lines at 1.8 mm, its total (*Live … · max …*, in amps its line current VA ÷ (√3 × V)) and under it *A phase: live … · max …*, the highest line's; the panel lists L1, L2 and L3 under the supply. In VA a line's figure is its current × the phase voltage.
- KS-01's devices come in step 3, so its figures are looked at there.

**Step 3 (PR 259): E106, E111, KS-01's devices.**
- *One piece of code* (`powerLoad` in `compile`) for a plant's Power input, a motor and a socket outlet: first Line against its return, further Lines against the same return; with no return, the first two Lines the load. A three-phase motor is U, V, W with no return; single phase and a socket are L against N.
- *A motor in Devices:* a row under *Motors*, suiting a new kind *Motor*; it isn't a panel device, so it's never offered on a GA. A motor's and a socket's device take *Takes* and *Draw*. Check's voltage check reads them (`TAKERS`), and CK-16's wording names them. CP-02's laptop socket now counts in CK-16 (2 loads became 3).
- *KS-01, sheet 1,* rebuilt from the user's test copy and laid out anew: TIED's load is now the coil RUN (E99's case holds: no current on TIED's wires), which works a contactor feeding PUMP, a three-phase pump with a device; L1, L2 and L3 rails off the three-phase Incoming supply, N under three lamps one a phase. **A judgement call:** the rails are fed from the Incoming supply beside the duct heater's legs, which they cross; the heater's own case (E81) is left as it was. KS-01 gains seven generic devices (its benchmark lists them), so Check's *n of n things have no device yet* is now one of its incidental warnings.
- *Seen in Simulate:* T1-16's figure, printed right of the part as before, runs over its rating text. Step 6 puts each figure under its part, as E113 says.

**Step 4 (PR 260): E107.**
- *The load through a device:* `supplyLoads` gives each protective or switching device's figures beside the supplies', one pass a pole: with the pole taken out, a load counts through it where its supply is one side and its end the other. So a load fed two ways counts in full through each way (ruled), and live only through a closed pole. Each pole carries the current of its line or return. The circuit records each part's poles (`Circuit.poles`): an isolator's every function but an overload relay's, a fuse's, a fused or switched fuse terminal's. **A judgement call:** a knife (disconnect) terminal isn't a protective device and shows no load (the entry's list doesn't name it, though its *To look at* says *knife terminal*, read as the fused one).
- *Rated current:* a device's *Rated current (A)* and *Prints*, on breakers, isolators, fuses and contactors (`FORMAT_VERSION` 38). A contactor's main contacts read their coil's device, as that's where a contactor's device is given. Read against the highest pole; over is amber, with *Warning: … is over its rating: live … of …* (or *can go over … max …*) above the panel's lists, clicking to the part. A part with no rated current, and a fused terminal, never warns.
- *Rating box:* every isolator function has one (*Setting* on an overload relay, as before, by a param label that follows the function); greyed *From its device* when the device has a rated current, which then prints in its place.
- *On the sheet:* a device's figures at 1.8 mm under the part, amber when over; supplies' stay beside theirs until step 6 sorts the figures (E113).
- *Off the drawing's thread:* the Simulator posts its state to a worker (`loadworker.ts`) that compiled the project once; the newest answer wins. Only when the project says any draws or ratings. Draft, Layout and Check never ask. CK-18 is withdrawn; Claude's `simulate` reports loads and warnings; its devices tool takes `ratedA` and `prints`.
- **CP-02's times** (CP-02 as built says no draws, so Simulate doesn't work out its loads at all): in the browser, entering Simulate 157 ms on 0.8.58 and 157 ms now; a click settling 27 ms on 0.8.58 and 26 ms now. With every coil and lamp given 2 VA and every breaker 6 A, the loads take 25 ms a state in the worker (0.8.58 worked out supplies alone, 1.7 ms, twice on the drawing's thread). Check on CP-02: 118 to 125 ms on 0.8.58 and 109 to 119 ms now, medians of 41, alternating (CK-18 gone; E104's line costs nothing there, as CP-02 has no junctions).
- *KS-01:* rated currents on the incomer (20 A), SECONDARY (1.5 A type C, over at rest on purpose: live 1.58 A) and sheet 9's RCD (6 A type B 30 mA, carrying the service socket's 1 A); the contactor's 9 A AC-3. Prints move on sheets 1 and 9: those ratings.

**Step 5a (PR 261): E108, E109.**
- *E108:* *Pick by type ▾* beside *Set n picked to…* lists the types in the view, each with its count, in the order the rows come; choosing one ticks every row of that type, added to what's ticked, and the drop-down goes back to its heading. **A judgement call, on what a type is:** the row's own description up to its first *·* (*Indicator lamp*, *Coil, relay*, *Push button*), and for a strip, a module or plant its kind (*Terminal strip*, *Controller module*, *Plant*), so a group of several types splits as the entry asks.
- *E109:* setting ticked rows unticks them once the set is done (not if it's refused); *Untick all* shows beside it while any are ticked.

**Step 5b (PR 262): E114.**
- *Serials:* eight letters and digits from a set without 0, O, 1 or I, so one reads back plainly. A project's device gets one when it's made or read without one; the library gives one to each it reads without, and keeps it (written back once). An edit never changes it; a device sent from a project keeps its own unless the library has it already. A Design template's device keeps its serial unless the project has it under another id. `FORMAT_VERSION` 39: a project's device no longer says it came from the library (`library` gone): the serial matches it, and only while the window's open.
- *Kept apart:* a library device is edited in Properties like a project's, through the library alone. Using a library device brings it in with an id of the project's own; using one the project has (by serial) never overwrites it. *Take the library's* and the copy following an edit are gone.
- *The rundown reads every field a device has* (but its id, serial and the library's notes and pictures), so a field added later is listed by its key until it's given a label: there's no list of fields to keep up.
- **Judgement calls:**
  - ***Devices…*** stands in the Devices view's bar where *From the library…* was, as Properties for a picked device is the Devices view's. The view's *+ Device* still makes a device for the picked row and gives it; the window's makes a bare one, picked.
  - ***To library* and *Delete device* left Properties** for the window (one place for each thing): Properties edits, the window does.
  - ***Create new* and *Bring in as new*** name the new device *Name (2)*, so the two beside each other can be told apart in a list. A library device's *Duplicate* copies its notes, not its pictures.
  - **The table's *Used*** on the Library tab is how many things have its project twin; *–* with none.
  - **The *Add module* menu** lists library modules only once the library's been opened in the Devices window: the kickoff's rule that a project reads nothing from the library before. Before, it read the library when the menu opened. Layout's pictures of a part's library device likewise show only once it's been opened.
- *Looked at in the browser on KS-01* (the library in a scratch folder): six MCBs by *Duplicate*; *To library* on a lamp (*Same*); the library's edited, the project's copy *Differs*; *Sync to this project…* with *Draw* unticked syncs *Part* alone (still *Differs*); the project's copy changed and *Create new* leaves *Lamp 24 V AC* and *Lamp 24 V AC (2)* in the library; with the library folder moved away the project opens and its Devices view and window work, the Library tab empty.

**Step 6a (PR 263): E113, the tabs, filters and tree.**
- *The panel:* the clock bar with *Amps / VA* at its end; faults (red) and warnings (amber) above the tabs, each with *Show it*, past three under *n more ▾*; *Operate*, *Watch*, *Power* and *Expectations* with their counts; *This sheet / All sheets*, a search and a sort on each. The head stays in view as the list scrolls. Where it's left is `editor.simPanel`, kept while the project is open. Its rows are worked out in `src/core/simpanel.ts` (`panelRows`, `powerRows`); *Pinned* comes with 6b.
- *The tree:* `supplyLoads` now records what feeds what (`FeedNode`), off the drawing's thread with the rest. A device B is under A where taking A's poles out leaves one of B's poles with neither end on its supply; its parent is the deepest such. A load sits under the deepest device it's fed through (E107's rule), now whatever it draws: a load with no draw had been left out of every device's set, which moved no figure. A transformer is one node; a power supply's output sits under its input. Each load gets its own figures (`LoadFigure`), for this tab and 6b's *Figures*. A supply whose feed nothing reaches is *Dead*.
- **Judgement calls:**
  - ***Changed first*** times changes in real seconds, not the simulated clock, which stands still with no timer running. *Reset* forgets them.
  - **Children in the tree:** devices and supplies before the loads beside them, each as drawn (sheet, across, down), as *the order current reaches it*.
  - **On *This sheet*,** a row on the sheet shows with what feeds it, greyed where that's on another sheet, so no branch is cut off.
  - **The panel is 420 px wide** (it was 320), for a row's tag, label and state on one line.
  - **Pills:** *Site* for an Incoming supply, *No rating* for a device without one, *Load* or *No draw* for a load, *Over* when over a rating.
- KS-01 needs no new case: its sheets have each tab's rows. Its expectations are none, so the Expectations tab reads *No expectations yet.*

**Step 6b (PR 264): E113, pins, *Figures*, and each figure under its part.**
- *Pins:* ☆ on any row (Power's too) pins it to *★ Pinned*, kept in the file as `simPins` (`FORMAT_VERSION` 40), in the order pinned. `editor.togglePin` saves without an undo step, and undo and redo leave the pins as they are. *Pinned* ignores *This sheet* (what's pinned is wanted wherever it is); the search finds among it; it keeps pin order, so it has no sort.
- *Figures:* in the clock bar beside *Amps / VA*; the editor's (`simFigures`), kept while the project is open. Loads' own figures are new: a load with a draw prints *Live 0.21 A* over *max 0.21 A*, centred under it.
- **Judgement call, on where figures go (T1-16's, seen in step 3):** each block goes under its part as the entry says, unless that runs into another part (its texts and rating counted) or another figure; then right of the part, below its own rating, as it is, broken at its *·*, or broken again before *of*; then above; with nowhere free, where it runs into the fewest things (`placeFigures`). Widths are estimated from the characters (0.62 of the text height a character). On KS-01 T1-16's figure now stands right of it in three short lines, clear of F1-16 under it and of M1-26 beside it; every other figure on sheet 1 stays under its part, the lamps' each on two lines.
- *Looked at in the browser on KS-01* (a scratch copy with a *never* broken at rest, for the red): the fault in red and SECONDARY's warning in amber above the tabs; Q1-5 pinned from Operate, LAMP 1 from Watch, SECONDARY from Power, all three there after the project was closed and opened again; *Figures* through its five settings.
- README: Simulate's picture retaken (CP-01 in two tiles, the override switched on from Operate).

**Step 7 (PR 265): E112.**
- *The model:* `PlantItem.power` (`"others"` or `"panel"`; absent is *None*) and `powerPoints` (the ticked points' names) replace `powerByOthers`; a plant view's *Shows* is its `shows` param (`"power"` or `"controls"`, absent for both). `FORMAT_VERSION` 41. The section rules are in `modules.ts` beside the module runs (`powerTerminals`, `sectionTerminals`, `viewSections`, `sectionsDrawn`, `freeSections`, `plantDrawnOnce`): each section is drawn on the first view, in drawing order, that asks for it, so a view asking for one already drawn draws nothing, and Check says so (E86's line, reworded for sections).
- *Placing:* a further view (from Design, To draw, the Plant list or a script) is placed only where a section isn't drawn, and shows it; `Ctrl+D` likewise. E88's message names where each section is.
- *Simulate:* a plant from the panel draws through its first ticked Power input (SM-20).
- **Judgement calls:**
  - ***Shows* when the Power section goes** (*By others* or *None* picked, or every point unticked): every view of the plant asks for both again; the first draws the whole plant and the rest draw nothing, with Check's line. Nothing is deleted.
  - **The view's *Points* list in Properties** still lists every point of the plant, whichever section the view shows: it's where a point's expectations are read, not what the view draws.
  - **KS-01's supply fan:** its Power through three X0 terminals below the boundary on sheet 1, fed from the L1 to L3 rails, the feed routed by hand up off the rails' left ends, along above the sheet's parts and straight down, as the router took it through the rails' names and M1-26; PE through an earth terminal in X0 (an earth symbol in the field read as plant missing from Design). Its tag is now U1-8, its first view being on sheet 1. Check's count of loads that say no supply is 28, the fan's Power input added.
- *Looked at in the browser on KS-01:* the fan's *Power* reads *From the panel*, its *Power* point ticked (*Power input · U V W PE*); sheet 1's view *Shows Power*, *Controls: on sheet 5* greyed; sheet 5's *Shows Controls*, *Power: on sheet 1* greyed; `Ctrl+D` on sheet 5's says *Plant is drawn once, a section at a time: U1-8's Power is on 1-8 and its Controls on 5-6*. Print pictures: only KS-01's sheets 1 and 5 moved, the fan's new parts alone.

**Step 8 (PR 266): E115.**
- *The pair:* found by the isolator's id, its body a GA device item and its handle one with `part: "handle"`. They're tied where both are placed, the handle not freed, and the body is on a backplate behind the door the handle is on (`handleTie` in `ga.ts`). On the door front the plate's positions lie at the door's corner, plus the plate's inset in its enclosure, plus their own (`plateOffset`); "in line" is the handle's centre straight in front of the body's, within half a millimetre.
- *Placing:* `addGaItem` places the other part in line where it fits, or lines up the one just placed with the one already there. The second placed goes in line wherever it was clicked; where it won't fit, it stays where it was put and the handle is freed, and Layout says so. Moving (`moveGaItems`, and a position typed in `updateGaItem`) moves the other by the same amount. Where the other would go off its plate, off its door or onto another device, the move is refused and says why. `setHandleFree` frees, or lines up again (refused where the handle won't fit). A handle freed is `GaItem.free` (`FORMAT_VERSION` 42), and a tie out of line is freed as the file is read, so nothing moves by itself.
- **Judgement calls:**
  - **"Onto another part" means another device on that sheet,** not a rail, trunking, a label plate or a dimension: a handle often sits on a plate, and a body on a rail.
  - **Only the partner is checked:** a move of the part itself is as free as any GA move today (moves aren't checked for fit), so only what follows can be refused.
  - **No fixture had a door with a backplate behind it,** so KS-01 has the case, as the plan says: a tenth schematic sheet, *Through the door*, a two-pole isolator worked through the door on the spare 24 V supply (so it adds no load to any figure) feeding a lamp, and two GA sheets, *Door* (one door, 400 × 500 mm) and the backplate made behind it with *Add a backplate for each door*, the body placed on the plate and its handle placed with it. KS-01's findings move with it: S24 and S0V feed two parts each, *61 of 82 things*, and, KS-01 now having a GA, *91 schematic parts aren't on a layout sheet*.
- *Print pictures:* DB-01, CP-02 (the two that place handles; neither has a backplate behind a door) and CP-01 and BMS-01 unchanged. KS-01's sheets 1 to 9 differ only in their title blocks' *n of 12* (was *of 9*), and sheets 10 to 12 are new.
- *Looked at in the browser on KS-01:* the body picked on sheet 12, its Properties saying its handle is on sheet 11, in line; nudged, the handle followed; the handle nudged up until the body would leave its plate, refused with *Its body can't follow: it would go off the plate on sheet 12. Free its handle to place them apart*; *Free its handle*, the handle moved alone; *Line up again*, back in front of the body.

## 7. After this build

The user tests it. More fixes need the user's word and a plan of their own. Round two (E2, E4, E7, E12, E18, E19, E20, E21, E23) still has no plan, and its stops stand (`design-v0.8.md` §7). Verify (E6) is v0.9's.
