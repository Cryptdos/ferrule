# v0.9's sixth build: what testing 0.9.90 found (42 entries, one build)

*Written 18 Dec 2026, from `main` at 0.9.90 (v0.9's fifth build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E163 to E207** but E181 to E184 and E207, which are struck through: logged and ruled 18 Dec 2026 in chat, from testing 0.9.90; checked against the code the same day, which added E204 to E206 and the corrections in §4a. **E208** and **E209** were added that evening, during the build, and are in steps 8 and 16. Where the list and this plan disagree, the list wins and this plan is corrected.*

The user tests the final build only: **one build, one release**, its steps run straight through.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E163 to E207, in full, with the section's note, and the entries they name. **Ruled** is the user's word. **As drafted** is a proposal he has seen and not changed: build it as written. Pointers are as read at 0.9.90; every file and function named was there then.
3. The two sketches, brought into `docs/mockups/` at step 0 from the folder's `mockups\`. They show what goes where, not the look; where an entry and its sketch disagree, the entry wins.

   | Sketch | File |
   |---|---|
   | *mark-out page* (E171, E172, E173, E174) | `e171-e172-mark-out-page.png` |
   | *label plates page* (E169, E170, E173, E174) | `e169-e170-label-plates-page.png` |

4. `docs/functional-specification.md`: the statements each entry leads to.

## 2. Ground rules

- **The version** goes on from `0.9.90`: step 0 is `0.9.91`, each PR after it one more, so the build is `v0.9.110` (§3's 20 PRs).
- **Entries are named with their version** in code, tests, the specification and commits (*v0.9 E163*).
- **R9 gives way in two places,** each by its entry: E203's *Backplate stands off* starts at 51 mm, and E186's *Show pan ways* starts on in a new project. Add both to R9 as exceptions in their steps. No other rule is turned round; E204 turns round v0.9 E77's *no workbench is greyed* (an entry, not a rule) for Annotate while Simulate's on, and E205 part of v0.8 E223. R32 stands: what's changed in Design while Simulate runs is Design's change.
- **R40:** the entries' new names are added in the step that builds each: *Cut out*; *Where you are*; *Holds the strip's marker*; *Block* (a switch disconnector's *Style*); *Mounting frame*; *Backplate stands off*; *Gangs* (*Single*, *Double*) and *RCD* on a socket's device; *Not illuminated*; *3D model*; *Stands on*; *Fixed by*, *Adhesive: no holes*; *End clamp*, *End plate* and *Marker carrier* among the rules of thumb. *Simulate* is no longer a workbench's name (E204).
- **Rules that bear hardest:** R6 and R10 (the lock's key is set in *Panel data*'s *Lock* row and nowhere else: E191), R22 (one drawing: E177, E189 in line only), R39 (Check gains only what's listed: E175, E188, E190), R46 and R48 (a device's data governs its part: E179, E187, E194), R47 (a colour is a palette token, one for each theme: E179, E198), R45 (every model generic).
- **The file format moves** where a step changes what a file must hold: steps 7, 9, 11, 15, 16 and 17. The examples and KS-01 are rebuilt; nothing older is converted (R43).
- **R45, hard:** the user sent product pictures, a maker's catalogue and two dimension sheets in chat. None is in the folder, none is to be looked for, and no name, number, mark or distinctive look from them goes into the repo. The figures the entries give are all that's needed.
- **No library is added.**
- **One build,** when step 19 is merged, as `CLAUDE.md`'s *Builds* says, with `qa-v0.9.110.md` in the v0.9 folder and the change log on its release.

## 2a. Where the entries meet

- **Simulate:** E204 goes first. E189 (the lever), E193 and E200 are looked at with it on, E202 shares its files (`EditorView.svelte`, `Canvas.svelte`), and E205 is the same change seen on a Layout sheet.
- **A strip's ends:** E176 (no device needed, and Check's count), E179 (the clamp's width and its marker) and E206 (the panel's own widths).
- **What's marked, drilled and fixed:** E163 (a *Cut out* step), E165 (every plate's holes marked), E167 (pilots on a backplate only) and E166 (what goes in them) settle which marks there are; E168 and E169 draw them on the fitting steps; E171 letters them. Settle the marks first (steps 2 and 3), then the pages (4 and 5).
- **E163 and E192** are one fault seen twice: a square cut-out in the pack, and in 3D.
- **Jumpers:** E175 (which blocks) comes before E176 and E177 (how it reads and draws). E152 stands: a jumper is the connection.
- **The pan assembly:** E185 moves which side a way is on; E186 prints ways in two more places; E187 gives its incomer a third form. A way's hole in the N and E bars doesn't move (E153, as corrected on the list).
- **The lever:** E189 changes one swing, read by the drawing, Check's fouls (E95), Simulate and the 3D view alike.
- **Room behind the door:** E203 (the plate's face) changes Check's reading of the panel's depth (E4), and E190 (the door's frame) of the door's edge (E96). E191's rods need nothing of their own: they run outside the frame.
- **The door's lock:** one model (E191), its key read from *Panel data*.
- **Lit push buttons:** E200 and E201 are both about E156's list.

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The sixth build set up: this plan, E163 to E207 in the list, the two sketches, the version, `CLAUDE.md` | None |
| 1 | E204, E205 | None |
| 2 | E163, E164, E165 | None on a sheet (the pack isn't one) |
| 3 | E166, E167, E168 | None on a sheet |
| 4 | E169, E170 | None on a sheet |
| 5 | E171, E172, E173, E174 | None on a sheet |
| 6 | E175, E176, E177 | KS-01's case (a jumper with one terminal drawn lower) |
| 7 | E178, E179, E180, E206 | KS-01's layout sheets with strip X5 on them (its clamps 8 mm) |
| 8 | E185, E186, E208 | KS-01's pan sheets, 36 to 38 |
| 9 | E187, E188 | KS-01's case: a layout sheet |
| 10 | E189 | Door layouts with a lever handle (KS-01's) |
| 11 | E203, E190 | KS-01's case for E203 |
| 12 | E191 | None |
| 13 | E192, E197 | None |
| 14 | E193 | None |
| 15 | E194 | None |
| 16 | E195, E209 | KS-01's case for E209: sheets 17 and 22 |
| 17 | E196 | KS-01's case: a layout sheet |
| 18 | E198, E199, E200, E201 | None |
| 19 | E202 | None |
| — | **Build v0.9.110** | |

## 4. The steps

- **Step 0.** The plan in (`docs/design-v0.9.x5.md`); the list level with the folder's; the two sketches into `docs/mockups/`, nothing else from there; `package.json` to `0.9.91`; `CLAUDE.md` naming this build, its plan and its two sketches, with `kickoff-v0.9.x5.md` and `design-pop-out-windows.md` among what never comes in. Read the rules against the entries and correct §2 if another is turned round. Nothing of Ferrule changes.
- **Step 1, Simulate: E204, E205 (`EditorView.svelte`, `editor.svelte.ts`, `benches.ts`, `sim.svelte.ts`, `Canvas.svelte`, `keys.ts`).** Whether it's on held apart from the workbench. Make it fail first: Simulate on, a switch over, Draft, Panel, back, and the switch still over with the clock running. The circuit worked out again on any change to the project, its state kept and what's gone pruned from it. Every place that reads *simulate* as a workbench gone through (some twenty, and the tests that name it). Layout sheets drawn as they print.
- **Step 2, the pack's three faults: E163, E164, E165 (`buildpack.ts`).** *Cut out*, a step a surface after *Drill*, for each rectangular cut-out: its size, its four corners from the datum, what it's for. Plates inside the door and on a backplate in a step; a part screwed inside the door marked by its corners and fitted. A door part's own legend plate fixed by holes marked, drilled and counted as any plate's. Tests on KS-01: every mark is in a step that makes it, every plate on the inventory is in a step that fits it, and fixings counted equal holes marked.
- **Step 3, fixings: E166, E167, E168.** A Ø2 pilot and a *self-drilling screw* on a backplate, no size or head given. On a side, the top, the bottom and an internal wall, positions only, as the door's inside: *welded stud*, or on an internal wall *bolt or welded stud*. The rail and trunking steps draw each fixing where it goes and count it.
- **Step 4, plates and numbers: E169, E170.** Each plate's holes drawn and a *Fixed by* column; a stuck-on plate dashed, *Adhesive: no holes*. A number that would cover its part stands clear with an arrow, on every fitting step.
- **Step 5, the pages: E171 to E174 (`PackPrint.svelte`, `ExportHead.svelte`).** A letter by each mark and a list beside the plate; the edge with the datum's figures only, staggered where close; *Mark-out spacing* 15 mm to start. *Where you are*, the panel's outline with this page's piece filled in, and the front edge named on sides, top, bottom and walls. The marks and short forms explained once near the front, with a small key on a mark-out page. The logo at the right of the head on the pack, the plates, the layouts and the network diagram.
- **Step 6, jumpers: E175, E176, E177 (`jumpers.ts`, CK-120).** Refused, not offered and an error where blocks differ in levels; a warning where the same levels differ in width or height. Each terminal named, in the strip window, Properties and Check; a jumper, plate, clamp or carrier with no device named for what it is, and Check's count (CK-19) without them. On a sheet, the dashed line steps to each of its terminals and clears the rest. KS-01: one terminal of a jumper drawn lower, with one beside it that isn't on it.
- **Step 7, the strip window: E178, E179, E180, E206.** With a terminal picked, devices that don't suit it greyed with why; the refusal says what to do. KS-01's *End clamp* 8 mm; *Holds the strip's marker* on an end clamp's device, its tag drawn on it; clamps and plates at least 3 to 1 against the window in every theme. A terminal's number goes to it on its sheet. The three widths among the rules of thumb, in place of `STRIP_PART_W`'s, said on the bill and the pick list (E206). Format (the tick, the widths).
- **Step 8, the pan: E185, E186, E208 (`pan.ts`, `panModel()`).** *(E208, the ways and lines on the busbar's cover, was added during the build and takes the place of E186's numbers beside their ways.)* Way 1 top left, 2 top right, odds left and evens right, to the last. The holes as they are (1L1 is 1, 2TP is 4; on eight ways, 1 to 12 on the left bar, 13 to 24 on the right); a breaker's Properties say its bar and its hole. *Show pan ways* on in a new project and on KS-01; each way's number on the assembly, in the drawing and in 3D. KS-01's PAN1 and its board sheet redrawn to it. R9's exception.
- **Step 9, switch disconnectors: E187, E188.** *Block*, a third *Style*: 3 or 4 pole, its device's size, lug terminals at each end, a rotary lever on its front. A pan's incomer place takes it, and the pan's size from its parts grows. No *Handle* on it. Check: an isolator worked through the door whose device is *Modular* or *Block*. Format. KS-01's case for each.
- **Step 10, E189.** *0 OFF* at the top, *I ON* at the left, worded as now; the lever down when off, right when on. One swing for the drawing, Check, Simulate and 3D; `leverSwing()` is the quarter below and to the right of the shaft. A device's own angles still win (LA-86), the lever opposite its mark at each.
- **Step 11, depth and the frame: E203, E190 (`PanelBox`, `enclosureBoxes()`, `plateRect()`, the *Enclosure* page).** *Backplate stands off*, 51 mm to start, in the depth check and in 3D. *Mounting frame*, a tick, off to start: the backplate's starting size with one, the hover on the three sizes, Check's reading of a door part's body against the door's own frame, and the frame drawn in 3D, round the enclosure and inside each door. It isn't drawn on the panel's surfaces, and nothing's fixed to it. Format. R9's exception. No example has a frame: E190 is tested on scratch copies of DB-01 (its rails then run off the smaller plate, which Check says) and CP-02 (lamps 62 mm from its door's edge). KS-01: a door part and a backplate part that clear at 0 and meet at 51.
- **Step 12, E191 (`doorFurniture()`).** Rods to the top and bottom in their guides on every door, and a centre latch from 600 mm high. *Lock*'s box in *Panel data* offers the keys listed, or takes what's typed; the one picked is on the lock in 3D.
- **Step 13, E192, E197.** A cut-out with nothing in it is a hole in 3D on any surface: square ones edged, a round one in an outer side, the top or the bottom a gland, in an internal wall a grommet, in a door or a backplate plain. The 3D export's sheet list and button wrap as one.
- **Step 14, E193 (`lampModel()`, `behind()`).** The 22 mm pilot lamp as described; nuts, collars and contact blocks behind buttons, selectors and the emergency stop, as many as the part has contacts.
- **Step 15, E194 (`socketModel()`).** The plate, inserts, rocker switches and screws as described; *Gangs* and *RCD* on a socket's device; with neither, by its shape as now. Format. A socket on one of KS-01's surfaces, if none is there.
- **Step 16, E195, E209.** *(E209, the door switch, was added during the build.)* A heater, a filter fan, an exhaust filter, an enclosure light, and a thermostat's dial red or blue. Plant's marks don't say which of these a part is (§5). Format.
- **Step 17, E196.** A metal shelf: a device, screwed to the backplate, marked out and fitted in the pack, with a part set to stand on it. Format. KS-01's case.
- **Step 18, Design and Draft: E198 to E201.** Cyan for *UIO* and *UI*, on heads and pills, from a token in each theme; *Generate* folded once a module has terminals; a lamp keeps its own device until its button has an illuminated one (make it fail first); *Not illuminated* on a button's *Device* line and in the lamp's list.
- **Step 19, E202 (`Hotbar.svelte`, `Canvas.svelte`, `dockBeside()`).** The hotbar centred on the sheet's tile; the sheet fitted again as its tile changes, only where the whole of it was in view; a window's tile button taking from the widest tile, a window's first. Look at it at 1920, 3440 and 5120 wide.

## 4a. Checked against 0.9.90 before the build

*18 Dec 2026: every entry is in one step and no other, and every file and function named was there. What was found, and is built so:*

- **E171, the page:** laid out as sketched, at today's smallest scale (1:8), a wide plate splits and the pages grow (CP-02's mark-out and drill pages from 10 to 20). With letters at the marks and the figures on the edge, a plate can be drawn smaller, to about 1:11, and the count stays where it is. The entry's page counts were taken on the old page, so they're a guide. A mark keeps its letter from its mark-out page to its drill page, so letters run on through a piece, not a page.
- **E189, KS-01:** the lever's new swing (Q10-16, down and to the right) crosses two lamps, P1-23 and P1-28. Left so, as Check's case.
- **E198:** the light theme's cyan is darkened until it reads on its own tint (`#007f99` is 4.0 to 1; the palette's test asks 4.5).
- **E179:** one grey for the clamps and plates does for every theme (about `#7f858a`: 3.4 to 1 or better on each).
- **E200** was made to fail: a lamp tied to a button with no device loses its own.

## 5. Built as drafted, to be judged in testing

1. **E202:** the sheet fitted again, and the tile button keeping the sheet's room: on trial, to see whether they cut friction.
2. **E171:** 15 mm spacing; letters that leave out I and O, which read as 1 and 0, and go on AA, AB after Z.
3. **E167:** *welded stud* on an outer side and *bolt or welded stud* on an internal wall, positions only, no hole size given.
4. **E190:** the door frame's figures, the sheet's (the height's shared evenly, top and bottom); the frame's look in 3D, plain; and a backplate with no size typed getting smaller when the frame's ticked.
5. **E191:** a door with no frame keeps 25 mm clear at its edge, rods or not, until one's been measured.
6. **E195:** what a part is comes from its device: a *3D model* on a plant's device, picked from the five, where nothing else says; unset, a box as now.
7. **E196:** the shelf's shape, an L with its upright screwed to the backplate, and *stands on* set on the part.
8. **E198:** cyan.
9. **E175:** blocks of the same levels but another width or height are a warning, not refused.
10. **E204:** the Simulation window staying open over Design.
11. **E206:** the width said with the name on the bill and the pick list.

## 6. Changed during build

*(The builder's notes, a step at a time.)*

- **Step 1, PR 533 (E204).** *Place on a sheet…* in the 3D view turns Simulate off, as the sheet it goes on is Annotate's: the picture's taken first, so it keeps its lamps lit. Design's *Place as sheet* for the network adds the sheet and stays in Design while Simulate's on. Turned on in Design, it stays in Design, with the Simulation window open.
- **Step 1, PR 533 (E204).** The wait for a change to be followed is the figures' own: the circuit's at once, the loads a moment after, worked out off the drawing's thread as before.
- **Found on the way (step 1), not built:** how a sheet is drawn can depend on the ids its parts were given, which are random. Two builds of CP-02 from the same script, identical wire for wire, draw the bend at sheet 11's terminal 11-50 differently, and KS-01's sheet 13 puts X0's tag in one of two places; 0.9.90 does the same. Within one project it never changes, as its ids are kept. The build's print pictures are compared with the ids seeded, so a real move can't hide among these. Worth an entry if two copies of a drawing should always look the same.
- **Step 2, PR 534 (E163).** *Cut out* goes in passes as drilling does, where two cut-outs' figures would sit on each other. A cut-out that isn't set stays on the checklist and isn't cut.
- **Step 2, PR 534 (E164).** The plates on a backplate are fitted after its rail and trunking, then those inside the door, then the door's own. A part ticked only for a rail and placed inside the door on none is screwed down there, as nothing else would fit it (Check still warns of it).
- **Step 2, PR 534 (E165).** A part with its own legend plate fixed by holes says that plate's rivets on its own line where it's fitted, as the plate goes on with it.
- **Found on the way (step 2), not built:** a lamp's own legend plate is made 1.5 mm bigger each side than the door draws it (3 mm clear round its words, against 1.5 drawn). The pack's holes are marked for the plate as made, centred on the drawn one. Worth an entry to draw it at the size it's made.
- **Found on the way (step 2), not built:** Check takes anything inside the door as mounted on the door, even on a rail there, so a part ticked only for a rail is warned *is on a door, and its device isn't ticked Door* while it sits on one. The pack reads it rightly. Worth an entry.
- **Step 3, PR 535 (E166).** A part screwed down through its own holes says what with and not how many, as its device doesn't hold its holes. A pan assembly says its four.
- **Step 3, PR 535 (E167).** The door's inside says *welded stud* as the sides do; it said *stud positions*, with sticking down left to the builder, who can still choose it.
- **Step 4, PR 536 (E169).** *Fixed by* is on the screwed-down and the rail and trunking steps too, not only the plates', so a count is always in the same place. The rivet's full name is in the inventory alone; the steps say *push rivet Ø3.2*, as the sketch has it. A name too long for its column goes on a second line; it was cut short with *…*.
- **Step 5, PR 537 (E171).** *3 at 80 mm centres* and *level with Leaf 2* are said under the list by their letters, not at the row's end: there's no room beside the plate now. The dashed line joining the row stays. A screw-down step's corner figures keep their check figures at the edge, as there's no list there.
- **Step 5, PR 537 (E171).** A piece is split over pages when it would be under 1:12, not 1:8, as the plate shares the page with its list: CP-02's door and plate, split in two before, go on one page each. Without the finished panel's page, CP-02's pack is 69 pages (71 in 0.9.90) and KS-01's 81 (74): three of the seven are steps it hadn't before, two fewer drill, one is what the marks mean, and five are passes for the wider spacing.
- **Step 5, PR 537 (E172).** *Where you are* is on the fitting pages and the terminal strips' too, as they're each for one surface.
- **Step 5, PR 537 (E173).** *What the marks mean* is the pack's first page after the finished panel's picture. It lists only the short forms this panel uses: no *PAN1* where there's no pan assembly.
- **Found on the way (step 5), not built:** on the layouts' export, a narrow side's caption (*LEFT SIDE, FROM OUTSIDE: 250 DEEP × 1040 H mm · SCALE 1:10*) runs over the door's beside it. Worth an entry.
- **Step 6, PR 538 (E175).** A jumper between blocks of the same levels and another size isn't offered, as well as warned of (CK-124): Ferrule would be offering what it then warns about. A terminal with no device is taken as a single-level one of no known size, so it's refused beside a double and never warned of for its size.
- **Step 6, PR 538 (E177).** Past a terminal it doesn't join, the line goes over it, not under, where its field wires are.
- **Step 7, PR 539 (E179).** KS-01's case is X7, on sheet 28: its end clamps hold its marker and it has no carrier. X5 keeps its carrier. In 3D the strip's name is on both now; a carrier's was blank.
- **Step 7, PR 539 (E179).** The strip is drawn on the window's own colour, not the shade behind it: no one grey is 3 to 1 against that shade in all four themes.
- **Step 7, PR 539 (E180).** The strip's window folds to its bar when a terminal's number is followed, as it would cover the sheet it's just opened.
- **Step 8, PR 540 (E208, added during the build).** You showed how pans commonly mark their ways and lines, on a strip over the busbar; it's better than E186's numbers at the plate's edge, so it was logged and built in this step. The strip is 50 mm wide, so a pan's ways are 10 mm further out each side than at 0.9.90.
- **Step 8, PR 540 (E208).** On a sheet the numbers are on the strip from about 1:5; smaller than that they're beside the ways as they were, and the lines aren't there.
- **Step 9, PR 541 (E187).** A pan's incomer has a third choice, *Block switch disconnector*, with *Its size* beneath it: a block's place can't be read from its poles as a modular one's is. Empty, it's 45 mm a pole by 170 mm.
- **Step 9, PR 541 (E187).** KS-01's PAN1 is the case: its switch was modular, and is a 125 A block, so sheet 36's rating and sheet 38's board move. MAINS (sheet 14) is still modular.
- **Step 9, PR 541 (E188).** Its case is sheet 10's MOTOR ISOLATOR, now worked through the door with a modular device: sheet 10 moves too, which §3 didn't list.
- **Step 9, PR 541, found, not built.** Any device's size changed puts a terminal strip of an odd height on the nearest half millimetre (`fitGaItem()`), so a strip centred on its rail at a quarter moves by one. Nothing to see in a panel.
- **Step 10, PR 542 (E189).** The angles on a lever's device are its marks', and say so; one that had angles typed keeps them, its lever now opposite each.
- **Step 10, PR 542 (E189).** On KS-01, Q10-16's lever now swings over LAMP 1 and LAMP 2 under it, which Check says. Left as its case, for you to judge: move the lamps and it goes.
- **Step 11, PR 543 (E203).** KS-01's case is its power supply (T14-6), given its real depth and put on the plate behind the door's cam switch. Sheet 13 moves by it.
- **Step 11, PR 543 (E190).** Ticking *Mounting frame* on a panel already laid out moves the backplate in by 25 mm and down by 31, so a door isolator's handle that's in line with its body goes with it.
- **Step 11, PR 543 (E190).** A backplate that's one of several keeps 25 mm from the line between it and the next: the frame runs round the enclosure, not between compartments.
- **Step 12, PR 544 (E191).** *Build notes* has a *Lock* row too, and it's the one ticked to start, so its box offers the same list and is read where *Panel data*'s is empty.
- **Step 12, PR 544 (E191).** The list reads *triangle 7 or 8 mm; square 7 or 8 mm, each with a slot or without* as the squares only having the slot: seventeen keys in all.
- **Step 13, PR 545 (E192).** *No part in it* is nothing of the schematic's and, for a square one, no device with a depth: a pocket or a filter given a device is still drawn as that. A round one with a device is a gland or a grommet as it was, as that's what's usually given one.
- **Step 14, PR 546 (E193).** Each contact block's plunger is green for an open contact and red for a closed one, the common convention, so the two can be told apart from behind. A cam switch is as it was: its stages aren't blocks.
- **Step 15, PR 547 (E194).** *RCD* has three answers, *Not set*, *Built in* and *None*: not set, it's drawn with one, as it was before a device could say.
- **Step 15, PR 547 (E194).** KS-01's service socket is on the internal wall's left face, which sheet 24 has a view of, so that sheet moves; §3 said none would.
- **Step 15, PR 547, found, not built.** A part laid out on one of the panel's outer sides and on no rail is always taken as going through it, so Check asks a surface-mounted socket there for a cut-out. The top, the bottom and an internal wall let a part stand on them.
- **Step 16, PR 548 (E195).** *3D model* is on a plant's device alone. A part laid out with no schematic part (*Device (no schematic part)*) has no device to say what it is, so it stays a box: KS-01's heater on the left side and its standing supply.
- **Step 16, PR 548 (E195), found, not built.** DB-01's panel thermostat is drawn normally open, which closes as it warms, so its dial is blue, for cooling, though it feeds a heater. The model reads the drawing as ruled; the drawing is the example's. Drawn normally closed, it would be red, and DB-01's sheet 13 would move.
- **Step 16, PR 548 (E209, added during the build).** You asked which of the switches worked by a quantity had models, and ruled the door's. It's drawn with its door open, as a position switch at rest is: a normally closed one has its light on at rest in Simulate, and worked, the door's shut on it.
- **Step 16, PR 548 (E209), a better idea, not built.** The 3D view's doors and the door switch are apart: opening the doors in 3D doesn't work the switch, as that view is watched and not worked (E154).
- **Step 16, PR 548 (E209).** A heater or a thermostat screwed to an outer side with no rail is still asked for a cut-out, as step 15's socket is: only the two named stand there.
- **Step 16, PR 548 (E195).** The enclosure light's shape is your picture's in general: a rounded body on a bracket, rows of LEDs under a clear cover, its switch at one end.
- **Step 17, PR 549 (E196).** A shelf's fixings are marked through its own holes, as any screwed part's are, so the pack gives its corners and not where to drill the shelf itself.
- **Step 17, PR 549 (E196).** A part stays on its shelf until it's dragged more than 40 mm off the tray or past an end; a smaller slip puts it back.
- **Step 17, PR 549 (E196), a better idea, not built.** Check could say when what stands on a shelf is deeper than its tray or wider than it.
- **Step 18, PR 550 (E198).** Light's cyan is `#007189`, not the `#007f99` to start from: on its tinted ground that was 4.0 to 1, and the palette's other pills are held to 4.5. The other three themes are as drafted. The Needs line's *UIO* and *UI* pills are cyan too, with some spare.
- **Step 18, PR 550 (E199).** On a host, whose terminals are made a run at a time, *Generate* stays open after a run for the next.
- **Step 18, PR 550 (E201).** In the lamp's list every push button with no lamp is now there, those that can't be lit greyed.
- **Step 19, PR <n> (E202).** Zoomed in, a sheet keeps its scale and its middle as its tile changes. At 0.9.90 its left edge stayed and its zoom changed with the width, and a tile split by its own buttons was always fitted, zoomed in or not.
- **Step 19, PR <n> (E202).** At 1920 with Check and the 3D view both in tiles, each window is about 475 wide, and the 3D view's bar was cut off; its buttons now go onto a second line, as other windows' do.

## 7. What follows

v0.9's fix builds, from what testing this one finds: entries E210 on. Logged and left for later: other pre-built assemblies (E153's ruling), a 3D picture kept up to date on a sheet (E159). Looked at and left: pop-out windows, 3 and 4-wire terminals, and the terminal types named under the list's *Looked at and left as they are*. v0.10: Verify, whose wires run only between the terminals the designer has put in; v0.8's round two and E359.
