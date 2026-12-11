# Ferrule v0.8.x11: the plan for the eleventh fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Ten fix builds followed, the tenth on 9 and 10 December (`design-v0.8.x10.md`, PRs 338 to 353, build 0.8.157). **This plan is the eleventh:** E274 to E292, raised by the user on 10 December from a full QA pass of 0.8.157 and ruled the same evening.

**18 entries to build** (E284 is withdrawn), in four groups.

- **Fixes:** part icons black on a dark theme (E274); the Network view black on dark (E275); a plant's device links doing nothing with no device, E246 reopened (E279); a short DIN rail drawn turned (E286).
- **The sheet and the layout:** a wire's colour slides by itself (E276); load figures at 1.8 mm with a thin edge (E281); a wrapped link label justified to its arrow (E285); a DIN rail drawn with its slots (E286); no device on trunking (E287).
- **The interface:** Dark follows Dark+ (E288); Design's and Draft's top bars (E282, E283); *To draw* folds away while placing (E280); a bottom bar for hints and where you are, the hint box gone (E289); the Devices window's rows and page (E290).
- **Design and devices:** a device drives its part, for every kind (E291); a plant's terminals on its page (E277); Duplicate, Save as template and Delete once (E278); Design edited in place, its Properties column gone (E292).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/rules.md`: the standing rules, R1 to R48. Each is cited by its number.
3. `docs/enhancements-v0.8.md`: the list, 292 entries. Read the head's bullet *Found testing build 0.8.157*, then E274 to E292, every one, before step 1.
4. `docs/functional-specification.md`: what build 0.8.157 does.
5. `design-v0.8.x10.md` §6: what the tenth build decided.
6. In the folder, staged to look at and never brought into the repo: `next-session.md` and `qa-v0.8.157.md`.

**There are mock-ups, on a design canvas, not in the folder:** *Ferrule mock-ups: 0.8.157 QA*. Its boards: *Devices window* (E290), *Draft* (E283's bar, E289's bar, the toast's place), *On the sheet* (E281, E285, E286), *Dark, following Dark+* (E288), and under *Design edited in place*: *Controller B* and *Equipment B* (E292, with E277's terminals table). *Controller A* and *Equipment A* were not picked. The session can't be counted on to open the canvas, so **each entry says in words what its board shows**, and the entry is what's built. Pictures the user gives of the boards are looked at and never brought into the repo.

**Each entry names where its code is, as read at 0.8.157.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **The rules stand** (`docs/rules.md`). A step that finds it must turn a numbered rule round in a way not listed here stops that PR and says so in §6.
  - **Rules reworded, each in the PR that builds its entry:**
    - **R21** (E289): its examples of a hint name the bottom bar in place of E207's box and the line at the foot of the sheet. Its rule doesn't change: no Help window.
    - **R41** (E289): where it says E207 shows the table's rows as hints, it's the bottom bar that shows them.
    - **R46** (E291): widened from its three cases to every kind in *Suits*, with the test the user gave: what depends on the part is its device's; anything of the layout, or the same whatever the part (labels, rotation), isn't.
    - **R47** (E288): the palette gains one name, a filled button's ground.
  - **New rule, written in with E292:** *Design is edited in place and has no Properties column: a picked module in the strip under the rail, a plant in the block on its page, a point in the strip at the foot. Draft and Layout keep Properties.* Under G.
  - **R40 gains names:** *Schedules* (Design's, in place of *Points schedule*); *Add terminal*; the names E291's new fields are given.
  - **Rulings turned round, none of them a numbered rule:** E240's hint box under the toast (the box goes, E289; the toast keeps its place); E265's third column (E292); v0.5 A67's Terminals window for plant (E277; a module's stays); E272's colour tied to its number's place (E276).
- **This build is E274 to E292, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E12, E18, E19 beyond its feed, E20, E21, E23. Nor E6, E3, E110, E168, E284, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **A bug is seen failing before it's fixed:** E274 and E275 on Dark; E279 on a KS-01 plant with no device; E286 on a rail 28 mm long. One that can't be made to fail is parked, with what was tried in §6.
- **An edit doesn't hold the sheet up** (E234). The timing test stays green to the end.
- **One drawing, in black and white** (R22); the sheet isn't themed (R47). Steps 1, 2, 5, 6b and 7 must move nothing on any print.
- **Red is a fault, amber a warning** (R36), in every theme and on E281's figures and E287's outline.
- **Nothing moves by itself; it's offered** (R31). E287 refuses a drop and puts the thing back; it pushes nothing aside. E291 redraws nothing where a device and the drawing disagree: Check says so.
- **Check gets no finding the list doesn't ask for** (R39). Asked for here: E287's *sits on trunking*, and E291's device and drawing disagreeing.
- **A plant never changes a device** (R48). E291's fields are set in the Devices window only; on the part they're greyed.
- **A device's terminals are a row each,** and so are a plant's on its page (E277): one box and *Add terminal* adds one. Never one typed box of ids.
- **Plant and modules share one piece of code** (R8): E292's point strip is one component for Equipment and Controller.
- **Nothing is dropped by E292.** Every field and action of Design's Properties (a plant's, a point's, a module's, a system's, a part's) is still there after step 7, and §6 says where each went. A point's channel is still allocated by hand (R19).
- **Loads and ratings are Simulate's alone** (R33). E281 changes how figures are drawn, not where they're worked out.
- **No Help window** (R21). E289's hints are read from the one table of keys (R41), never kept up by hand.

## 2a. What was read before this plan, and what wasn't

Read against the source at 0.8.157 (commit b0917d3):

- **E279:** `DesignProps.svelte` lines 395 and 405 and `editor.svelte.ts` `showDevice`: with no device both links pick the plant's row in Equipment, where the user already is. `ControllerProps.svelte` line 144 and `GaProps.svelte` lines 265 and 356 call the same way.
- **E278:** *Duplicate ×n…* is at `PlantPage.svelte` 64 and 103, `DesignProps.svelte` 412 and 425, and `EditorView.svelte`'s Design bar; *Delete* at `PlantPage.svelte` 65 and 105 and `DesignProps.svelte` 415.
- **E282, E283:** `EditorView.svelte` lines 714 to 760 (Design) and 795 to 804 (Draft).
- **E284, E289:** the toast's style at `EditorView.svelte` 1256, written as over the hint box.
- **E286:** `GaLayer.svelte` 261 draws a rail as a box with a centre line; `ga.ts` `railMidway` reads `upright = rail.h > rail.w`. A rail has no direction of its own: the entry now gives it one.
- **E287:** `ga.ts` has `overlaps` (867) and E194's butting of trunking runs; `checks.ts` 424 already warns of two devices overlapping on a rail.
- **E288:** `palette.css`, its names and Dark's values.
- **E291:** `devices.ts` `DeviceEntry` (takes, draw, poles, rated current, *Prints*, ways, colour, terminals, gives, rating, efficiency) and each part's `params` in `symbols.ts`. The entry's table is a first pass from those lists.
- **E290's note:** `DeviceProps.svelte` 253 to 278: a library device has *Notes* and *Add pictures…*; the line on a project device stays.
- `FORMAT_VERSION` is 55 (`model.ts`).

**Read against the source afterwards, 10 December 2026, 19:25** (a second pass, at the same commit; `main` has no PR open and the tenth build's PRs are 338 to 353, step 0 being 338):

- **E274 and E275 are one cause.** `SymbolIcon.svelte` and `NetworkView.svelte` both draw through `Prims.svelte`, the sheet's own component, whose stroke is written black (it's one of the files the palette test leaves out, as the sheet's). Fix them together: `Prims` takes its ink from one property that's black unless its parent sets it, and the icon and the Network view set it to the palette's text. Nothing on a sheet sets it, so no print moves. The Network view's own panels read the palette already.
- **E288's red fails the palette test as it stands.** `v08x10step7a.test.ts` holds Dark to 4.5:1 for `--error` on `--error-bg`, among others. Worked out from the entry's values: `#f14c4c` on `#5a1d1d` is **3.6:1** (4.3:1 on `panel #252526`). The rest pass: `text-3` on `panel` 6.3, on `raised` 5.4, on `field` 4.5 (only just); `accent` on `panel` 5.0; `warn` on its ground 6.1; `good` on `panel` 7.7; white on the filled button's `#0e639c` 6.4. See §5, point 11.
- **E279 isn't the same from Layout.** `GaProps.svelte` 265 and 356 call `showDevice` from Layout, and there it does go somewhere: the part's line in Equipment's *Parts*, which is where a part is given a device. 265's link is worded *In Design →*. See §5, point 12.
- **E289:** `keys.ts`'s `Bench` is draft, annotate, layout and simulate. Design has no rows, so its bar shows the right-hand side and whatever hints step 5 gives it; none is made up for the sake of it.
- **E291:** `DeviceEntry` has no field today for a coil's function code, a timer's kind of timing, auxiliaries, *Safety isolating*, a fused terminal's rating, a lamp's test terminal, a selector's changeover and positions, a motor's rating or an earth block's terminals; `poles` and `ways` are there and are read for fewer kinds than the entry's table has.

**Not read, so each step starts by reading its entries' code:** E274 (`SymbolIcon.svelte` only skimmed), E275, E276, E277 (`TerminalsDialog.svelte`), E280, E281 (the figures' styles weren't found by name in `drawing.css`), E285, E289's pointer place and key rows, E292's components beyond `PlantPage.svelte`. **E291's dropdowns** (a coil's kind, a timer's timing, a breaker's poles and curve, a contact's type) weren't read: step 6a reads every kind in full and sorts each property by the user's rule before building.

**Dark+'s values (E288)** were taken from the theme's two files where they set them (the editor's ground, tabs, menus, placeholder, the syntax colours) and otherwise written from memory of the editor's defaults. Step 2 reads each against the editor's source before it goes in, and notes any that differ in §6.

**Read against each other, 10 December 2026** (each entry's *From the sweep* note says what changed in it):

- **E278, E279 and E292:** E292 takes away the column the other two tidy. They're built with it, in step 7, to where things end up: no button is moved twice.
- **E277 and E292:** the terminals table is on the page in both; the point's terminal roles are in the point's strip.
- **E290 and E291:** E291's fields are built first (6a), and E290's layout holds them (6b).
- **E284 and E289:** the toast stays at the bottom right, above the bar; only the hint box goes.
- **E286:** a rail keeps its direction as its own. A file change the entry didn't have as first written.
- **E287 and E194:** trunking against trunking is left to E194.
- **E287 and E253:** a rail moved with its kit onto trunking is refused whole.
- **E292 in Controller:** a module in the strip under the rail; a picked channel's point in the strip at the foot.
- **The format moves three times:** E276 (a colour's place), E286 (a rail's direction), E291 (a device's fields). The fixtures are rebuilt each time (R43).

## 3. The order of work

| Step | PR | Entries | Prints | File |
|---|---|---|---|---|
| 0 | 1 | The list and this plan into the repo; `CLAUDE.md`; version | none move | |
| 1 | 1 | E274, E275, E280, E282, E283, E279 (Layout's part) | none move | |
| 2 | 1 | E288 | none move | |
| 3 | 1 | E276, E285 | wire colours don't move until dragged; wrapped link labels move | format 56 |
| 4a | 1 | E286 | layout sheets: rails | format 57 |
| 4b | 1 | E287 | none move | |
| 5 | 1 | E281, E289 | none move (Simulate's figures aren't printed) | |
| 6a | 1 | E291 | none move: the fixtures' devices are filled to match | format 58 |
| 6b | 1 | E290 | none move | |
| 7a | 1 | E277, E278, E292 for Equipment, E279 (Design's part) | none move | |
| 7b | 1 | E292 for Controller | none move | |
| 7c | 1 | E293 (added after the kickoff, ruled 10 Dec 2026, 19:51: built last) | none move but a LAN on a network sheet: KS-01's | format moves on |
| 8 | | Fixtures, the sweep, publish, the QA list | | |

Twelve PRs, step 0 and E293's (7c) among them. No more than the table has.

## 4. The steps

**Step 0.** Bring `enhancements.md` in as `docs/enhancements-v0.8.md` and this plan as `docs/design-v0.8.x11.md`. `CLAUDE.md`: this build's entries and plan; R1 to R48. Version 0.8.158.

**Step 1: small interface fixes.** E274 and E275 seen failing on Dark first. E282: *Check*, *To draw…* | *Schedules* | *Devices…*, *Templates…* | *Import points…*, then a view's own buttons. E283 as listed. E280: the window hides for the placing and comes back as it was. E279 here is `GaProps.svelte` only.

**Step 2: Dark+.** Read each value against the editor's source. The new name goes into all four themes (the others give it their accent). The palette test still passes. Screenshots: E260's sweep, Dark only.

**Step 3: wire colour and link labels.** E276: a second place on a wire; *Reset* puts both back; CK-85 reads each label's own place. E285: the side is read from where the block sits against its arrow. A KS-01 case each.

**Step 4a: the rail.** A rail's direction stored and read everywhere (`railMidway`, the drawing, E253's carrying). Then the slots. The 28 mm rail on KS-01.

**Step 4b: trunking.** One test, called from every way in: a drag, placing, a typed distance (E216), align and distribute, a nudge, a rail moved with its kit (E253), trunking dragged longer. Amber outline, put back, a plain toast. Alt doesn't pass it. Check's finding for one already there. KS-01 gets a device left on trunking as that case.

**Step 5: figures and the bottom bar.** E281 on CP-02 sheet 3 and KS-01. E289: the bar in every workbench; the hint box's component and the foot line removed; the toast's style no longer leans on the box. R21 and R41 reworded.

**Step 6a: devices drive parts.** Read every kind's properties in full; sort each by the rule; put the sorted table in §6 before building. Fields on the device, greyed on the part with the device's value, empty falls back to Draft, Check on a disagreement. The fixtures' devices are filled in so no print moves. R46 reworded.

**Step 6b: the Devices window.** Rows and page as the board, holding 6a's fields.

**Step 7a: Equipment in place.** The plant's block, the point's strip at the foot, the terminals table (E277), the heading's three buttons (E278), no *Set on its device* with no device (E279). Then the column goes. §6 lists where every field and action of `DesignProps.svelte` went.

**Step 7b: Controller in place.** The strip under the rail for a picked module; the same point strip at the foot for a picked channel. The layout of tiles and cards isn't touched. `ControllerProps.svelte`'s fields listed in §6 the same way. The new rule goes into `docs/rules.md`.

**Step 7c: E293.** A network's *Kind* is *LAN* or *Bus*; the Switch box drawn by itself goes; a LAN drawn straight off the controller, off its own ports, or through a plant marked *Network switch* (a tick in its block, governed by its device's); a switch's row in the address table asks for no address; the LAN's heading clear of its lines. KS-01's network is the case.

**Step 8: the build.** As the kickoff says. The QA list ends with *After the QA: tidy the three examples*, carried over from `qa-v0.8.157.md` as written.

## 5. Built as drafted, to be judged in testing

1. **E276:** how a colour and a number read once each can be slid, and whether *Reset* putting both back is right.
2. **E281:** ink blue, no *Live*, dark amber *no draw set*.
3. **E285:** link ends only.
4. **E286:** slots 18 × 6.3 mm every 25 mm, lips 4 mm in; one shortened slot on a rail too short for a whole one.
5. **E287:** Alt doesn't override; a rail against trunking isn't tested; device on device off a rail isn't tested.
6. **E288:** the values as read against the source; the filled button's blue.
7. **E289:** what's on the right of the bar, and nothing on it a button.
8. **E291:** the sorted table of step 6a, and a selector's position names staying the drawing's.
9. **E292:** Points above Terminals on a plant's page, though terminals are filled in first; a point's strip at the foot of Controller as well as the module's strip under the rail; what several plant picked can set together.
10. **E277:** a module's *Terminals…* still a pop-up.
11. **E288's red** (found after the plan, not ruled): the 4.5:1 test isn't loosened. Words in red on Dark are lightened until they pass (`#f48771` gives 5.3:1 on `#5a1d1d`, 6.2:1 on `panel`); Dark+'s `#f14c4c` is kept where red is an edge or a mark with no words.
12. **E279 in Layout:** built as the entry says (§6, step 1): with no device, a door device's *Devices →* opens the Devices window; *In Design →* still goes to where a part is given its device.
13. **E291, a property that changes a part's terminals** (poles, ways, auxiliaries, changeover, positions, a lamp's test terminal, an earth block's terminals): the box greyed at the device's value, nothing redrawn by itself, Check saying where they differ. **Ruled 10 Dec 2026, 19:25: the part gets *Take the device's***, as a plant has (R48); it's in the entry and is built in step 6a. To judge in testing: what happens to wires on a terminal that goes. *Ruled 11 Dec 2026, as built:* they're taken with it.

## 6. Changed during build

### The list after the kickoff (10 Dec 2026, 19:51)

- **E293 was added for this build, built last** (the user's word): a LAN drawn as it's wired. It's step 7c in §3, after Design's rework and before the build. Brought into the repo with step 2's PR.

### The list later the same evening (10 Dec 2026, 20:14)

- **E294 and E295 were logged for a twelfth fix build, marked not to be built in this one** (the Network view as a block diagram read down, with *Export PDF*; a run of many devices on a network with no plant each). Brought into the repo's list with step 3's PR, unticked. Nothing of them is built here.
- **The picked boards are in the folder as pictures** (`mockups\x11\`), staged to look at; they never come into the repo.

### Step 1 (PR 355): E274, E275, E280, E282, E283, E279 (Layout's part)

- **E274 and E275, seen failing first** on Dark: the part picker's icons near-black on the panel, the Network view's drawing black on dark grey. One cause: both draw through `Prims`, the sheet's own component, whose ink was written black. `Prims` now draws in `--prim-ink`, black unless a parent sets it; `SymbolIcon` and the Network view set it to the palette's text (and the paper under a symbol's filled parts to their own ground). Nothing on a sheet sets it: no print moved. *E274's list:* the Draft browser's part picker is the only list that draws part icons; Equipment's *Parts* and *To draw* have none.
- **E282.** Design's bar is the same on each of its views: *Check*, *To draw…* | *Schedules* | *Devices…*, *Templates…* | *Import points…*, then the view's own after a rule. **Called:** *Templates…* and *Import points…* show on Controller and Network too (they were Plant's only), since the bar is one bar; *Devices…* left Parts' own buttons, where it was twice (R6). *Schedules* still opens on its Points tab.
- **E283.** Draft's bar in the ruled order; nothing added or taken away.
- **E280.** The floating window is hidden (kept, not closed) from *Place on sheet* or *Place another view* until the view is placed or the placing ends; it comes back where it was, on the same line. **Found and fixed with it:** `Esc` closed the hidden window rather than cancelling the placing, as the window still had the focus; a window that's away is now out of `Esc`'s reach. **Called:** To draw in a tile stays in its tile: it sits beside the sheet and covers nothing. A plant view is always placed once, so *with Alt held* needs nothing more.
- **E279, in Layout.** A door device's *Devices →* with no device opens the Devices window (it went to the part's line in Equipment). *In Design →* is kept, and still goes to that line, where a part is given a device. **This corrects §5 point 12**, which had read it the other way: the list wins. The plant's and module's links are rebuilt with E292 in step 7.
- **Prints:** nothing moved on any sheet of the five examples.
- **README screenshots** are retaken at step 7b, when Design's layout settles, as x10 did at its last interface step.

### Step 2 (PR 356): E288, and E293 brought in

- **Read against the source first,** as the entry asked: the theme's two files (`dark_vs.json`, `dark_plus.json`) and the editor's defaults for a dark theme. Every value the entry gives is the editor's, under the name the entry gives it, but one: *button* `#3a3d41` is the editor's inactive-selection grey, not a button colour of its own (its secondary button is its list hover, `#2a2d2e`, which barely shows on the panel); kept as the entry has it. Each value is named in `palette.css` with where it's from.
- **The red, as §5 point 11 reads it.** `#f14c4c` on `#5a1d1d` is 3.6:1. The editor's own red for words is `errorForeground` **`#f48771`** (5.3:1 on its ground, 6.2:1 on the panel): **Dark's `--error` is that, everywhere**, the badge and a fault's edge included. **Called:** no second red for edges and marks: one name stays one name, and the editor uses `#f48771` for an error's words the same way.
- **The filled button took two names, not one** (`--fill`, `--on-fill`): Dark's text on its bright tones (a red or amber badge, the ✕) is dark, so `--on-accent` can't also be white on the button blue. In the other three themes `fill` is their accent and `on-fill` their text on it, so nothing there changed. Eight filled buttons read them (a primary action; a segment that's on, in Simulate's panel and the Terminals window). R47 reworded for the count.
- **Grounds tinted, as Solarized's are:** *good* and *lit* at 16% of their colour on the panel, *violet* at 12% (at 18% its text fell to 4.1:1). The contrast test now reads a mixed ground and also holds: quiet text in a field (4.5:1, only just), white on the filled button (6.4:1), a badge's text on red and amber, *lit*, *violet*, a toast's text.
- **Found with it:** `v08x9step4b`'s test that builds and checks KS-01 and CP-01 took 5.6 s here against bun's 5 s limit: given 30 s. Nothing it checks changed.
- **Looked at:** E260's sweep in Dark (Draft, Check, To draw, Schedules, Supplies, the Devices window, Equipment's two lists, Controller, Network, Simulate, a door): neutral greys, no blue cast, quiet text and the amber warning readable.
- **Prints:** nothing moved on any sheet of the five examples.

### Step 3 (PR 357): E276, E285

- **E276.** A leg has `colourAt` beside `labelAt` (format 56). `wireTexts` places a colour that's been slid where it was put, on its side of the wire there, with no search (set by hand, as a slid number is); one not slid sits across from the number as E272 puts it, and goes with the number when the number is slid. The canvas reads which text was grabbed (`data-role`) and slides that one alone; Properties' *Number and colour back to their place* clears both. A wire whose label a link end prints (A27) prints its own again once either is slid. CK-85 reads each where it now is, through the same sheet texts.
- **KS-01 sheet 16 gains SLIDE (a push button) feeding SLID (a lamp),** the wire between orange by hand, its colour slid to 0.85 of its length: its number stays at the middle, on its left, its colour by the lamp on its right. **Called:** a lamp, not a coil: a coil with no contacts is a Check warning the case doesn't need. KS-01's pinned findings move by the counts only (two more parts: 71 of 106 with no device, 37 loads, 75 parts off a layout).
- **E285, as the board draws it.** `justifyLinkBlock` (`symbols.ts`) runs after the block's drag: a link end's lines over two are re-anchored by where the block sits against its arrow (within ±0.6 of the end's point): over or under it, centred; else start or end. Where it's left as placed, every link end already sat on the side the rule gives, so nothing moved there.
- **KS-01's three cases:** TO CONTROLLER (sheet 3) wrapped as placed, its lines starting together; FROM DOOR SWITCH (sheet 5) wrapped and dragged under its arrow, centred (it shows its source's label, TO DI1, with its place); TO DI1 (sheet 6) wrapped and dragged left of its arrow, its lines ending together by the arrow. An older E148 test that held every link end to one line now leaves out those given a *Label width*.
- **Prints:** KS-01 sheets 3, 5, 6 and 16 moved, as the plan has it; nothing else on any example.

### Step 4a (PR 358): E286

- **Seen in the code first** (no fixture had a rail shorter than 35 mm): the dashed line was drawn along a rail's longer side (`w >= h` in `GaLayer`), and the same test sat in `updateGaItem` (which side is held at 35), `railFill`, `railMidway`, `snapToRail`, `railUnder`, the size handle and Properties, so a 28 mm rail drawn level would have been read as upright everywhere, not only drawn turned.
- **A rail keeps `upright` as trunking does** (format 57): set when it's added (from how it was drawn; a rail drawn by dragging says its way, so a short level one stays level), turned by R, kept in the file. `runsUp` (`ga.ts`) is the one reader, for a rail and for trunking; every place above reads it. A rail added is held to 35 mm across its way at once, centred where it was put.
- **Drawn as perforated rail** (`railSlots`, `RAIL_SLOT`): lips 4 mm in, slots 18 × 6.3 mm round ended every 25 mm, centred on the length; under 18 mm, one slot 3 mm short of each end. **Called:** the slots are drawn paper-white on the rail's grey, with the lip lines thinner than the outline, as the board has them.
- **KS-01's backplate gains a level rail 28 mm long** under the earth bars: one whole slot, run level. Its fill adds the info line every rail has (*rail 2: 0 of 28 mm used*), so KS-01's pinned findings gain that line.
- **Tests moved with it:** E201's upright-runs test handed `railMidway` a box with no way of its own: it now says it's upright.
- **Prints:** every backplate with a DIN rail moved (BMS-01 12, CP-01 5, CP-02 33, DB-01 4, KS-01 13), as the plan has it; nothing else.

### Step 4b (PR 359): E287

- **One test, one guard.** `onTrunking` (`ga.ts`): a device's or earth bar's outline against a run of trunking's, on the same sheet, a whisker short of touching so butting up is fine. `offTrunking` (`ops.ts`) wraps every layout edit that moves or sizes things (adding, changing, moving, turning, copying, trunking widened); placing on a rail, a drop, *Close up*, a nudge, align, distribute and a typed distance all move through those, so each is guarded once. An edit that leaves something **newly** on trunking is refused whole; the editor runs edits on a copy and keeps only what isn't refused, so it goes back, and its message is a plain toast (*K1 can't sit on trunking*; *An earth bar can't sit on trunking*). A pair there before the edit isn't refused for staying.
- **While dragged,** what would land on trunking (or the run dragged onto a device) is outlined in amber, the palette's warning, over the sheet.
- **CK-89**, *Sheet 13: K7-46 sits on trunking*, once a thing, in *Layout*.
- **Read first, as the plan asked: two fixtures had devices on trunking.** CP-01's and BMS-01's controllers: their scripts gave `placeModulesOnGa` a rail's centre line where it takes a top-left corner (as the interface and its own test give it), so the modules missed the snap and hung 50 mm low, across the trunking under the rail. **Moved off in their scripts:** they're given a corner now and sit on the rail's middle. **Seen, not changed:** CP-02's script makes the same slip, but it has no trunking under that rail, so nothing forces it (fixtures change only where an entry forces it); its controller hangs below its rail on sheet 33. *For you:* say if it should be lifted too.
- **KS-01:** K7-46 set on the trunking across the backplate after it's made, as a file from before could have it; the finding is pinned, and the parts-off-a-layout count drops by one. **Called:** K7-46, not K1-52 (first tried): an E181 test expects K1-52 among the parts still to place.
- **Tests moved with it:** an E208 test's second earth bar, at the 270 mm its default ways now give it, lay across a run; it's given 2 ways (88 mm).
- **Prints:** BMS-01 sheet 12 and CP-01 sheet 5 (their controllers up onto their rails) and KS-01 sheet 13 (K7-46); nothing else.

### Step 5 (PR 360): E281, E289

- **E281.** *Live* goes from every figure (a device's, a load that feeds a supply's, the phase line's *A phase: live* now *A phase:*): the first figure is what's drawn now, *max* names the other. The figures are set in the drawing's own blue at normal weight, with a thin paper-coloured edge that keeps them clear of a line they cross, in place of the slab; one over its rating or with no draw set is in a darker amber. **Called:** the two colours are drawing colours (`drawing.css`, `--sim-figure`, `--sim-figure-warn`), not the palette's, as the sheet isn't themed (R47); both hold 4.5:1 on paper.
- **E289.** One bar at the foot of the window in every workbench, on the panel's ground: on the left what's hovered (its name) or the tool in use, with its keys, read from E207's one table, cut at the right; on the right *n picked*, *Pointer at* (the column on a drawing sheet, mm on a layout), *Sheet n / m*, the zoom, and *Saved hh:mm* (green) or how saving stands (red on a failure). Nothing on it is a button. The floating hint box, its effect and its styles are gone from `Canvas.svelte`; `Canvas` publishes what the bar shows (`editor.bar`). **Found reading:** there was no separate line at the foot of the sheet to remove; the hint box was the only one. **Called:** Design's bar shows *n picked* and the save only (it has no sheet, pointer or zoom); the zoom reads 100% where the sheet's width fills the view, as the view's own zoom does.
- **The toast** sits just above the bar, its own style, nothing borrowed from the hint box (WN-33).
- **R21 and R41 reworded:** the keys a tool takes are on the bottom bar, not in a box over the sheet.
- **Tests moved with it:** the hint-box tests (E207, E219, E264) read the bar; the figures' expectations lose *Live*.
- **Prints:** nothing moved for this step (the figures are drawn only while simulating). The print diff showed KS-01 sheet 13 against a baseline taken before step 4b's K7-46 was settled; it's that step's change, already merged.

### Step 6a (PR 361): E291

**Every kind's properties, read in full from `symbols.ts` and sorted by the rule** (what depends on the part can be driven by its device; anything of the layout, or the same whatever the part, can't), before building. *By hand* is a property that changes the part's terminals: greyed at the device's, said where it differs, taken with *Take the device's* (R48). *Drawn* is one that changes no terminal: drawn and simulated from the device (as a lamp's colour, E264).

| Kind (part) | Already the device's | Now the device's | How | Stays the drawing's |
|---|---|---|---|---|
| Timer coil | takes, draw, poles (Check's) | *Timing* (the coil's *Function*), *Maker's function code* | drawn | *Time*; tag, label, the contact table |
| Relay, contactor coil | takes, draw, poles (Check's) | none | | everything else |
| Circuit breaker, RCD (isolator part) | rated current, *Prints* | *Poles*, *Auxiliary poles NO*, *NC* | by hand | *Operator*, *Function* |
| Isolator, motor protection breaker | rated current, *Prints* | *Poles*, *Auxiliary poles NO*, *NC* | by hand | *Operator*, *Function* |
| Contactor main contacts | (the coil's device) | none | | its poles: Check reads them against the coil's device (A70) |
| Overload relay | | none | | *Setting* |
| Fuse | rated current | *Poles* | by hand | |
| Fused terminal | rating (its strip's device, E167) | | | its strip, its place |
| Push button | colour (door) | *Poles* | by hand | each pole's NO or NC, *Head* |
| Selector | | *Poles*, *Positions*, *Changeover* | by hand | each pole's positions, *Head* |
| Indicator lamp | colour (E264), takes, draw | *Lamp test terminal (T)* | by hand | *Test feed* |
| Earth block | | *Terminals* (the device's *Terminals*, held as `ways`) | by hand | *Strip*, *Horizontal* |
| Connector (plug and socket) | | *Ways* | by hand | |
| Distribution block | ways (Check's) | | | |
| Transformer | takes, gives, rating, efficiency | *Safety isolating* | drawn | |
| Motor | takes, draw | *Rating* | drawn | *Phases*, *Type* |
| Socket outlet | takes, draw | | | *Earth from the top* |
| Plant | terminals, *Generic* | | | points |
| Controller module | its channels | | | |
| Earth bar (layout) | | *Thread*, *Ways* | by hand (its size goes with them, E254) | where it sits |
| Earth terminal | | nothing of its own | | its strip |

- **One table, one reader.** `drives.ts` holds every row: the device's field, the part's param, the kinds that offer it, the parts it reaches, and whether it changes terminals. `partDriven` reads what a part's device sets; `drawnFromDevice` gives what's drawn (through `GeometryText.params`, which `localGeometry` lays over the part's own, so the canvas, the print, the text room and the legend all draw it); Simulate and a contact's timed marks read the coil through `withDevice`. `partDiffers` is what Properties and Check say. Nothing else reads a device for a part's setting.
- **New device fields** (format 58): `timing`, `code`, `aux`, `auxNc`, `positions`, `changeover`, `testPin`, `safety`, `rating`, `thread`; `poles` and `ways` now offered for the kinds whose parts take them. Each reads only as a value it can be (an auxiliary count of 0 is a value: a device with none). They sync and show in a rundown as any field does.
- **The device's page** lists them by kind; each starts *–* (empty: Draft's stands). Yes-or-no ones are a three-way drop-down (*–*, *Yes*, *No*), so *No* on the device is said, not left as empty. **Called:** numbers with a short range (auxiliaries, ways up to 24) are drop-downs, as the part's own boxes hold.
- **Properties:** a driven box is greyed, *2 (its device's)*; where a by-hand one differs, under it in amber *Drawn with 3: not as its device has it*, and one *Take the device's* under the settings. **Called:** the button is shown only where something differs. Layout's earth bar Properties do the same for *Thread* and *Ways*.
- **Check, CK-90:** *Sheet 17: 3P DRAWN (F17-56): Poles drawn 3, its device, MCB 2P 6 A type B, has 2*, a setting a line, in *Devices*; an earth bar's the same.
- **Take the device's** writes the differing settings to the part through `updateElement`, one undo step; what happens to a wire on a terminal that goes is `updateElement`'s rule as it was (DR-100: it's taken with the terminal; written here at first as *left loose*, corrected 11 Dec 2026, and ruled right as built). An earth bar's through `updateGaItem`, so trunking's guard (E287) still holds.
- **Called:** a relay's and a contactor's *Maker's function code* isn't offered: the part has the box on a timer only (it's hidden on the rest), so only a timer's device carries it.
- **The fixtures' devices filled in** from what their parts are drawn with (`src/bench/devicefill.ts`, run at the end of each build): a setting is filled where every part using the device has it alike; where they differ, left empty, so each part's own stands. One did: KS-01's *Lamp 24 V AC* is given to lamps with and without T, so its *Lamp test terminal* is empty. No part on CP-01, DB-01, CP-02 or BMS-01 differs from its device.
- **KS-01 gains sheet 17, *Devices*:** TIMED A (its device sets *Off delay* and code B, drawn so, its contact's marks too); TIMED B (its device sets *Interval* and leaves the code empty: its own (A) stands); 3P DRAWN (three poles, a two-pole device: CK-90, greyed at 2, *Take the device's*). The timers' devices say nothing they take or draw and the lamps have none, so no supply another sheet reads is loaded by it. Its findings add the CK-90 line and move the no-device and no-supply counts.
- **R46 and R48 reworded** for every kind: R48 now says *a part*, not *a plant*.
- **Prints:** KS-01's new sheet 17, and on every KS-01 sheet its count in the title block (*12 of 17*); nothing else. The plan's table had none moving for this step: it didn't count the KS-01 case a sheet of its own.

### Step 6b (PR 362): E290

- **A row:** its name, maker and part number quiet on the same line, *n used* at the right (with *Same* or *Differs* under it where the library has it); under it, chips (`deviceChips`, `drives.ts`): its kind's figures as E125 has them, *not set* in amber, then each E291 setting that's set (*Timing TOF*, *Code B*, *Aux NO 0*), an earth bar's thread and a lamp's or push button's colour. Size and *Not in the library* are off the row.
- **The page's heading:** its kind in the accent, its name, one quiet line (maker · part · where it's kept · serial), the chips with *Size 45 × 85 × 60 mm*, and the buttons at the right. **Called:** *Sync to the library…* and *Sync to this project…* sit there too, shown only where it differs (the board drew three buttons; the syncs still need a place); *New device* is beside the tabs, as on the board.
- **The blocks,** two across where there's room (one across in a narrow panel): *What it is*, *Electrical*, *Size and print*, *Used by*; then, where it has them, a block named for its kind (*Timer*: timing and code; *Selector*: positions and changeover; *Indicator*/*Push*: colour; *Earth*: thread), *Network*, a plant's *Terminals* and a library device's *Notes and pictures*, the last two across the page. **Called:** E291's electrical settings (auxiliaries, a lamp's T, *Safety isolating*, a motor's rating) go in *Electrical*; timing, code, positions and changeover in the kind's block. *Prints* is under *Size and print*, as on the board; *Rated current* under *Electrical*.
- **Labels left of their boxes;** number boxes short with the unit beside (*VA*, *A*, *%*, *mm*).
- `DeviceProps` takes the heading's buttons and its *Used by* block from the window (snippets); in Design's narrow Properties the same page stacks to one column, until step 7a takes that column away.
- **Called:** the window opens 1240 wide (was 1120), so the page has its two columns beside the list.
- **Prints:** nothing moves (the window isn't on a sheet).

### Step 7a (PR 363): E292 (Equipment), E277, E278, E279 (Design's part)

- **The Properties column goes from Equipment** (`DesignView`): two columns, the list and the page. `DesignProps` is no longer a panel: it's three parts placed on the page, `part="plant"` (the block), `part="point"` (the strip) and `part="system"`, laid out across the page a box a cell.
- **Where every field and action of `DesignProps.svelte` went:**

| In Properties (0.8.157) | Now |
|---|---|
| Plant: *Tag*, *Released from Lock numbering*, *Prefix* (and *Its letters*), *System*, *Connects by*, *Protocol*, *Network*, addresses with *Network →*, *Mark* (and its letters), *Information*, *In the panel*, *Power* and its ticks | the plant's block on its page |
| Plant: *Description* | the page's heading, typed beside the tag |
| Plant: device line (*Devices →*, *Go to device*), *Set on its device*, greyed Maker and Model | the block's *Device* (picked there, was on the page's line), and one quiet line under the block: maker · part · where drawn · *Go to device*; with no device *Devices →* opens the Devices window and nothing says *Set on its device* (E279) |
| Plant: *Its terminals differ… Take the device's* | the block, under its quiet line (once; the page's own copy went) |
| Plant: *Terminals…* | gone: the terminals table is on the page under the points (E277) |
| Plant: *Duplicate ×n…*, *Save as template…*, *Delete plant* | the page's heading, once, in that order (E278) |
| Point: *Name*, *Form* and its hint, *Signal*, *Goes to*, *Channel*, how it's wired, the supply note, its terminals' roles, *In Simulate*, interlocks and expectations, *+ Interlock*, *+ Expectation*, *Expectations…*, *Delete point* | the point's strip at the foot of the page |
| Point: *Terminals…* (in its terminals' roles) | gone for a plant (its table is on the page); kept for a module's point |
| Several plant: *Move to system*, *Duplicate ×n…*, *Save as template…*, *Delete* | their page: the three in the heading, *System* in a block |
| System: *Name*, *Move up*, *Move down*, *Delete system* | the system's page, under its heading (and its menu in the list, as before) |
| Parts: a part's device (`DeviceProps`) | the part's page already had its device and *Go to device*; the column's copy went. With no device, the page's hint has *Devices →* (E279) |

- **The strip** (option B): a line of the accent along its top, *Point: Value of B3-36* with a hint, ✕ at the right; its fields across it, scrolled where they're taller than half the window. **Called:** `Esc` in Design closes the strip first (its plant stays picked), then lets go of the plant, in `EditorView`'s one key handler rather than a second listener. Clicking another point changes which is open.
- **E277:** the Terminals window's table is now `TerminalsBody.svelte`, used on the plant's page (under the points, its section headed *Terminals n · the same as its device's* or *not as its device's*) and inside the Terminals window, which a module's *Terminals…* still opens (step 7b). **Called:** the whole table moves, its one-line entry, *Hide terminal numbers*, *Clear all numbers*, *Auto number* and serial ports with it, as the entry says the table moves; nothing of it is cut down to the board's four columns.
- **E278:** *Duplicate ×n…*, *Save as template…*, *Delete*, in that order, on one plant's heading and on several's. **Called:** *New point* sits over the Points table at its right, the table's own *Points* heading kept.
- **E279 (Design's part):** the block and a supply point's note open the Devices window with no device; *Set on its device* shows only with one. A part's page with no device has *Devices →* too.
- **The page's *Points*** keeps the Points table as it was (DesignTable), its *By*, *this panel only*, *Suggest…* and channels.
- **Prints:** nothing moves.

### Step 7b (PR 364): E292 (Controller), E279 (a module's part)

- **The Properties column goes from Controller**; the Unallocated list, the rail and the cards keep their layout. `ControllerProps` is two parts: `part="strip"`, the one line under the rail, and `part="point"`, in the strip at the foot of the view, the same strip (and styles) as Equipment's.
- **Where every field and action of `ControllerProps.svelte` went:**

| In Properties (0.8.157) | Now |
|---|---|
| Module: tag, *Module n of N*, *Type*, *Channels*, *Address* (and its *rail order* note, now its tooltip) | the strip under the rail |
| Module: device line (*Devices →* to its row, *Go to device*) | the strip: *Device* picked there, *Go to device*, or with no device *Devices →* opening the Devices window (E279) |
| Module: *Drawn at* links, *Commons linked inside* | the strip |
| Module: *Terminals…*, *Save as device*, *← Move*, *Move →*, *Delete module* | the strip's buttons at its right (*Delete*) |
| Spare slot: *← Move*, *Move →*, *Remove slot* | the strip |
| Controller: *Description*, *Prefix*, *Module views*, *Delete controller* | the strip |
| Channel: *Takes*, the point on it with *Unallocate*, *Label*, *Signal*, its terminals' roles and *Terminals…* | the strip at the foot, headed *Channel: IO1* |
| A module's other point: *Name*, *Form*, terminals, *In Simulate* | the strip at the foot, headed *Point: …* |
| A field plant's point picked from Unallocated (`DesignProps` in the column) | the strip at the foot, `DesignProps part="point"` |

- **Called:** the strip under the rail shows while a module is picked and while one of its channels is (its module stays picked), so the module's line stays put as channels are clicked; it wraps to a second line where the window is narrow rather than make a card taller. It has the accent's outline, as the picked tile has. Its *Device* is a drop-down, as a plant's is in its block.
- **Called:** with several drawn places the strip lists each as a link (*sheet 5, column 6*).
- **R49 written in** (under G), and R40 gains this build's names (*Schedules*, *Add terminal*, *Take the device's* and E291's settings).
- **README screenshots:** retaken at the end of the build with the sweep (step 8), once Network has its last change (7c).
- **Prints:** nothing moves.

### Step 7c (PR 365): E293

- **A network's *Kind* is *LAN* or *Bus*** (the view's drop-down and *+ Network ▾*); *LAN, off a switch* goes.
- **The box named *Switch* goes** (`networkdraw.ts`). Each LAN is a trunk off the controller's right side, the LANs side by side to its right, each leaving at its own height (the farthest highest) so no line crosses another; its heading sits right of its trunk. What's wired straight on hangs from the trunk; a switch is a box (its tag bold, its description under it) off the trunk, with what's wired on from it under it on a trunk of its own; a switch beyond a switch, a box under the first.
- **Traced, not ticked** (`networkChain`): a plant marked *Network switch* that a LAN's wires reach isn't one of its devices; the trace goes on through it, and each device and switch remembers the switch it was reached through. Not wired, a LAN is Design's list with any switch left out.
- **The tick** (`netSwitch`, format 59): on a plant in its block, and on a plant device (*–*, *Yes*, *No*), which governs it, greyed on the plant (R46). **Called:** it's a plant device's own setting, not one of E291's part settings (a plant isn't a drawn part's symbol).
- **The address table:** the switch's row under the port's owner, *(a network switch)*; its IP typed, *none* in the box to start, every other field a dash; Check's *no address yet* leaves it out, and a bus's device count never had it.
- **Called:** the LANs no longer wrap into rows under one another (a wrapped row's trunks would cross the row above); they run on to the right, and the diagram widens.
- **Read first, as the plan asked:** KS-01 had no network. **KS-01 gains sheet 18, *Network*,** a gateway whose two Ethernet ports stand for the controller's (KS-01's controller has no Ethernet, and a host added to it would rename the controller on every sheet that names it): ETH A to a switch marked by its device and on to a door display, ETH B straight to an energy meter; **and sheet 19, the network diagram,** placed as a sheet. Their findings move the no-device and off-layout counts only.
- **CP-02's switch is marked,** by its device. Its LAN isn't wired, so it reads as Design's: the display straight off the controller.
- **Prints:** KS-01's sheets 18 and 19 new, and its sheet count on every KS-01 title block (*n of 19*); nothing else. CP-01's and BMS-01's network sheets have buses only and don't move.
- **README's pictures of Equipment, Controller and the Devices window retaken** (light, as before), the rest left as they are. **Called:** the point's strip is at most 40% of the window high (it was 48%), so the plant's block stays in view above it.

## 7. What follows

The user's QA of the build, from scratch, with a short list. Then, on their word: the three examples tidied by hand (DB-01, CP-01, CP-02) on that build and scripted one for one, as `qa-v0.8.157.md` set out. **They're tidied on this build, not on 0.8.157** (ruled 10 Dec 2026: not started, and moved onto this build's QA): its files won't open after three format moves, and E276 changes how a wire's text is placed. Step 8 carries the section into the new QA list. Round two needs the user's word and a plan of its own.
