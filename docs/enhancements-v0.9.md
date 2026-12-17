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

## v0.9's second build: from testing 0.9.13

*Logged 15 Dec 2026 from your QA of 0.9.13 (v0.9's first build); the same evening you ruled them the list for v0.9's next build. Not yet planned: the plan, its order and its parts come next. Pointers are as read at 0.9.13.*

### The panel

- [x] **E12. The panel on one canvas, at 1 to 1.** *Built: PRs 485 and 486.* *Feature. Layout. E1, E4, E8. The surfaces as pages (`page.ga`, `ga.ts`), the browser's *Panel* group (`tiles.ts`, `Tiles.svelte`), `panelview.ts` (E8's whole picture), *Detail* (`frameView`). Raised and ruled 15 Dec 2026 in chat, on build 0.9.13: in this build. The file format moves on.*

  **What's wanted.** *Your remarks:* panel pages aren't an infinite canvas, and panels aren't drawn at 1 to 1. Instead of a sheet for each surface, have each layout shown on one infinite canvas. A layout only needs an A4 layout and a set scale where it's placed on a drawing sheet.

  - One canvas for the panel, at 1 to 1, where all its views are placed and laid out: its surfaces (backplate, door, sides), the door from inside, and net views, each where you put it.
  - **No switching between views** (ruled 15 Dec 2026): E8's *One surface*, *Side by side* and *Unfolded* bar goes; what it showed is laid out on the canvas, worked on there, and Simulate (E11) runs on the canvas.
  - Anything to be added to a drawing sheet is added as a *Detail* is now: a view of part or all of the canvas, placed at a set scale.
  - A view of a surface is placed on a drawing sheet at a set scale, as E1 has it now; the canvas itself isn't printed.
  - The door stays one surface, its inside a view of it (E1's ruling), **edited from either side** (ruled 15 Dec 2026), drawn mirrored from inside as seen from behind. A *Detail* stays a view placed on a sheet.
  - **Arrange as net** (ruled 15 Dec 2026): one action lays the surfaces out round the backplate (sides off its edges, the door beyond its hinged edge); after it they move freely.
  - **A surface can be locked in place on the canvas** (ruled 15 Dec 2026: lock the backplate and the rest so they can't be moved by accident while a layout is edited); a locked surface's parts are still edited.
  - Notes on a surface (panel data, build notes) move off it: see E14 and E13.

  **To look at once built.** KS-01 and CP-02: the whole panel on the canvas, worked on at 1 to 1; a view of the backplate placed on a sheet at a set scale; parts lined up across surfaces.

- [x] **E13. Layouts exported as generated views.** *Built: PR 489.* *Feature. Output. E1, E12. *Export layouts…* (a surface a page, from the surfaces as drawn). Raised 15 Dec 2026 in chat, on build 0.9.13. After E12.*

  **What's wanted.** *Your remarks:* export layouts should be more generated, in the manner of a multi-view orthographic projection, split across pages as required to fit; not pulled from the layout pages, as the panel moves to one canvas. Annotate's sections, such as panel data and build notes, get a sheet of their own in the export instead of sitting on a layout sheet as on KS-01's.

  **To look at once built.** KS-01's layouts exported: the views laid out as an orthographic set across pages; its panel data and build notes on a sheet of their own.

- [x] **E14. One place for the panel's settings.** *Built: PR 488.* *Feature. Layout. E4, E9. The panel's details (`ga.enclosure`), *Panel's rules of thumb* (`project.layoutRules`, in a surface's settings), panel data and build notes (Annotate). Raised and ruled 15 Dec 2026 in chat, on build 0.9.13: a *Panel* window from Layout's bar.*

  **What's wanted.** *Your remarks:* the panel's details, its rules of thumb and its panel data and build notes have no one place where they're all set up.

  - A *Panel* window, opened from Layout's bar: the enclosure, the rules of thumb, and the panel data and build notes.
  - It carries the same design, layout and features as Design's window has now (ruled 15 Dec 2026).

  **To look at once built.** KS-01: every panel setting in the one place; changing one there changes it where it's used.

- [x] **E15. The browser: *Panel*, then *Sheets* and *Parts*.** *Built: PR 487.* *Tweak. Layout, Sheets. E1, E12. `tiles.ts`, `Tiles.svelte`, the browser's groups (*Sheets*, *Panel*, *Parts*). Raised 15 Dec 2026 in chat, on build 0.9.13; reworded the same evening.*

  **What's wanted.** *Your remarks:* the browser needs only two sections, *Sheets* and *Parts*. Rather than a set most, the bottom border of *Sheets* is draggable, setting its height up to 75% of the browser's. A *Panel* button at the top of the browser, just above *Sheets*, switches to the panel's canvas (E12).

  - *Sheets* has the same dropdown and tools as today; the *Panel* group in the browser goes.
  - The border's place is kept with the project's view, as the browser's width is.

  **To look at once built.** KS-01's browser: *Panel* at its top, opening the canvas; *Sheets*' border dragged down to its most and up; *Parts* filling the rest.

- [x] **E16. Names and Guides as buttons on the top bar.** *Built: PR 487.* *Tweak. Layout, the interface. The top bar's *Symbols* button and Select; *Names* (v0.8 E381) and the level guide (E8). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Names* is a view option: an icon by *Symbols* on the top bar. *Guides* is a modifier: an icon button by Select.

  **To look at once built.** Both buttons on the bar, on and off, on KS-01's backplate.

- [x] **E17. Rails numbered on the layout; a part's cut number off it.** *Built: PR 475.* *Tweak. Layout. E9, E10, v0.8 E382. The badge is a piece cut to length's cut-list number (`pieceno`, `GaLayer.svelte`: a rail's or trunking's, drawn on screen only, not printed); Check's rail lines (*Rail 3: 313.4 of 330 mm*). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** The badge showing a piece's cut number on the layout comes off: it's for building (the cut list and the pack keep it), not for the layout. The badge is used instead on each DIN rail, with its rail number, on screen as the cut number was, so Check's capacity lines can be matched to a rail by looking, without clicking each rail to read its name.

  **To look at once built.** KS-01's backplate: each rail's number on it, matching Check's lines; no cut numbers on the parts.

- [x] **E18. The panel in 3D, in blocks, to look at.** *Built: PR 490.* *Feature. Layout, Check. E4, E7, E8. A part's width, height and surface, the enclosure's depth and a device's depth (E4), a lever's swing (E7). Raised and ruled 15 Dec 2026 in chat, on build 0.9.13: in this build.*

  **What's wanted.** *Your remarks:* not 3D editing, but a view in 3D of a virtual panel, as another level of verification over the design: interferences between door parts and backplate parts, conflicts with side equipment, and how a door handle follows back onto the backplate. Cubes are fine, no real shapes.

  - For review only: no editing and no Simulate; for seeing how parts fit and meet.
  - Each part a block of its size and depth on its surface.
  - The panel's walls translucent, the amount altered by a control.
  - The door shown shut, or open.

  **To look at once built.** KS-01 in 3D: the door's parts against the backplate's with the door shut, the fan on the right side, the isolator's handle in line with its body.

### The build pack

- [x] **E19. The checklist's tables one under another.** *Built: PR 481.* *Tweak. Output. E10. The checklist page (`PackPrint.svelte`): *Holes* and *Parts to fit* side by side. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** The tables stacked one under another, not side by side, so every column has room and nothing is cut short with *…* (KS-01's tags are, today). Their headings, *Holes* and *Parts to fit*, in larger text, so they read as titles.

  **To look at once built.** KS-01's checklist: each table full width, every tag in full, the headings clear.

- [x] **E20. Marking out in passes, the figures 5 mm apart.** *Built: PR 482.* *Tweak. Output. E10. `marksOf`, `runsOf`, `splitOf` (`buildpack.ts`), the mark-out page (`PackPrint.svelte`). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* marks such as 19 and 20 mm are so close on the drawing that it's hard to tell which figure is for which mark. Several mark-outs a piece, each showing only figures at least 5 mm apart; each pass adds more marks. For 4, 5, 10, 12, 15, 18 and 19 mm: the first pass 4, 10, 15; the second 5, 12, 18; the third 19.

  - A figure goes on the first pass where it's at least 5 mm from every figure already on it. A mark has a figure across and one down: both clear 5 mm on its pass.
  - A later pass shows the marks made already, greyed and without their figures.

  **To look at once built.** KS-01's backplate: its passes, no two figures on a pass closer than 5 mm, each figure plainly its mark's.

- [x] **E21. *Equal pitches* said plainly.** *Built: PR 481.* *Tweak. Output. E10. `runsOf` (`buildpack.ts`: *equal pitches N*). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Equal pitches 145* means the marks along that row or column are each 145 mm from the next. Say it as a builder would: *3 at 145 mm centres*.

  **To look at once built.** KS-01's backplate mark-out: the note beside its row.

- [x] **E22. Like fitting jobs together, up to four a step.** *Built: PR 483.* *Tweak. Output. E10. `stepsOf` (`buildpack.ts`: things aligned at one measurement down go in one step), the fitting pages (`PackPrint.svelte`). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* steps 29 to 35 are independent of each other and each is the same operation with nothing particular to it (no fixings); they could be rolled into one or two steps. Group jobs that are alike and don't depend on each other, up to four a step: more gets overwhelming. The drawing moves to the right so the table can list every item of the step.

  **To look at once built.** KS-01's pack: its door's parts in steps of up to four; a step's table listing each.

- [x] **E23. A plate fixed by holes says its fixings.** *Built: PR 480.* *Missing. Output. E10, E25. The pack's *The door: label plates* step. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A label plate fixed with holes is fitted with nothing in its step to say fixings are needed, or that its holes are to be fixed into. Its step names the fixings, how many, and the holes they go in.

  **To look at once built.** KS-01's PHASES plate's step: its fixings and its two holes.

- [x] **E24. Terminal strips built up a piece at a time.** *Built: PR 484.* *Feature. Output. E10. The pack's last step (KS-01's 76: the terminal blocks as one step); the strip as built (`StripWindow.svelte`, its pieces). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A step by step for building up each terminal strip, one piece after another in order along the rail: for example a feed-through 2.5 mm², then three feed-through 4 mm², then an end plate, and so on, with its end clamps and marker carrier. A run of the same piece may be one line with its count.

  **To look at once built.** KS-01's strip X5 built up in the pack, piece by piece, matching its strip window.

- [x] **E25. Push rivets: a label plate's standard fixing.** *Built: PR 480.* *Tweak. Output, Label plates. E10, E23. A plate's fixing holes (Ø4 today) and the pack's fixings count (`fixingsCount`, `fixingsAlong`). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* the most common plate fixing is a nylon push rivet for a 3.1 to 3.2 mm hole gripping 3.0 to 4.0 mm, which covers thin and thick wall panels with a standard engraved plate. It's the default:

  - a plate's fixing hole is Ø3.2 by default (Ø4 today);
  - the pack counts the rivets with the fixings, and E23's step names them: *push rivet, white nylon, Ø3.1–3.2 hole, 3.0–4.0 mm grip, head Ø6.4*.

  **To look at once built.** KS-01's plates and pack: Ø3.2 holes, the rivets counted and named.

### Door parts and plates

- [x] **E26. A selector's and a rotary handle's positions at set angles.** *Built: PR 476.* *Feature. Layout, Devices. E7. `SELECTOR_ANGLES` (`ga.ts`: two positions at −45° and +45°, three at −45°, 0° and +45°, four at −67.5° to +67.5°, from straight up), `selectorPlate`, `selectorAngle`; a rotary handle's 0 straight up and I at 90° (E7). Raised 15 Dec 2026 in chat, on build 0.9.13. Rare, but worth supporting.*

  **What's wanted.** Each position's angle set, as a clock face, for a selector and a rotary isolator handle:

  - defaults as now: a selector's two positions either side of straight up (about 10:30 and 1:30), three at about 10:30, 12 and 1:30, usual for small switches; a rotary isolator handle's 0 at 12 and I at 3;
  - any position may be set: a larger handled three-position switch at 90° each (9, 12, 3); a 0–1 handle that turns 6 to 9 rather than 12 to 3.

  **To look at once built.** KS-01's SOURCE selector at 9, 12, 3, and back; a two-position handle at 6 and 9: its drawing, its plate's words and Simulate's.

- [x] **E27. Every legend plate has a label plate's features.** *Built: PR 477.* *Tweak. Layout, Label plates. The legend plate on a door part (`legendPlate`: colour, text colour, fixing) beside a label plate's (symbols, text sizes, second line and the rest). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A part's legend is a label plate, but without a label plate's features. All plates have the same feature set: symbols, text sizes and the rest, on a legend plate as on a label plate.

  **To look at once built.** A lamp's legend plate on KS-01's door given a symbol and a larger text size: its drawing and its line in the label plates export.

- [x] **E28. A legend from its part's schematic label; a label isn't changed on the layout.** *Built: PR 477.* *Tweak. Layout. A door part's legend and a device's label on a layout (`GaProps.svelte`); *Names* (v0.8 E381). Raised 15 Dec 2026 in chat, on build 0.9.13. Asked for before.*

  **What's wanted.**

  - A part with a legend (a lamp, a push button, a selector) can take its legend from its schematic label: **it follows the label until it's typed over** (ruled 15 Dec 2026), and a link puts it back to following the label. Its legend may still differ from its label.
  - Only a legend can be written over. A device's label (or tag) isn't changed on the layout: *Names* switches between labels and tags.

  **To look at once built.** KS-01's lamp P1-23: its legend taken from its schematic label, then the label changed on its sheet; a device's Properties with no label to type.

- [x] **E29. A door handle links to its isolator on the backplate.** *Built: PR 478.* *Tweak. Layout. The handle's Properties (`GaProps.svelte`: links to its schematic and *In Design*). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A door handle has links to its schematic and to Design, but none to the part it works on the backplate. A link from the handle to its isolator's body on the backplate, and back.

  **To look at once built.** KS-01's Q10-16 handle: its link to the body on the backplate, and the body's back.

- [x] **E39. A door handle drawn as it looks.** *Built: PR 476.* *Tweak. Layout. E7. A rotary handle's drawing on a door (`GaLayer.svelte`). Raised and ruled 15 Dec 2026 in chat, on build 0.9.13, from a picture of a range of enclosed isolators (not kept).*

  **What's wanted.** A rotary isolator handle drawn more like the real thing, and more pleasing to look at: a square base, the grip across it, a pointer at its end, in the handle's colour over a dark base. Generic: no maker's look or name.

  **To look at once built.** KS-01's door handles, rotary and lever, on the canvas and printed, at off and at on.

- [x] **E40. A door handle's type is shown on the handle.** *Built: PR 476.* *Tweak. Layout, Devices. E7, E33. The handle's type and lever length are on its isolator's device only (`DeviceProps.svelte`, for a device of kind *isolator*), and the handle's *Devices →* link to it does nothing (E33). Raised 15 Dec 2026 in chat, on build 0.9.13: "can't find anywhere to configure a door handle from one type to the next".*

  **What's wanted.** A handle's Properties show its type (rotary or lever) and a lever's length, from its device as its cut-out is, with *Devices →* to change them there.

  **To look at once built.** KS-01's Q10-16 handle: its type and length in Properties, the link to its device, the type changed there and the door redrawn.

### The label plates export

- [x] **E30. The plates' drawings start on a fresh page.** *Built: PR 478.* *Tweak. Output. `PlatesPrint.svelte`. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A plate's drawing (KS-01's LP1) isn't started on the page the table is on: a page break after the table, and the drawings from a fresh page.

  **To look at once built.** KS-01's label plates export: the table's last page, then LP1 at the top of the next.

- [x] **E31. A cut-out's size keeps off the engraving.** *Built: PR 461.* *Fix. Output. A plate's drawing (`PlatesPrint.svelte`): its cut-outs' Ø callouts. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Ø22.3* is drawn over the plate's engraved words (a selector's ON). A cut-out's size is placed clear of the engraving.

  **To look at once built.** KS-01's plates with cut-outs under words: every Ø clear.

### Fixes

- [x] **E32. A terminal can be given only a terminal's device.** *Built: PR 458.* *Fix. Devices. `StripWindow.svelte`: *Change device to…* lists the devices of the terminals' kind and every device with no kind (KS-01's filter fan and energy meter have none). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** Terminals picked in the strip window are offered terminal devices only: never a fan or a meter.

  **To look at once built.** KS-01's strip X5: *Change device to…* with a feed-through picked.

- [x] **E33. A door handle's *Devices →* goes to its device.** *Built: PR 459.* *Fix. Layout. `GaProps.svelte`'s cut-out link calls `gaItemDevice` (`ga.ts`), which gives nothing for a part (`it.part`), so the click does nothing. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Devices →* on a handle opens the Devices window at its isolator's device.

  **To look at once built.** KS-01's Q10-16 handle: the link.

- [x] **E34. A door part with a device: its cut-out is its device's.** *Built: PR 459.* *Fix. Layout. E5. `GaProps.svelte`: with no cut-out on its device, the field falls back to one typed on the part. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A part given a device takes its cut-out from the device only: read only, and where the device has none, *Not set: set it in Devices →*. A part with no device keeps the field to type.

  **To look at once built.** KS-01's lamp P1-23 (its device with no cut-out): the field read only, its note and link.

- [ ] **E35. The *Mounting* list closes on a click beside it.** *Fix. Layout. E3. The *Mounting* list in a part's Properties (`GaProps.svelte`), a native `<select>`, which a browser closes on any click outside it: so the click is being kept from it (a canvas or window handler taking the pointer, or the built app's web view), to be found. v0.8 E361's case (parked: not made to fail in Chrome). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** Clicking off the *Mounting* list closes it.

  **To look at once built.** KS-01: a backplate part's *Mounting* opened, then a click on the canvas and one elsewhere in Properties.

- [x] **E36. Short codes filled in on a layout.** *Built: PR 461.* *Fix. Layout. A text on a layout (`GaLayer.svelte`); `resolveFields` (`fields.ts`) fills a plate's words but not this text. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A short code (*{project:panelName}*) placed in a text on a layout shows its text, on the canvas and in print.

  **To look at once built.** KS-01's layout text with the panel's name, on screen and exported.

- [x] **E37. A layout prints as it's drawn.** *Built: PR 479.* *Fix. Output, Layout. The layout on screen (`GaLayer.svelte` in the editor) beside the layouts export (the same layer in print). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* they need to be identical, otherwise the draft and layout designs won't be the same as what's printed. Pixel-diffing KS-01's layout on screen against its export shows:

  - a lamp's lens: hatched on screen, transparent (or a fine moiré) in the export;
  - a legend's words wrap differently: *PRE FILTER* one line on screen, two larger lines in the export;
  - the SOURCE selector's words (MAINS, OFF, GEN) fit its plate on screen and run over it in the export, so Check, measuring the layout, says nothing.

  **To look at once built.** KS-01's door on screen and exported, side by side and diffed: the lenses, PRE FILTER and SOURCE alike.

- [x] **E38. The serial number on every print-out.** *Built: PR 478.* *Tweak. Output. v0.8 E385 (the serial number went with the title block). The head every export has. Raised and ruled 15 Dec 2026 in chat, on build 0.9.13: the answer to v0.8 E385's call.*

  **What's wanted.** The project's serial number on every print-out: a line in each export's head.

  **To look at once built.** KS-01's exports: the serial number in each head.

### Design

*From your QA of Design on 0.9.13, the same evening, and the review it asked for: `design-review.md` in this folder takes Equipment apart as the pattern (P1 to P10) and goes view by view. Where the review and an entry disagree, the entry wins.*

- [x] **E41. Check is a window, everywhere.** *Built: PR 465.* *Tweak. Check, Design. Turns round v0.8 E348's call (Check in the fly-out's place in Design). `DesignView.svelte` (the `checkfly` side bar), `ChecksDialog.svelte` (the window elsewhere). Raised and ruled 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* open in Design, Check draws over the set-up and expectations side bar, so it isn't a working setup as a side bar. Check is a window in Design as everywhere else, with the side bar's look (its coloured chips with counts, *Hide info*); the side bar goes. *Show* and *← Back to Check* stay.

  **To look at once built.** KS-01 in Design: Check opened over a point's open fly-out, both usable; Check from Draft, the same window.

- [x] **E42. Design's bar: its buttons in their usual place.** *Built: PR 466.* *Tweak. Design. v0.8 E348 (the bar's *Check* and *Schedules* pushed right; *Place as sheet* and *Export PDF* on a network's page). `DesignView.svelte`, the bar's snippets. Raised and ruled 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* why are these right justified? We've not done this before. The bar's buttons follow on from the left after the views, as other bars' do: *Check*, *Schedules*, *Devices* (E43), then *Place as sheet* and *Export PDF*, moved up from the network's page, enabled where the view has something to place or export.

  **To look at once built.** Design's bar on each view; *Place as sheet* and *Export PDF* on Network.

- [x] **E43. Devices is a window, from Design's bar.** *Built: PR 466.* *Tweak. Design, Devices. Rewords R12 (*Parts' Devices opened in Design*); v0.8 E348 (Devices as Parts' tab). `DesignView.svelte` (`partsShow === "devices"`: Parts' *Parts* and *Devices* tabs, with *Project* and *Library* inside), `DevicesWindow.svelte`. Raised and ruled 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* there's no Devices button in Design's top bar; Parts → Devices shows a Devices tab, and we voted against nested tabs; Devices should remain a window, as it is everywhere else. A *Devices* button on Design's bar opens the Devices window; Parts' *Devices* tab goes, and Parts' list head's *Devices* opens the window.

  **To look at once built.** KS-01: *Devices* from Design's bar and from Parts' list head, the same window; no tabs in Parts.

- [x] **E44. Every device's page shows its kind's section.** *Built: PR 457.* *Fix. Devices. E3, E7, E9. `DeviceProps.svelte`: the section named for its kind is shown only where the kind drives a non-electrical field, or is a lamp, push button, selector, earth bar or plant; so for an isolator (among others) E7's *Handle* and *Lever length*, E3's *Mountings* and E9's *Clear above*, *below* never show. Raised 15 Dec 2026 in chat, on build 0.9.13: "I really can't see an option anywhere for this door isolator device to allow me to set handle details". **First of this build: E7's handle can't be set without it.***

  **What's wanted.** Every device's page shows its kind's section with everything its kind sets on its part.

  **To look at once built.** KS-01's *Isolator 2P 20 A*: *Handle*, *Lever length*, *Mountings*, *Clear above*, *below*; an MCB's and a relay's pages, their mountings and clearances.

- [x] **E45. Device kinds in order, under headings.** *Built: PR 467.* *Tweak. Devices. `SUITS` (the device's *Suits* list). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Suits* is massive now and unorganised: alphabetical, under group headings (for example *Coils and relays*, *Protection and switching*, *Terminals and strip parts*, *Power*, *On the door*, *Other*). The Devices window's *Every kind* filter in the same order.

  **To look at once built.** A device's *Suits* list and the window's filter.

- [x] **E46. A list's scroll area reads as one.** *Built: PR 467.* *Tweak. The interface. Design's lists and the Devices window's. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** The background of a list's scroll area a slightly lighter tint than the panel round it, in both themes, so it's evident it scrolls.

  **To look at once built.** The Devices window's list, Equipment's, Parts', Controller's and Network's, dark and light.

- [x] **E47. The controller's overview of every module's channels comes back.** *Built: PR 469.* *Feature. Controller. v0.8 E348 (the rail and a module's page, the overview gone). `ControllerView.svelte`. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* we've lost the overview where we could see all the modules at once; it was a much better implementation, easy to see the layout of the IO at a glance. With the controller picked, or no module, the page shows every module side by side in rail order, each with its channels and their points; picking a module there or on the rail opens its page.

  **To look at once built.** KS-01's and CP-02's controllers: the overview, every module's channels in sight; a module picked from it.

- [x] **E48. A module's actions in sight, above its channels.** *Built: PR 469.* *Tweak. Controller. v0.8 E348 (*← Move*, *Move →*, *Terminals…* and *Delete* under the fly-out's steps). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* moving, terminals and delete have all been nested; we wanted them all visible above the channels. A module's page head as Equipment's (review P4, P5): *Set up*, *Terminals*, *← Move* and *Move →* as buttons in its head; *Delete* in its *···*.

  **To look at once built.** KS-01's A33-7: its head's buttons, a move, its terminals, *Delete* in *···*.

- [x] **E49. A part is offered only devices of its kind.** *Built: PR 458.* *Fix. Design, Devices. E32's cause, wider: a device whose *Suits* is *Anything* (no kind) is offered to every part, by design (`deviceSuits`, `devicerows.ts`; `DeviceSetUp.svelte`; `NetworkView.svelte`'s equipment devices; `StripWindow.svelte`), so KS-01's filter fan and energy meter devices (*Anything*) are offered to a module's *Device* step and to a terminal. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A terminal, a module and network equipment are offered devices of their own kind only, never an *Anything* device: a wrong one changes what's drawn. *Anything* stays for parts with no kind of their own to match (as drafted in the plan's §5). KS-01's filter fan and energy meter devices are set to suit a plant (they're plants'), which this entry forces.

  **To look at once built.** KS-01: A5-6's *Device* step (modules only); X5's *Change device to…* (terminals only, with E32); U18-33's device (network equipment only); a plant's *Device* step still offering the fan and the meter.

- [x] **E50. A plant's device list sorted, with a search.** *Built: PR 470.* *Tweak. Equipment. A plant's *Device* step (`PlantSetUp.svelte`): every suiting device, in no order. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** The list sorted by name, with a search at its top; it can get quite long.

  **To look at once built.** KS-01's U1-51 *Device* step: sorted, filtered as typed.

- [x] **E51. *Devices on it* fits its rows.** *Built: PR 471.* *Tweak. Network. A network's *Devices on it* card (a set height). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** The card fits its contents, with a least height.

  **To look at once built.** KS-01's *M-Bus from the gateway* (one row and a set) and *LAN with a set*.

- [x] **E52. *Add equipment* at the list's head.** *Built: PR 471.* *Tweak. Network. *+ Add equipment…* at the foot of Network's list. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *+ Add equipment* beside *+ Network* at the top of the list (review P2).

  **To look at once built.** Network's list head.

- [x] **E53. A network's kind offered by its protocol.** *Built: PR 471.* *Fix. Network. A network's set-up: *Protocol*, then *Kind*, *LAN* or *Bus*, whatever the protocol. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** M-Bus can't be a LAN. *Kind* offers only what the protocol can be: an Ethernet protocol a LAN, a serial one (RS-485, M-Bus) a bus; where only one fits, it's set and not asked.

  **To look at once built.** A new network set to M-Bus, to Modbus RTU and to BACnet/IP.

- [x] **E54. Network equipment's ports edited in place.** *Built: PR 471.* *Tweak. Network. Turns round R49 in part (every Design view a list, a page and its fly-out). A piece of equipment's page: a read-only *Ports* table at the top, edited in a fly-out. Raised and ruled 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* ports at the top and a side bar is overkill; put them at the bottom for continuity with *Devices on it*, and edit in place. The ports a card under the diagram, edited where they are: kind, name, *Powers it*, ✕, and *Add*. No fly-out for them; the equipment's kind, device and description in its head's *Set up*.

  **To look at once built.** KS-01's U18-33: a port added, renamed and removed in place.

- [x] **E55. *Renumber* with prefix *Other…* shows its box.** *Built: PR 462.* *Fix. Equipment. A plant's *Tag* step: *By Renumber*, *Prefix: Other…*, and no box appears to type the prefix in. `PlantSetUp.svelte`: *Other…* sets the prefix to the one it had, empty for a plant with none, and the box shows only while a prefix is set, so it never shows. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** Picking *Other…* shows the box for the prefix, and it's used.

  **To look at once built.** KS-01's lift alarms (Q?): prefix *Other…*, *LA* typed, renumbered.

- [x] **E56. *Mark* shows what each mark is.** *Built: PR 470.* *Tweak. Equipment. A plant's *Mark* step: eleven chips in a loose wrap. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* the mark layout is messy, and it doesn't show what the mark would actually be. Tidy rows of tiles, each with its mark drawn as it will be on the sheet, its name under it.

  **To look at once built.** KS-01's lift alarms' *Mark* step.

- [x] **E57. Design's views follow Equipment's pattern.** *Built: PR 474.* *Tweak. Design. `design-review.md` (this folder): Equipment's pattern P1 to P10, and each view's gaps. `DesignView.svelte` and its views. Raised and ruled 15 Dec 2026 in chat, on build 0.9.13: "this equipment screenshot is a really good example of a very strong design; the rest of Design could inherit from here". After E41 to E56.*

  **What's wanted.** Every view's page head, cards, toggles and fly-out as Equipment's, past what the entries above already do:

  - a page's head: icon tile, title, summary; icon buttons at its right that light while what they open is open; *···* for what's needed now and then (Parts' *Go to it* there, not a text button among the icons);
  - each card titled with its icon, count and *?*, its own action at its right (Network's diagram as a titled card);
  - one way to do a thing (Parts' card's *Set up* link goes: the head's button does it);
  - lists one width across the views.

  **To look at once built.** One sweep of every view beside Equipment's, dark and light.

- [x] **E58. A point's fly-out: a space between its sentences.** *Built: PR 462.* *Fix. Equipment. A power point's fly-out: *…its device's, Supply fan drive 230 V.Set on its device.* `PointSetUp.svelte`: the space after the full stop is the first thing inside `{#if pdev}`, which Svelte drops. Found in the review's sweep, 15 Dec 2026, on build 0.9.13.*

  **What's wanted.** The two sentences spaced.

  **To look at once built.** KS-01's U1-8, its Power point's fly-out.

### Raised later on 15 Dec 2026

- [x] **E59. A tile can't be made too small to close.** *Built: PR 463.* *Fix. The interface. Tiles (`tiles.ts`, `Tiles.svelte`): a tile's head (its sheet's name, split, ✕) is cut off when the tile is narrow, so it can't be closed: a soft-locked view. Long-standing. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.**

  - A tile is never narrower than 100 px, nor shorter than 100 px: a split or a drag stops there.
  - A tile's controls go in a *···* menu, a dropdown that stays in sight however narrow the tile is; the sheet's name is cut first.

  **To look at once built.** Four tiles across a narrow window: each its *···*, each closable; a drag stopped at 100 px.

- [x] **E60. Expectations on a channel, and the Expectations window brought up to Design's level.** *Built: PR 473.* *Feature. Design, Simulate. Expectations today: a point's *Exp* in Equipment, and the *Expectations…* window from Draft's bar (`setExpectation`, `judge` in `sim.ts`). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* expectations on a channel would be logical in a lot of ways; we already have them on a plant's point.

  - A channel's fly-out in Controller has *Expectations*, as a point's has, naming its channel (*A5-6:IO8 should be on when A5-6:IO7 on*).
  - *Expectations…* on the bar lists every expectation in the project, by plant and by channel, each with a link to where it's set.
  - The window takes the review's pattern (`design-review.md`: P6, P7, P9): titled cards, the rows' actions as icons, *Should be … when* and *Never …* as the card's actions.

  **To look at once built.** KS-01: an expectation added on A5-6's IO8 in Controller; the window listing it with the plant's; Simulate judging it.

- [x] **E61. A point's choices narrow at each step.** *Built: PR 472.* *Tweak. Design. Turns round v0.8 E341's *never forced* (a sensor's kinds offered all, those its signal says first). `sensorKindsFor` (`design.ts`), `SENSOR_KINDS`, `READ_SIGNALS`, `DRIVEN_SIGNALS`, `DIGITAL_SIGNALS`, `POINT_ROLES` (`model.ts`). Raised 15 Dec 2026 in chat, on build 0.9.13; the hierarchy ruled the same evening in the sheet *Ferrule: point signal hierarchy* (its *Signals* table and questions), every ruling written below.*

  **What's wanted.** *Your remarks:* signal → sensor needs to narrow the list to what's possible; you can't have an active current 0–10 V input. These combinations all need sweeping and clearing up so the hierarchy narrows. Each step offers only what its earlier steps allow: form, then signal, then sensor, then the terminals' roles and where its power comes from, as the sheet rules. Where one choice is left, as the sheet's question 6 rules.

  **Ruled so far** (the sheet's *Signals* tab, 15 Dec 2026; its *Questions* and *Curves* tabs still open):

  - 0–10 V, 2–10 V, 0–5 V: *Active voltage* only. 4–20 mA: *Loop-powered* or *Active current*. 0–20 mA: *Active current* only. PT100, PT1000, Ni1000 and the thermistors: *Passive* only.
  - **An active sensor's power is its plant's power point,** as its 0 V is the plant common. An analogue point has no *Supply* role of its own; a 3-wire transmitter is a plant of its own, with its own power point. A loop-powered sensor's loop is powered by its channel's loop supply or a supply in the loop.
  - A plant's analogue input (driven by an AO): *Signal* and *Return*, no *Supply*; the plant is powered by its power point.
  - **A channel's device says what it takes:** a DI's wetting (volt-free, with the voltage it wets at) and the voltages it reads, which vary by maker; with no device, set on the module. A plant's digital voltage point is offered the voltages its channel takes.
  - **A DO is more than a relay:** a channel's device says its output, a changeover relay (*IN*, *NO*, *NC*), a relay with *NO* only, a transistor (DC only), a triac (24 V AC) or a solid-state relay (v0.8 E338 has relay and transistor). A relay DO's terminals are *IN*, *NO*, *NC*: the panel's supply into *IN*, *NO* out to the plant.
  - **No curves** (ruled 15 Dec 2026): Ferrule doesn't work with analogue values (ruled 12 Dec 2026), so a passive sensor's Signal stays its family (PT100, PT1000, Ni1000, NTC 10k, NTC 20k), which is what decides whether its channel can read it; the exact curve is a setting in the controller's strategy, not the panel's. A reading point may say what it measures, for reference only (*Measures*: temperature, humidity, pressure, CO₂ and the like), shown in the schedules.
  - **The signal is picked from a list,** not a wrap of chips (ruled 15 Dec 2026: a load of pills gets messy), grouped by family; the sensor kinds, being four at most, may stay chips.
  - **Each group ends with *Other*** (ruled 15 Dec 2026), so the list never stops a designer: an *Other* voltage or current is still checked as a voltage or current input; an *Other* resistance only for a channel that excites a passive sensor.
  - **A reading point's *Type*, free text, for reference only** (ruled 15 Dec 2026): the exact sensor (a curve code or a part number), shown in the schedules beside *Measures*; Ferrule never reads it.
  - **A potentiometer** (ruled 15 Dec 2026): a family of its own among an AI's passive sensors (a resistance the input reads; a typical UIO takes 0 to 300 kΩ).
  - **A step left with one choice is set and skipped** to the next (ruled 15 Dec 2026); the folded step shows what was set, to review.
  - **A digital voltage point is offered only the voltages its channel takes** (ruled 15 Dec 2026, the sheet's row 19).

  **To look at once built.** A new analogue output set to 0–10 V (*Active voltage* only), to 4–20 mA (two), to PT1000 (*Passive*); a new analogue input's roles; a DI's voltages from its module's device; a DO channel of each output kind.

- [x] **E62. An active sensor powered by its plant isn't warned of.** *Built: PR 464.* *Fix. Check. E61. `checks.ts` (v0.8 E341's loop supply): an *Active voltage* or *Active current* point warns unless one of its own terminals is its *Supply* and wired, even where its plant is powered on its power point (KS-01's M5-34 feedback: *none of its terminals is its Supply*). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* the active signal's power comes from the plant's power, just as its common comes from the plant common. Check takes an *Active voltage* or *Active current* point's power from its plant's power point (E61: the point has no *Supply* role), and warns where that power point isn't powered.

  **To look at once built.** KS-01's M5-34 feedback: no warning; the same with M5-34's supply unwired: the warning.

- [x] **E63. A warning leaves a trail down to where it is.** *Built: PR 468.* *Tweak. Design. A point's fly-out marks a step with a warning dot (*Terminals*, on KS-01's M5-34 Feedback, with E62's supply warning), but its row's *Set up* icon has no mark (its badge counts only steps not yet set), so it's found only by opening each point. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* there's no visual continuation of where this warning dot comes from, so it's hard to track down without clicking through all the points. A warning marks every level above it, each in the same amber:

  - the step in the fly-out (as now), and its warning's words on the row, shortened, not only once the step is open;
  - the point's row: its *Set up* icon (or *Exp*, *Int*) with a warning mark, apart from the count of steps left to set;
  - the plant's row in the list, its count badge taking in the warning;
  - the same in Controller for a channel, and in Network.

  **To look at once built.** KS-01's M5-34 (before E62 clears it): the plant's row, the Feedback row's *Set up* icon and the *Terminals* step, each marked; followed from the list down without opening another point.

- [x] **E64. A list opened in a window opens over it.** *Built: PR 460.* *Fix. The interface. `ColourSelect.svelte`: its core colour and stripe lists are put on the page's body (`portal`) at a fixed `z-index: 60`, while a window (`Modal.svelte`) takes the next height up each time it's brought to the front (from 41), so once windows have been brought forward a score of times the list opens behind the window (the Supplies window's *Core colour*). Any other list put on the body at a fixed height does the same. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** A list, menu or tip opened from a window always opens over it, however often windows have been brought forward: one ladder of heights for windows and what opens from them.

  **To look at once built.** The Supplies window brought forward thirty times, then its *Core colour* and *Stripe* lists opened; the same in the Devices window and a fly-out.

- [x] **E65. A step's header folds it.** *Built: PR 468.* *Tweak. Design. The set-up fly-outs' steps (a plant's, a point's, a module's, a channel's): an open step closes only when another is opened. Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** *Your remarks:* clicking an expanded section header doesn't collapse it; you have to select another section, which is frustrating. A click on an open step's header folds it, showing what's set on its row; a click on a folded one opens it, as now.

  **To look at once built.** KS-01's U1-8 set-up: *Device* opened, its header clicked, folded; a point's *Signal* the same.

## From testing 0.9.49

*Logged 16 Dec 2026 from your first look at 0.9.49's Design screenshots; E71 the same afternoon. Planned and built the same day as v0.9's third build, `design-v0.9.x2.md`. Pointers are as read at 0.9.49.*

- [x] **E66. Check's window wide enough to read.** *Built: PR 492.* *Tweak. Check. `ChecksDialog.svelte`: `<Modal title="Check" … width={400}>`, the width Check's window had outside Design before v0.9. E41 made it the one Check window everywhere without widening it, so a finding's words wrap over three or four lines. Raised 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* why is Check so thin? It opens at a width where a finding reads on a line or two, in line with the other windows of its kind (the Expectations window is 960). It can then be sized by its edges, as every window can (E71).

  **To look at once built.** KS-01 in Design with Check opened: the *Wiring* warnings. The same in Draft and Layout, and with Check tiled.

- [x] **E67. Back to the controller's overview from a module.** *Built: PR 493.* *Tweak. Controller. `ControllerView.svelte`: the overview (E47) shows while the controller itself is picked. From a module, the only way back is the controller's row at the list's head (*▾ A5-6 Test controller · 6 modules*), which reads as a heading and also opens the controller's settings (`ctrlSetUp`). Raised 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* how do you go back to viewing the controller overview after clicking on a module? An *Overview* row of the controller's own at the list's head shows the overview without opening its settings. A click on the open module's row again goes back to it too.

  **To look at once built.** KS-01's A5-6: a module opened, then back to the overview each way. The same on CP-02.

- [x] **E68. One mark on a point's *Set up*.** *Built: PR 494.* *Tweak. Design. `DesignTable.svelte`: a point's *Set up* button carries two marks, both amber. One is a round count of the steps left to set, at its top right (`.d`, v0.8 E346). The other is a square *!* at its foot for a Check finding (`.m`, E63). Raised and ruled 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* why does it have two symbols, the dot count and something below it? *Ruled:* make them one mark, avoiding clutter and redundancy. The mark sits where the count is now:
  - it shows the steps left to set, in Check's colour where Check has a finding on the point (red for an error);
  - it shows a *!* where there's a finding and nothing left to set;
  - its hover says both.

  The same holds wherever E63's mark sits beside a count.

  **To look at once built.** KS-01's B33-5 Value (its Power isn't powered) and M33-43: one mark on each *Set up*, with its hover. A point with steps left and no finding. A point with a finding and nothing left.

- [x] **E69. Picked network equipment lit on the diagram.** *Built: PR 495.* *Feature. Network. `NetworkView.svelte`: the diagram (`<Prims … pick={eqPick ? undefined : net?.id}>`) draws the picked network in the accent, and nothing when a piece of equipment is picked. Raised 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* the network equipment selected doesn't highlight the network equipment on the drawing. The picked equipment's box is drawn in the accent, as a picked network's lines are.

  **To look at once built.** KS-01's U18-33 and U18-60 picked in turn. A network picked, as now.

- [x] **E70. A box on the diagram picks it.** *Built: PR 495.* *Feature. Network. The diagram on Network's pages is a picture only. Raised 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* should we be able to click on the box in the network view and have it select that element from the menu? A click on a piece of equipment's box picks it in Network's list and opens its page. A click on a network's line or its label picks the network. With E69, the one picked is lit. What a click on a device's or a controller's box does (they're Equipment's and Controller's, not in Network's list) is decided in the plan.

  **To look at once built.** KS-01: U18-33's box clicked, then *LAN with a set*'s line, then a device's box.

- [x] **E71. Every window sized by dragging its edges.** *Built: PR 492.* *Feature. The interface. `Modal.svelte`: a floating window keeps the place it's dragged to (per `store`), but its size is set by its `width` (or `vw`), and only a tiled window is sized, by its tile. Raised and ruled 16 Dec 2026 in chat, on build 0.9.49.*

  **What's wanted.** *Your remarks:* drag to resize all windows, probably necessary. Every floating window is sized by dragging its edges and corners, within the screen and above a least size of its own. It keeps that size as it keeps its place. Tiled windows are sized by their tiles, as now.

  **To look at once built.** Check, Devices, Expectations, Supplies, Panel and *Panel in 3D*, each made wider and taller by an edge and a corner, closed and opened again. Check then tiled and floated again.

## Raised 17 Dec 2026

*Logged 17 Dec 2026, by voice, before testing 0.9.54. E73, with E74 and E75, was a design review, with mock-ups (four artboards made 17 Dec 2026: the pack's strip step, the strip window, jumpers, and terminal kinds and levels); E76 and E77 were for review. All seven ruled the same morning and planned and built the same day as v0.9's fourth build, `design-v0.9.x3.md`: none waits on testing 0.9.54. Pointers are as read at 0.9.54.*

- [x] **E72. A door device's head stands proud of its label plate in 3D.** *Built: PR 497.* *Tweak. Layout, the 3D view. `panel3d.ts`: a door device that goes through the door is drawn from its depth behind the door's face to a fixed 3 mm in front of it (`through ? D + 3 : D`). A label plate is drawn 1.5 mm thick on the face (`LABEL_DEPTH`), so a lamp on its plate stands 1.5 mm past the plate and looks flush with it. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* a lamp on a panel door, on top of a label plate, still has its head standing past the plate by a couple of millimetres, but the 3D view shows it flush. The head stands out from whatever is under it (its label plate where there is one, else the door's face) by a set head height, one figure for every door device.

  **Ruled 17 Dec 2026:** **3 mm** proud of what's under it, for every door device. It's outside the panel on the door's face, so the figure barely matters: standing 3 mm proud takes about a millimetre off what's inside, and a panel that tight has a bigger problem with the wires on the back. No data sheet needed.

  **To look at once built.** KS-01's *Panel in 3D*, door shut: the lamps on their legend plates, and a lamp or button with no plate.

- [x] **E73. A terminal strip built up piece by piece, numbered as it goes: a design review, with mock-ups.** *Built: PR 503.* *Feature. The build pack. `buildpack.ts`: `stripBuildRows()` (v0.9 E24) gives a strip its own *On rail* step, but its rows are `stripRows()` (`strips.ts`) with alike terminals run together (*10 terminals, X0:1 to X0:10*). A strip's end clamps, marker carriers and end plates are in its set-up (`project.strips`, v0.8 E316) and in its rows. Nothing says which number marker goes on which terminal, and nothing shows the strip as a picture of its pieces. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* a builder goes, right, I'm building terminal strip X0; there's an itemised list of what they need; they go and pick up all the items; then it says one, snap that in, two, snap that in, and they go snap, snap, snap. As they make it they need to put the number markers in, and we're not showing them that. If the terminals don't get numbered as they go in, they either won't get numbered or they'll get numbered wrong. Everything that builds up the strip is shown: end plates, end stops, marker carriers, whatever it is.

  For each strip:
  - **A pick list:** every piece it takes and how many (the terminals by kind, end clamps, end plates, marker carriers, jumpers, number markers).
  - **A fitting sequence, one line a piece, left to right:** its number, then the **marker** (the terminal's own tag, *4-12*, as the drawing numbers it: no strip name before it), then what to do (*Feed-through, grey: marker in, click on*), and each end plate, clamp, carrier and jumper where it goes (*ruled 17 Dec 2026: the marker column beside the line number*).
  - **A picture of the strip** across the whole foot of the page (*ruled 17 Dec 2026*), its pieces in order with their markers (tags) on, so it keeps every terminal readable; the fitting list gets shorter for it.
  - **An overview of where it goes** (*your remark on the mock-up, ruled 17 Dec 2026*): the whole backplate, as the pack's other steps draw their surface, not zoomed in, in the **left column under the pick list** (*ruled 17 Dec 2026, in place of the top right: it gives the fitting list back its height*). The strip is drawn solid and what's already fitted grey, with the strip's distance from its rail's end, so the builder knows where on the panel to start clicking terminals on.

  **Over more than one page** (*asked 17 Dec 2026; ruled the same morning, mocked up as strip X1 over two pages*). The pack continues a step today as *Step 14 (continued)* under the same number, at so many lines a page (`PACK_BOX_LINES`). For a strip:
  - **The pick list is on the first page only;** the fitting list carries on, its numbers running on (*18. …*), not starting again.
  - **The overview is on every page,** in the left column, so each page says where on the panel it is.
  - **The strip's picture is on every page,** the whole strip, with what earlier pages fitted grey and this page's pieces solid, so the builder sees where they've got to.
  - **A page breaks early to keep a jumpered run on one page** (*ruled*): only between pieces, best at an end plate or where the kind changes. A run longer than a page (25 terminals on one jumper) breaks as any other.
  - **A jumper is its own line straight after the last terminal it joins** (*ruled*): *1, 2, 3, 4, then a 3 way jumper into 2 to 4.*
  - **Lines on a page are counted from the real page, not the mock-ups** (*your note, 17 Dec 2026: the mock-ups have no head*). A pack page is A4 across, its content from 30 mm (under the head) to 200 mm, 170 mm in all, with text at 2.4 mm on 3.24 mm lines (`platesheet.ts`, `PackPrint.svelte`). With the strip across its foot (about 40 mm) and the headings, that's roughly 30 lines, against the mock-ups' 24 at their larger type; the build sets the figure.

  **Mock-up looked at 17 Dec 2026:** *E73 is good*, with the overview added.

  **A design review first, with mock-ups.** It's to be looked at before it's planned: how the pick list, the sequence and the picture sit on a pack page; how a long strip runs on to the next page; and where a strip's jumpers and markers come from (a marker's text is its terminal's number; nothing in the project holds jumpers yet, E75).

  **To look at once built.** KS-01's strips in the build pack: X0's or another strip of ten or more, one with end plates between kinds, and one that runs past a page.

- [x] **E74. The terminal strip's window reads at a glance, after Design's pattern: part of E73's design review.** *Built: PRs 500 and 502.* *Tweak. Layout and Devices. `StripWindow.svelte` (v0.8 E316): *Terminal strip X…*, opened from a strip's *Terminals…* in Layout or its row in Devices, has *The strip, as it's built · left to right* (`StripDrawing.svelte`), then *Its terminals* (rows picked together for *Change device to…*), *Ends and markers* (ticks), *Terminal devices · from Devices* and *On the bill of materials*. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* when you look at it, it isn't immediately obvious what's going on, or how you know which terminals you can select. The window uses Design's elements (Equipment's pattern, `design-review.md`), so it reads as the rest of Ferrule does. Drag and drop could be one of them: the strip drawn as a row of its pieces, with terminals, end plates, end stops and marker carriers dragged into place.

  **With E73.** The window and the pack show one strip the same way, so they're mocked up together.

  **Mock-up looked at 17 Dec 2026:** *better, a good direction: the concept driver for this entry.* As it works:
  - **The terminals are the drawing's, and fixed here:** their numbers and order are Draft's; the window adds none and takes none away.
  - **A device is dragged onto a terminal** (or a picked run) to give it that device; its **×** takes the device off.
  - **Ends, end plates, marker carriers and jumpers are dragged in** between terminals.
  - **A terminal device says how it clamps** (*asked 17 Dec 2026*): *Connection*, one of *Screw*, *Spring clamp* or *Push-in*, set on every terminal device (as the standard for terminal blocks splits them, screw-type and screwless), so the pick list and the bill of materials name the right part. It isn't drawn.
  - **A terminal's kind shows by its look,** the same in the window and the pack: feed-through grey (blue for N), earth green-yellow, fused with its carrier, disconnect with its orange knife or slider.
  - **Double and triple level terminals** (*your remark: a better visual concept*): one piece drawn in bands, upper first, each band its own number and marker, with a small stepped side view. A device of two or three levels dropped on a terminal takes the terminals that follow with it, outlined until it's let go. The pack fits it as one piece: *push markers X0:11 (upper) and X0:12 (lower) in, click it on.*

  **To look at once built.** KS-01's strips in the window: picking terminals, changing their device, adding an end plate between kinds, a strip of ten or more.

- [x] **E75. Jumpers between terminals: shown, added and taken off, and through to the pack: part of E73's design review.** *Built: PRs 501, 502 and 503.* *Feature. Draft, Layout, the build pack. Nothing in Ferrule holds a jumper between two terminals. `bridged` (`symbols.ts`) is a part's own sides joined: a terminal's two sides, a block's taps. Two terminals at one potential are joined by drawn wires; no jumper is on a sheet, a strip, the bill of materials or the pack. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* on a terminal strip's layout we need to show where the bridges are, and be able to add bridges or remove bridges. *Ruled 17 Dec 2026: they're **jumpers** in the interface* (*Jumper, 4 way*, *Add jumper*), as you call them; *link* is taken by a wire's link end, and a search finds *bridge* and *link* too. No standard fixes the word: the one for terminal blocks names their clamping (screw-type, screwless) and test disconnect blocks, as far as can be found, and makers each name their own. You thought the schematic showed bridged terminals and bridged them by itself where terminals at the same potential are next to each other, and that the bill of materials had them; neither is so in 0.9.54. This needs bringing up to speed with the rest of Ferrule.

  **The schematic drives it** (*ruled 17 Dec 2026*). A jumper is held once, on the drawing's terminals it goes over (R6), and edited from either side:
  - **On the schematic:** neighbouring terminals of one strip picked, then *Add jumper*; a jumper picked and deleted takes it off. It's drawn as the thin bracket.
  - **From the layout:** the strip window's suggestion, or a jumper dragged across terminals, adds it to those terminals, so it shows on the schematic at once.

  **For the review.**
  - **Neighbours on different sheets:** a strip's terminals run on from sheet to sheet, so a jumper can join the last terminal on one sheet to the first on the next. How each sheet draws its part of it.
  - **Whether Ferrule offers them:** neighbours on one conductor are the obvious place to suggest one; you place or take one off.
  - **How a sheet draws one** (*ruled 17 Dec 2026: shown, and not intrusive*): it tells you the terminals are bridged. The mock-up has a thin bracket under the bridged run's numbers.
  - **The bill of materials:** a jumper's device and count.
  - **The pack:** E73's sequence fits each jumper where it goes.

  **Mock-up looked at 17 Dec 2026:** *good.* A disconnect terminal has its own look too (an orange knife or slider across it), on the *Terminal kinds and levels* board with E74's.

  **To look at once built.** KS-01: a strip with neighbours at one potential, a jumper added and taken off; the window, the sheet, the bill of materials and the pack's sequence.

- [x] **E76. A hotbar of six, set by dragging a part onto it; parts dragged onto the sheet: for review.** *Built: PR 499.* *Feature. Draft, Annotate, Layout. `partkeys.ts` (v0.6 E20): keys 1 to 6 pick a part or tool from the open workbench's list, set under Settings' *Part keys* as six drop-downs a workbench (`SettingsDialog.svelte`), starting as the first six in its list. A part in the list is picked up by a click and placed by another; nothing in the list can be dragged. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* you never use the keys, because going into Settings, reading a list and setting a key takes too long. Settings' *Part keys* list goes. In its place:
  - **A hotbar:** six squares across the foot of the sheet, translucent so it doesn't clutter. Each holds a part or a tool, and keys 1 to 6 pick them. *Ruled 17 Dec 2026:* six, as there'll be six workbenches with Verify (E77), so the count is the same everywhere. You'd first said five, since six is a reach.
  - **One bar for each workbench** with a list (ruled): Draft's parts, Annotate's, Layout's tools. Empty to start.
  - **Set by dragging:** a part or tool dragged from the list onto a square sets that key.
  - **Drag and drop onto the sheet:** a part pressed in the list and dragged onto the sheet is placed where it's let go, beside today's click to pick up and click to place. It should feel natural to some, and the interaction already picks up on a click.
  - **A setting turns the hotbar off,** where it's too much on a small screen.

  **Always shown** (*ruled 17 Dec 2026*): it doesn't hide while you place. It goes more see-through while a part is held. It isn't placed through: it's small and at the bottom, so you pan the sheet if you need what's under it.

  **For the review.** Taking a part off a square or changing it (dragged off, or another dropped on). Where the bar sits on the sheet. Whether a dragged part keeps the keys a placed one has (rotate, flip) while it's held.

  **Ruled 17 Dec 2026:** a square's part **dragged off the bar clears it**; a part **dropped on a full square replaces** what was there.

  **To look at once built.** Draft, Annotate and Layout: a part dragged onto square 1, then key 1; a contact dragged from the list onto a sheet; the bar turned off; a narrow window.

- [x] **E77. A modifier and a number go to a workbench; no workbench greyed out, each taking you to its last sheet: for review.** *Built: PR 498.* *Feature. The interface. The workbenches are changed by their buttons on the bar (*Design*, *Draft*, *Annotate*, *Layout*, *Simulate*; `benches.ts`), and a workbench works only on its kinds of sheet (`worksOn()`: Draft on a schematic, Layout on a layout). Nothing in `keys.ts` takes Alt with a number. Raised 17 Dec 2026, by voice, on build 0.9.54.*

  **What's wanted.** *Your remarks:* a faster way to switch workbenches than now, such as Alt 1, Alt 2, Alt 3, each putting you in a workbench (Alt 1 Design). A modifier with 1 to 6 follows the bar's order: Design, Draft, Annotate, Layout, Simulate, and Verify (v0.10's) as the sixth once it comes. *Ruled 17 Dec 2026:* six, the hotbar's count too (E76); **Alt** with a number (Ctrl with a number switches the browser's tabs; F1 to F6 are the browser's own, F5 reloads the page, and many laptops need Fn for them). The bar's buttons and the keys' list say each key.

  **No workbench greyed out** (*ruled 17 Dec 2026*). Today a workbench that doesn't work on the open sheet is greyed: from Simulate, entered from a layout sheet, *Draft* can't be clicked, so you go back to Layout, move to a schematic sheet, then click Draft, which isn't a great process. Instead every workbench's button, and its key, is always live. One that doesn't work on the open sheet takes you straight to the last sheet you worked on in it, or the closest sheet of its kind where there's none yet.

  **For the review.** Whether Chrome on Linux gives Alt with a number up to the page: it switches tabs with it there (and with Ctrl and a number, as on Windows, so Ctrl is no way round it). It's the browser's computer that counts, not the server's. If it won't let go, a key for Linux is found then. Where no sheet has been worked on in it yet, it goes to the nearest of its kind by number (*ruled 17 Dec 2026*).

  **To look at once built.** The keys 1 to 5 (6 once Verify is in) from a schematic sheet and from a layout sheet, in the Windows build. From Simulate entered on a layout sheet: *Draft* clicked, then Draft's key, each back to the last schematic sheet worked on. Layout's button from a schematic sheet in a new session.

- [x] **E78. A fused terminal is the one that disconnects at its fuse: no separate *switched fuse* kind.** *Built: PR 497.* *Tweak. Draft, Layout, the pack. A terminal's *Type* (`symbols.ts`) offers *Terminal*, *Fused terminal*, *Disconnect (knife) terminal*, *Switched fuse terminal (fuse disconnect)* and *Earth terminal*. The code doesn't agree on the fourth: `strips.ts` (`terminalSuits()`) and `ga.ts`'s kind call it a disconnect terminal, but `ga.ts`'s size and `schedules.ts` take a fused terminal's, and Simulate gives it a fuse. Raised 17 Dec 2026, on the mock-ups.*

  **What's wanted.** *Your remarks:* there's no such thing as a fused disconnect terminal, as by nature of it being fused it can be disconnected. *Switched fuse terminal* folds into *Fused terminal* (its fuse carrier hinges out), leaving four kinds: feed-through, fused, disconnect (knife or slider, no fuse) and earth. A drawing with one picks up the fused kind and its device.

  **Ruled 17 Dec 2026:** folded in, in v0.9's fourth build.

  **To look at once built.** KS-01's fused and disconnect terminals: the *Type* list, the strip window's kinds, the schedules, the pack and Simulate.

- [x] **E79. A terminal strip split into two strips from the schematic, never inside a jumpered run.** *Built: PR 502.* *Feature. Draft, Layout. A strip is split today only in Layout, as one strip carried over two rails (*Split here* in Layout's Properties, `splitGaStrip()` in `ops.ts`, v0.4.x T4): the terminals keep their strip. To make two strips, each terminal's *Terminal strip* is changed by hand. Raised 17 Dec 2026 in chat, while v0.9's fourth build was under way.*

  **What's wanted.** *Your remarks:* a simple button on a terminal on the schematic, *split after this terminal*. Breaking a strip makes it another strip: a 30 terminal X0 broken in two leaves 15 on X0 and puts 15 on X1. Splitting on jumpered terminals is prevented.
  - **On a terminal in Draft:** *Split strip after this terminal*. The terminals after it in the strip's order go to a new strip; their numbers stay.
  - **Its name, picked in a small window** (*your remarks, 17 Dec 2026:* strips indexable, X0 split making an X1 and pushing X1 along to X2; but X0 may have been designed to carry all of one function, so a split may not suit a new number): each choice says what it changes.
    - **X1**, the one straight after, offered first where it's free.
    - **X0A**, in X0's family: picked to start with where X1 is taken, as it renames nothing else.
    - **X1, the strips after it renumbered**: the strips after it in the run (the same letters, a higher number) move up one, each with its terminals and set-up, listed (*X1 becomes X2*).
    - **A name typed.**
    Names stay free text; one outside the run is never renamed.
  - **The new strip starts with the old one's ends and markers** (end clamps, carrier, end plates, and their devices).
  - **Refused inside a jumpered run** (E75): allowed after the run's last terminal.
  - **Layout's *Split here* makes a new strip too** (*your remarks, 17 Dec 2026:* X0 points to a terminal strip; two X0s would index X0 to two places; Layout's split is the shortcut for when the strip's plainly too long for its place): the same split, named the same way, the new strip put on the next rail down as now. Deleting the second piece no longer joins them; undo does, or the terminals' *Terminal strip* changed back.

  **Ruled 17 Dec 2026:** in v0.9's fourth build, with E74's window (step 6).

  **To look at once built.** KS-01: a strip of ten or more split from the schematic; the new strip in Layout's *Place parts*, the strip window and the pack; a split refused inside a jumper.

## Looked at and left as they are

- **Barrier blocks** (17 Dec 2026): no concept of their own. In UK control panels they're mostly older or heavy-current kit; one can be a device mounted *Backplate* (screwed) with its ways.

## Carried from v0.8, to rule

*Not entries: nothing here is built until it's ruled and logged as one. Each is as its build left it. From `..\v0.8.0 Notes\qa-v0.8.231.md`, `qa-v0.8.243.md` and the sixteenth build's plan, §5 and §6.*

- **Parked: v0.8 E361** (a list in Properties that won't close on a click beside it): seen again on 0.9.13 in the *Mounting* list, logged as E35.
- **KS-01 sheet 16's four legs,** and **CP-01 sheet 28's FAULT legs, white across the link** (v0.8.x16 step 4): as built, to judge.
- **v0.8 E362:** a contactor's main contacts always print their coil's label where they've none of their own, with no setting. Right?
- **v0.8 E363:** each pole's code beside the pole, the positions table on the sheet, read only. **CP-02's hand-off-autos** have their table off: should they show it (room made beside each)?
- **v0.8 E369:** a new contactor is given 2 poles (3 before).
- **v0.8 E374, plate words under 1.8 mm** (taken up by E37, as drafted in the second build's plan, §5: drawn to scale)**:** at 1:3.5 a 5 mm engraving prints 1.4 mm on a layout. Keep 1.8 mm as a layout's smallest text, or let the tag stand in for words this small? (E1 touches it: a view's text is fitted at its own scale.)
- **v0.8 E381:** *Names* is the screen's only; prints use tags.
- **v0.8 E382, trunking's depth** (taken up for E18, as drafted in the second build's plan, §5)**:** the cut list gives a run by its width. Should trunking have a depth (40 × 60)? (E4's clash passes over trunking until it has.)
- **CP-02's cover:** the *Wire sizes* table has grown down over the *Rails* and *Construction notes* text, in every build back to 0.8.212.
- **CP-02's 0 V (v0.8 E341):** its universal modules' commons are on the DC 0 V; the fan's speed returns to the controls' 0 V and the pressure transmitters' to G0; Check warns five times. Redraw CP-02 with a bond or the returns moved, or is the check wrong?
- **CP-02's and BMS-01's analogue cables (v0.8 E342):** none drawn screened: 25 and 7 warnings. Redraw them screened, or should a cable whose *Cable* says *screened* count?
- **v0.8 E348, the order of each set-up's steps:** as built, to judge (its other calls closed by E41 to E43).
- **v0.8 E338, E339:** a relay output's most is per channel, not for a common several share; running current only, no inrush.

*Closed by v0.9's entries, not asked again:* v0.8 E348's calls (E41 to E43, E57); v0.8 E385's serial number (E38: on every print-out); v0.8 E378's *Mounting: Door* for another kind of device (E3 and E5: it's offered on a door); **CP-02's controller off its rail's centre** (v0.8 E383's call: E3 decides what's on a rail); v0.8 E386's six a step and its dimensions (E10).
