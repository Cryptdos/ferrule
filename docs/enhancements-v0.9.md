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

## Raised 17 Dec 2026, after 0.9.62

*Logged 17 Dec 2026 in chat, for the next build, as people outside the project are about to try it (a tester's reports come by phone or email; nothing for reporting is added to the app). Pointers are as read at 0.9.62.*

- [x] **E80. Ferrule says when a newer release is out, quietly, with a link to it: no installing, no changelog in the app.** *Built: PR 505.* *Feature. Ferrule as a whole: the server (`src/server/app.ts`, `/api/status` serves `version`), Settings (`SettingsDialog.svelte`, its version line), the footer (`EditorView.svelte`'s `bottombar`) and the project list (`Picker.svelte`). Ferrule is downloaded from GitHub's releases and run from its folder; nothing says a newer one is out. Raised 17 Dec 2026, people outside the project about to download it and try it.*

  **What's wanted.** *Your remarks:* we're going to want it eventually, as it'll be necessary, so there's no downside to having it now. Anyone trying it now should be on the latest release, and the builds come several a day. No *click to update*: Ferrule isn't installed, so there's no update in place. Nothing that clutters the interface: no changelog screen, no *What's new* (anyone who cares sees it on GitHub). The least it can be: the smallest bit of interface, next to no processing, data or battery. It has to poll, as some leave Ferrule open and the computer on for days and would never see a check made only at start. No setting to turn the polling off: a request to GitHub's API is above board, and done seldom enough it's nothing.
  - **The check:** Ferrule's server asks GitHub's releases for the latest version at start, then once an hour while it runs; a release newer than the one running is an update. No internet, a request refused or GitHub slow: nothing is said and nothing waits on it. Nothing of the user's is sent.
  - **Beta releases:** a tick in Settings, *Tell me about beta releases too*: ticked, a pre-release counts; unticked, only a full release does. Every release is a pre-release before 1.0, so it starts ticked (the default to look at again at 1.0).
  - **Where it shows**, the same few words in each, linking to that release's page on GitHub and doing nothing else:
    - The Settings button: a small amber badge, a dot with no number, as the Check button's badge is a count (*your remark, 17 Dec 2026:* a badge over Settings to draw the eye, as warnings have theirs). Opening Settings shows why.
    - Settings: a small dot and *Update available* beside the version.
    - The footer bar, with the other status there.
    - The project list: one plain line, *You're not on the latest release: v0.9.n is out*.
  - Nothing pops up, nothing asks to be dismissed, and there's no changelog in the app: the release page carries it.

  **To look at once built.** An older build run against the releases: the badge on Settings, the dot inside it, the footer and the project list's line, each linking to the newest release. Beta unticked: only a full release counts. Offline: nothing said, nothing slow. Left open past the hour while a release is published: it says so without a restart.

- [x] **E81. The project list says plainly that Ferrule is in development and its files aren't kept from build to build.** *Built: PR 505.* *Feature. The project list (`Picker.svelte`). Before 1.0 a project saved by one build may not open in a later one (R43): the *can't open* message names the Ferrule it needs, but nothing says so beforehand. Raised 17 Dec 2026, people outside the project about to try it.*

  **What's wanted.** *Your remarks:* a nice big warning notice on the project page that says Ferrule is in development and project files are not backwards compatible.
  - **A notice across the top of the project list**, in the warning colour, plain enough to read at a glance: *Ferrule is in development. A project saved in one build may not open in a later one: keep the build you made it with, and export a PDF of anything you need to keep.*
  - **Shown while the version is under 1.0**, and gone by itself at 1.0. Not dismissed: it's the first thing anyone new sees, every time.
  - Nothing else: no link, no pop-up.

  **To look at once built.** The project list in dark and light: the notice above the projects, readable, not crowding them.

## From testing 0.9.62

*Logged 17 Dec 2026 from the evening's testing of 0.9.62 (KS-01, its build pack and the strip window), with the user's pictures and a crude mock-up of the strip window. Not yet ruled into a build. Pointers are as read at 0.9.62.*

*The mock-ups for these entries (the mock-up canvas) show what goes where and what it does, not the look: they aren't in Ferrule's theme. Built, each takes the interface's own styles and, on a drawing, the drawing's (its line weights, its font, black on white), as the screens and drawings around it do (noted by the user, 17 Dec 2026).*

### Panel surfaces and the panel's canvas

- [x] **E82. A locked surface shows it's locked, and unlocks where you see it.** *Built: PR 518.* *Fix. The panel's canvas (`GaLayer.svelte`, `page.locked`, `lockSurface()` in `ops.ts`; the tick is in Layout's Properties, `GaProps.svelte`, v0.9 E12).* *Your remark:* the backplate is locked, with no obvious way to unlock it. A locked surface shows a padlock by its name on the canvas; a click on it unlocks (and locks) it, as the tick in Properties does.

- [x] **E83. Moving a surface on the canvas leaves the view where it is.** *Built: PR 518.* *Fix. The panel's canvas (`GaLayer.svelte`, the camera on a surface dropped).* *Your remark:* moving the picked surface shifts the view so it's centred when you drop it: disorientating. Picked up and dropped, a surface moves; the view doesn't.

- [x] **E84. A surface's name sits at its top left, the same size at any zoom, and stays readable when picked.** *Built: PR 518.* *Fix. The panel's canvas (the surfaces' names, `GaLayer.svelte`).* *Your remarks:* the right side's name changes size, and goes from being drawn over the page to above it; it should be anchored from the top left corner consistently. Highlighted but small, its text is completely covered by the picked outline. The name sits just above its surface's top left corner, at a fixed size on screen, and picked, it's outlined round the text, not over it.

- [x] **E85. Every panel has its five surfaces, always placed, as a net.** *Built: PR 515.* *Feature. The panel's surfaces (`panelview.ts`, *Arrange as net* in `ops.ts`, the surface list).* *Your remarks:* show every panel side as something already placed, as the network view does; a panel always has a door, the door's inside, the left side, the backplate and the right side. A configurable number of panel surfaces doesn't make sense: every panel is a box. I can't find anywhere to view and check all the panel's surfaces. Each panel's door, door inside, left side, backplate and right side are there from the start, laid out as a net in a row, door inside, door, left side, backplate, right side (*as E116's sketch has it*; with E150, the top above the backplate, the bottom below it, each internal wall's faces beyond the right side), the whole net seen at once on the panel's canvas; a door split into compartments (E90) has a surface each. **Ruled 17 Dec 2026:** no surface stands apart from its panel: a door that isn't part of the panel is confusing. KS-01's *Plates door* (a door of its own for the label plate cases) goes, its plates moved to KS-01's door.

- [x] **E86. *Arrange as net* doesn't overlap surfaces.** *Built: PR 515.* *Fix. `ops.ts`, *Arrange as net*.* *Your picture:* *Arrange as net* left the right side over *Plates door*. No two surfaces overlap after it.

- [x] **E87. The 3D view keeps its camera when the layout changes.** *Built: PR 525.* *Fix. `Panel3dWindow.svelte`, `panel3d.ts` (v0.9 E18).* *Your remark:* with the 3D view open, a change to the layout resets its camera. It keeps where it's looking from; only opening it, or *Reset view*, starts it afresh.

- [x] **E88. DIN rail on the side walls.** *Built: PR 518.* *Feature. Layout's tools on a surface (`GaPanel.svelte`, what each surface takes).* *Your remark:* if DIN rail can go on the door's inside, it can go on the left and right sides. Rail and trunking on either side wall, as on the door's inside, with their fixings in the pack.

- [x] **E89. The overview follows the panel's canvas.** *Built: PR 518.* *Fix. The overview (`Atlas.svelte`) on the panel's canvas.* *Your remark:* the overview stays rigid to the A4 landscape page: beyond it, it doesn't draw the view, or show the whole page. On the panel's canvas it frames everything placed and shows where the view is in it.

- [x] **E90. A visual guide to the panel's compartments, doors and backplates, edited by picking.** *Built: PR 516.* *Feature. The Panel window (`PanelWindow.svelte`, its *Enclosure* page; compartments, doors and backplates in `ga.ts`, `joinDoorBelow` and the rest in `ops.ts`).* *Your remark and mock-up:* a visual guide to what the panel currently looks like, compartments and all, with a visual way of adding, removing, splitting and merging doors or backplates to make the layout the panel needs. The Panel window's first page shows the enclosure's front, with a *Door* and a *Backplate* toggle: each door drawn with its hinge (the swing's lines), each backplate dashed, each named (*Door C1:R1*, *Backplate C2+3*). A door or backplate picked: *Split across*, *Split down*, *Merge with the next*, *Remove*; the sizes set as now. **Ruled 17 Dec 2026:** merged, nothing moves: each part keeps its place in the enclosure and is measured from the merged plate's datum when next moved; split, each part goes to the plate its centre is on and Check flags anything across the line, for the user to sort by hand. **Ruled 17 Dec 2026, later:** a door's swing lines meet at its hinge side, the common convention. *Also wanted:* *Match the doors*, splitting the backplate to the doors' compartments in one go; Shift+click picks several, and *Merge* joins them where they're next to each other; *Add wall* puts an internal wall (E150) on the line between two picked backplates. Mock-up: *Compartments2*.

- [x] **E91. *Backplate: C1 R1* is just *Backplate* where there's one.** *Built: PR 515.* *Tweak. The surfaces' names (`ga.ts`), the build pack's headings.* *Your question:* backplate C1 R1? Where a panel has one backplate (or one door), its name has no column and row; *C1:R1* only where it's split into more than one.

### Layout

- [x] **E92. A part with a device takes its size from the device.** *Built: PR 520.* *Fix. Layout's Properties (`GaProps.svelte`).* *Your remark:* a part put on the layout with a device set still has editable properties for its size. With a device set, its width, height and depth are shown, not edited (*from its device*); with none, they're edited as now.

- [x] **E93. A door switch's device has its two sizes: the body on the backplate and the handle on the door.** *Built: PR 520.* *Feature. Devices (`devices.ts`, `DeviceProps.svelte`); door devices (`doorDeviceSize` in `ga.ts`).* *Your remark:* there's no way to set the size of both the back module of a door switch (on the backplate) and its front module on the door: a device has one size. A device worked through the door (an isolator with a door handle, a cam switch) has its body's size and its handle's (front plate's) size, each used where it's drawn.

- [x] **E94. Door isolators and selectors in 3D as they look; in 2D, basic as now, but the lever handle tidied; two colourways.** *Built: PR 526.* *Tweak. The door handle in 3D (`panel3d.ts`, with E128); the lever handle's 2D drawing (`GaLayer.svelte`, v0.9 E7).* *Your remarks and pictures (kept in the folder, never in the repo, R45):* the door isolators' handles weren't updated; draw them like a common rotary isolator's, pointing at the position they're set to. **Ruled 17 Dec 2026:** Layout's 2D drawings stay basic and instantly readable, as they are (the lamps, push buttons, emergency stop, selectors and the rotary handle, v0.9 E39): no fancy drawings; only the 3D view gets models. The one 2D change, *ruled from the user's sketch:* both handles drawn in line only, no colour (Layout's 2D has none). The **rotary** handle: its collar, the grip's two sides across it narrowing to its pointing end, the stripe in outline and a dot where it points, *0* and *I* ticked outside. The **lever (extended)** handle, which looks poor now (a heavy black bar off the plate, a filled wedge for its swing): its collar with a short line pointing at the position, the lever an outlined taper at the device's length, the swing a dashed arc at its tip. Both in the door devices' style (v0.8 E231, E192): the collar the heavy bezel ring a lamp, button or selector has, the plate, grip and lever in the thin line, the pointer a solid bar as a selector's knob is, *0* and *I* ticked from the ring as a selector's positions are, in the drawing's font, the name under it. In 3D: a door isolator's handle is a round collar with *0 OFF* and *I ON* on it and a knob with a tapered grip across it, a light stripe along the grip's pointing end; an extended handle a collar and hub with a long lever grip hanging opposite its pointer, on a stainless steel shaft through the door to the switch on the backplate. The device's *Handle* (v0.9 E7: *Rotary*, *Lever* with its length) chooses which. No *TRIP* position (a protective device's handle, which Ferrule won't support: almost never used on a panel). Colours *Red on yellow* or *Black and grey*, the device's choice, a door isolator red on yellow to start, any other black and grey; the isolator's *Colour* (v0.9 E39, its grip's colour in 2D, unset black) becomes this choice (E98), shown in 3D only: the 2D handle has no fill. Mock-ups: *Isolators* (3D), *LeverHandle* (2D, both handles; the line drawings approved 17 Dec 2026).

- [x] **E95. A door part over a handle can be picked, and Check says they clash at once.** *Built: PR 520.* *Fix. Layout's picking order (`GaLayer.svelte`); Check's door clashes (`checks.ts`).* *Your remarks and pictures:* a lamp drawn over the isolator's handle can't be grabbed; Check didn't flag the clash, and only after more moving about showed it as a warning. The part drawn on top is the one picked; a part over a handle's sweep is a warning at once, every time.

- [x] **E96. Check warns of anything within 25 mm of a door's edge.** *Built: PR 520.* *Feature. Check (`checks.ts`); Rules of thumb (`PanelWindow.svelte`).* *Your remark:* give a warning if anything is placed within say 25 mm of the door's edges. A door part (or its plate) nearer a door's edge than *Door edge clearance* (Rules of thumb, 25 mm to start) is a warning.

- [x] **E97. Properties comes back in Layout once it's closed.** *Built: PR 508.* *Fix. Layout (`EditorView.svelte`, the Properties box).* *Your remark:* unable to get the Properties window back up once it's closed in Layout. It's reopened as in Draft (its button, and a double-click on a part).

- [x] **E98. A device's *Colour* says what it colours, and shows only where it does something.** *Built: PR 520.* *Tweak. Devices (`DeviceProps.svelte`; `colour` is a push button's, v0.8 E141, a lamp's, v0.8 E264, and an isolator's handle grip, v0.9 E39, drawn in `GaLayer.svelte`).* *Your remark:* there's a colour field under an isolator's settings now: no idea what it does, no obvious change. *As found:* it's v0.9 E39's: the colour the isolator's handle grip is drawn in on the door (unset, black), easily missed. With E94 it becomes the handle's colours, named so (*Handle colours: Red on yellow / Black and grey*), a door isolator red on yellow to start, used by the 3D view only (2D is line only). *Colour* shows for a push button's, a lamp's and an isolator's device only.

### Workbenches

- [x] **E99. Holding Alt shows each workbench's key on its button.** *Built: PR 508.* *Tweak. The workbench bar (`EditorView.svelte`), v0.9 E77.* *Your remark:* holding Alt shows the workbench shortcut keys over the workbench buttons. While Alt is held, each button shows a small *1* to *5* badge.

- [x] **E100. Annotate on a panel surface goes back to a sheet.** *Built: PR 508.* *Fix. `benches.ts`, `sheetForBench()` (v0.9 E77).* *Your remark:* Annotate on the panel doesn't work properly; picking it should take you back to a sheet. Annotate doesn't work on a panel surface: picked there, it goes to the last sheet annotated, else the nearest sheet, as Draft does.

### Terminal strips and jumpers

- [x] **E101. The strip window rearranged: the strip across the top, a row a terminal, and what each terminal does.** *Built: PR 513.* *Tweak. `StripWindow.svelte`, `StripDrawing.svelte` (v0.9 E74).* *Your remarks and crude mock-up:*
  - **The strip across the top**, the whole width, its chips above it; below it three columns: the terminal devices from Devices (left: dropped on a terminal, or on the rows picked; E143 drops *Drag onto the strip*), its terminals (middle), ends and markers and the bill (right).
  - **Terminal devices smaller and neater:** no dimensions (they don't matter here); what's left (kind, levels, conductor size, connection) in pills, as elsewhere.
  - **Tags in the strip read left to right**, not turned on their side, as they're easier to read.
  - **A row a terminal:** picking one picked all six alike, so they couldn't be changed one at a time. Each terminal is its own row (a block of levels one row, its tags *upper / lower*).
  - **What each terminal does**, in its row, without going back to the drawing: its wires' ends each side (*K1:A1*, *field: FAN-01 run*), its potential's name where it has one, and its sheet and column.
  - Mock-up: *StripWindow2* (made from the crude one; brought up to E143 and E144).

- [x] **E102. Jumpers on blocks of levels go level to level; none offered on earths or across an end plate.** *Built: PR 512.* *Fix. `jumpers.ts` (`suggestJumpers`, `jumperProblem`), the strip window, the pack (v0.9 E75).* *Your remarks:* a block of several levels can take jumpers, but only level 1 to level 1, level 2 to level 2. Don't offer jumpers across earth terminals. Don't offer jumpers across an end plate. A jumper's terminals are all on one level of their blocks (upper with upper); one across levels is refused. Ferrule offers none on earth terminals (they're joined by the rail) and none across an end plate. **Ruled with it:** end clamps go at the strip's ends only (rare exceptions not catered for).

- [x] **E103. A block of levels with its upper level fused or a disconnect.** *Built: PR 514.* *Feature. Terminal devices (`devices.ts`, `levels`), the terminal's kind (`terminalSuits`, `strips.ts`), the strip window and pack.* *Your remark and picture:* support multi-level terminals with the top level a blade disconnect or a fuse, the lower a feed-through. A terminal device of two or three levels says each level's kind (*Upper: fused*, *Lower: feed-through*); a terminal on that level must be that kind, and it's drawn so (the fuse carrier or the knife on its band) in the strip window and the pack.

- [x] **E104. A jumper on the schematic drawn on the block's panel-side edge: a dot on each terminal, dashed between.** *Built: PR 512.* *Tweak. `jumperMarks()` (`jumpers.ts`), `Sheet.svelte` (v0.9 E75).* *Your remarks and mock-ups:* the jumper's mark is good, but on the field side it could confuse; on the panel side it could clash with wires. There isn't room for it inside the block (*ruled 17 Dec 2026, on the mock-up*): a dot on each jumpered terminal where its panel-side wire meets the block's top edge, and a dashed line between the dots just above the edge, under the panel-side wires. Mock-up: *JumperSchematic*.

- [x] **E105. *Connection not set* says what it's for.** *Built: PR 512.* *Tweak. The strip window's device cards (v0.9 E74).* *Your question:* what is the *connection not set* warning for? The pill's tip says it: *How it clamps (screw, spring clamp or push-in) isn't set in Devices, so the pick list and the bill can't name the part. Check says so too.*

### The build pack

- [x] **E106. The pack's tables in one plain format: larger subheads, one column, grouped by piece.** *Built: PR 511.* *Tweak. `PackPrint.svelte` (the inventory and the checklist).* *Your remarks and mock-up:* the build inventory's subheads and the rest follow the checklist's: larger subheads, one column across the page. The tables as in the mock-up: the piece named once at the top of its group, a rule under each group (*Backplate: C2+3*, *Door: C2*, *Door: C1:R1*), sizes and quantities beside. *Cut to length*'s *Length* says its unit (*Length, mm*).

- [x] **E107. The pack's header fits its details cleanly.** *Built: PR 511.* *Fix. `PackPrint.svelte`, the header.* *Your remark and picture:* the header's contents don't export cleanly; they can be split across two columns if need be. The details (project, date, panel, client, revision, serial number) sit in two columns, clear of the header's rule.

- [x] **E108. *{project:serialNo}* filled in on the inventory and the checklist.** *Built: PR 511.* *Fix. The pack's lists (`buildpack.ts`; the fields, `fields.ts`).* *Your remark:* *S/N{project:serialNo}* isn't turned into its value in the exported file. A plate's text is filled in everywhere the pack names it, as its own step already does (*S/N 534-1560-949*).

- [x] **E109. Mark-out passes split at 10 mm, a setting.** *Built: PR 511.* *Tweak. The mark-out steps (`buildpack.ts`); Panel's settings.* *Your remark:* a mark-out pass now takes marks 5 mm or more apart; take marks more than 10 mm apart in a pass, the rest in a second, and so on. *Mark-out spacing* in the Panel window's Rules of thumb, 10 mm to start.

- [x] **E110. A row at set centres shows as one, with a dashed line between its marks.** *Built: PR 511.* *Tweak. The mark-out steps (`buildpack.ts`, *3 at 80 mm centres*).* *Your remark:* maybe draw a dashed line between the items of a *3 at 80 mm centres* rule. Its marks joined by a dashed line, the rule's note at its end.

- [x] **E111. Drill and screw-down steps carry their dimensions from the datum, and holes close together are drilled in passes.** *Built: PR 511.* *Tweak. The drill and screw-down steps (`buildpack.ts`, `PackPrint.svelte`).* *Your remarks and picture:* holes close together on one drill step can be confused (an edge case of stress testing, but a problem); drill steps want their dimensions from the datum, as the mark-out has, so it's plain which holes are being drilled; screw-down steps the same, as a check that nothing's worked from a wrong mark. Holes closer than the mark-out spacing (E109) split into passes as the mark-out's do.

- [x] **E112. More done in one step.** *Built: PR 511.* *Tweak. The pack's steps (`buildpack.ts`).* *Your remark:* more operations could go in one step: KS-01's steps 60 to 63 (four label plates on one door) could be one. Like operations on one surface, near each other, are one step, a line each, as the rails' are (*On rail 4*); a step still fits one page.

- [x] **E113. A fused terminal reads as fused on the pack's strip.** *Built: PR 511.* *Tweak. The pack's strip picture (`PackPrint.svelte`, v0.9 E73).* *Your picture:* the fused terminal's dark box isn't obviously a fuse. Drawn with its fuse: the carrier outlined, a fuse (a small rectangle with a line through it) on it.

### Simulate, and the panel's views

- [x] **E114. A three-position switch shows on in each of its on positions.** *Built: PR 519.* *Fix. Simulate on the panel (`GaLayer.svelte`; Simulate's state, `sim.ts`; v0.9 E11).* *Your remark and picture:* a three-position switch (HAND, OFF, AUTO) shows solid orange, active, only at position 1; at position 2 it's highlighted as at OFF: a little misleading. Every position but OFF shows it on, as position 1 does.

- [x] **E115. A part that's on stays shown on when another surface is picked.** *Built: PR 519.* *Fix. Simulate on the panel's canvas (`GaLayer.svelte`, v0.9 E11).* *Your remark:* isolators don't stay highlighted orange when you click on another panel surface. They're still on; it just isn't shown when theirs isn't the surface picked. Every surface on the canvas shows its parts' state, whichever is picked.

- [x] **E116. Four views of the panel: Net, Door, Backplate and Field.** *Built: PR 518.* *Feature. The panel's canvas (`GaLayer.svelte`, `panelview.ts`), Simulate (v0.9 E8, E11; E85).* *Your remarks and mock-up:* four view types for the panel. **Net** gives the complete overall view: door inside, door, left side, backplate and right side side by side (E85). **Door** deals only with the doors, so you can focus on laying them all out. **Backplate** deals only with the backplates, for when they get complex. **Field** shows the door and the backplate side by side, as seen standing in front of the open panel: good for running Simulate. A view shows its surfaces only; each keeps its place on the canvas within its view. **Ruled 17 Dec 2026:** the net on one canvas is the default, where everything is laid out and edited; *Door*, *Backplate* and *Field* are presets beside it, showing just their surfaces together for ease (the front panel beside the backplate, to watch its relays react). An edit in a preset is an edit on the net; nothing is copied. This turns round in part E8's ruling (15 Dec 2026, under E11's): the canvas stays one, the presets come back as views of it. **Ruled 17 Dec 2026, later:** Simulate opens on whichever view or preset was showing. Mock-up: *PanelViews*.

### Raised later on 17 Dec 2026, testing 0.9.62

*Logged from the user's remarks and screenshots, 22:14. Not yet ruled into a build. Pointers are as read at 0.9.62, or left open where not read.*

#### The panel's canvas and Layout

- [x] **E117. On the panel's canvas, parts drawn true to scale, their tags at a size you can read.** *Built: PR 519.* *Tweak. The panel's canvas (`GaLayer.svelte`).* *Your remarks and pictures:* raise the text size when viewing parts at 1:1 on the panel. Relay flags and marks like them don't scale well to the 1:1 view, so the information can't be taken in. Draw labels and the like at true scale (a plate's wording, to see its real size), but the tags (*U1-17*) at a readable size that fits within the part's bounds: they're needed for Simulate and must be seen. How labels, tags and lamps show on the schematic is right and doesn't change. On the panel's canvas a part's tag and its marks (a relay's flag, a terminal's number) are drawn at a set size on screen, kept within the part's outline (smaller only where the part is too small to hold them); what the part physically carries (a plate's words) stays at its true size.

- [x] **E118. A cursor that shows on a dim sheet while drawing.** *Built: PR 508.* *Fix. Layout's tools (drawing rail, trunking and the like), the sheet's *Dim* colour.* *Your remark:* drawing DIN rail, the cursor goes invisible on the *Dim* sheet colour. The drawing cursor is high-contrast (a light cross with a dark edge) on every sheet colour.

- [x] **E119. The Panel workbench is the one place for the panel's layout; Layout sheets go, and SPARE sheets become Layout sheets.** *Built: PR 517.* *Feature, ruled 17 Dec 2026. Sheets (`tiles.ts`, the SHEETS and *Panel* headers), the workbenches (`benches.ts`, v0.9 E77), Layout's tools, details (`frameView`, `ga.ts`). Touches R40's names.* *Your remarks:* clicking *Layout* takes you to PANEL, but can also take you to a layout sheet: confusing. With layout moved into PANEL, layout tools on a layout sheet no longer make sense; layout sheets needn't exist, and all their use (details, views placed) can be managed on SPARE sheets, renamed *Layout sheets* as more apt. The Layout workbench becomes the *Panel* workbench (*Panel* on the bar; *PANEL* was the browser's link, which goes), the layout tools squarely in it; placing details and panel views on a sheet go into Annotate. The *Panel* header above SHEETS goes. Annotate doesn't work on the panel (it doesn't load the layout properly): picked there, it goes to a sheet, as E100 has it. **Ruled 17 Dec 2026:** the right step, keeping one place for each activity (the panel is spread between sheets and the panel's canvas today, which is inconsistent). Today's layout sheets become Layout sheets keeping their views and details; spare sheets become Layout sheets as they are; *Surface…* goes from the sheet menu (E85); Alt+4 opens the Panel workbench. Changes R40's names (*Layout sheet*'s meaning, *Spare sheet* goes, *Panel* the workbench): R40 is reworded when it's built. Mock-up: *SheetsBenches*.

- [x] **E120. The panel's canvas keeps its own zoom and place; a sheet keeps its own.** *Built: PR 508.* *Fix. The canvas's view per sheet (`editor`, the panel's canvas).* *Your remark:* viewing the panel at 1:1 needs zooming out to 11 %; going back to a sheet, you're miles away and nearly off the page. Each sheet, and the panel's canvas, comes back at the zoom and centre you left it at; a sheet never seen before opens fitted to its page.

- [x] **E121. A Check finding on the panel picks and frames its part.** *Built: PR 518.* *Fix. Check's *Layout* findings (*Door: inside: LP23 … is over P9-49's cut-out*), going to the panel's canvas.* *Your remark:* a finding just takes you to the panel; it doesn't highlight or zoom to the part in question. Clicked, a finding opens the panel's canvas on its surface with its part (or both, for a clash) picked and in view.

- [x] **E122. A terminal strip lies along its rail when placed.** *Built: PR 513.* *Fix. *Place parts* (`PlacePartsDialog.svelte`), a strip placed.* *Your picture:* a strip freshly placed from the part picker is drawn on its side. It's placed lying along the rail, as a strip is drawn once on it.

- [x] **E123. A terminal strip's length is its blocks', not sized by hand.** *Built: PR 513.* *Tweak. Layout's Properties for a strip (`GaProps.svelte`).* *Your question:* a strip can be sized by hand: does that make sense when it has a computed size? Its length is shown (*82.5 mm, from its blocks*), not edited; drag handles along its length go.

- [x] **E124. A terminal strip's Properties name it.** *Built: PR 513.* *Fix. `GaProps.svelte`.* *Your remark:* Properties for a strip doesn't say which strip it is. Its name (*X5*) heads them, as a part's tag does.

- [x] **E125. *Place parts* folds away while you place, and comes back once placed.** *Built: PR 513.* *Tweak. `PlacePartsDialog.svelte`.* *Your remark:* picking up a part doesn't collapse the window while you place it; it should, and expand again once it's placed, unless another part has been picked up with Alt.

#### The 3D view

- [x] **E126. Parts on the door's back don't show through its front; plates stand on the door.** *Built: PR 525.* *Fix. `panel3d.ts`.* *Your pictures:* parts on the back of the door render slightly through the door's opaque front; label plates are drawn flush with the door, not mounted on it. The door's front hides what's behind it at full opacity; a plate sits on the door's face at its thickness.

- [x] **E127. A door device stands proud by its own depth; the door is 2 mm thick.** *Built: PR 525.* *Tweak. `panel3d.ts` (`DOOR_HEAD`, 3 mm, v0.9 E72), Devices (`devices.ts`), Panel's settings.* *Your remark and a pilot lamp's sheet:* panel lamps stand 13 mm proud; the door's sheet 2 mm thick, or each set in the table of settings. A device through the door has its depth in front of the door (13 mm for a 22 mm lamp, from its sheet) as well as behind; the door's thickness is a panel setting, 2 mm to start. Turns round E72's fixed 3 mm.

- [x] **E128. The rotary isolator's handle in 3D, a basic model.** *Built: PR 526.* *Feature. `panel3d.ts`; with E94.* *Your remark:* update the door isolators' handles as E94 says, and give the 3D view a basic model of the same handle: the collar and its knob and grip (or the extended handle's lever, its shaft back to the switch on the backplate), turned to its position; the selectors (E151) likewise. Mock-up: *Isolators*. *Added 17 Dec 2026:* the 3D view is to be shown to shareholders and in marketing, so its models go further than the 2D: smooth round parts, the colours and materials (plastic, stainless steel) shaded, the panel's parts modelled from their devices' sizes.

- [x] **E129. The 3D view can be tiled.** *Built: PR 525.* *Feature. `Panel3dWindow.svelte`, tiles (`tiles.ts`).* *Your remark:* with the 3D view now updating live, tile it beside the panel and watch it change as you work. It goes in a tile as the other windows do.

#### Design

- [x] **E130. A point's Set up mark says where it comes from, and its count agrees with its steps.** *Built: PR 509.* *Fix. `DesignTable.svelte` (the *Set up* mark, v0.9 E68), the point's set-up (*Signal*).* *Your pictures:* *Point: Fault* shows an amber 1, I assume as *Signal* isn't set, but *Signal* doesn't show it's the step the mark comes from. Its tip says *2 still to set* yet lists one. The steps left are counted once and agree everywhere; each unset step carries the amber mark; the tip lists each step left and each Check finding.

- [x] **E131. The amber mark says what it is at a glance.** *Built: PR 509.* *Tweak. The marks on *Set up* and the module cards (v0.9 E63, E68).* *Your remark:* hovering the amber badge says *Check flags it*: amazing, but I didn't know to hover. Maybe a *?* in the badge for help, or *C* for a Check warning. **Ruled 17 Dec 2026:** E68's order holds wherever the mark sits (the module cards too): steps left to set take priority and show as the count (a Check finding is often from a step not yet set), in Check's colour where there's a finding; *!* only where a finding is all that's left; the tip lists both.

- [x] **E132. A set-up step can be cleared.** *Built: PR 510.* *Feature. The set-up steps (plant, module, part, point).* *Your remark and picture:* I've set some values but don't know yet what they should be; I need to save the step as not set up, so I remember to come back. Each set step has *Clear*, which empties its entries and counts it unset again.

- [x] **E133. A digital input's voltages: any voltage, typed.** *Built: PR 510.* *Tweak. A module's *Inputs* step (*Volt-free, wets at*, *Reads*).* *Your remarks:* wouldn't a digital input's wetting voltage be what it reads? And not all are offered: 5 V on some controllers, 10 V on others. Should it be free text? Each is a voltage typed with AC or DC (*12 V DC*), the common ones offered; an input wetted at a voltage reads it, ticked and not removable. **Ruled 17 Dec 2026:** typed and checked as a voltage, as the universal and analogue channels' settings are, and tried in testing.

- [x] **E134. Clicking an IO point opens its module with the point picked.** *Built: PR 509.* *Tweak. The controller's module cards (*A33-7 UIO-8*, its IO list).* *Your remark:* clicking an IO point goes straight into that module, the point picked and its fly-out shown.

- [x] **E135. A module's head coloured by its IO type.** *Built: PR 509.* *Tweak. The controller's module cards.* *Your remark and pictures:* colour each module's header by its IO type, as the *DI*, *AI*, *DO* pills are.

- [x] **E136. A module's terminals as a fly-out from the bottom.** *Built: PR 509.* *Tweak. Controller, a module's *Terminals* (a pop-up today).* *Your remark:* the module's terminals open as a pop-up; a fly-out from the bottom, as the plant's, is more consistent, and the plant's works really well.

- [x] **E137. *Collapse all* and *Expand all* on Equipment's and Parts' lists.** *Built: PR 509.* *Tweak. Design's *Equipment* and *Parts*.* *Your remark:* as the Devices window has.

- [x] **E138. *Place as sheet* and *Export PDF* only where they work.** *Built: PR 509.* *Fix. Design's bar.* *Your remark:* they do nothing on *Equipment*, *Parts* and *Controller*: hidden there.

- [x] **E139. Expectations show what each point is, and go to it on the schematic.** *Built: PR 509.* *Tweak. The Expectations window (v0.9 E60).* *Your remark and picture:* it shows the IO (*A5-6:IO8 (5-31)*); also show its point's name and description. Each expectation has a button to its Design page (controller, plant); add one to its IO on the schematic.

- [x] **E140. The bars' buttons in order, and Expectations on Design's.** *Built: PR 509.* *Tweak. Draft's and Design's bars.* *Your remarks:* Draft's bar reads *Check | To Draw | Supplies | Renumber | Expectations || Schedules | Templates | Table*. Design shows *Expectations…*, after *Schedules*.

#### Devices, terminals and the strip window

- [x] **E141. All terminal devices under *Terminals*.** *Built: PR 512.* *Tweak. The Devices window's categories.* *Your picture:* *Terminal* and *Earth terminal* are separate categories; every terminal device (feed-through, earth, double-level, fused, disconnect) is under *Terminals*.

- [x] **E142. A device's clearances start from the project's, and can be set per device.** *Built: PR 520.* *Feature, ruled 17 Dec 2026 as written. Check's clearances (*clear above*, *clear below*), Devices (`devices.ts`).* *Your question:* with the project's clearance values above and below for devices like terminals, should they be copied into the devices, prefilled with the same clearances and overridden per device? A device shows the project's clearances as its own until set; set, its own are used by Check and the layout.

- [x] **E143. The strip window loses *Drag onto the strip*.** *Built: PR 513.* *Tweak. `StripWindow.svelte`; E101's mock-up (*StripWindow2*, updated for it and E144).* *Your remark:* with the options in *Ends and markers*, *Drag onto the strip* isn't needed: everything is set up there (assuming no end clamps mid-strip, which E102 rules), and it saves space. The jumper is added from the rows picked (*Add jumper*).

- [x] **E144. A terminal with no device reads in amber.** *Built: PR 512.* *Tweak. The strip window's rows (v0.9 E74).* *Your remark and picture:* change the row's text colour to red or amber where a terminal has no device. Amber, as a warning is (E68's colours, red for errors).

#### The interface

- [x] **E145. A tile's controls on its bar where there's room; a middle click closes it.** *Built: PR 506.* *Tweak. Tiles (`Tiles.svelte`, v0.9 E59).* *Ruled on E59's call:* where a tile has room for its title and its buttons, show them as before; collapse to *···* only where there isn't. A middle click on a tile's bar closes it.

- [x] **E146. A window stops at the screen's edge, and is no smaller than 500 × 300.** *Built: PR 506.* *Fix. `Modal.svelte` (v0.9 E71).* *On E71:* dragged by an edge or corner, a window doesn't stop at the screen's edge as it should. *Ruled on E71's call:* its smallest size is 500 × 300 px.

- [x] **E147. The Supplies window's *Name* column.** *Built: PR 506.* *Fix. The Supplies window.* *Your remark:* the *Name* column is missing (`width: 5.5em`); it looks to want the equivalent of the tag column's class and style.

- [x] **E148. The network diagram's export border like the others.** *Built: PR 507.* *Fix. The network diagram's PDF.* *Your picture:* it uses the schematic's border (with its grid numbers); it takes the build pack's, as the other exports do.

- [x] **E149. The interface's font chosen in Settings.** *Built: PR 506.* *Feature. Settings; the interface's styles.* *Your remark:* a monitor with poor font smoothing makes lots of text hard to read; trying another font helped. A *Font* list in Settings of a few faces chosen for readability on screen, the current one first; prints are unchanged.

- [x] **E150. Internal walls, and the top and bottom, as surfaces.** *Built: PR 515.* *Feature, ruled 17 Dec 2026. The panel's surfaces (`panelview.ts`, `ga.ts`), with E85 and E90.* *Your remarks:* as E85 has it, a panel has its back, left, right, door and the door's back, shown with borders where they're split across the panel. But panels can have an internal wall, say between door C1 and door C2, so any arrangement of internal walls as installed needs supporting, and with it the top and the bottom. An internal wall between two columns (or rows) of compartments is a surface with two faces, each laid out like a side wall (rail, trunking, parts, its fixings in the pack); the top and the bottom are surfaces (gland plates, cut-outs, entries). On the net, the top above the backplate and the bottom below it, each wall's faces beside the right side. **Ruled 17 Dec 2026:** the external surfaces always exist (E85); internal walls only where they're set in E90's editor. The top and bottom take cut-outs and drill holes for the build, and parts too (a UPS module standing on the bottom). Mock-up: *PanelViews* (dashed amber).

- [x] **E151. A selector of 2, 3 or 4 positions modelled in 3D as one is: the common 22 mm kind, or a cam switch.** *Built: PR 526.* *Tweak. The selector in 3D (`panel3d.ts`, with E94 and E128); its device's *Style*.* *Your remarks and pictures (kept in the folder, never in the repo, R45):* use this lever design for the 2, 3 and 4 position switches; then, the most common panel selector is the 22 mm kind with contact blocks (NO, NC) on its back: support both. **Ruled 17 Dec 2026:** its 2D drawing stays as it is (E94). A selector device has a *Style*: **22 mm** (to start: a bezel and a knob with a bar grip across it, its white line the pointer, its legend plate above, its contact blocks behind the door) or **Cam switch** (a square front plate with its positions round the top, a black lever tapered from its hub to a broad grip, a white line along it). In 3D, either turned to the position set, in Simulate too (E114). Mock-up: *Isolators*.

- [x] **E152. A jumper is the connection: it joins its terminals' conductors, and isn't refused for being the only link.** *Built: PR 512.* *Fix. `jumperProblem()` and `suggestJumpers()` (`jumpers.ts`), Draft's Properties (*Add jumper*), the conductors (`terminalConductors`), Check (CK-120) (v0.9 E75).* *Your remark and picture:* can't add a jumper across X1's four terminals: the first takes 24 V in, the rest would take 24 V through the jumper. Properties says *the terminals aren't on one conductor: a jumper would join two, so it's refused (wire them to one first)*. A jumper goes across any neighbours of one strip, wired or not; it joins its terminals' conductors as a wire would, so the wire numbers, Supplies and Simulate follow it, and nothing need be drawn between them. Check flags (CK-120) one that joins two conductors already fed from different supplies (a short). Ferrule still *offers* a jumper only where neighbours are on one conductor already.

- [x] **E153. A pan assembly: one piece with its ways' rails, busbar, an incomer's place and N and E bars built in, sized from its ways and holes.** *Built: PR 524.* *Feature, to rule. Devices (`devices.ts`), Layout's parts (`ga.ts`), the schematic's conductors, the pack (`buildpack.ts`).* *Your remarks, picture and a maker's sheet (kept in the folder, R45):* support a pan assembly for fitting into panels: a module of set dimensions with DIN rail for the protective devices, a built-in earth bar and neutral bar, and a place for a 3 or 4 pole switch disconnector. The rails, the earth and neutral bars are sized from the number of ways and holes, the assembly from them; but each maker's surround differs, so its outer size is set by hand. A generic example: eight three-pole ways on a busbar at 18 mm (9 mm on some), a rail each side of the busbar carrying the ways' devices (*ruled 17 Dec 2026:* a way is three poles, L1, L2 and L3, so eight ways take 24 single-pole devices, or eight three-pole ones, or a mix), the incomer (a switch disconnector or a terminal block, 3 or 4 pole) below, two neutral bars and two earth bars, 350 × 471 × 105 mm overall. An *Assembly* device in Devices: its ways (how many, their poles, the busbar's pitch), from which its rails' length comes; its incomer's place (a modular switch disconnector, 3 or 4 pole, E158, or a terminal block; *corrected 17 Dec 2026:* not a rotary one); its N and E bars (their holes, from which their length comes); its outer size, typed (filled from its parts to start), and its fixings. Placed on a surface it's one piece, moved, fixed and listed as one; its ways are snap points for protective devices (MCBs, RCDs, RCBOs, and rarely fuse holders: a single-pole device on a pole, a three-pole one across a way), its slot for the incomer. On the schematic a device on a way is fed from the incomer through the busbar, its conductors joined without wires drawn (as E152's jumper joins them); the N and E bars are the assembly's terminals. In the pack it's one line in *What's in the box*, one step fitting it, then its devices on their ways and the incomer. **Ruled 17 Dec 2026:** a device on a way shows its way beside its tag on the schematic (*F3 · way 3*), switched by a project setting, *Show pan ways*, off to start (the schematic kept uncluttered; other ways of showing it may follow); pan assemblies only this build: other pre-built assemblies (a DIN rail chassis, a busbar system, a controller on its own sub-plate) are for later. **Corrected 18 Dec 2026** (over *its conductors joined without wires drawn* and *the N and E bars are the assembly's terminals* above): nothing is joined that isn't drawn, as a reader couldn't see it. The incomer switches its supply onto the pan's (PAN_L1 to PAN_N), drawn as any supply is, and each breaker is wired from that. A circuit's neutral and earth are pulled straight off the PAN_N and earth rails to its boundary terminals; the bars aren't drawn, as a block or as terminals. Each way has its own hole in them, the same in both: 1L1's is 1, 1L2's 2, 1L3's 3, 2TP's 4, read from where its breaker is. It's for Verify's wiring guide (v0.10), so 1L1's earth goes to the pan's earth bar and no other. **Ruled 18 Dec 2026, on 0.9.90's calls 1 and 2:** a three-phase way uses its first hole only (2TP 4; 5 and 6 left empty), as built. The bars are numbered down the left, then down the right: on an eight-way board 1 to 12 from the left's top, 13 to 24 from the right's. That's the usual arrangement, so the pan's device has nothing to set. *(Corrected the same day: the ways themselves are numbered odd on the left and even on the right, E185.)* Mock-up: *PanAssembly*, *Models3D4*.

- [x] **E154. Every part of a panel modelled in 3D, its state shown while Simulate runs: a fresh panel with no part left a box.** *Built: PR 530.* *Feature. `panel3d.ts` (each part a block by kind today: device, rail, trunking, earth bar, label, handle, shaft), `Panel3dWindow.svelte` (three.js, built once from the layout); Simulate's state (`sim.ts`, as the panel's canvas shows it, v0.9 E11, E114, E115); with E87, E94, E128.* *Your questions and pictures (the pictures kept in the folder, never in the repo):* mock up the most basic parts in 3D; do we show their states? Then the rest, so a fresh panel has no part boxed out, for the shareholders' and marketing shots. *As found:* the 3D view has no models and no states.
  - **What's modelled**, each from its device's size, generic, in its kind's common form (no maker's name, mark or distinctive look, R45):
    - *On rails:* a relay (four changeover in its clear case on a stepped base, its test button, LED and retaining clip); a breaker (the stepped DIN profile, its toggle and window); a contactor (body, plunger); a timer relay (one module, three dials, its lights); a fuse holder (its carrier, its window red when blown); a modular switch disconnector (E158); terminals (profile, markers, screws; the earth green and yellow; levels, E103); end plates, clamps and marker carriers; a distribution block; an energy meter (four modules, display and buttons); a socket on its rail; a power supply (metal-cased, its terminals at each end, its light and adjuster); an 8-port network switch (its ports, link lights); a controller's modules as one family in one housing, their pluggable terminals coloured by what they carry and their status lights (power supply, host with its network ports, digital input and output, universal and analogue modules).
    - *Screwed to a surface:* a rotary switch disconnector (its body, terminals under clear shrouds at each end, its front plate and handle); a control transformer (foot, core, windings, terminal board); a drive (keypad, display, terminal cover, vents); a battery; earth and neutral bars on their insulators; a pan assembly (E153); slotted trunking and its lid; DIN rail; a UK socket outlet, one or two gang, on its surface back box, nearly always with its RCD (test and reset buttons, indicator red on, black off or tripped), each socket's switch with its red flash and the earth, live and neutral slots.
    - *On the door:* an HMI (front and centre, its screen dark until powered); lamps; push buttons, illuminated ones (E156); the emergency stop; selectors (E151); isolator handles and extended handles (E94); a door energy meter (E157); label plates on the door at their thickness (E126).
    - *The enclosure:* its box, door, hinges and lock; cable glands on the bottom's gland plate (E150).
    - Any other kind stays a box, as now.
  - **How a part's model is chosen**, by what it is: a drafting part by its device's kind (`SUITS`, `ga.ts`); plant in the panel (how supplies, drives, meters, batteries and controllers get there) by its class and mark (`PLANT_CLASSES`, `PLANT_MARKS`, `model.ts`): class T with the *Power supply* mark a power supply, class T otherwise a drive, C a battery, an energy or usage meter a DIN meter, K and a controller's modules the controller family.
  - **In Simulate**, followed without the view being rebuilt (its camera kept, E87): a lamp glows; a relay's LED and flag light; a breaker's toggle and window follow it; a contactor's plunger pulls in; a button sits in while pressed, an illuminated one lit when its lamp is; an emergency stop latches in; a handle, selector or switch disconnector turns; a controller's and an HMI's screens and run lights; a meter's display; a network switch's link lights; a switched socket's red flash and its RCD's indicator.
  - **Ruled 17 Dec 2026:** watched only, not worked from the 3D view: its parts come alive so the 3D view makes renders for marketing (E155).
  - Mock-ups: *Models3D*, *Models3D2*, *Models3D3*, *Models3D4*, *Isolators*, and *PanelShots* (a fresh panel, door shut and open, running in Simulate).

- [x] **E155. Export a picture of the 3D view.** *Built: PR 531.* *Feature. `Panel3dWindow.svelte` (three.js); with E128 and E154.* *Your remark:* an exported 3D render is a good idea, the 3D view being for shareholders and marketing. *Export picture…* in the 3D view saves what it shows, from where it's looking (door open or shut, walls as set, in Simulate its state), as a PNG at a size chosen (to start 1920 × 1080, or twice that), on a plain background (white, or none), with no hover text or controls. **Ruled 17 Dec 2026:** a clean picture, the panel alone (it can be placed on a sheet, E159); three set views to export from, *Front*, *Three-quarter* and *Door open*, which move the camera before the export.

- [x] **E156. An illuminated push button: a push button with a lamp in it.** *Built: PR 523.* *Feature, ruled 17 Dec 2026. Draft's push button (`symbols.ts`), Devices (`devices.ts`, a push button's device), the door drawing (`GaLayer.svelte`), Simulate, the 3D view (E154).* *Your remark:* push buttons that light up aren't supported; should they be? A push button's device can be *Illuminated*, with its lamp's colour and voltage as a lamp's device has: on the schematic its lamp's terminals (X1, X2) with the button's; on the door drawn as a button whose head is hatched as a lamp's lens is (line only, E94), its colour code with *PB* (PB over Gn, as now); in Simulate and in 3D it lights when its lamp is energised, whether pressed or not; on the pick list and the bill one part. **Ruled 17 Dec 2026:** a button and a lamp tied to one device and one tag, as a relay's coil and contacts are: the lamp has its own terminals (X1, X2), apart from the contacts' (13, 14), so it's drawn on its own rung, where whatever lights it is. Mock-up: *PanelShots* (START, lit).

- [x] **E157. A door-mounted energy meter.** *Built: PR 526.* *Feature. Devices (a meter's *Mounting*: *Door*), the door drawing (`GaLayer.svelte`), its cut-out (`deviceCutout`), the pack's door steps, the 3D view (E154), Simulate.* *Your remark and picture (kept in the folder, R45):* there are door-mounted kWh meters, not DIN rail mounted, that we may want to support. A meter's device can be mounted on the door: a square front (96 × 96 mm to start, its size its device's), its cut-out (92 × 92 mm) and its body's depth behind the door, as other door devices are (v0.9 E5, E6). On the door, line only (E94): its square, its display and four buttons outlined, its name under it; its cut-out on the door's drilling and in the pack; in 3D its bezel, display and buttons, the reading shown while Simulate runs. Mock-ups: *Models3D4*, *PanelShots*.

- [x] **E158. A modular switch disconnector, 2, 3 or 4 pole: one toggle across its poles.** *Built: PR 527.* *Feature. Devices (a switch disconnector's *Style*), the backplate drawing, the 3D view (E154), Simulate; with E153.* *Your remarks and picture (kept in the folder, R45):* the pan assembly's switch disconnector is a 3 or 4 pole modular switch, not a rotary one; support that version too. A switch disconnector's device has a *Style*: **Rotary** (as now: its front handle, or a door handle on its shaft, E94) or **Modular** (DIN, 18 mm a pole, one wide toggle across its poles, *I ON* / *O OFF*, a window green when on). Drawn on the backplate as other modular devices are; in 3D its toggle up when on; a pan assembly's incomer is one (E153). Mock-up: *Models3D4*.

- [x] **E159. A picture of the 3D view placed on a Layout sheet.** *Built: PR 531.* *Feature. The 3D view (E155), Annotate on a Layout sheet (E119), the sheet's drawing and its PDF.* *Your remark:* the export could be placed on a sheet, if it's wanted in the drawing set; it would be a 2D picture, a snapshot, with no live Simulate. In the 3D view, *Place on a sheet…* takes the picture as E155 exports it and places it on a Layout sheet picked, sized to fit a box drawn there; it's a picture, kept in the project, not updated by later changes; *Retake* on it (in Properties) takes it again from the same set view. In print it's the picture. Logged 17 Dec 2026, in chat, for this build.

- [x] **E160. The finished panel in 3D on the build pack's front page.** *Built: PR 529.* *Feature. The build pack (`PackPrint.svelte`, v0.8 E383), the 3D view (E154).* *Your remark, 18 Dec 2026:* a 3D model export at the front of the build guide, a visual guide to the end result for the builder. The pack's first page, before *Build inventory*: the whole panel seen at three-quarters, its door shut and its door open, under the pack's usual head, counted in *page 1 of n* and not a step. Taken in the app's own window as the pack's exported, so it's always the panel as it stands; where no 3D can be drawn, the pack is as it was, with no front page.

- [x] **E161. A switched neutral.** *Built: PR 528.* *Feature. Supplies (`SuppliesDialog.svelte`, v0.6 E49's switched lines), Check, Simulate.* *Ruled 18 Dec 2026, from E153:* a pan assembly's four-pole isolator switches L1 to N onto PAN_L1 to PAN_N, and a switched line could only come from a line, so the pan had to be a supply of its own with the same one typed twice. A switched line can come from its supply's neutral too (no other return), with its own name and tag, and what switches it read from the drawing as a line's is. On a three phase supply *+ Switched line* starts each new one from the next conductor with none, L1 to N. A neutral fed straight, as a three-pole isolator leaves a board's, is right, and nothing is said.

- [x] **E162. *Number by terminal*: a wire off a pan's neutral is its boundary terminal's number.** *Built: PR 528.* *Feature. Supplies, numbering (`renumber.ts`), the markers.* *Ruled 18 Dec 2026, from E153:* each wire on a pan's neutral bar goes in one hole and no other, so it needs a number of its own, as the line has past its breaker and the earth has from its terminal; PAN_N's number on every one says nothing. A tick on a conductor in Supplies, beside *Mark with name*, off to start: a wire on it that lands on a terminal takes the terminal's number, from the bar to the field; one that lands on none (the feed from the isolator) keeps the conductor's. Only the marking: it's one neutral to Simulate and Check. A tick, not worked out from a pan on the layout, as placing one would then renumber the sheets with nothing on them to say why.

## From testing 0.9.90

*Logged 18 Dec 2026 from the day's testing of 0.9.90: your remarks, questions and pictures (kept out of the repo, R45), and what was found looking into them. Planned as v0.9's sixth build, `design-v0.9.x5.md`; E204 to E207 and the rulings marked so were added the same afternoon, when the list was checked against the code, and E208 and E209 that evening, during the build. Pointers are as read at 0.9.90. **Ruled** is your word; **as drafted** is a proposal of Claude's, to strike or change; **to rule** waits on an answer. The two sketches named are `mockups\e171-e172-mark-out-page.png` and `mockups\e169-e170-label-plates-page.png`: they show what goes where, not the look.*

### The build pack

- [x] **E163. A square cut-out has a step that cuts it.** *Built: PR 534.* *Fix. `buildpack.ts` (`drillsOf()` passes over a `rect` mark; no other step takes it).* *Found reading KS-01's pack:* a rectangular cut-out (a meter, an HMI, a fan, a service hole) is marked out and then never cut: the pack goes on to fitting what goes through it. *Cut out* is a step a surface, after *Drill*: each cut-out by its size, its four corners from the datum, and what it's for.

- [x] **E164. A label plate inside the door is fitted in a step.** *Built: PR 534.* *Fix. `buildpack.ts` (the plates' loop leaves out the door's inside, `insideP`).* *Found reading KS-01's pack:* it's on the parts list and in no step. **Widened, ruled 18 Dec 2026** (found checking the list against 0.9.90): a label plate on a **backplate** is marked and drilled and then in no step either; and a part **screwed inside the door**, off a rail, is neither marked out nor fitted. Both are put right with it: the plate fitted in a step, the part marked by its corners (positions only, E167) and fitted in one.

- [x] **E165. As many rivets as holes.** *Built: PR 534.* *Fix. `buildpack.ts` (`plateFixings()` against the marks).* *Found reading KS-01's pack:* 54 rivets listed, 52 holes marked. The two over are a door part's own legend plate fixed by two holes (`legendPlate.fixing`), which are never marked out or drilled. They're marked, drilled and counted as any plate's.

- [x] **E166. The pack says what its fixings are: a Ø2 pilot, then a self-drilling screw.** *Built: PR 535.* *Tweak. `fixingsCount()`, the rail and trunking steps.* **Ruled 18 Dec 2026:** rail, trunking and other parts go on a backplate with self-drilling screws. It's just *self-drilling screw*, with no size, head or drive: every facet isn't specified. The Ø2 pilot stays, as it gives a much better result than a punch mark when the screw's driven, and it suits any of them, as they're commonly no smaller than 4.2 mm. The steps stay as they are (mark, drill Ø2, fix); *self-drilling screw* is said with the count in *Build inventory* and in each step that uses them.

- [x] **E167. Self-drilling screws go in a backplate only: anything else has a bolt or a welded stud.** *Built: PR 535.* *Fix. `buildpack.ts`: the door's inside gets stud positions, not drilled; a left or right side and an internal wall get Ø2 pilots, as a backplate does (v0.9 E88, E150).* *Found 18 Dec 2026 from E166:* a self-driller comes out the other side of what it's driven through. Through an outer side that's outside the enclosure, and spoils its sealing. **Ruled 18 Dec 2026:** an internal wall can't be self-drilled either, or a sharp end is left in the next compartment: it takes a fixing bolt or a welded stud. So rail, trunking and screwed parts on a side, the top, the bottom or an internal wall are marked as positions, as the door's inside is, with no pilot and no Ø2 in the drilling: *welded stud* on an outer side, top or bottom; *bolt or welded stud* on an internal wall, a bolt's hole being the builder's, as it follows the bolt.

- [x] **E168. The rail and trunking steps show their fixings.** *Built: PR 535.* *Tweak. `PackPrint.svelte`, the fitting steps.* *Your remark:* show the fixings for the rail and trunking steps. Each fixing is drawn on its piece where its pilot is, and counted on its line.

- [x] **E169. The label plate steps show their holes; a plate with none says *Adhesive*.** *Built: PR 536.* *Tweak. The plates' steps.* *Your remarks:* show the holes on the label plates; a note *adhesive* for a plate with no fixings. Sketch: *label plates page*: each plate's holes drawn, a *Fixed by* column (*2 × push rivet Ø3.2*, *Adhesive: no holes*), a plate that's stuck on drawn dashed.

- [x] **E170. A small part is numbered from outside, with an arrow.** *Built: PR 536.* *Tweak. The numbers on every fitting step.* *Your remark and mock-up:* a number in a circle covers a small plate. Where the circle would cover the part it numbers, it stands clear beside it with an arrow to it. Sketch: *label plates page*, number 6.

- [x] **E171. Mark-out pages: a letter by each mark and a list, with fewer figures round the edge.** *Built: PR 537.* *Tweak. The mark-out pages (v0.9 E106, E113; `markSpacing`).* *Your remark:* the figures are still too cluttered; 15 or 20 mm between marks, not 10? Each mark has a letter; the list beside the plate gives it across, down, each with its figure from the opposite edge, and what it's for (*A: 223 (127), 40 (950), Ø2, Rail 3*). The edge has only the figures from the datum, staggered where they're close. Sketch: *mark-out page* (*sketches are great*, 18 Dec 2026). **As drafted:** *Mark-out spacing* starts at 15 mm. On KS-01 that's 79 pages for 75, with 35 figures at most on one, for 46; 20 mm gains nothing more (80 pages, 34).

- [x] **E172. Each page says where on the panel it is.** *Built: PR 537.* *Feature. `PackPrint.svelte`.* *Your remark:* there's no overview of which backplate a page is on. A small outline of the panel, *Where you are*, the page's piece filled in, on every page for one surface. On a side, the top, the bottom and a wall, the page says which edge is the front (found reading the pack: none does). Sketch: *mark-out page*.

- [x] **E173. What the marks and short forms mean.** *Built: PR 537.* *Tweak. `PackPrint.svelte`.* *Your question:* what does *CL* mean; a list of abbreviations at the start? (It's the centre line: halfway across.) One list near the pack's front: the marks (a hole, a corner, *DATUM*, a figure in brackets) and every short form the pack uses; and on a mark-out page, a small key of the ones on it. Sketch: both pages.

- [x] **E174. The company logo on every export.** *Built: PR 537.* *Tweak. `ExportHead.svelte` (v0.8 E385).* *Your question and mock-up:* is the logo on all exports? It's on the drawing sheets only. It goes at the right of the head on the build pack, the label plates, the layouts and the network diagram; with no logo set, the head is as now.

### Terminal strips and jumpers

- [x] **E175. A jumper joins blocks of the same number of levels only.** *Built: PR 538.* *Fix. `jumpers.ts` (`jumperProblem()`, `suggestJumpers()`), CK-120, v0.9 E102.* **Ruled 18 Dec 2026:** a single-level terminal's jumper can't connect to a double or triple one's on any level. Ferrule takes a single's only level as an upper one, so it allowed 25-37, 25-40, 25-45 and 25-48 with 25-40 on a double. Refused, not offered, and an error in Check where one's on the drawing, saying which terminal is on what. **As drafted:** neighbours of the same levels but different width or height (2.5 mm² beside 6 mm²) are a warning, as an ordinary jumper won't fit them.

- [x] **E176. A jumper says each terminal it joins, and needs no device.** *Built: PR 538.* *Tweak. `StripWindow.svelte` (`runText`), Properties, the bill of materials (`schedules.ts`).* *Your remarks:* *25-37 to 25-48* reads as though it joins those between; and a jumper can be generic, as an end plate is. It's *25-37, 25-42, 25-45, 25-48*. A jumper, end plate, end clamp or marker carrier with no device picked is named for what it is (*Jumper, 4 way*; *End plate*), without *no device* after it, in the strip window, the pack and the bill. **Ruled 18 Dec 2026:** Check stops counting an end plate, an end clamp or a marker carrier with no device (CK-19): they aren't really devices, and are much interchangeable. Their widths are E206's.

- [x] **E177. A jumper on a sheet goes to each of its terminals.** *Built: PR 538.* *Tweak. `jumperMarks()` (v0.9 E104).* *Your remark and picture:* drawn across terminals at different heights, the dashed line runs straight past one that isn't on it, and one that is hangs below on its own. Where its terminals aren't at one height, the line steps to each one's dot and keeps clear of any it doesn't join.

- [x] **E178. A terminal device that doesn't suit says so before it's dropped, and what would make it suit.** *Built: PR 539.* *Tweak. `StripWindow.svelte`, `levelProblem()` (`strips.ts`).* *Your remark:* dropping *Fuse over feed-through* on 25-40 gave an error that makes no sense. 25-40 is drawn in Draft as an ordinary terminal, and that device's upper level is a fused one. With a terminal picked, the devices that don't suit it are greyed with why; dropped all the same, it says what to do (*25-40 is an ordinary terminal and this device's upper level is fused: set 25-40 to Fused in Draft, or use another device*).

- [x] **E179. End clamps: the right width, holding the strip's marker, and easier to see.** *Built: PR 539.* *Tweak. KS-01's *End clamp* device, `StripSetup`, `StripDrawing.svelte` (`fillOf()`).* *Your remarks and a maker's sheet (R45):* they look too wide; they're 8 mm. KS-01's device is 9.5 mm, and becomes 8 (with none picked Ferrule has it at 8 already). The strip stays drawn to scale. That sort of clamp holds the strip's marker itself, so an *End clamp* device has a tick, *Holds the strip's marker*: the tag is drawn on it, and no carrier is needed. The grey of the clamps and plates stands out from the window in dark mode (it's 2.4 to 1 now; 3 to 1 at least).

- [x] **E180. The strip window's terminals go to the sheet.** *Built: PR 539.* *Tweak. `StripWindow.svelte` (`editor.goTo()`).* *Your remark:* links in the table to go to the terminal. Each terminal's number is a link: its sheet opens with it picked and framed.

#### Terminal devices, against a maker's range

*Read 18 Dec 2026 against one maker's catalogue, by what each type does, not by product. Covered already: feed-through, fused, disconnect and earth; one to three levels, of mixed kinds; screw, spring and push-in; end clamps, end plates, marker carriers, jumpers; distribution blocks.*

- ~~**E181. A terminal device says how many wires it takes.**~~ *Not wanted: struck through, ruled 18 Dec 2026: each would need a device and a model of its own, and all it does is double up what two ordinary terminals and a jumper do, for 5 mm of rail. One can still be listed as a device with its own name and size, and counts as an ordinary terminal.* *Feature. A terminal device (`devices.ts`), the strip window, the bill and the pack's pick list.* An ordinary terminal takes two wires, one each side; others have an extra clamp or two and take three or four, and a terminal's device has nowhere to say so. One setting, *Wires*: 2, 3 or 4 (2 where it isn't said), named on the bill, the pick list and the strip window, so the right terminal is bought and fitted. It changes nothing on the sheets. **Ruled 18 Dec 2026:** 3 and 4-wire terminals are supported, though they're poor for layout and readability, good only where space is tight or to avoid looping. The strip is set up first, in Panel; Verify (v0.10) then runs wires only between the terminals that are there, so it puts a second wire on a side only where the designer has picked a terminal that takes it, and never asks for one. **As drafted:** Check doesn't count the wires drawn at a terminal: three drawn joined at one are looped when they're run, not all put in it.

- ~~**E182. A fused terminal's fuse size and its blown-fuse light.**~~ *Not wanted: struck through, ruled 18 Dec 2026: fuse sizes and blown-fuse lights are the procurement team's to pick.* *Feature. The fused terminal's device.* **As drafted:** *Fuse* (*5 × 20*, *6.3 × 32*, or typed) and *Light when blown* (off, or its voltage range), printed on the bill and the pack's pick list so the right one is bought. Nothing on the sheet, nothing in Simulate.

- ~~**E183. A clamp for a cable's screen.**~~ *Not wanted: struck through, ruled 18 Dec 2026: no part or terminal for a cable's screen.* *Feature. Devices (*Terminals and strip parts*), the strip's and the earth bar's parts.* **As drafted:** a part that holds a screened cable's screen to a rail or an earth bar: a device with a width, placed on the panel, counted on the bill, and said as where a *Cable screen*'s drain lands.

- ~~**E184. A terminal for a current transformer's wires.**~~ *Not wanted: struck through, ruled 18 Dec 2026: they're dear, and never yet seen fitted on a panel with current transformers; one can be made up from what's supported.* *Feature. The disconnect terminal.* **As drafted:** only if you meter through current transformers: a disconnect terminal with a shorting link, so a meter can come out with the transformer's circuit closed. Left out if not.

### Pan assemblies and isolators

- [x] **E185. A pan's ways are numbered odd on the left, even on the right.** *Built: PR 540.* *Fix. `pan.ts` (`panParts()`), PAN1 on KS-01, E153's drawing.* **Ruled 18 Dec 2026:** UK distribution boards have way 1 top left and way 2 top right, counting down, odds left and evens right. Ferrule numbers down the left, then down the right. The bars' holes don't move (1L1 is 1, 2TP is 4; 1 to 12 on the left bar, 13 to 24 on the right), so a way's side no longer says which bar it's on: way 2 is on the right, its hole on the left bar. A breaker's Properties say both (*N and E: left bar, hole 4*), for Verify's wiring guide after.

- [x] **E186. Pan ways shown from the start, and on the 3D model.** *Built: PR 540.* *Tweak. `showPanWays`; `panModel()` (`partmodels.ts`).* *Your remarks:* a small mark beside a device on a pan for its way; seen then that *Show pan ways* does it, and better on by default. On to start in a new project, still a tick in Project details. On the 3D model and the panel's drawing, each way's number is on the assembly beside its place.

- [x] **E187. A moulded-case switch disconnector, to 250 A: a third style.** *Built: PR 541.* *Feature. A switch disconnector's *Style* (v0.9 E158), its 3D model, a pan's incomer (`pan.ts`).* *Your remark and picture:* pan assemblies typically go up to 250 A, and their switch is a block, not a modular one. *Style* has *Block* beside *Rotary* and *Modular*: 3 or 4 pole, its size its device's, lug terminals top and bottom, a rotary lever on its front, *I ON* and *0 OFF*. It's much wider than a modular one, so a pan's place for its incomer takes it, and the pan's size from its parts grows with it. **Ruled 18 Dec 2026:** it's never worked through the door, and has no extension for it: a pan is isolated at its own switch, inside the panel. So a *Block* has no *Handle* and none of a door handle's settings, as a *Modular* one hasn't. Larger isolators that are worked through a door aren't supported for now.

- [x] **E188. Check: a modular isolator with a door handle.** *Built: PR 541.* *Feature. Check; v0.9 E158.* *Your question:* should it say something? A modular switch is worked by its own toggle, inside the panel, and has nothing for a door handle's shaft to turn. An isolator worked through the door whose device is *Modular* is a warning: *Q1 is worked through the door, and its device is modular: it has no shaft*. **Ruled 18 Dec 2026:** a *Block* (E187) the same.

- [x] **E189. A lever handle points away from its mark.** *Built: PR 542.* *Fix. `leverSwing()`, `swingMeets()` and the lever's drawing (`ga.ts`, `GaLayer.svelte`), its 3D model, v0.9 E94.* **Ruled 18 Dec 2026, with your mock-up:** off is at the top of the plate and on at its left (worded *0 OFF* and *I ON*, as the build has them now and as E187's are); the lever hangs down when off and points right when on, opposite its mark each time. The swing that Check keeps clear is that one.

### The panel, and its 3D view

- [x] **E190. An enclosure with a frame has a smaller backplate.** *Built: PR 543.* *Feature. The Panel window's *Enclosure* (`plateRect()`, `ga.ts`), Check.* *Your question, picture and a maker's dimension sheet (R45):* some enclosures, the floor-standing sort made to be joined side by side, have a perforated frame round the sides and inside the doors; worth supporting? **Ruled 18 Dec 2026: kept simple.** A panel of the right size, laid out well, doesn't need things hung from its frame. So a tick, *Mounting frame*, off to start, and what it does is:
  - **The backplate starts 100 mm narrower and 112 mm shorter than the enclosure** (50 mm each way without), as it goes inside the frame: checked against the sheet, so on all 44 sizes. Ticked on a panel already laid out, a backplate with no size typed takes the smaller one, its parts keeping their places on it; Check says what's then off it.
  - **The sizes are the overall ones.** An enclosure sold as 800 × 1200 × 500 is 799 × 1208 × 508 on its sheet, and the figures are taken off those. With it ticked, *Width*, *Height* and *Depth* say so on hover: *the overall size, from its sheet*.
  - **The 3D view draws the frame** (ruled 18 Dec 2026), as it's what the smaller backplate makes room for: its posts and cross members round the enclosure, and the one inside each door, swung with it. It's there to be seen: it isn't picked, and nothing's fixed to it.
  - **Check** (ruled 18 Dec 2026) warns of a door part whose body is on the door's own frame: nearer than 72 mm to a side of its door, or 89 mm to its top or bottom. A label plate on the door's face isn't read. *Door edge clearance* (25 mm, v0.9 E96) passes a lamp 40 mm from the edge, whose hole would be drilled onto the frame.
  - **Not in it** (in the entry as first logged): the frame drawn on the panel's surfaces, and rail or trunking fixed to it. What's on a side or inside a door is marked as positions, frame or none (E167).

- [x] **E191. The doors' locks: rods, a centre latch, and the key it takes.** *Built: PR 544.* *Feature. `doorFurniture()` (`models3d.ts`), the Panel window's *Enclosure*, *Panel data*'s *Lock*, the door's edge in Check (v0.9 E96).* *Your remarks and pictures.* **Ruled 18 Dec 2026:** the lock comes fitted, part of the enclosure, so it's never drilled for or on the bill. Every door has a rod lock, small ones too: a rod to the top and one to the bottom down the lock's edge, each in its guides. A door under 600 mm high has no centre latch; from 600 it has one, by the lock. The key is picked in *Panel data*'s *Lock* row, where it's set already (R6, R10): its box offers a list, or takes what's typed: double bit 3, 4 or 5 mm; triangle 7 or 8 mm; square 7 or 8 mm, each with a slot or without; slot 2 × 4; hexagon socket 8 mm, with a pin or without; hexagon 10 mm; triangle 10 mm with a screw hole; half round 13 mm; square socket 8 mm; slot 2 × 4, coin proof. The one picked is drawn on the lock in 3D; one typed that isn't on the list, or none, is a plain round lock. The rods run between the door's edge and its frame, where it has one, so keeping parts inside the frame's opening (E190) keeps them clear of the rods too. **As drafted:** a door with no frame keeps *Door edge clearance* as it is, 25 mm, until one's been measured.

- [x] **E192. A cut-out with no part in it is a hole in 3D, square or round, on any surface; a side's round one is a gland.** *Built: PR 545.* *Fix. `panel3d.ts` (~390), `models3d.ts`.* *Your remarks and picture:* square cut-outs aren't working; and how does a hole know to be a gland or a grommet? By its surface: top or bottom, a gland; an internal wall, a grommet. A square one on any surface, and a round one on a door, a backplate or a side, is a dashed box. A square one is an opening right through, with an edging strip round it; a round one in an outer side is a gland, as the top and bottom have; in a door or a backplate, a plain hole.

- [x] **E193. The pilot lamp as they're commonly made, and the backs of lamps and switches.** *Built: PR 546.* *Tweak. `lampModel()`, `behind()` (`models3d.ts`), with the push button, selector and emergency stop.* *Your remarks and pictures (R45):* a 22 mm lamp: a flat lens in a clear raised bezel, a black notched ring on the door, a threaded neck with its nut, a round black body with vent slots, two wire holes in its back and a screw by each. Behind a push button or a selector: its nut, its mounting collar and its contact blocks, as many as it has contacts, with their screws.

- [x] **E194. The socket outlet's model, and *Single* or *Double*, with an RCD or without.** *Built: PR 547.* *Tweak. `socketModel()` (`partmodels.ts`), a socket's device.* *Your remarks and pictures (R45):* better the model, and there's no one or two gang to pick. Its plate with rounded corners and edges over its back box; a white insert round each set of holes; a rocker switch, with its red flash; its fixing screws clear of the sockets (they're half behind them now). With an RCD: a green reset, a blue test and a flag window between. A socket's device has *Gangs* (*Single*, *Double*) and *RCD*; with neither set, by its shape as now.

- [x] **E195. Models for a heater, a filter fan, an exhaust filter, an enclosure light and a thermostat's dial.** *Built: PR 548.* *Feature. `partmodels.ts`, v0.9 E154.* *Your question and pictures (R45):* worth supporting common but rarer generic parts? **As drafted, yes,** these five and no more: they take up room, and they're what's still a box. A filter fan has its frame and gasket outside and its fan with a wire guard inside; a thermostat's dial is red for heating, blue for cooling, read from its contact as drawn: one that opens as it warms is heating's, one that closes is cooling's.

- [x] **E196. A metal shelf.** *Built: PR 549.* *Feature. Devices, the panel's parts, the pack.* *Your question:* a sheet bent to an L, screwed to the backplate, that a UPS stood on: support it, or leave things placed loose? **As drafted, a shelf,** as someone has to make it and drill for it: a device with its width, depth and upright's height, screwed to the backplate, in the pack's parts and marked out as any screwed part is. A part can be set to stand on it, drawn on it in 3D. Parts aren't placed loose.

- [x] **E197. The 3D export's sheet list and its button stay together.** *Built: PR 545.* *Fix. `Panel3dWindow.svelte`.* *Your remark and picture:* *Place on a sheet…* wraps on its own, away from its list. The two wrap as one.

- [x] **E203. The room behind the backplate counts in the depth check.** *Built: PR 543.* *Fix. `enclosureBoxes()` (`ga.ts`, v0.9 E4): the backplate's parts are measured from the enclosure's back, *no standoff*.* *Found 18 Dec 2026 from the enclosure sheet:* a backplate doesn't sit on the back. On that sheet the most room in front of it is 51 mm less than the enclosure's depth, at every size, and it can be brought further forward, 25 mm at a time. So Check can pass a door part and a backplate part that meet. *Backplate stands off* (mm, from the enclosure's back to the plate's face) beside the enclosure's depth; the depth check and the 3D view put the plate there. **Ruled 18 Dec 2026:** it starts at **51 mm**, the safer start than 0; the designer dials it back where a panel's is less. (R9's *new settings start empty or as today* gives way to this.) *Read on 0.9.90:* at 51 mm no example gains a clash, so KS-01 needs a case: a door part and a backplate part that clear at 0 and meet at 51.

- ~~**E207. A DIN rail fixed to the frame, or standing off its surface.**~~ *Not wanted: struck through, ruled 18 Dec 2026: the one seen, a socket outlet on a rail across a side's frame, wasn't a good installation, and a properly sized panel doesn't rely on it.* *Feature. A rail's Properties.* *Your question and sketch, 18 Dec 2026.* A rail run from post to post of a frame, or on brackets, with how far it stands off its surface.

- [x] **E208. A pan's ways and lines on the cover over its busbar.** *Built: PR 540.* *Tweak. `panParts()` (`pan.ts`), `panModel()`, the layout's drawing (`GaLayer.svelte`).* *Your picture, 18 Dec 2026, during the build, on seeing E185 go in:* how pan assemblies commonly show their lines and ways, to weigh against what was built: a white strip down the busbar between the two sides, divided down its middle and between ways, each way's number on it, and *L1*, *L2*, *L3* in their colours at each breaker's poles. **Weighed:** it's the better of the two, so it's built so. E186's numbers were out at the plate's edge, where they had to be to be seen past a breaker; on the strip they're never hidden, and read across in pairs as a board's chart does. The layout showed each pole's line only where no breaker was, and 3D not at all; on the strip it's seen with the breaker on. Two things differ from the picture: the lines are at every way, in use or not, and they're on the strip's edges and not over the breakers' terminals, so the strip is 50 mm wide and the ways are 10 mm further out each side. Their colours are the supply's; the drawing has none, as drawings are line only.

- [x] **E209. A door switch, and the light it works.** *Built: PR 548.* *Feature. `partmodels.ts`, `throughPage()` (`ga.ts`), v0.7 E25's *Operated by*.* *Your question, 18 Dec 2026, during the build:* with a thermostat in the 3D view, are there models for the other switches worked by a quantity: pressure, temperature, level, flow, position? There weren't: every one was the thermostat's module with its dial. **Weighed:** a level relay is one; a pressure or a flow switch is seldom in a panel; a position switch in one is the door's, with a plunger and no dial. **Ruled:** just the door switch, so a panel can have an enclosure light its door works. A contact *Operated by: Position* is drawn as one, its plunger toward the door on whichever surface it's on, pressed in in Simulate while it's worked. It and an enclosure light stand on a side with no cut-out asked for, as on the top or the bottom. KS-01 has the pair, wired.

### Design and the interface

- [x] **E198. Universal IO has a colour of its own: cyan.** *Built: PR 550.* *Tweak. `palette.css` (a token for each theme), `TypeBadge.svelte`, `ControllerView.svelte`, v0.9 E135.* *Your question:* was UIO meant to be white; was it purple? Purple is AO's, and universal modules are grey. **Ruled 18 Dec 2026:** one plain colour, not a stripe of all four, so it can be used anywhere UIO is shown. It's on a universal module's head and on the *UIO* and *UI* pills, wherever they are. **As drafted:** cyan, as it's the furthest from the other four (blue DI, amber DO, green AI, purple AO) and from red for an error, in light and dark; pink is close to AO's purple, and is the guide lines' already. To start from: `#007f99` light, `#29c5e6` dark, `#2aa198` in both Solarized. A module of mixed fixed types stays grey.

- [x] **E199. A module's *Generate* is folded away once it has terminals.** *Built: PR 550.* *Tweak. `TerminalsBody.svelte`, the fly-out (v0.9 E136).* *Your remark:* minimised by default, expandable. Folded to one line when the module has terminals; open when it has none.

- [x] **E200. A lamp put in a push button keeps its device until it's sure.** *Built: PR 550.* *Fix. *Lit push button* (`Props.svelte`, v0.9 E156).* *Found 18 Dec 2026:* picking a button with no device set wipes the lamp's own device and tag with nothing in their place (undo brings them back). The lamp keeps its own until the button has an illuminated device.

- [x] **E201. A push button says when it can't be lit.** *Built: PR 550.* *Tweak. `Props.svelte`.* *Your remark:* the list leaves out buttons that aren't illuminated, which is right, but nothing says so. A small grey *Not illuminated* on the button's *Device* line, and in the lamp's list those buttons greyed with the same words.

- [x] **E202. Tiles: the hotbar on the sheet's tile, the sheet refitted, and its room kept.** *Built: PR 551.* *Tweak. `Hotbar.svelte`, `Tiles.svelte`, `Canvas.svelte` (its `ResizeObserver`), `dockBeside()` (`editor.svelte.ts`).* *Found 18 Dec 2026 at 3440 and 5120 × 1440, after pop-out windows were benched for tiles.* **Ruled 18 Dec 2026,** the last two to be tried and judged:
  - **The hotbar** is centred on the main sheet's tile, as it's nothing to do with the others (it's centred on the whole screen, so it can sit across a divider): the sheet being worked on, where there's more than one.
  - **The sheet is fitted again when its tile changes size,** if the whole sheet was in view. Zoomed in on something, it stays where it was.
  - **A window's tile button keeps the sheet's room:** it takes the new window's from the widest tile, and from a window's before the sheet's where they're as wide. Check, then the 3D view, at 3440 wide: the sheet 1720, each window 860 (now the sheet is 860). Only the button: a window dragged onto a tile splits that tile, as now.
  - The tiles' arrangement isn't kept: a layout is disposable, as one takes seconds to set up.

### Simulate

- [x] **E204. Simulate is a layer over the workbenches, not one of them.** *Built: PR 533.* *Fix. `EditorView.svelte` (`setMode()` stops the simulation on every change of workbench), `editor.svelte.ts` (`mode`, `goTo()`, `openPanel()`), `benches.ts` (v0.9 E77), `sim.svelte.ts`, `keys.ts`.* *Your remark:* going from Simulate to Draft to work a relay, then to the panel to see its lamps, drops you out of Simulate, which makes troubleshooting unachievable; it brings nothing of its own, so it's a layer on top of the others, active or not. **Ruled 18 Dec 2026:**
  - ***Simulate* is a toggle** beside the workbenches, on or off, still `Alt`+`5`. One simulation runs while it's on: its clock, its switches' positions, its flags, its timers and its faults carry on whichever workbench or sheet is open, and through every *Go to*.
  - **Design, Draft and Panel are all open while it's on.** Annotate isn't: it's greyed, and says why (over v0.9 E77's *no workbench is greyed*, for this alone).
  - **In Draft and Panel** a click works a part, as in Simulate now, and nothing is edited. Their second row is Simulate's, less its *Panel* button, which the workbench's own does (R6).
  - **In Design everything is edited as ever, and the simulation follows at once:** change a fuse's rating and a load over it stops being one. Only load figures follow today (v0.8 E158); anything else, a timer device's *Timing* or what a point follows, is passed over until Simulate's started again. The circuit is worked out again from the project as it now is, with every position, flag, timer and the time kept; what's gone from the design drops out, what's new starts at rest. *Tried on 0.9.90:* on four examples, worked and then rebuilt so, nothing changed that shouldn't, in under 60 ms.
  - **Turned off,** everything's at rest again and the workbench stays where it was. Turned on from Annotate, it goes to Draft.
  - **As drafted:** the Simulation window stays open over Design, so a warning is seen to clear without going back; placing from *To draw* is greyed while it's on.
  - *To look at once built:* a lamp's circuit on KS-01 made from Draft, its lamp lit on the panel, the breaker's rating changed in Design and its warning gone, back to Draft: the clock never reset.

- [x] **E205. The panel is live on the panel alone, not where it's shown on a sheet.** *Built: PR 533.* *Tweak. `Canvas.svelte` (`doorInputs`, `simParts`, `litLamps`), SM-9, over v0.8 E223's frames.* *Your remark:* keep Simulate's panel to the Panel view, not the details on the sheets, or it's tempting to work the panel in several places. **Ruled 18 Dec 2026.** Today a door shown on a Layout sheet is lit and clicked, and a backplate on the same sheet isn't. A Layout sheet opened while Simulate's on is drawn as it prints: nothing lit, outlined or clicked. The 3D view stays live, watched and not worked.

### Widths of a strip's ends

- [x] **E206. The widths of end clamps, end plates and marker carriers with no device, set for the panel.** *Built: PR 539.* *Feature. The Panel window's *Rules of thumb* (v0.9 E14), `STRIP_PART_W` (`strips.ts`), the bill and the pack's pick list; with E176 and E179.* *Your remark, 18 Dec 2026:* defaults in the panel's settings, for width mainly: a panel designed to a generic 8 mm end clamp and built with 9 mm ones is an oversight that matters. Three figures, *End clamp*, *End plate* and *Marker carrier* (mm), starting at what's built in now (8, 1.5 and 8), used wherever no device is picked; a device's own width still wins (R46). **As drafted:** the bill and the pick list say the width with the name (*End clamp, 8 mm*), so what's bought is what the strip was laid out to.

## Looked at and left as they are

- **E68's colours** (ruled 17 Dec 2026, on 0.9.62): a Check warning and steps left both amber, as built; red for an error.
- **The hotbar's keys while it's hidden** (17 Dec 2026, on 0.9.62): the number keys still work with the hotbar hidden. Kept as it is.
- **Barrier blocks** (17 Dec 2026): no concept of their own. In UK control panels they're mostly older or heavy-current kit; one can be a device mounted *Backplate* (screwed) with its ways.
- **An action journal or error log** (17 Dec 2026): a silent `journal.log` of each change, pointer target, error and slow step, for testers' reports. Left out: more to build and support than it gives back; a tester's screenshot and project file are enough. No in-app reporting either (a shareholder phones or emails; the public uses GitHub's issues).
- **Pop-out windows for a second screen** (18 Dec 2026, on 0.9.90): benched after a trial that worked (`design-pop-out-windows.md`). Tiles already do the job and are steady, and can fill an ultrawide or a large display; a second window brings complexity and faults for little more. The effort goes into tiles.
- **Terminals with a diode, a resistor or an LED in them** (ruled 18 Dec 2026): no specialities of this sort; they cost support for very little use.
- **Terminals of four levels** (ruled 18 Dec 2026): out of scope; very hard to work with in a built panel. Two and three levels stay as they are, for their occasional use, with nothing more built for them: they're little used in control panels, more in industrial work and equipment built off site.
- **Mounting to an enclosure's frame** (ruled 18 Dec 2026): rail or parts fixed across it, or standing off a surface (E207, struck through). The frame makes the backplate smaller and is drawn in 3D, no more (E190).
- **3 and 4-wire terminals** (ruled 18 Dec 2026): not supported as such (E181, struck through).
- **Pluggable, mini, stud and marshalling terminals** (ruled 18 Dec 2026): not supported; rare in the panels Ferrule's for. Nor a fused terminal's fuse size and light, a clamp for a cable's screen, or a current transformer's terminal (E182 to E184, struck through).
- **Levels joined inside the block** (18 Dec 2026, as drafted): left out. The join wouldn't show on the drawing, and a jumper or two single terminals does it where it can be seen.
- ***Lit push button*'s list** (18 Dec 2026): offering only buttons that can be lit is right, and stays (E201 says why one's missing).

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
