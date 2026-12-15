# Ferrule v0.9: the list

*Started 15 Dec 2026, by your ruling the same day: what followed from reading 0.8.243's build pack as a panel builder would is a version, not a fix build. v0.8 is closed at 0.8.243. What was slated for v0.9 (Verify above all) and v0.8's round two are v0.10's (`..\v0.10.0 Notes\ideas.md`).*

**How this list works,** as v0.8's did:

- An entry says what's wanted, thinly: where its code is (as read at 0.8.243, pointers to check, not a design), what you said, what's ruled, and what to look at once built. Where an entry and the plan (`design-v0.9.md`) disagree, the entry wins and the plan is corrected.
- Entries are numbered from E1 for v0.9. An entry of an earlier version is named with it: *v0.8 E383*.
- An entry is ticked `- [x]` with *Built: PR n.* after its title, in the PR that builds it.
- Nothing is built that isn't an entry here. No mock-ups for these: *build it and modify from the build* (15 Dec 2026).
- **The first build of v0.9 is E1 to E11,** in three parts with a build after each: **Part A** E1 alone; **Part B** E2 to E6; **Part C** E7 to E11. The entries are in the order they're built. They were logged on 15 Dec 2026 as v0.8's E387 to E397 and moved here the same morning: E1 was E391, E2 E388, E3 E395, E4 E392, E5 E394, E6 E389, E7 E390, E8 E393, E9 E396, E10 E387, E11 E397.

## The panel

- [x] **E1. A panel's surfaces apart from its sheets.** *Built: PRs 442, 443, 444.* *Feature. Layout, Output. The layout sheet (`page.ga`, `ga.ts`), the sheet list, Layout's workbench, *Detail* (`frameView`), the print set, Check's wording, the plates', pack's and cut list's reading of a layout. Raised and ruled 15 Dec 2026 in chat, on build 0.8.243. **First, and a build of its own.***

  **What's wanted.** *Your remarks:* why edit a layout on a sheet? Separate where the panel is worked on from where it's shown: its own view isn't printed and doesn't count as a page, and it's put on a sheet as a detail is now. Draw the surface at 1 to 1 for editing, outside the sheets; the scaled-down drawing is what's placed on a sheet. Several often fit a sheet (backplate, door and sides). If you place a layout on a sheet, you want it in the pack; if you don't, you don't.

  - **A surface** is a backplate, a door, or a side (E4). **A door is one surface** (ruled 15 Dec 2026): its leaves, or a modular door's doors, are parts of it, laid out together so what's on two leaves lines up; its inside is the same door seen from behind. A compartment's own plate is a backplate of its own.
  - **Surfaces are listed under *Panel*, apart from the sheets:** not numbered, not counted, never printed. The browser has two groups, *Sheets* and *Panel*.
  - **A surface is worked on at 1 to 1,** in real millimetres from its own top left corner; zoom is the screen's. It keeps **one scale, for its text only**: its tags, legends and dimension figures are drawn as they'd print at it, and it's the scale a view of it starts at.
  - **A layout sheet is an ordinary sheet of the set,** wherever it's put, numbered in its place (sheet 12 of 15). **A view** of a whole surface is placed on it at a scale picked for it, several to a sheet where they fit, and redraws as its surface changes; at another scale than its surface's, its text is fitted again. A *Detail* stays the way to show part of a surface enlarged. A view isn't placed on a schematic sheet.
  - **Dimensions and notes drawn on a surface stay on the surface;** each placed view has a tick for showing them, so one view is clean and another dimensioned.
  - **A layout is in the set where a view of it is placed, and not where none is.** Nothing else decides it: no tick on a sheet.
  - ***Export layouts…***, on *Panel*'s bar, for the layouts printed apart from the set: a PDF, a surface a page, at the largest of the layout scales that fits, stated; the head every export but the set has (v0.8 E385), no title block; a tick as it's exported for the surfaces' dimensions and notes.
  - The label plates, the build pack, the cut list and the bill of materials read the surfaces, whether or not any is on a sheet.
  - Check names a surface by its name (*Backplate: rail 2 …*), not a sheet's number.
  - **The examples and KS-01 are rebuilt:** each layout a surface, and where the set had the layout, a layout sheet with its view, in the same place, so no sheet's number and no tag moves. Older projects aren't converted (R43).

  **To look at once built.** KS-01 and CP-02: their surfaces under *Panel*; a layout sheet with the backplate and the door side by side at one scale; a view with its dimensions and one without; the set printed with that sheet and with it deleted; *Export layouts…*; the plates and the pack exported from a project with no view placed.

- [x] **E2. A layout places in whole millimetres.** *Built: PR 445.* *Tweak. Layout. E10. The layout's moves, sizes and snaps (`ga.ts`, `ops.ts`, `Canvas.svelte`: positions round to half a millimetre today). Raised and ruled 15 Dec 2026 in chat, on build 0.8.243. Before E10.*

  **What's wanted.** *Your remark:* half a millimetre is accurate to the layout but never got with a tape measure, so the layout needs changing to whole millimetre increments.

  - **What a builder measures to lands on a whole millimetre:** a device through a door or a side by **its cut-out's centre**; a rail, a run of trunking, a plate and anything screwed down by **its corner**, a rail's and trunking's length whole too.
  - **A device keeps its real size** (a 22.5 mm relay, a 65 mm handle whose corner then sits on a half). Parts clipped to a rail aren't touched: they aren't marked out.
  - Where a real size or an even spacing still gives a half (a screwed part's far corner, a fixing between two others), the pack writes the figure to the nearest millimetre (E10).
  - The examples and KS-01 are rebuilt to it: CP-02's door devices each move by up to half a millimetre.

  **To look at once built.** A lamp dragged on a door: its centre reads whole millimetres; KS-01's and CP-02's packs with no half figures in their marking out.

- [x] **E3. A device's mountings, ticked; a placed part takes one of them.** *Built: PR 446.* *Tweak. Devices, Layout. v0.8 E378 (a device's *Mounting*, one of three). Raised and ruled 15 Dec 2026 in chat.*

  **What's wanted.** *Your remark:* some parts of one type are DIN mounted and some screwed, as a transformer can be. So a device has a tick for each, and the part placed on the layout can be set to any its device allows.

  - A device's *Mounting* is ticks: *DIN rail*, *Backplate*, *Door* (and *Side*, E4); one or more.
  - A placed part is mounted one of the ways its device ticks. With one ticked there's nothing to pick. With more: put on a rail it's on the rail, off one it's screwed down, and its Properties say which, to change by hand.
  - Check and the pack go by the part's: a part screwed down is under *Screwed down* with its corner marks (E10), one on a rail under its rail.
  - Check warns where a part is mounted a way its device doesn't tick.

  **To look at once built.** A transformer ticked *DIN rail* and *Backplate*: one on a rail, one off it, each right in Check and in the pack.

- [x] **E4. A panel's sides, and its depth.** *Built: PR 447.* *Feature. Layout, Check. E1. The enclosure (`ga.enclosure`: a width and a height today), a device's depth (`devices.ts`). Raised and ruled 15 Dec 2026 in chat. After E1.*

  **What's wanted.** *Your remarks:* extract fans are mounted on a panel's sides for heat; if we're doing sides we have to have a panel depth; with depths, can a clash be found?

  - An enclosure has a ***Depth***, mm, set with its backplate's. With it, its ***Left side*** and ***Right side*** are surfaces (E1) of that enclosure, each its height by its depth, from its own top left corner as seen from outside.
  - What's put on a side is a device with its face and cut-out (E5): a fan, a filter, a socket.
  - **Check, where depths are set** (a part with none is passed over, never guessed): a side's part against what's on the backplate near that edge; a side's part against what's inside the door; a door's part against what's on the backplate behind it. A warning, naming both.
  - A fan's size and the heat are the designer's: nothing is worked out.

  **To look at once built.** KS-01: a fan on the right side over a deep part at the plate's right edge, Check's warning; moved up clear of it, none.

- [x] **E5. Anything through a door or a side: its face and its cut-out from its device.** *Built: PR 448.* *Missing. Layout, Output. v0.8 E377, E10. `deviceCutout`, `doorDevicePart` (`ga.ts`): a device's *Cut-out* is read for a lamp, a push button, a selector and a handle only, and the pack lists those four. Raised and ruled 15 Dec 2026 in chat. Before E10.*

  **What's wanted.** *Your remark:* a door's kWh meter has its fascia, say 100 × 100, and a cut-out of only 95 × 95, the lip resting on the door. I don't think we support this.

  - Any device on a door or a side takes its face (its size) and its *Cut-out* from its device: a meter, a touchscreen, a fan. Drawn as its face, its cut-out inside it.
  - It's in the cut-outs the label plates' holes, the pack and Check read, as a lamp's is.
  - With no cut-out set, as E6 has a handle: Check warns, and no hole the size of its face is taken.

  **To look at once built.** KS-01's door: a meter of 100 × 100 with a 95 × 95 cut-out, both drawn; in the pack's marking out, the cut-out's four corners.

- [x] **E6. A door isolator with no cut-out set says so.** *Built: PR 448.* *Fix. Layout, Check. E10. `doorCutout` (`ga.ts`): with none on its device or typed, the handle's own size is taken as the hole (KS-01's reads 65 × 65). Raised and ruled 15 Dec 2026 in chat, on build 0.8.243.*

  **What's wanted.** A handle's cut-out is its device's *Cut-out*. With none set, Check warns, naming the handle, and the pack's marking out says *cut-out not set* at its centre in place of a hole the size of its face. Its fixing holes (to stop it turning) depend on the product and aren't given: the builder marks them from the handle.

  **To look at once built.** KS-01's door isolator with its cut-out taken off: Check's warning, and the pack's page.

- [x] **E7. A door isolator's handle: rotary or lever.** *Built: PR 449.* *Feature. Layout, Simulate, Devices. v0.8 E115, v0.8 E177. The handle's drawing on a door (`ga.ts`, `GaLayer.svelte`), the device's fields. Raised and ruled 15 Dec 2026 in chat.*

  **What's wanted.** *Your remarks:* only rotary handles are supported; there are lever handles too, a handle on a shaft. Its length matters: it should be seen on the door, to see what it would foul.

  - A device's *Handle*: *Rotary* (as now) or *Lever*, with the lever's *Length*, mm.
  - A lever is drawn on the door as an arm from its shaft, at its real length, with its swing between off and on shown light; it turns in Simulate as the rotary grip does.
  - Check warns where its swing crosses another device or a plate on the door.

  **To look at once built.** KS-01's door: an isolator set to *Lever*, its arm and swing drawn, turned in Simulate; moved beside a lamp, Check's warning.

- [x] **E8. The panel seen whole: one surface, side by side, or unfolded.** *Built: PR 450.* *Feature. Layout. E1, E4. Raised and ruled 15 Dec 2026 in chat. After E4.*

  **What's wanted.** *Your remarks:* the panel drawn as a net might help with the visual continuity of its parts; or just the backplate beside the door; a view switch on the top bar.

  - On *Panel*'s bar: ***One surface*** (as now), ***Side by side*** (the door beside the backplate, level), ***Unfolded*** (the net: the backplate in the middle, each side off its edge, the door beyond).
  - Each surface is worked on in place in all three, and keeps its own datum; only the picture is shared. The door is its front or its inside by a switch on it (a door is one surface, E1).
  - A part level with one on the next surface shows it as it's moved (a guide across the two).

  **To look at once built.** CP-02 unfolded: the isolator's handle on the door level with its body on the plate; a lamp dragged on one leaf, the guide when it's level with the row on the other.

- [x] **E9. Three layout checks, each a figure to set.** *Built: PR 451.* *Feature. Check, Layout. Raised and ruled 15 Dec 2026 in chat (only the cheap ones: the designer keeps the technical calls).*

  **What's wanted.** Rules of thumb a builder works to, as info lines in Check, never errors, each figure a setting of the project's layouts:

  - **Room to a rail's parts from trunking:** a part on a rail nearer than 25 mm to trunking alongside it.
  - **Spare rail:** a rail with less than 20% of its length free.
  - **A device's clearance:** *Clear above* and *Clear below*, mm, on a device (a drive's 100); anything fitted inside them.
  - Not built: trunking fill, segregation of power and signal wiring, heat, where field terminals sit to the cable entry.

  **To look at once built.** KS-01's backplate: a case of each, its line in Check; the figure changed, the line gone.

- [x] **E10. The build pack by routine: cut, mark out, drill, then fit.** *Built: PRs 452, 453.* *Feature. Output. v0.8 E383, v0.8 E385, v0.8 E386, E1, E4. `buildpack.ts`, `PackPrint.svelte`. Turns round v0.8 E386's order (a surface at a time, a page a part) and its dimensions from the nearest thing fitted. Raised and ruled 15 Dec 2026 in chat, on build 0.8.243. After E1 to E5.*

  **What's wanted.** *Your remarks:* a builder works to a routine, one operation across the whole panel at a time: the cut list, then every hole marked out, then every hole drilled, then fitting. Masking up, centre punching and the like are the builder's own craft and aren't in the pack. The pack has nothing to do with wiring: it ends when everything is mounted.

  - **The order, the whole panel through:**
    1. ***Build inventory*** (in place of *What's in the box*): the cut list, the parts to fit, and **how many fixings** the rails and trunking take (a count only: their size, length and head are the builder's).
    2. **A checklist** at the front: a table of every hole by size and surface, and every part to fit. No tick boxes drawn on the pages.
    3. **Mark out**, a page each: the backplate; **each leaf of a door, or each door of a modular one, by itself, from its own top left corner** (the door is laid out as one surface, E1; it's marked out a piece of steel at a time); inside the door; a side with anything on it (E4).
    4. **Drill**, one operation a bit size on each surface: its count, and the surface drawn with only those holes heavy.
    5. **Screwed down:** earth bars and everything else screwed straight to the plate.
    6. **Rail and trunking**, on the backplate, then inside the door.
    7. **The door:** its label plates first, then the lamps, switches and selectors through them.
    8. **On the rails**, a rail at a time, left to right along each.
  - **Marking out. One datum: the top left corner of the page's piece** (a plate, a leaf, a side). Every figure is a **running dimension** from it (as a tape reads, hooked on the edge), across from the left edge and down from the top. **Each has a check figure, in brackets, from the opposite edge** (the right, and the bottom), so a misread shows before a hole is made: a lamp central on a 600 door reads 300 and (300).
    - Where rows share their columns, the columns are given once along the top and the rows once down the side; what's out of line has its own.
    - **A round cut-out to its centre**, with its size. **Anything with a cut-out is dimensioned to the cut-out, never to its body's corner.**
    - **A rectangular cut-out** (a meter, a touchscreen, a side's fan) by its four corners, drawn as cut out, its face light round it where it's bigger (E5); how it's cut is the builder's, and it isn't in the drill list.
    - **A label plate's fixing holes**, each with its size.
    - **Rail and trunking fixings**, worked out, on its centre line: one 20 mm in from each end, and others between spaced evenly, no more than 200 mm apart; each a **2 mm pilot** for a self-tapper. **Never fewer than two:** a piece too short for the 20 mm has its two evenly spaced along it.
    - **What's screwed down** (a transformer, an earth bar): **two corner marks**, at its top left corner and the corner diagonally opposite, each dimensioned; the part is set between them, square, and marked through its own holes. Fixing holes aren't held on a device.
    - **A door isolator's body:** its shaft's centre on the backplate, carried across from the handle's cut-out on the door. The plate is centred behind the door, left to right and top to bottom.
    - **Inside the door:** rail and trunking by their corner marks and by their fixing points shown as **stud positions** (stuck down, or on welded studs: the builder's), none of them in the drill list. Drawn as seen from inside, from **the same corner of the door as its front's datum: the top right as seen from inside**, measured in as normal (ruled 15 Dec 2026: the builder places them accurately by their own means).
    - **Marks the page works out by itself:** a row on one leaf level with a row on another, a dashed line run off the leaf's edge, *level with leaf 2* (each leaf keeps its own datum and figures); a centre line where a thing is central on its surface; an equals mark on a row of even pitches.
  - **Whole millimetres** on every figure.
  - The pilot's size, the inset and the spacing are **settings of the project's layouts** (2, 20 and 200 to start).
  - **A surface too big to read on a page is split** into parts, each with the datum's figures.
  - A side with something on it is a surface as any other (E4). Gland plates aren't in it: they're the site's.

  **To look at once built.** KS-01's and CP-02's packs: CP-02's door marked out as a grid with its check figures, readable; a drill page a size; a short rail with two fixings; a transformer's two corner marks; the isolator's shaft centre on the backplate under its handle.

- [x] **E11. The panel live in Simulate.** *Built: PR 454.* *Feature. Simulate, Layout. SM-9 (a door's lamps lit; its push buttons, selectors, isolator handle and emergency stop clicked), E1, E8. Raised and ruled 15 Dec 2026 in chat. After E8.*

  **What's wanted.** *Your remark:* highlight when a relay and the like is energised on the layout view; the panel view still seen and worked in Simulate.

  - *Panel*'s views (E8) show in Simulate, the door as it does today.
  - On the backplate and the sides: an energised coil's device (a relay, a contactor, a timer) drawn lit; one flagged by hand with its flag (v0.8 E22); a breaker, a fuse and an isolator's body in their state.
  - What's clicked on the schematic is clicked here: a breaker, a fuse, an isolator, a coil's flag. The click goes to the part, as a door's does; the panel has no logic of its own.

  **To look at once built.** CP-02 unfolded in Simulate: a hand-off-auto turned on the door, its relay lit on the plate; a breaker clicked on the plate, what it feeds going dark.

## Carried from v0.8, to rule

*Not entries: nothing here is built until it's ruled and logged as one. Each is as its build left it. From `..\v0.8.0 Notes\qa-v0.8.231.md`, `qa-v0.8.243.md` and the sixteenth build's plan, §5 and §6.*

- **Parked: v0.8 E361** (a list in Properties that won't close on a click beside it): not made to fail in Chrome here. Which browser do you test in, which list, Properties docked or floating, and where was the click?
- **KS-01 sheet 16's four legs,** and **CP-01 sheet 28's FAULT legs, white across the link** (v0.8.x16 step 4): as built, to judge.
- **v0.8 E362:** a contactor's main contacts always print their coil's label where they've none of their own, with no setting. Right?
- **v0.8 E363:** each pole's code beside the pole, the positions table on the sheet, read only. **CP-02's hand-off-autos** have their table off: should they show it (room made beside each)?
- **v0.8 E369:** a new contactor is given 2 poles (3 before).
- **v0.8 E374, plate words under 1.8 mm:** at 1:3.5 a 5 mm engraving prints 1.4 mm on a layout. Keep 1.8 mm as a layout's smallest text, or let the tag stand in for words this small? (E1 touches it: a view's text is fitted at its own scale.)
- **v0.8 E381:** *Names* is the screen's only; prints use tags.
- **v0.8 E382, trunking's depth:** the cut list gives a run by its width. Should trunking have a depth (40 × 60)? (E4's clash passes over trunking until it has.)
- **CP-02's cover:** the *Wire sizes* table has grown down over the *Rails* and *Construction notes* text, in every build back to 0.8.212.
- **CP-02's 0 V (v0.8 E341):** its universal modules' commons are on the DC 0 V; the fan's speed returns to the controls' 0 V and the pressure transmitters' to G0; Check warns five times. Redraw CP-02 with a bond or the returns moved, or is the check wrong?
- **CP-02's and BMS-01's analogue cables (v0.8 E342):** none drawn screened: 25 and 7 warnings. Redraw them screened, or should a cable whose *Cable* says *screened* count?
- **v0.8 E348:** the fly-out beside the page from about 1460 px and over it below; Check in the fly-out's place; Schedules still a window; the order of each set-up's steps.
- **v0.8 E338, E339:** a relay output's most is per channel, not for a common several share; running current only, no inrush.
- **v0.8 E385:** the serial number went with the title block. A sixth line in the head?

*Closed by v0.9's entries, not asked again:* v0.8 E378's *Mounting: Door* for another kind of device (E3 and E5: it's offered on a door); **CP-02's controller off its rail's centre** (v0.8 E383's call: E3 decides what's on a rail); v0.8 E386's six a step and its dimensions (E10).
