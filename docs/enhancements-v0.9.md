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

  *Marked 22 Dec 2026, 23:31, for the ninth build, as a fix: no ruling needed. If it can't be made to fail in Chrome, it's tried in the built app's web view, where you saw it, before it's parked again with what was tried.*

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

## From 0.9.110

*Swept for consistency three times on 19 Dec 2026, E210 to E233 in the morning, all of it that afternoon and all of it again once the last was ruled, by running 0.9.110's own code where it could be, and reading it where it couldn't (E210, E214, E215, E223, E228): what that changed is marked* **From the sweep.**

*Logged 19 Dec 2026, from the morning after the build; E213 to E215 are from your `qa_notes`, written on 0.9.90 and checked against 0.9.110. E216 to E231 came up during the fresh-eyes review the same morning, and E232 and E233 from ruling on E227. E234 to E242 are from your QA of 0.9.110's build pack, that afternoon, E243 to E250 from your look at the review's panel, E251 to E254 from checking the pack against what's published on building panels, and E255 to E258 from your remarks on those. Planned as v0.9's seventh build in `design-v0.9.x6.md`, to be built on your word. Your QA of 0.9.110 is under way: what it finds goes on from E259, and into this build if it's there before it starts. Pointers are as read at 0.9.110. **Ruled** is your word; **as drafted** is a proposal of Claude's, to strike or change.*

- [x] **E210. *Opening…* while a project opens.** *Built: PR 557.* *Feature. `App.svelte` (`open()`), `Picker.svelte`, `layers.ts` (`Z.ask`).* *Your remark:* opening a large project leaves the app frozen on the projects page for a few seconds; mainly when it's made from an example. *Found:* the example isn't unpacked, it's drawn from scratch by its script on the server, wires routed and all. On 0.9.110 here: CP-02 6.1 s, KS-01 3.2, CP-01 2.8, DB-01 0.2; once made, one opens in half a second. All that while nothing says it's working, and nothing stops another being clicked. **Ruled 19 Dec 2026:** a notice over everything, *Opening (the project's name)…*, that takes the mouse and the keys until the project's open, so you know what's happening and nothing else can be started. The time itself is fine, and isn't to be worked on.
  - **It's up from the click, not from when the project starts to load:** for an example that's while it's made, which is nearly all of the wait (`example()` in `Picker.svelte` waits on the server before `open()` is called). *Making CP-02…* while it's made, then *Opening CP-02…*.
  - **As drafted:** it's on every way a project opens: the list, a file from elsewhere, one just made, an example, a copy, a restored one, the browser's back button, and another opened from inside a project.
  - It's drawn before the work begins, as the page can't draw once it has. A click or a key made while the page is held arrives after it, so the notice stays until those are past, and they do nothing.
  - Nothing on it moves or counts, as it would stick. There's no *Cancel*, and `Esc` does nothing.
  - If the project can't be opened, it goes and the reason is shown, as now.
  - *To look at once built:* CP-02 made from its link, with KS-01's link clicked twice and keys typed while it's made: one project's made and opened, and nothing else has happened. The same for one opened from the list.

- [x] **E211. Bun fixed at 1.5.0, and a check for a newer one, run by hand.** *Built: PR 552.* *Tweak. `package.json`, `.github/workflows/ci.yml` and `publish.yml` (seven `setup-bun` steps, none with a version), `docs/BUILDING.md` (it says CI uses the latest), the README (*developed with 1.4*).* *Found 19 Dec 2026:* Bun 1.5.0 came out at 22:12 on 18 Dec and the builds took it up at 22:16, part way through the sixth build, with nobody choosing it. 0.9.110 passed everything on it (2,753 tests, both smoke tests), but its Windows download went from 55 to 81 MB. **Ruled 19 Dec 2026:** fixed at 1.5.0, as 0.9.110 was built and tested with it, and a check run by hand, so a newer one is taken up when it's chosen.
  - **As drafted:** the version is written in one place, read by CI, the publish job and anyone building it; a build with another Bun says so.
  - ***`bun run bun:check`*** says which version is fixed, which is the newest, when that came out, and where its release notes are. It changes nothing and never fails a build. Each build's step 0 runs it and puts what it says in its report.
  - A newer one is taken up in a PR of its own, with the whole test run, both smoke tests and the download's size before and after.
  - **From the sweep:** It's said in the README (*developed with 1.4*) and `docs/BUILDING.md` (*tested with Bun 1.4, and CI uses the latest*) as well as the seven steps: all from the one place. A session that builds Ferrule checks its own first: the one here is 1.4.4.

- [x] **E212. The checks on a PR: fewer red runs that aren't faults.** *Built: PR 552.* *Tweak. `ci.yml`, `publish.yml`, `package.json` (`test`), `CLAUDE.md`.* *Found 19 Dec 2026, reading the sixth build's 54 runs:* three went red, none for a fault in Ferrule: one was refused Bun's download, and two were a new test running past 5 s. **Ruled 19 Dec 2026:**
  - **Bun's download is tried again** where it's refused, after a wait, before the run fails.
  - **An older run is stopped when the same PR gets a newer commit,** as what it's testing has been replaced. Only runs on one PR: never another PR's, `main`'s or the publish job's. Every PR still merges in order, on its newest commit's own run.
  - **A test is stopped at 30 s, not 5.** That limit is Bun's, there to stop a test that hangs, and says nothing of Ferrule's speed. v0.8 E234's own test does (a nudge on a full sheet under 400 ms), and isn't touched.
  - **Entries go up in a few PRs, by theme, not one a step:** one or two for a small build, about four for a big one. Each entry is a commit of its own in its PR, so one can still be taken out on its own, and the whole test run is done here once before each PR goes up.
  - **As drafted:** `main`'s run is looked at after each merge as well as the PR's, and a red one is in the build's report: two of the three were on `main`, and weren't said.
  - **From the sweep:** Keeping each entry's commit on `main` takes a merge commit, not a squash: the branch's rules allow one (checked). The release's change log finds a PR only by a squash's *(#n)*, so it's to read a merge commit's number too.

- [x] **E213. An earth bar isn't asked for a device.** *Built: PR 553.* *Tweak. `devicerows.ts` (its row), `DevicesView.svelte`, `PartPage.svelte`, `schedules.ts`, `checks.ts` (CK-19), v0.8 E149.* *Your remark:* it shouldn't really need a device, only for an earth bar of its own dimensions; our size is a good enough approximation, and having to specify one bogs the drafter down. Check already leaves it out; Design's *Parts* list still has it as *● none yet* and counts it under *No device*.
  - It's never counted as left to do. Its row says its size, worked out from its thread and ways as now, and a device can still be picked for one that's different: the device's size then governs (R46).
  - **As drafted:** the bill and the pack's pick list say it by its size, without *(no device picked)*.
  - **Ruled 19 Dec 2026:** the earth bar can have a device and is never checked for one, for a bar of a size of its own that overrides the one worked out.
  - A metal shelf was to go with it: it goes altogether, by E226.
  - **From the sweep:** Design's *No device* chip and Check's line (CK-19) count from one list, so what isn't counted in one isn't in the other. Today the chip counts earth bars and Check doesn't. The same goes for strips (E214) and sockets (E219).

- [x] **E214. A terminal strip isn't a thing that needs a device: its terminals do.** *Built: PR 553.* *Fix. `PartPage.svelte` (it reads the one device all the strip's terminals share), `checks.ts` (CK-19), v0.8 E316.* *Your remark:* *X3, no device yet, 25 terminals*: a strip asking for a device, which it probably shouldn't be. *Found:* it's wrong as well as odd. A strip's page says *no device yet* whenever its terminals aren't all the same device, so a finished strip of grey, blue and earth terminals says it: on 0.9.110, CP-01's X3 has a device on all 28 and its page says *28 terminals · no device yet*. Its list row is right.
  - A strip's page in *Parts* has no *Device* box. It says what its terminals are, a line a device with how many (*24 × …, 4 × …*), how many have none, and has *Terminals…*, which opens its window, the one place they're picked (R6).
  - That box goes for another reason: picking in it gives every terminal on the strip that one device, over those they have.
  - **As drafted:** in Check, a strip isn't one of CK-19's *things*, as terminals take and draw nothing. Terminals with no device are said by strip, as a line of information: *X3: 25 of 25 terminals have no device yet, so they're laid out and listed as generic ones*.

- [x] **E215. One zoom and place for every sheet.** *Built: PR 557.* *Tweak. `Canvas.svelte` (`viewKey`, `restoreView()`), SH-16, over v0.9 E120 in part.* *Your remark:* each sheet keeps a zoom of its own, which is confusing going from sheet to sheet: it should stay where it was on the one before, as it used to. Every sheet is one size, so the same place on each is what was asked for before E120. The panel's canvas keeps its own, which is what E120 was for: coming back from the panel at 11 % to a sheet miles away.
  - Going to a part (a link, Check's *Show*) centres it as now, and the next sheet is then at that place.
  - **As drafted:** each tile has its own, so two sheets side by side can be at different zooms.
  - *To look at once built:* zoomed in on the bottom right of one sheet, then through the next three: the same corner of each. To the panel and back: the sheet as it was left.

- [x] **E216. A motor is plant: the Motor part goes, and plant has a *Motor* mark.** *Built: PR 553.* *Feature, reversing v0.8 E106. `model.ts` (`PLANT_MARKS`, `FORMAT_VERSION`), `symbols.ts` (`motor`, `markPrims`), `sim.ts`, `supplies.ts`, `devicerows.ts` (*Motors*), `drives.ts`, `ga.ts`, `simpanel.ts`, `annotations.ts` (the legend), PT-14, DE-86 to DE-89.* *Your remark:* is the Motor part redundant? It's a kind of plant. *Found, drawing one for a drive:* the part has no earth terminal, so a drive's PE has nowhere to go; it isn't in Equipment, so nothing ties it to its drive or to the switch proving its flow; and it has no points, so no thermistor, run signal or interlock.
  - **Ruled:** a *Motor* mark for plant, and the Motor part out of the parts list.
  - **Ruled, as a rule (R51):** *anything outside the panel that draws power or is used by it is plant.* An air handling unit is plant though its feed is a power circuit: that's what lets it have its draw, its controls and its logic in one place. It goes in `rules.md` beside R7.
  - The mark is the part's own circle, *M* over *3~*, drawn on the box's edge as the others are. *Fan* and *Pump* are marks already, so the part's *Type* isn't missed.
  - Nothing is lost in Simulate or Check: a plant's power input with three Lines already draws on each, and is already checked for a line missing or two on one (v0.8 E124), by the same code as the motor's.
  - **Needed with it, found 19 Dec 2026:** a plant's power output of three Lines and no Neutral, a drive's *U V W*, feeds nothing in Simulate: its terminals light and the motor's wires stay dead (`compile` in `sim.ts` makes a source of its first Line only, and only where it has a return). Each of its Lines is to be a phase of one source while it's on.
  - The *Motors* group in Design's *Parts* goes with it, and *Motor* from what a device suits: a motor's device is a plant's. The file format moves on.
  - KS-01's motors become plant, each case kept with its finding. It's the only example that uses the part; BMS-01's fan motors are plant already.
  - **As drafted:** the view is the usual box with the mark on it. The other way is a motor of nothing but power drawn as the circle itself, its wires landing on it, as the part is now.
  - **Ruled:** a socket outlet and a transformer stay parts, as they never have controls on them. R51 says so.
  - **To look at with it:** a *Contact* operated by pressure, temperature, level or flow is a field switch drawn as a part, so by this rule it would be plant too.
  - **From the sweep:** **Simulate's *Watch* list keeps a motor's *Running*.** A Motor part there reads *Running* or *Off*; a plant's power input reads *Sees on* or *Sees off*. A plant marked *Motor*, *Fan* or *Pump* reads *Running* or *Off* for its power input.
  - **From the sweep:** **Check's *is drawn in the field but isn't plant* goes by R51.** Today it says it of a transformer, an earth, an earth block, a connector and a strip line as well as a socket. Sockets and transformers stay parts, and the other four are wiring, so none of the six is said. A contact, a push button, a selector, a coil, a lamp and a fuse in the field still are.
  - **From the sweep:** **A device of a kind that's gone isn't lost from the shared library,** which outlives any project: a motor's becomes a plant's, and a socket's (E219) or a shelf's (E226) stays there with no *Suits*, to be deleted by hand. *Motor*, *Socket outlet* and *Metal shelf* go from *Suits*, and their sizes from Panel's *Generic sizes*.
  - *To look at once built:* a drive as plant feeding a motor as plant: U, V, W and PE wired, the motor running in Simulate only while the drive's on. KS-01's motor cases.

- [x] **E217. A socket outlet for three phases, with an isolator or an RCD built in.** *Built: PR 553.* *Feature. `symbols.ts` (`socket`), `model.ts` (`FORMAT_VERSION`), `sim.ts` (`socket` in `compile`, its one Line), `drives.ts`, PT-10, DE-116, v0.8 E111.* *Your remark:* what about a three-phase option for a 60309 socket? *Found drawing a panel with one:* the part has L, N and E only, so a 32 A socket could only be drawn as a single-phase one.
  - *Phases* on the part, as the Motor part had: **Single** (L N E, as now) or **Three and neutral** (L1 L2 L3 N E), its terminals 3 units apart to line up under a breaker. *Earth from the top* still works. **As drafted:** a third choice, **Three** (L1 L2 L3 E), the four-pin one.
  - **As drafted, *Built in*:** *None* (to start), *Isolator*, *RCD* or *Isolator and RCD*. It's drawn inside the socket's box, ahead of its contacts, and worked in Simulate by a click: off or tripped, the socket's dead. No breaker built in; the panel's own does that.
  - Simulate and Check read it as any three-line load: on only with all its lines, what it allows for (E219) on each, each line on a different phase (v0.8 E124).
  - It's the same part as a 13 A socket (E219), with a *Type*, *13 A* (to start) or *Commando*, and its *Rating*, *16*, *32* or *63 A*. It has no device either. Changing *Phases* on a wired socket keeps the wires on the terminals that stay (DR-14).
  - **Ruled: a commando socket is field equipment.** It's drawn below the boundary, through the panel's terminals, with no 3D model, and it isn't fitted in the panel or on it. A 13 A socket in the panel stays as it is (E194).
  - Check doesn't say of a field socket that it isn't plant, by E216's line for all that R51 leaves as parts.
  - **From the sweep:** *Allow for (A)* starts at its *Rating* on a commando socket, as 13 A does on a 13 A one, and it's never offered in *Place parts…*, whichever side of the boundary it's drawn.
  - *To look at once built:* a 5-pin socket below the boundary, fed from a four-pole RCBO through five terminals, running in Simulate and stopped by one line lost, then by its isolator. Not offered in *Place parts…*. KS-01 gains the case.

- ~~**E218. An *External* tick for a part on a wall.**~~ *Not wanted: struck through, ruled 19 Dec 2026: the layout is there for the space inside, which nothing outside takes up; what goes through a wall (a filter fan, a beacon, a sounder on its threaded base) is a *Side* part with a cut-out already; and the commando socket that raised it is field equipment (E217).* *Feature. Your remarks, 19 Dec 2026.* The part stays on the wall it's on, with no new faces in any view; a tick flips it to the outer face in 3D.

- [x] **E219. A socket outlet has no device.** *Built: PR 553.* *Tweak, over v0.8 E111 and v0.9 E194. `symbols.ts` (`socket`), `devices.ts` (`socket`, `gangs`, `rcd`), `drives.ts`, `devicerows.ts`, `ga.ts` (its 45 × 90 to start), `sim.ts`, `supplies.ts`, `partmodels.ts` (`socketModel`), `schedules.ts`, PT-10, DE-86 to DE-89, DE-116, SM-20.* *Your remark:* we leave most things to be set, but a 13 A socket is always one of two sizes, by its gangs, and it's a standard size. A device for it is irrelevant: one gang or two, with an RCD or not. Most in a panel have one; a builder could protect it with an RCBO and fit a plain one, and the model should show that too. *Checked against makers' sheets:* metal-clad, 86 × 86 for one gang and 146 × 86 for two, with an RCD or without; only the box's depth varies, 43 to 51 mm.
  - **Ruled:** no device. What it is, is set on the part: ***Gangs***, *1* or *2* (2 to start), and ***Built in***, *None* or *RCD* (**as drafted,** *RCD* to start).
  - Its size is its gangs': 86 × 86 or 146 × 86, **as drafted** 50 deep, screwed to the backplate, a side or a door's inside. It's never counted as a thing with no device, in Design's *Parts*, *Place parts…* or Check (CK-19).
  - Its 3D model is E194's, one or two gangs, with its RCD's reset, flag and test or without, by the part's settings.
  - What its device said it takes and draws goes on the part: 230 V, and ***Allow for (A)***, **as drafted** 13 to start, its load in Simulate and against its supply.
  - The RCD is drawn in its box and worked in Simulate: tripped, it's dead (as E217's).
  - The bill and the pack's pick list say it in words: *Socket outlet, 13 A, 2 gang, with RCD*. There's no maker's part number for it.
  - **Ruled:** 13 A sockets that clip on a DIN rail aren't supported: they're not used in this market.
  - **From the sweep:** **It never goes through a side.** On the left or right side Check asks for a cut-out, as it did of a door switch and a light before v0.9 E209; on the top it doesn't. It's screwed down on any of them (E222).
  - **From the sweep:** Simulate doesn't count it among *loads with no device*, as what it allows for is on the part. Its generic size, *DIN socket outlet*, 45 × 90, goes.
  - *To look at once built:* each of the four, placed on the backplate and seen in 3D; CP-01's and CP-02's service sockets at their new size, with nothing to clash.

- [x] **E220. A breaker on the wrong line of the pan.** *Built: PR 554.* *Missing. `checks.ts` (beside CK-123), `pan.ts` (`panSeats`, each pole's line), `supplies.ts` (the line a terminal's on, as E124's check reads it), LA-97, DR-111, v0.9 E153.* *Found in the fresh-eyes review, 19 Dec 2026:* a breaker drawn on PAN_L1 was put on the pan's way 5 at L2. Check said nothing, and its sheet then printed *5L2* beside a wire from PAN_L1. A two-pole RCBO drawn on L2 and the neutral went on L2 and L3.
  - Check compares each pole on a way with the line it's drawn on, a switched line counting as the line it's switched from: *F3-11 is drawn on L1, and on PAN1 it's on 5L2*. A pole drawn on the neutral and sitting on any line is said the same way.
  - **As drafted:** it's an error, with *Show*. A pole not wired yet is passed over.
  - **As drafted:** placed or dropped near a way, a wired breaker goes to the nearest free pole of its own line, so the fault isn't made in the first place. A three-pole one is as now.
  - **From the sweep:** **A one-module RCBO can be put right.** Drawn with two poles, a line and the neutral, it takes as many poles of the way as its device is wide: 18 mm goes on one, and only its line is compared, its neutral going to its hole in the bar. One 36 mm wide covers two, and is said to be wrong. **As drafted:** with no device, a breaker or an RCBO with a pole on the neutral is taken as one module a line, as those made for boards are, or every one drawn would be an error with no way out of it.
  - **From the sweep:** A board of single-pole ways has no lines marked, so nothing's compared on it. KS-01's five breakers on PAN1 are all on the right line today.
  - *To look at once built:* the review's two cases, each said. A single-pole breaker dropped by each pole of a way in turn: always on its own line. KS-01 gains the case.

- [x] **E221. A plant's controls placed apart from its power.** *Built: PR 556.* *Fix. `ToDrawView.svelte` (`plantLeft`, `plantDone`, `panelLeft`), `Props.svelte` (*Shows*), DE-68, DE-72, DR-101, v0.8 E112.* *Found the same way:* with its Power drawn, *To draw* ticks a plant as drawn and has no button for the rest, so its Controls can't be put on another sheet. DE-72 says it can be placed again, and the code under it still does that (`startPlacing()`, `placePlantView()`): the button went when the *Plant* window did (v0.8 E262).
  - A plant with a section not drawn stays on the list with its red dot, saying which (*AHU-01: Power on sheet 2, Controls not drawn*), with *Place on sheet*, and counts as left. Field and panel plant alike.
  - **As drafted:** the view's Properties, where it says *Controls: not drawn yet*, has *Place…* beside it, and so has the plant's page in Design.
  - With it: `Ctrl+D` on a Power view gives a copy that draws the power again while its *Shows* says *Controls*. It draws what it says.
  - **From the sweep:** **Everywhere that says *not drawn* says which half.** Design's plant list and the plant's page go by whether it's on any sheet, as *To draw* does, and say nothing of a half. One reading for all three.
  - **From the sweep:** **Check says it too.** A plant on no sheet is a line of information, *in Design, not drawn yet (To draw)*; one with only its power drawn is said nowhere; a module with channels undrawn is a warning. The line is to cover the half: *AHU-01: its Controls aren't drawn yet (To draw)*.
  - *To look at once built:* an AHU's power on one sheet, then its controls from *To draw* on another: each prints where the other is, and only then is it ticked.

- [x] **E222. What's screwed to a side, the top or the bottom is in the build pack.** *Built: PR 554.* *Fix. `buildpack.ts` (`screwedOn()`), `ga.ts` (`placedAs()`, `partMounting()`), `checks.ts` (the mounting line), LA-75, v0.9 E209.* *Found the same way:* an enclosure light and a door switch on the top are on the pack's list of parts, and no step marks them out or fits them. Check says each *is screwed to the backplate, and its device isn't ticked Backplate*. *Cause:* a part whose device ticks only *Side*, with no cut-out, counts as neither through the sheet nor screwed to it.
  - **The pack goes by where a part is, not by what its device is ticked for;** the ticks are only what Check compares. On a side, the top, the bottom or an internal wall, a part that doesn't go through and is on no rail is screwed down there: marked out by its corners, and fitted in a step of its surface.
  - Check says where it is (*on the top*) and is content with *Side* ticked.
  - **From the sweep:** Tried with nine kinds of mounting on seven surfaces: a device ticked *Side*, *Door* or *DIN rail* alone is missing from the pack on the top and the bottom, and one ticked *Backplate* alone on the left side is marked twice, as a cut-out not set and by its corners. By place, each is marked once.
  - **From the sweep:** **What goes through is one rule for the sides, the top, the bottom and the walls:** a part with a cut-out does. On the left and right side, one without is asked for it, as now, but a door switch, a light, a socket (E219) and a generic part (E226), which are screwed down.
  - **From the sweep:** Check names the surface in each of its lines: *on the top*, *on the left side*, *on an internal wall*; a part ticked only *DIN rail* and on none says that, on any of them.
  - *To look at once built:* the review's light and door switch, each marked and fitted on the top, with no warning. The same on the left side. KS-01's pack gains the step.

- [x] **E223. A number box takes what's typed.** *Built: PR 557.* *Fix. `Props.svelte` (its number boxes, corrected at every key), DR-14.* *Found the same way:* a rail's *Length*, least 2 and most 150: typed *135* becomes 150, and *11* becomes 21, as the *1* is made a 2 before the next digit.
  - While it's being typed, a number under the least or over the most changes nothing. It's put to the least or the most when the box is left or on `Enter`, and the box then shows it.
  - In range, it still changes the drawing as it's typed, and scrolling in a box is as now. One undo step, as now.
  - *To look at once built:* a rail's *Length* typed 135, 11 and 10; a breaker's poles typed 9, then left.

- [x] **E224. The bill says what each thing is.** *Built: PR 553.* *Fix. `schedules.ts` (`gen:mcb` and its like), `devicerows.ts` (`partKind()`), `buildpack.ts` (its pick list), SC-8, LA-75.* *Found the same way:* an RCBO with no device is on the bill, the pack's lists and Design's *Parts* as a circuit breaker, one of *6 × MCB / breaker, per pole (no device picked)*, whatever each is.
  - A breaker, RCD or RCBO, motor protection breaker, isolator or fuse with no device is listed by its function, its poles and its typed rating, a line for each sort: *RCD / RCBO, 1 pole, C32A 30mA*; *Circuit breaker, 3 pole, C20A*; *(no device picked)* after it as now.
  - Design's *Parts* names an RCD or RCBO as that.
  - One with a device is listed by its device, as now.
  - **From the sweep:** **It's every part with no device, not only breakers.** The bill uses the name of a part's generic size. A lamp, a push button and a selector all come out as *Door device (22 mm)*, thirteen on one line in KS-01. A four-pole isolator is *1 × DIN isolator, per pole*. A terminal is *Terminal (each)*. Each is to be named for what it is as drawn: *Indicator lamp, green*; *Push button, NO*; *Selector, 3 position*; *Isolator, 4 pole, 63A*; *Fuse, 2A*; *Terminal*. Panel plant goes by its description. An overload relay is named too.
  - **From the sweep:** One function gives the name, read by the bill, the pack's pick list, *Place parts…* and Design's *Parts*. *Per pole*, *(each)* and *(22 mm)* stay in *Generic sizes*, where they're true.
  - *To look at once built:* the review's six, as five lines or six by what they are.

- [x] **E225. A part's device picked, or made, as it's drawn.** *Built: PR 557.* *Feature. `Props.svelte` (the *Device* line), `EditorView.svelte` (Draft's bar), `devicerows.ts` (`newDeviceFor()`), `drives.ts`, `DevicesWindow.svelte`, DE-86 to DE-88, DE-106, over v0.5 A70 and its *A part's device isn't shown in Draft*.* *Your remark:* good practice is to make the devices first, or to be offered one as a part's added in Draft, so the devices are built up as you go and typed once; can the Devices window be opened from a part's Properties and tiled beside the sheet? *Found:* it tiles already, but Draft has no way to it for a part with no device: no button on its bar, and *Go to device* only once there's one. A device is picked only in Design, as ruled 27 Nov 2026, before a device set what its part is (v0.8 E291).
  - **In Draft, a part that takes a device has a *Device* box at the top of its Properties:** the project's devices that suit it, *none yet*, and ***New…***. Several alike picked together are all given it. A plant view and a module view have it too.
  - ***New…* makes the device from the part as it's drawn** and gives it to it: its kind and size as now, and its poles, auxiliaries, positions, timing, colour and typed rating (the amps from *C20A*, the rest in *Prints*), or a plant's terminals. Nothing typed on the part is typed again: its name, maker, part number and true size are what's left. It opens in the Devices window, its name ready to type over.
  - **As drafted: where it has a device already, *New…* starts as a copy of that one,** with the part's own terminals or settings over it, its name to change. So a generic air handling unit with speed control added becomes a device of its own in one step, its maker, size and draw kept, and the next one like it is given that.
  - ***Devices*** is on Draft's bar, as it is on Design's and in Simulate.
  - **As drafted:** with the Devices window open, a part picked on the sheet shows its device in it, so the two work side by side.
  - Nothing pops up and nothing is asked when a part's placed. `Ctrl+D` copies a part with its device already, so a run of the same breaker needs it once.
  - Design's *Parts* stays, for giving one device to many. A device is still changed only in the Devices window (R12, R48).
  - **From the sweep:** **The box offers what Design's *Device* step does:** the project's devices that suit it and the library's (R12 already allows it), with what doesn't suit greyed and why. Two lists that differ would be a fault (R6).
  - **From the sweep:** ***New device* is one thing wherever it's pressed.** Design's *Parts*, its *Device* step and the Devices window start one with its kind and size alone; they start from the part as drawn too.
  - **From the sweep:** Shown on what takes a device: not on a rail, an earth, a link end, a socket (E219), or a contact or main contacts worked by a coil, whose device is the coil's.
  - *To look at once built:* the window tiled beside a sheet; a breaker drawn *C20A*, three-pole, and *New…*: its device has both. A second breaker given the same one. A plant with nine terminals and *New…*: its device has the nine.

- [x] **E226. What's purely physical is the generic part; the metal shelf goes.** *Built: PR 553.* *Tweak, reversing v0.9 E196. `shelf.ts` (gone), `ops.ts`, `ga.ts` (`SUITS`), `GaProps.svelte`, `partkeys.ts` (the tools), `buildpack.ts`, `panel3d.ts`, `partmodels.ts`, `model.ts` (`FORMAT_VERSION`), LA-9, LA-102.* *Your remarks:* a tray needn't be a part of its own: it can be a generic one mocked up in Panel and given the tray's sizes, as a grommet is made from a generic cut-out.
  - **Ruled, as a rule (R52):** *what's purely physical, such as a grommet, a tray or a bracket, is Panel's generic part, with its size and its cut-out; it's never a part or a device of its own.* It goes in `rules.md` beside R7.
  - The *Metal shelf* tool, its device and its model go. KS-01's shelf becomes a generic part.
  - **The generic part gets a *Depth*.** It has a width, a height and a cut-out today, so a tray's reach can't be given, and 3D draws it dashed at a guess.
  - **As drafted:** *Stands on* stays, in a part's Properties, and lists the generic parts on its backplate: without it, the pack marks out a UPS as screwed down.
  - **As drafted:** the tool is called ***Generic part***, not *Device (no schematic part)*, as *device* now means the real kit in the Devices window.
  - **From the sweep:** **What stands on it stands on its top edge.** On the metal shelf it stood inside the L, on the tray at its foot; a generic part is a plain block. So a tray is drawn as high as its tray is thick, not as its upright is.
  - **From the sweep:** **On a side it's screwed down unless it has a cut-out** (E222). Today a bracket there is *has no cut-out set: give its device a cut-out*, when it has no device to give one to. On the door's front it's still asked, as *set its cut-out*.
  - **From the sweep:** Its *Depth* is read wherever a device's is: in 3D, in Check's parts that meet, and against the enclosure's depth, behind the door where it's on one. Empty, it's passed over, as now.
  - *To look at once built:* a tray, 250 wide, 20 high and 150 deep, with a UPS standing on it, in 3D, on the bill by its name, and in the pack. A bracket on the left side: screwed down, and not asked for a cut-out.

- [x] **E227. A controller or module view lands with every channel not drawn yet.** *Built: PR 556.* *Fix, reversing v0.8 E61 for modules and v0.8 E94 in part. `Canvas.svelte` (it places every module view with no channels), `placing.ts` (what follows the pointer), `ops.ts` (`placePlantView()`, `duplicateElements()`, `setViewChannels()`), `modules.ts` (`firstFreeChannel()`, `channelsFree()`, `plantDrawnOnce()`), `Props.svelte` (*Channels*), `ToDrawView.svelte` (its counts), `mcp-tools.ts`, `ks01.ts`, DE-72, DR-75, CK-78.* *Found in the fresh-eyes review, 19 Dec 2026:* placed from *To draw*, a controller follows the pointer with all 20 terminals and their labels, and lands as an empty box, *Channels: None: blank*. A view started blank by your rulings of 2 and 4 Dec (E61, E94), so as not to show a terminal drawn already; since E94 no two views can.
  - **Ruled 19 Dec 2026: it's drawn full and dialled back,** where it was drawn blank and dialled up. A view lands with every channel no other view has: a 16-way module's first with IO1–IO16; that dialled back to 8, the next lands with IO9–IO16. Where the channels free are in the middle (the first view dialled back to 4, the second from 9), it lands with those, IO5–IO8. Plant placed a section at a time is the same already (v0.8 E112).
  - **Ruled: with every channel drawn, no more views are placed,** so there's never a blank one on a sheet to wonder at. Placing, `Ctrl+D`, pasting (E230) and Claude's tool are all refused, and it says where they are and what to do, as plant's does: *A16-7 is all drawn: IO1–IO8 on 16-7, IO9–IO16 on 17-7. Lower a view's Channels to free some*. Copied with other things, they're copied and it's left out.
  - **So *None: blank* goes from *Channels*,** which starts at 1. A view that isn't wanted is deleted, and its channels are free.
  - What follows the pointer is what lands, always.
  - **No blank view is left at all.** The one way there'd still be to one, a module changed for one with fewer channels, is E232's: its terminals stay, crossed out. Check's line for a blank view (CK-78) goes with it.
  - A module with no channels (a host) lands with all its terminals, as now, and once.
  - **As drafted:** where what's left is wider than the sheet, as many as fit, from the first. A 16-way takes 88 of the sheet's 150 units, 44 dialled back to 8.
  - ***To draw* counts a module as left while it has a channel on no sheet,** as E221 does for plant: its heading said *0 of 1 left* over a row with a red dot, *Supply1–AO2 not drawn*.
  - **From the sweep:** The same goes for a sheet duplicated and a template placed (E230): a module all drawn is left out and said, where a sheet duplicated today shows its channels twice.
  - *To look at once built:* a 16-way placed: 16. Dialled back to 8, *Place another view*: IO9–IO16, with nothing to set. Then `Ctrl+D` on either: refused, saying where they are. The first dialled back to 4, and `Ctrl+D` again: IO5–IO8.

- [x] **E228. Several wires changed together.** *Built: PR 557.* *Missing. `Props.svelte` (several things selected), `colourask.ts`, `ops.ts` (`setWireColour()` and `setWireKind()` take several already; `setConductorSize()`, `setConductorCable()`), DR-23.* *Found the same way:* 17 wires from a controller, which take no colour as they're on no supply. Check says so of each, and with all 17 picked, Properties says *0 elements, 17 wires selected* and offers nothing.
  - With two or more wires picked, Properties has ***Core colour***, ***Size***, ***Cable*** and ***Kind***, each the box one wire has. Where they differ it says *(mixed)*, and changing it sets them all, in one undo step.
  - A size and a cable are the whole wire's, as for one, so a wire picked by two of its legs is set once.
  - A colour asks what it asks of one wire, once for them all. An incoming supply's field core keeps its *Kind*.
  - With parts picked as well, the wires' boxes are under the parts' own. It said nothing of the wires.
  - **Not offered together:** a wire's number, its place and what's shown. *Reset wire routes* stays.
  - *To look at once built:* a box dragged round the review's 17, given a colour once: all have it, Check's sixteen lines are gone, and one `Ctrl+Z` takes it off.

- [x] **E229. A part found by what it's used as.** *Built: PR 557.* *Fix. `Palette.svelte` (it looks in the part's name, group and key only), `partkeys.ts`, DR-2.* *Found the same way:* *breaker*, *relay*, *switch*, *RCD*, *light*, *heater* and *pan* each answer *No part matches*, though all but the last two are there under another name.
  - It looks in what a part can be set to as well (*Circuit breaker / MCB*, *RCD / RCBO*, *Timer*, *Selector*, *Level*), and a short list of everyday words a part: *light* for a lamp, *switch* for an isolator, a selector and a contact, *relay* for a coil.
  - **As drafted:** found by a use, it's listed with it, *Isolator / MCB / contactor: RCD / RCBO*, and is placed as that.
  - **What isn't on the list says where it is,** needed all the more as the Motor part goes (E216): *motor*, *fan*, *pump*, *heater* and the like, *It's plant: New plant…*; *pan*, *DIN rail* and *trunking*, *It's placed in Panel*.
  - The same box in Annotate works the same way.
  - **From the sweep:** **Only settings that say what a part is are looked in:** its function, its type, its head, what works it. Colours and text sizes aren't, or *earth* finds a power rail (*green-yellow (earth)*) and *title* finds six tables (*Title (5 mm)*).
  - **From the sweep:** A part whose own name matches comes first, so `Enter` still picks it.
  - **From the sweep:** Forty words tried: ten find the right thing today. The everyday ones to add: *light*, *beacon* and *sounder* for a lamp; *switch*; *thermostat* for a contact worked by temperature; *e-stop*; *ground*; *note* for a text. *Power supply*, *valve* and *damper* are plant, with *motor* and the rest.
  - *To look at once built:* the seven words above, each finding its part or where it is. *rcbo* and `Enter`, then a click: an RCBO.

- [x] **E230. Copy and paste, between sheets too.** *Built: PR 557.* *Missing. `EditorView.svelte` (its keys and `onpaste`), `ops.ts` (`duplicateElements()`), `keys.ts`, DR-10, AN-12, LA-49, R41.* *Found the same way:* five rails picked for the next sheet, `Ctrl+C`, `Ctrl+V`: nothing, and nothing said. `Ctrl+V` only takes a picture.
  - `Ctrl+C` copies what's picked, in Draft and Annotate, and `Ctrl+V` puts it on the open sheet, picked. **As drafted:** on another sheet it lands where it stood on its own, so rails line up from sheet to sheet; on the same one, 4 units to the right, as `Ctrl+D`.
  - **The wires between what's copied come with it.** `Ctrl+D` leaves them behind, and is to bring them too. A wire to something not copied is left out.
  - Otherwise it's `Ctrl+D`'s: a new tag and new wire numbers, its device kept, plant drawn once, and a module's copy showing the channels not drawn yet (E227). A contact copied with its coil is worked by the copy's; copied without it, it's blank.
  - In Panel, what `Ctrl+D` copies (a rail, trunking, a label plate, a dimension, an earth bar) goes from one surface to another the same way.
  - Whichever was copied last is pasted, a picture or parts. **What can't be pasted says why:** plant or a module all drawn already, the wrong kind of sheet, or Simulate on.
  - **As drafted:** no *Cut*, as a part pasted has a new tag, and only inside the one project: a template carries things between projects.
  - **From the sweep:** **One way of copying for all four:** `Ctrl+C` and `Ctrl+V`, `Ctrl+D`, a sheet duplicated and a template. Tried with the same seven parts, the three there are now each do it differently: `Ctrl+D` drops the wires and lets every contact go; a sheet duplicated keeps the wires and lets every contact go; a template keeps both.
  - **Ruled 19 Dec 2026: a contact copied without its coil comes out blank,** to be set up. *Your reason:* left on the coil it was on, it may be set to something unintended, with nothing to say so, as everything about it is in order. So **a copy keeps what it is, and never what it was joined to outside the copy:** its device, its strip, its supply and its settings stay; a coil, a button or a link end's partner that wasn't copied with it goes. Copied with it, it's joined to the copy's.
  - A blank contact prints *K?* and Check warns that it *isn't driven by a coil* (CK-2, checked). **As drafted, added with it:** a contactor's main contacts on no coil say nothing today, and once renumbered they look finished: a line of information, *Q2-30's main contacts aren't worked by a coil*. It isn't a warning, as a contactor may be drawn without its coil (v0.8). No example has one.
  - **As drafted: a template keeps its own rule** (v0.4.x T6): a contact whose coil isn't in it stays on that coil where it's in the project, a fire alarm relay's say. It lists each one when it's placed, to be clicked and checked, so it isn't done unseen. Wires come with all four.
  - **From the sweep:** **Mended in all of them:** a lit push button's lamp, copied, is put in the **original's** button, so it has two; it's to be in the copy's, or in none. A wire's *Size* and *Cable* are lost. A jumper across copied terminals isn't copied, and is to be, as a wire is (v0.9 E152).
  - **From the sweep:** **A sheet duplicated leaves out what's drawn already,** as `Ctrl+D` does. Today it draws its controller's view and every plant on it a second time, all their terminals, against *plant is drawn once* (v0.8 E88), and Check says so a terminal at a time: CP-02's sheet 16, its controller and eight plant. They're left out with their wires, and it says which: *A16-7 and 8 plant are drawn already: left out of the copy*. A template placed for plant that's drawn already leaves views with no terminals on them today; it does the same.
  - **From the sweep:** **Mended in `Ctrl+D` and a sheet duplicated:** a part with a fixed tag is copied still fixed and with no tag, so it stays *?* and Renumber passes it by. The copy's is freed, as a template's is.
  - *To look at once built:* the review's five rails onto sheet 2, in line with sheet 1's. A start and stop circuit with its coil and contact copied: wired, newly tagged, and worked by its own coil in Simulate. One contact of it copied alone: *K?*, and said by Check.

- [x] **E231. A layout view fits when the enclosure's size has changed.** *Built: PR 554.* *Fix, over v0.5 A60 in part. `ops.ts` (`setPanelSize()`, `syncPanel()`), `ga.ts` (`fitScale()`, `viewScales()`), LA-76, LA-83.* *Found the same way:* the backplate's view came in at *1:6.1 (its own)* and ran through the title block, and the top's ran off the sheet. *Cause:* a surface's own scale is worked out when it's made and never again: a panel begun at 600 × 800 and made 800 × 1000 keeps 1:6.1 where it needs 1:7.6, and its top 1:2.5 where it needs 1:3.4.
  - A surface's *Scale on paper* is worked out again whenever its size changes, if it was the one worked out before. One typed by hand stays as typed.
  - A view already on a sheet at its surface's own scale goes with it. One given a scale from the list keeps it.
  - It's one undo step with the change of size.
  - **From the sweep:** **A view's frame goes with it.** A view placed at 600 × 800 keeps a frame of that size when the panel's made 800 × 1000: nothing sizes it again but a change of its own *Scale*.
  - **From the sweep:** **Backplates split from one keep one scale between them,** the whole front's, as they do now: each by its own size would put two halves of one plate on a sheet at two scales. The sides, the top, the bottom and the walls go by their own.
  - *To look at once built:* a new panel made 800 × 1000 × 300, each surface then placed on a sheet: all inside the border. One placed first, then the panel made bigger: still inside. One typed at 1:10: still 1:10.

- [x] **E232. A terminal no longer on its module is crossed out where it's drawn, and its wires stay.** *Built: PR 556.* *Feature, over v0.8 E76 for modules and plant. `ops.ts` (`syncPlantViews()`, which drops them), `modules.ts` (`tidyRuns()`), `symbols.ts` (the view's terminals), `Canvas.svelte` (v0.8 E98's X), `Props.svelte`, `checks.ts` (CK-78's place; `deviceDiffersChecks()`), `model.ts` (`FORMAT_VERSION`), `ks01.ts`, DR-65, DR-75, SM-33, CK-90, R48.* *Your remark, 19 Dec 2026, on E227's last blank view:* better a red X over those terminals, saying when you hover on one that it isn't on the module, so you can see they're stale. *Found, trying it on CP-02:* A16-7 made an 8-way from a 16: its view on sheet 17 goes blank **and the 9 wires on it are deleted**. *Generate* asks first; Check says only that the view shows no channels. Plant is the same: one cut from 8 terminals to 2 loses six wires, and Check says nothing at all.
  - **It's drawn where it was,** its box, its number and its id, with a red X over it. Hovering on it says *13 isn't on A16-7 any more*. The channels still there are as they were, on the same view or another.
  - **Ruled 19 Dec 2026: its wires stay on it,** for a module and for plant, as either can be changed in Design with its sheet out of sight. They're moved to the right terminal one at a time (E233), where today they're gone and the sheet's drawn again. No new wire starts or ends on it.
  - A part changed on its sheet keeps its wires already, since v0.8 E366: a breaker taken from three poles to two leaves the third wire with a free end, struck through, and Check says so. Modules and plant were left as E76 had them, and this is the rest of it. A view's *Channels* dialled back and a plant view's *Shows* still take their wires.
  - **R48's words are put right with it:** it says *a wire on a terminal that goes taken with it*, which v0.8 E366 changed for parts three days later.
  - **As drafted: Check says where plant's terminals aren't its device's, as information and not a warning.** *Your remark, 19 Dec 2026:* it can be meant: an air handling unit's device is a generic fault and enable, and one unit has speed control as well, so the plant has terminals its device hasn't; but they'd end up the same, as you'd set the device up as the plant is. So it's one line a plant, which the Check button doesn't count and *Hide info* hides: *AHU-01: 5 and 6 aren't on its device, AHU generic*, or *its device, …, has 3 and 4 as well*. A breaker drawn with the wrong poles stays a warning (CK-90), as its poles are what it is.
    - It goes by the terminals' numbers alone. A terminal's id, group or order reading otherwise is said on the plant's page in Design, as now, and not in Check.
    - *Found:* Check says nothing of it today: a plant's device changed from four terminals to two is said only on that page. Nothing's changed by itself; *Take the device's* does it, and what goes is crossed out with its wires kept.
  - **It's live again if the module has that terminal again,** so a swap made by mistake is put right by swapping back, its wires in place.
  - Its view's Properties says how many have gone and how many are wired, with ***Take them off***, which takes them and their wires in one undo step.
  - **Check says it once a view,** a warning with *Show*, in place of CK-78: *Sheet 17: 12 terminals of A16-7 aren't on it any more, 9 wires still on them*.
  - **As drafted:** the X prints, so a sheet with one can't go out looking right.
  - In Simulate it's dead, and so is what's wired to it. It's no channel: not in *Channels*, *To draw*'s count or Controller.
  - *Generate*'s question goes, as nothing's lost by it now.
  - *To look at once built:* CP-02's A16-7 made an 8-way: sheet 17 with 12 crossed terminals and its 9 wires, and one line in Check. Made a 16-way again: as it was. KS-01, sheet 5: its blank view becomes this, with a wire on one.

- [x] **E233. A wire's end is picked up and dropped on another terminal.** *Built: PR 556.* *Missing, and a fix. `Canvas.svelte` (its press on a wire, and a link end's drag), `ops.ts` (`connect()`, what it refuses), `keys.ts`, `wires.ts`, DR-11, DR-14, DR-22, DR-40, v0.8 E366, E367.* *Your remark, 19 Dec 2026:* a wire left with a loose end is there to be picked up by that end and dropped on a new terminal; if it can't be, is it worth keeping, or should it just go? *Found, trying it in 0.9.110 with a breaker taken from three poles to two:* it can't be, any way there is.
  - **The loose end drags, and lands on a terminal as if it were joined, and isn't.** It's a link end lying on top of the terminal, with the wire drawn right up to it. Only Check's *a link end isn't linked to another* says otherwise.
  - A new wire drawn from the terminal to the loose end is refused: *A link end is the end of one wire: tee into the wire instead*.
  - A wired end dragged from its terminal takes the whole part with it.
  - **A loose end dropped on a terminal joins it.** The link end goes, and the wire is on the terminal. It's the same wire: its number, its size, its cable and a colour set by hand are kept, and a colour it takes from its supply is worked out again.
  - **As drafted: a picked wire shows a small square at each end,** and dragging one moves that end to another terminal. Dropped on bare paper, it's left loose. Only a picked wire has them, so a drag on a part still moves the part. The terminal it would land on lights up as it does when a wire's drawn.
  - What a drawn wire can't do, this can't: a second wire between the same two terminals, or a terminal to itself. It says why, and the end goes back where it was.
  - **As drafted:** dropped on a wire, it makes a tee, as drawing one there does. A link end paired with another sheet's isn't joined to a terminal, as that would break the pair: it says so, and moves as now.
  - E232's crossed terminals are what this is for: their wires are dragged off them one at a time.
  - `Esc` while dragging puts it back. Each move is one undo step.
  - **From the sweep:** The same for any end a wire can have: on a rail or a block it lands where it's dropped along it, as a drawn wire does, and an end at a tee leaves the tee.
  - *To look at once built:* the review's breaker taken to two poles, and its third wire dragged to another: joined, its number kept, and Simulate running through it. A wire dragged off one terminal to the next. One dropped on bare paper, then picked up again.

- [x] **E234. *What the marks mean* is the *Legend*.** *Built: PR 555.* *Tweak. `buildpack.ts`, `PackPrint.svelte`, LA-75, v0.9 E173.* *Your remark, 19 Dec 2026, testing 0.9.110's build pack:* call it a glossary or a legend. **As drafted:** *Legend*, as the drawings have a symbol legend, with its two lists *Marks* and *Abbreviations*; and the small *Key* on each page is *Legend* too, so there's one word for it.

- [x] **E235. One list at the front of the pack, with boxes to tick.** *Built: PR 555.* *Tweak, over v0.9 E10, E19 and E106. `buildpack.ts` (`pagesOf()`'s *Build inventory* and *Checklist*), `PackPrint.svelte`, `schedules.ts`, LA-75. Sketch: `mockups\e235-build-inventory.png`.* *Your remarks:* the quantity in the cut list is easy to miss: say *2 × 710*, not a length and then how many; it needs boxes to tick as pieces are cut; the inventory and the checklist hold much the same, so what's each for, and should they be one; and the checklist has nowhere to check anything. *Found:* the inventory is what to get before starting (the cut list, the fixings, the parts with their maker and part number), the checklist what to count at the end (the holes, the same parts with their tags). The parts are the same list twice, one with the maker and one with the tags.
  - **The *Checklist* goes.** *Build inventory* has the lot: *Cut to length*, *Fixings*, and *Parts to fit* with maker and part number **and** tags. What's been done is ticked where it's done (E236), holes with it.
  - **How many comes first, beside what it is:** *2 × 710 mm*, *37 × self-drilling screw*, *38 × Terminal*, larger than the rest in the cut list.
  - **A box a piece in the cut list,** by its number: *☐ 1  ☐ 2*. The number is written on the piece, as its step and its marks go by it. A box a line, *Got*, on the fixings and the parts.
  - **Rail, trunking and earth bars are in *Cut to length* alone,** with their metres in all. They're in *Parts to fit* as well today, by the metre; KS-01 has its rail there four times.
  - **The same thing is one line.** CP-02 has four lines of the one DI module, a tag each.
  - Parts are named as E224 has it. *DIN isolator, per pole (no device picked)*, which you asked about, is the name of a size Ferrule uses where no device is picked, so much a pole: it's *Isolator, 4 pole, 63A*, with *no device picked* under *Maker and part number*.
  - *To look at once built:* the review's pack beside its sketch. KS-01's and CP-02's: nothing twice, and every part in a step.

- [x] **E236. A box to tick by everything the pack says to do.** *Built: PR 555.* *Feature. `PackPrint.svelte`, `buildpack.ts`, LA-75. Sketch: `mockups\e242-mark-out-page.png`.* *Your remarks:* a box by each mark, when marking out and when drilling, and by each piece when mounting, so you know where you'd got to when you come back from lunch.
  - A *Done* box starts each row of every step: marking out, drilling, cutting out, screwing down, rail and trunking, label plates, what goes on a rail, on a pan and on a door, and a terminal strip's pieces.
  - A row on two pages has a box on each: marked is one job and drilled another.
  - It's 3 mm, big enough for a pen, so a list's rows are a little further apart. One that no longer fits goes on to a page more, not smaller. A 1000 × 1800 backplate's has room: E242 makes its 73 rows 19.
  - *To look at once built:* KS-01's whole pack: no step without them, and how many pages it adds.

- ~~**E237. Rail and trunking: where each screw goes along the piece.**~~ *Not wanted: struck through, ruled 19 Dec 2026, for E242: marking out every hole, drilling them all and then lining each piece up to them is three jobs where there should be one, and wouldn't be used.* *Missing. `buildpack.ts` (the rail and trunking steps), `PackPrint.svelte`, LA-75, over v0.9 E168. Sketch: `mockups\e237-rail-and-trunking-page.png`.* *Your remarks:* the screw holes are on the mounting step now, with no measurements, so where another hole's nearby you can't tell which is yours; and the builder isn't told how far along the trunking to drill it to line up with the plate.
  - **Each piece is drawn in the step's list as a bar, with its holes measured from one end,** *20, 188, 355, 523, 690*. From its left end; an upright one from its top. **Trunking is drilled there at the bench, unless it has a slot there already:** it comes with holes, but makers put them where they like and many don't say where, and it's plastic. A rail's meet its slots (E240).
  - **Ruled 19 Dec 2026: the pilots stay,** drilled in the plate first. The piece is offered up, a screw pushed through it into each pilot and run most of the way in, then it's lined up and tightened.
  - **Each hole has the letter it was marked and drilled by** (v0.9 E171), on the bar and on the plate: *A, B, C, AG, AH* for trunking 1. That says which hole is whose.
  - The figures are the plate's own, less where the piece starts, so the two agree to the millimetre after rounding.
  - The same on a side, the door's inside and an internal wall, where the holes are for studs or bolts, and for a pan assembly's four.
  - *To look at once built:* the review's step 6 beside its sketch. Trunking on KS-01's wall and the door's inside. A 1000 × 1800 panel, its uprights 1660 mm with nine holes each (`mockups\e237-e240-large-panel-trunking.png`).

- [x] **E238. What goes on a rail: how far along.** *Built: PR 555.* *Missing. `buildpack.ts` (the rail steps), `PackPrint.svelte`, LA-75. Sketch: `mockups\e238-on-a-rail-page.png`.* *Your remark:* things on a rail have a place along it, say 50 mm from the end: should that be dimensioned?
  - **Each part's left edge from the rail's left end,** in the list, *From the rail's left end: 20 mm*; on an upright rail, its top from the rail's top. All from the one end, not from part to part, so an error doesn't add up.
  - **The rail is drawn larger across the page's foot, its parts on it,** as a terminal strip is already (v0.9 E73), with the same figures along it, at most half size. The first sketch has it at the left; `mockups\e238-e241-whole-rail-page.png` is how it's to be.
  - **Parts that touch are measured once,** at the first of them; the rest say *touching the last*. Twenty-four relays side by side have no room for a figure each, and don't need one.
  - A terminal strip says where it starts. A part on a pan has its way and needs none.
  - *To look at once built:* the review's rail 7 (20 and 105 mm). CP-02's rail 2, full from end to end.

- [x] **E239. *Where you are* says where you are.** *Built: PR 555.* *Tweak. `PackPrint.svelte`, `buildpack.ts`, LA-75, over v0.9 E172. Sketch: `mockups\e242-mark-out-page.png`.* *Your remark:* with one backplate it's a plain blue square, and could be the door as easily as the plate unless you look at the top left. *Found:* so it is: a panel with one door and one plate has the same picture for the door, the door's inside and the plate.
  - **The piece's name is written on it:** *BACKPLATE*, *DOOR*, *INSIDE THE DOOR*, *LEFT SIDE*; beside it where it doesn't fit.
  - **Each looks like what it is:** the plate set in from the enclosure's edge; the door with its handle and hinges, and from inside the other way round.
  - **As drafted:** the step's title says it as well: *Step 1 · Mark out the backplate*, *Step 2 · Rail and trunking on the backplate*. It's in small type under the title today.
  - *To look at once built:* the review's pack and KS-01's, which has two plates, a door and a wall.

- ~~**E240. A rail's screws go where it has slots.**~~ *Not wanted: struck through, ruled 19 Dec 2026, for E242: the screws go through whatever slots a piece has, so nothing needs to know where they are.* *Fix. `ga.ts` (`fixingsAlong()`, `RAIL_SLOT`), `model.ts` (`layoutRules`, `FORMAT_VERSION`), `PanelWindow.svelte` (*Rules of thumb*), `buildpack.ts`, LA-69, LA-75, v0.9 E10.* *Found on your remarks for E237:* a rail's slots are 18 mm long, every 25 mm, and its fixings are spread evenly between its ends, whatever its slots. On a 690 mm rail they're at 20, 183, 345, 508 and 670, and 183 and 508 are in the metal between two slots: the pilot's in the plate, and nothing in the rail to put a screw through.
  - **Ruled 19 Dec 2026: they're to line up,** as rail comes with slots and the screw goes through one into the pilot.
  - **A rail's fixings are a whole number of slots apart,** the first 20 mm in, the last at least 20 mm from the other end, and none further apart than *Fixing spacing*: 20, 170, 345, 520 and 670 on that one.
  - **As drafted, its step says where to cut it:** *cut so a slot is 20 mm in from its left end*. Where it isn't, the rail goes up to 12 mm along for its slots to line up.
  - **As drafted, *Rail slots every* in *Rules of thumb*,** 25 mm to start, as some makers' are every 36.
  - A rail's slots are drawn where its fixings take them to be, on its layout and in 3D. They're centred on its length today, so on most they move a few millimetres.
  - **Not trunking.** *Your remark:* its slots most likely aren't standard, and a popular one's sheet says it has mounting holes and not where. One make's are every 25 mm; nothing's to be built on that. Its fixings stay evenly spread, along its middle, and it's drilled to them (E237).
  - *To look at once built:* every rail on the examples: each fixing in a slot, as a test. One rail set to 36.

- [x] **E241. A whole rail on a page.** *Built: PR 555.* *Tweak, over v0.9 E22 in part. `buildpack.ts` (`stepsOf()`, `PACK_STEP_MAX`), `PackPrint.svelte`, LA-75. Sketch: `mockups\e238-e241-whole-rail-page.png`.* *Your question, 19 Dec 2026:* do the sketches work on a large backplate, 1000 × 1800 say? *Found, trying one in 0.9.110:* marking out does, at about 1:11 with 73 marks on a page. What goes on the rails doesn't: it's four parts a page, as ruled in E22 (*more gets overwhelming*), so a full one's eight rails take 48 pages of its 62, most of each page empty.
  - **Ruled 19 Dec 2026: what goes on one rail is one step, on one page,** as nothing on it overlaps and it has no order to go on in: it can all go on in one go. Up to 24 parts, in order from its left end; more carry on to the next. The boxes say where you've got to and the rail at the foot shows them all, which is what four a page was for. That panel's pack goes from 62 pages to about 22, CP-02's from 69 to about 51, CP-01's from 44 to about 36.
  - The plate is drawn small beside the list, with the rail it's on picked out.
  - **From the sweep:** a terminal strip on the rail is one line there, at its place, and keeps its own pages for building it up (v0.9 E73), which follow its rail's. Today a strip splits its rail's parts into steps before it and after it: CP-02's rail 2 is three runs of pages for that.
  - Four a step stays for everything else: a door's parts, its plates, what's screwed down, and a pan's ways. Rail and trunking is E242's.
  - *To look at once built:* CP-02's rail 2, 24 parts in seven steps today. A panel of 1000 × 1800 with eight full rails.

- [x] **E242. Rail and trunking: a centre line for each piece, fitted in the order they butt up.** *Built: PR 555.* *Feature, in place of E237 and E240. `buildpack.ts` (`marksOf()`, the rail and trunking steps, `drillsOf()`, `fixingsCount()`), `schedules.ts` (`cutPieces()`), `PackPrint.svelte`, `model.ts` (`layoutRules`, `FORMAT_VERSION`), `PanelWindow.svelte`, LA-9, LA-75, LA-97, over v0.9 E10, E22, E85, E166, E167 and E168, each in part. Sketches: `mockups\e242-mark-out-page.png`, `e242-rail-and-trunking-page.png`, and a 1000 × 1800 panel's two, `e242-large-panel-pages.png`.* *Your remarks, 19 Dec 2026:* mark out, pre-drill, then screw is three steps just to mount a rail, and may not line up at the end of it; if a part of the pack won't be used it's noise, and once one part is skipped it all starts to become pointless. *Found:* the review's small panel spends eight of its 19 pages on it, for 37 holes.
  - **Ruled: each piece has a centre line to draw, running past both its ends,** in place of its holes. The piece is laid on it: the line shows through its slots and past its ends.
  - **Ruled: a tick at both ends,** where the piece starts and where it stops: *590 down, 60 to 450 across*. Two pieces on the one line have their own ticks along it.
  - **Each place keeps one check figure, in brackets, from the opposite edge** (v0.9 E171; asked 19 Dec 2026, as the first sketch had lost them): a line's is its centre line's, *590 (360) down*; an outline's is its far edge's, *80 to 551 (399) down*. It shows a misread before anything's drilled, and a plate that isn't the size it was drawn. **As drafted, a line's two ends have none:** its piece is cut to length already, so a tick that's wrong shows when the piece is laid on it. Holes and cut-outs keep theirs both ways, as now. The *Legend* says what the brackets are.
  - **Ruled: they go on in order,** as one piece of trunking butts up to another, and takes its place from that one's edge: a long upright first, then what runs off it. A piece goes on after any it butts up to: its end within 1 mm of the other's side or end. **As drafted,** of those free to go on, the longest is first, then top to bottom and left to right. Where each of a ring waits on the next, the longest goes first. Then the rails, top to bottom, as now.
  - **As drafted: their numbers are that order,** in the cut list, on the marking-out page and on the step: 1 is cut, marked and fitted first. They're numbered down the page today, whatever butts up to what.
  - **As drafted, the step says what each butts up to:** *1, at its top*; *3 and 4*. Only what's on already is named.
  - **Ruled: mounting is one step,** *Rail and trunking on the backplate*. The pack gives the markings; how it's drilled is the builder's. Most would hold a piece there, mark it through its slots, take it off and drill, as drilling through thin trunking can damage it. So the pack doesn't mark, drill or say a pilot for rail and trunking, and it has no page of its own for drilling them.
  - Each has its length and **how many screws,** counted as now (*Fixing spacing*, *End inset*), and not where they go. One line at the foot: *Self-drilling screws, through its own slots, spread about evenly. Slots off centre or none: mark the middle of the piece at each end, and line those up.*
  - **As drafted: all of a surface's rail and trunking is on the one page,** not four a step: a large backplate's 19 pieces fit, marked out and mounted on a page each. More carry on to the next.
  - **As drafted: the same on a side, the door's inside and an internal wall,** where they're fixed by studs or bolts: the line in place of the corner marks and the studs' places, which would have to meet slots just the same. Its foot says *Welded studs* or *Bolts or welded studs*, as now.
  - **Ruled 19 Dec 2026: a pan assembly is marked by its outline, as what's screwed down is,** over v0.9 E153 in part: its corners and its size, *PAN1, 350 × 471: 80 to 551 down, 80 to 430 across*. Nobody has told Ferrule where its holes are or how many there are, so nothing is marked or drilled to a place for them: it's held to its corners and marked through its own. Four are still drawn on it, as on the layout, to show it's screwed down. Its screws aren't counted in *Build inventory*; its line says *fixings to suit*.
  - It's the first thing fitted, before what's screwed down (E251), each step ending with its *Tick when done* (E252).
  - **So no rail, trunking or screwed part on a backplate is drilled to the pack's own figures,** and a backplate has no drilling page unless a label plate or a cut-out on it needs one. *Pilot (mm)* goes from *Rules of thumb*, with nothing left to read it.
  - The *Legend* (E234) has the line with its ticks and the corner mark; *a pilot* goes.
  - *To look at once built:* the review's pack beside its two sketches: two pages where there are eight. A panel with a long upright at each side, its cross runs numbered after them. One length butted to another end to end, and four in a ring. CP-01's, whose runs stop 15 mm short of its uprights: ticks and no *Butts up to*. KS-01's wall and door's inside.

- [x] **E243. An RCBO's neutral goes through it.** *Built: PR 554.* *Missing. `checks.ts`, `supplies.ts` (what feeds a terminal), `partmodels.ts` (a breaker's model), PT-4, LA-98, v0.9 E153, E220.* *Your question, 19 Dec 2026, on the review's panel:* how does a two-pole RCBO look on the pan, as one has the neutral through it, on a lead to the neutral bar? *Found, trying it in 0.9.110:* drawn with two poles it's right. Both are in its ring, its neutral comes off the neutral rail above it and goes on to the terminal below, and with a device 18 mm wide it takes one pole of the pan, *3L2*. But the review's was drawn with one pole, its socket's neutral straight off the rail. That one would trip as soon as anything was plugged in, and **Check says nothing.**
  - **Check says it:** *F2-27 is an RCBO, and X2-27's neutral doesn't come through it: it would trip as soon as it's loaded*. The same for an RCD, and the other way about: a neutral through one whose line isn't. What has no neutral (a three-phase motor, a transformer between lines) isn't touched by it. **As drafted,** an error.
  - It's followed through whatever is between the two, a terminal, an isolator or a contactor, as a supply is already.
  - **As drafted: in 3D a one-module, two-pole RCBO is one module,** with one toggle and its test button. Today it's two half-width breakers with their toggles linked.
  - With no device it takes one module a line, and is compared by its line alone, as E220 has it. Today it's put on as two, over L2 and L3.
  - *To look at once built:* the review's as it was, said; with two poles, not. CP-01's and KS-01's, which have two poles already: nothing new. KS-01 gains the case.

- [x] **E244. A loose terminal's number isn't run into by the next.** *Built: PR 557.* *Fix. `symbols.ts` (the *Terminal* part), where a sheet sets a block's `cellHalf`, DR-16, DR-61, PT-9. Sketch: `mockups\e244-e248-before-and-after.png`.* *Your remark:* on the review's supply, the numbers of the terminals side by side are partly covered by the next terminal, and with a digit more, *10-115*, couldn't be read at all. *Found:* so it is, for terminals at the usual 3 apart and not in a block. A block's are written up the cell, and read well.
  - **A loose terminal's number is written up the page, just right of its wire,** where the next terminal is too near for it across. A wire's number on an upright run is always on its left (DR-24), so the two aren't mixed up. The whole row turns together, so one isn't across and the next up.
  - One with room stays across, as now. None on the examples is that close, so nothing there moves.
  - **From the sweep, as drafted:** a breaker's rating is run through the same way. On the review's sheet 2, *C20A* and *C10A* have the next wire through their last letter. A rating with a wire or a part in its way goes under the label on the left, where F2-27's was dragged to by hand. One dragged stays where it was put.
  - *To look at once built:* a supply's five terminals, *1-13* and *10-113*. The review's sheet 2.

- [x] **E245. On a layout, a strip's name on a plate, and a tag in the middle of its box.** *Built: PR 554.* *Fix. `GaLayer.svelte` (a device's tag, `fitLabel()`), LA-12. Sketch: `mockups\e244-e248-before-and-after.png`.* *Your remark:* *X1* and *X2* don't read well on the review's sheet 5. *Found:* they're written straight across the terminals' lines and the green and yellow, with a thin white edge.
  - **A strip's name is on a small white plate with an outline,** in the middle of the strip, at the tag's full size; up it on an upright rail. Where the strip has a marker carrier, the plate goes there.
  - **Found with it: every tag sits a little high in its box.** On a one-module breaker it crosses the top line (*F2-27*, *F2-42*). It's centred on its capitals, and kept inside the box where the box is tall enough for 1.8 mm.
  - The same on the canvas, on a sheet, in the pack and in *Export layouts…*.
  - *To look at once built:* CP-01's and CP-02's layout sheets, and KS-01's upright rail.

- [x] **E246. A break at the side always says the same thing.** *Built: PR 556.* *Tweak, over v0.8 E89 and E137 in part. `symbols.ts` (`drawView()`, `pboEdge`), DR-69, DR-101. Sketch: `mockups\e244-e248-before-and-after.png`.* *Your remark:* a break on the left reads as *power on another sheet* and one on the right as *controls on another sheet*, so VSD-01's *CONTROLS ON 4-45* on the left, as its motor comes out of the right, reads wrong at first. *Found:* it isn't semantics, it's Ferrule's own rule since v0.8 E137. But where that side has terminals, the break goes to the other side, which is the one that means something else.
  - **As drafted: where its own side is taken, the break goes along the foot, or else the top, never the opposite side.** So left is always power and right is always controls. *Power by others* is the same. The plant's mark moves off an edge with the break on it.
  - **A plant with terminals top and bottom has its name beside it,** on the side with no break. Today it's under the box, across the lower terminals' wires, until it's dragged clear. One dragged stays where it was put.
  - The better drawing for a drive is its motor out of the bottom, which 0.9.110 can do (*Groups*, *Side*): the mains in at the top, the motor below, and the break on the right. Nothing sets that for you: a new view's groups all start on the top, as now.
  - *To look at once built:* a drive with its motor on the right, and one with it on the bottom. CP-02's two plants and DB-01's and KS-01's one with terminals both ways.

- [x] **E247. A controller's 3D model is made from what's on it.** *Built: PR 554.* *Feature. `partmodels.ts` (`moduleModel()`), `panel3d.ts`, `states3d.ts`, LA-98, SM-61, v0.9 E154.* *Your question:* is the host's model made from its ports and its I/O? That would be fantastic. *Found:* only in part. A module's colour and its letters (*DI*, *DO*, *AO*) come from its type, and its lights from its number of channels. Its terminals are as many as fit its width, and a host always has two network ports and six lights: the review's has no ports and shows two, CP-01's has four and shows two, and the review's 20 terminals are shown as 50.
  - **Its ports are its own:** a socket for each, of its kind (Ethernet, fibre, USB), and none where it has none. Each port's light is lit by its lead, as a switch's is.
  - **Its terminals are its own:** as many as it has, in their order, along its top and its foot. **As drafted,** they're in plugs by channel, each plug in the colour of what it carries, so a host with I/O on board shows its inputs, its relays and its analogues apart.
  - **A light a channel,** every one, lit by it in Simulate, as a module's are up to 16 now.
  - **As drafted: no more than its size has room for.** Where its terminals don't fit along one edge at a real pitch, they go in two rows, as makers do. Generic still (R45).
  - *To look at once built:* the review's host, CP-01's and CP-02's, in 3D and with Simulate on.

- [x] **E248. A supply's neutral is *N*.** *Built: PR 557.* *Tweak. `ops.ts` (a new supply's conductors, from `ROLE_NAMES`), `symbols.ts` (the *Incoming supply* part). Sketch: `mockups\e244-e248-before-and-after.png`.* *Your remark:* the review's supply reads *L1 L2 L3 Neutral*. *Found:* a new supply names its conductors in full, *Line* and *Neutral*, and the arrows print the name. The terminals under them are *L* and *N* already.
  - **A new supply's conductors start as *L*, *L1*, *L2*, *L3*, *N*;** *+V* and *0V* as now. They can still be named anything.
  - The Supplies window still says what each is, *Neutral*, in its own column.
  - No example has one named in full, so nothing there moves.

- [x] **E249. Both wires of a digital point are checked.** *Built: PR 556.* *Missing. `checks.ts` (beside CK-106), `wiring.ts` (`wiringOf()`), DE-51, CK-106.* *Your remark, 19 Dec 2026:* digital inputs' returns aren't usually taken back to the controller one by one. A common or two goes from the controller to the 0 V rail, and the inputs' returns land on the same rail; it's cheaper and less to wire. *Found, drawing the review's panel that way in 0.9.110:* it works. Each input comes on in Simulate through the rail, with each common wired to it, or with one wired and *Commons linked* on. CP-01 and CP-02 are drawn so already.
  - **But with the common left off, nothing says so.** With no common wired to the rail, no input ever comes on in Simulate, and Check is silent: each point still reads as wired to its channel. So it is with either side of an output's contact left off: the enable could never work, and it reads as wired. Only the signal's own wire is looked at. An analogue point has its return checked (CK-106).
  - **An input's return must reach its channel's common:** by a wire, through a 0 V rail, through another of the module's commons where they're linked, or through a terminal strip. *AHU-01 Fault's return doesn't reach A4-8:DI1's common*, a warning.
  - **An output's contact must be wired both sides.** For a dry input, one to the plant's input and the other to its common. **From the sweep:** for a powered input, one to the plant's signal and the other to a supply, with the plant's common on that supply's return; both sides landing on the plant would be wrong there. CP-02's four valves are wired that way, and the rule as first written would have said each was missing a wire.
  - **From the sweep: one on our own example.** Tried on all five: 29 digital points on CP-01 and 10 on BMS-01, all right. CP-02's *UPS-01 Fault* has one wire. Its common isn't drawn to anything, so A20-7's DI4 never comes on, in Simulate or built. CP-02 is mended with this.
  - Several returns on one common are right, and each is looked at. A point that goes through a relay is looked at by the contact it lands on.
  - **As drafted:** in Design a point reads as wired only when both are.
  - *To look at once built:* the review's panel with a common off, then each side of an enable off. Nothing new on CP-01, CP-02 (its UPS mended) or BMS-01. KS-01 gains the case.

- [x] **E250. Wires keep off a module's channel names when a rail's under it.** *Built: PR 556.* *Fix. `routing.ts`, `routescan.ts`, DR-21, v0.8 E74.* *Found drawing E249's panel, and tried by hand in 0.9.110:* with a 0 V rail run along between the controller and its strip, the controller nudged one unit up and back has its wires laid again, and some run straight through the channels' names, close under the module (*AHU-01 ENABLE*, *EF-01 ENABLE*), with clear paper below them. With no rail there, the same nudge puts every wire back where it was. It's how the inputs' returns are usually drawn (E249), so it'll be met often.
  - A wire that crosses a rail it isn't on turns where it would without it. A channel's name is kept clear of, as any text is.
  - Moving the rail itself is right already: only the wires on it change.
  - *To look at once built:* the review's controller, its 0 V rail under it, nudged up and back: as it was. CP-01's and CP-02's module sheets, each module nudged.

- [x] **E251. Rail and trunking go on before what's screwed down.** *Built: PR 555.* *Tweak, over v0.9 E10 in part. `buildpack.ts` (the order of its fitting steps), LA-75. Sketches: E242's.* *Your words, 19 Dec 2026:* rather than wait on a real build, which costs a backplate each time, check the pack against what's published and find what's been missed. *Found:* the pack fits earth bars, a pan and screwed parts first, then the rail and trunking round them. Published practice is the other way: a panel supplier's own build series and two trade articles have the trunking and rail fixed first, as the frame, and everything else after.
  - **As drafted:** mark out, drill, cut out, **rail and trunking, then what's screwed down**, then label plates, the door, and what goes on the rails and a pan. The heavy things go on last of the plate's own, so it's lighter to work on.
  - It's what E242 is drawn as: the frame in its order, each piece off the last, then a pan set inside it to its corners.
  - What's screwed down is drawn dashed on the rail and trunking step, so its room is seen to be left.
  - *To look at once built:* the review's, CP-01's and KS-01's packs, each surface's steps in that order.

- [x] **E252. *Tick when done*: each step ends with what's to be done before the next.** *Built: PR 555.* *Missing. `buildpack.ts`, `PackPrint.svelte`, LA-75, LA-85. Sketches: E242's.* *Found in the same research,* and widened by your remarks, 19 Dec 2026: the end of the pack is for verifying; the doing is ticked as it's done, so a drilling or cutting step ends with its deburring and its treatment.
  - **Ruled: a short list at the foot of a step's last page, *Tick when done*,** of what that step needs before the next one starts. Once the parts are on, a hole can't be deburred properly, and the swarf goes into them.
  - **The lines are the project's *Finishing checks* (E256),** each set, **as drafted,** under the steps it belongs to:
    - ***Drilling and cutting*,** on every step that drills or cuts: a piece's drilling and cutting out, rail and trunking, and what's screwed down. *Every hole and cut edge deburred*; *Anti-corrosion treatment on all bare metal*; *Swarf cleared*.
    - ***Rail and trunking*,** on that step: *Tight, level and square*; *Trunking lids cut*.
    - ***Parts and labels*,** on each step that fits parts: *Every part held, the right way up*; *Device labels on*, said by *Second label* (E253). *Label plates on, as the drawings*, on the step that fits those.
  - **Ruled: *anti-corrosion treatment*, not paint.** It can be painted, sprayed with zinc or done another way, and which is the builder's.
  - **Two are Ferrule's own,** said only where they apply and not on the last page:
    - Marking out a backplate: *Rail, trunking and the biggest parts laid on it, before anything is drilled*. Three of the sources do this and one says never to skip it: up to then there's only pencil on the plate.
    - Rail and trunking on a backplate: *Trunking drilled out over the plate's fixings*. A plate is held by studs or bolts near its corners, where trunking round the edge lies over them. A trade article says everyone who builds panels has forgotten it once. Ferrule isn't told where they are, so it marks nothing, and says it only where trunking is within 60 mm of the plate's edge.
  - Each line says what's been done, not what to do, and the step's own rows keep their *Done* boxes (E236). A step over several pages has its list once.
  - *To look at once built:* KS-01's whole pack: a list on each step that needs one, and none on the rest.

- [x] **E253. Device labels: a list to print, two for each device.** *Built: PR 555.* *Missing. `schedules.ts`, `SchedulesDialog.svelte` (a tab), `buildpack.ts`, `model.ts` (`layoutRules`), SC-1, SC-5, LA-75.* *Found in the same research:* a UK government panel specification, a BMS contractor's and a trade article all ask for every device to be labelled, and two of them for a second label beside it, which is still there when the device is changed. Ferrule lists a marker for every wire end and every terminal, 1,782 for CP-02's wires, and no label for any of its 79 devices. The builder types those out by hand.
  - **Ruled 19 Dec 2026: they're labels, not markers:** printed on tape by a label printer. One goes on the device and one above it. **The one above goes on the backplate,** or on the trunking where it couldn't be seen there. It's often on the trunking, as that's read at a glance; but a lid comes off, and its labels get lost or mixed up.
  - **So they have a tab of their own in *Schedules*, *Device labels*,** a row a device in the panel: its tag, its label (*AHU-01*), where it is (*Backplate, rail 2*) and how many. Its own CSV, the tag alone in the first column, as a label printer's software takes it.
  - **As drafted, *Second label* in *Rules of thumb*:** *On the backplate above it* (to start), *On the trunking above it* or *None*, as specifications differ. A BMS contractor's says not on a removable lid. Whether one on the backplate can be seen is the builder's to judge: Ferrule doesn't work it out, and the pack's line allows for either. The choice changes the count and that line.
  - Not for what has its own: a terminal strip and its terminals (SC-17), and a door device, whose legend or label plate says it. Its back, inside the door, has one.
  - **In the pack:** *Build inventory* counts them under *Fixings*, as *Device labels, 2 each*. The *Tick when done* of each step that fits devices (E252) has *Device labels on: one on it, one on the backplate above it, or on the trunking where it can't be seen there*. The rail's picture (E238) shows both. Sketch: `mockups\e238-e241-whole-rail-page.png`.
  - *To look at once built:* CP-02's labels, exported and opened in a spreadsheet, and its rail 2 page.

- [x] **E254. *Put together*: the panel assembled and its metalwork earthed.** *Built: PR 555.* *Missing, over v0.9 E10 in part. `buildpack.ts`, `PackPrint.svelte`, LA-75, PR-10. Sketch: `mockups\e254-put-together-page.png`.* *Found in the same research:* the pack stops with everything on the plate and the door, and nothing puts the plate in. The UK specification has every door, side, roof and removable metal part bonded with its own green-yellow lead, the doors' long enough to open. Ferrule's *Inspection test* sheet already asks if it's been done; the pack never says to do it.
  - **Ruled 19 Dec 2026: it goes in the pack.** It has to be done, and it isn't part of the wiring, as it's not on the schematic. The pack still has nothing to do with the rest of the wiring.
  - **Ruled 19 Dec 2026: it checks that it's done, and doesn't say how.** No cable size, no kind of crimp, stud or bolt, and no paint to take off. That's how it's always done, so saying it only tells a builder his own job; and a size would be wrong on some: a 300 A panel may want 10 mm² and other ends, and nothing in Ferrule works that out. So there's nothing for it in *Rules of thumb*, and no leads in *Build inventory*.
  - **The step after the last fitting one,** a line to tick for each. *Into the enclosure:* *Backplate in*, *Door on*, one for each the panel has, by its name.
  - ***Bonding*,** what and *Bonded to*. To the enclosure: each door by its name; *Gland plates, every one*; *Left side, if it comes off*, and the same for the right side, the top and the back. Then the enclosure to the backplate, and the backplate to the incoming earth. Not back to an earth bar (ruled 19 Dec 2026).
  - **Each *Bonding* line has *N/A* beside *Done*** (ruled 19 Dec 2026): a side that doesn't come off needs none, and a line left blank can't be told from one missed.
  - The gland plates' line is always there: Ferrule doesn't know how many there are, and needn't (E255).
  - **As drafted:** the lines for the top and the back, as some enclosures' come off; the enclosure to the backplate, which ties the rest to the incoming earth; and one line under the list: *Sized to suit the panel. None of this is on the schematic.*
  - A small picture beside it shows what bonds to what.
  - *To look at once built:* the review's pack and KS-01's, which has two plates, a wall and a door of two leaves.

- ~~**E255. Gland plates, set up with the doors and the backplates.**~~ *Not wanted: struck through, ruled 19 Dec 2026: the holes in a gland plate are whatever the field chooses for its own equipment, which is nothing to do with building the panel. All the pack needs is that they're bonded, and that's one line in E254's step.* *Feature, over v0.9 E10 in part (*they're the site's*). `model.ts` (`PanelBox`, `FORMAT_VERSION`), `ga.ts`, `panel.ts`, `ops.ts`, `PanelWindow.svelte`, `PanelEnclosure.svelte`, `GaLayer.svelte`, `buildpack.ts`, `panel3d.ts`, `checks.ts`, `annotations.ts` (*Gland plate* in *Panel data*), LA-87, LA-90, LA-92, LA-93, v0.9 E90, E150. Sketch: `mockups\e255-gland-plates.png`.* *Your remarks, 19 Dec 2026:* gland plates get bonded too, so they need modelling at the top and the bottom. It could be part of the panel's set-up, where backplates and doors are split; it's relevant to the bonding, and it tells you what space there is at the top and the bottom.
  - ***Gland plates* beside *Door* and *Backplate*** on the Panel window's *Enclosure* page: the top and the bottom drawn in plan, each with *Add one*. One picked has its width and depth, how far it's in from the left and the front, *Split across*, *Merge* and *Remove*. **As drafted,** there are none to start (R9), and one added starts 50 mm in from each side and clear of the backplate.
  - **It's drawn on the Top or the Bottom,** dashed, with its name: *Gland plate*, or *Gland plate 1* and *2*. What's behind the backplate is shaded there, so the room left is seen.
  - **The room on it is said:** its size, and how much of it is taken by what's drawn on it. Beside it, **how many field cables** the panel has, from the *Cables* schedule, so one too small is seen early. No gland sizes are guessed.
  - **In the pack it's a piece of steel of its own,** as a door is: marked out from its own top left corner, drilled and cut. Only what's drawn on it: with no holes drawn, it's fitted and earthed, and the holes are the site's.
  - **Check** warns of a cut-out on the top or bottom that runs over a gland plate's edge, and of one off it where there's a plate on that face.
  - In 3D it's a plate with its screws over its opening, the glands through it as now. *Gland plate* in *Panel data* says it by itself (*Bottom, 700 × 150*) where nothing's typed.
  - *To look at once built:* the review's, one at the bottom; KS-01's, its three glands on one plate and its standing UPS beside it; one split in two.

- [x] **E256. *Finish and sign off*: the pack's last page.** *Built: PR 555.* *Feature, over v0.9 E10 in part. `buildpack.ts`, `PackPrint.svelte`, `ProjectDialog.svelte` (beside *Inspection checks*), `model.ts`, LA-75, PR-10, SC-16. Sketch: `mockups\e256-finish-page.png`.* *Your remarks, 19 Dec 2026:* deburring, swarf and the like are the builder's craft, but put them at the end of the pack as a wrapping-up. Verify will probably ask that the panel is built to its build pack, so the pack is part of the quality sign-off, and there should be evidence these were done. Some builders miss them, so they're put in front of every one, as none is optional.
  - **Ruled 19 Dec 2026: this page verifies.** It's headed *Tick to verify that each was completed during the build*. Each thing has been ticked already at the end of its own step (E252), so here it's checked over, not done.
  - **As drafted: one list, the project's own, printed in both places:** *Finishing checks*, under *Project…* beside *Inspection checks* and changed the same way, as firms differ. It's in four parts, a line each: *Drilling and cutting*, *Rail and trunking* and *Parts and labels*, as E252 has them, and *The whole panel*, which is only on this page: *Metalwork bonded*; *Doors close and open without catching*; *Locks and handles work, the keys with it*; *Trunking lids with it, protective film off, nothing loose left in it*. A line changed there changes at its step and here.
  - **No *N/A* here,** unlike *Bonding* (E254): every line is for every panel, and a firm takes out of its own list what isn't.
  - ***Built otherwise than this pack says*,** with room to write: what, and why, or *None*. The UK specification asks for exactly this before it will accept a panel, and it's what brings the drawings up to date.
  - ***Built by* and *Checked by*,** each with a name, a signature and a date. The page says which pack it is: the panel, its revision, its serial number and the day it was exported, so a signed page can't be taken for another panel's.
  - **As drafted:** a new project's *Inspection checks* start with *Built to its build pack, and the pack signed*. That's the one line Verify (v0.10) has to ask of the build.
  - *To look at once built:* the review's and CP-02's last page. One printed, filled in by hand.

- [x] **E257. A drive's motor cable isn't extra-low voltage.** *Built: PR 553.* *Fix. `supplies.ts` (`conductorBand()`), `schedules.ts` (`cableSchedule()`), SC-4, DR-49.* *Found 19 Dec 2026, counting the review's field cables:* VSD-01, fed at 400 V, has *Extra-low voltage, 7 cores*: its motor's U, V and W with its enable and its 0–10 V speed. Read off the schedule, that's one cable with 400 V and the speed signal in it.
  - A core on a plant's power output is in the band of what it gives. Where its device doesn't say, that's its power input's.
  - **The motor's cable is its own,** *Low voltage, to M2-70*: it runs from the drive to the motor and never comes to the panel. With the motor made plant (E216) it's listed apart already, but still as *Extra-low voltage*.
  - *To look at once built:* the review's *Cables*: VSD-01 with a low voltage cable of four, a motor cable of three, and a controls cable of four. CP-01's and CP-02's drives.

- ~~**E258. A backplate's corners are rounded.**~~ *Not wanted: struck through, ruled 19 Dec 2026, during the build: it's gland plates that are typically rounded, not backplates, and there's no change to a backplate. It was built in PR 3 and taken out before that merged; a backplate's corners were square again. Ruled again that evening: they're cut off, as E260 has it.* *Tweak. `GaLayer.svelte`, `PackPrint.svelte`, `panel3d.ts`, LA-85, LA-88. Sketches: E242's.* *Your remark, 19 Dec 2026:* they typically are; they're never really square. *Found:* they're drawn square everywhere. The makers' sheets looked at give a plate's size and nothing on its corners.
  - **Drawn rounded** on the layout, on a sheet, in the pack and in 3D. **As drafted:** 15 mm, the same on every plate and with nothing to set, as nothing's measured to it.
  - **The pack says where the datum is:** *Measured from its top and left edges, not from its rounded corner*. The figures are as they were, from where the two edges would meet; a tape hooked at the corner itself would read short.
  - The plate's size, what's laid out on it and Check are as now.
  - *To look at once built:* the review's and CP-01's backplate, on the sheet, marked out and in 3D.

- [x] **E259. A gland plate in the 3D view, for show.** *Built: PR 557.* *Feature. `panel3d.ts`, `models3d.ts`, LA-88. Logged during the build, 19 Dec 2026; built in its last PR.* *Your remarks, 19 Dec 2026:* gland plates in 3D only: they help ground the panel and make it look more realistic, which is what the 3D view is for, as something to show a client. Wider panels would have two, and another as they grow, every 600 mm say. And, the same evening: panels are usually arranged with their gland plates on the top, not the bottom; it could be a setting, as one with a raincover has them on the bottom for its IP rating.
  - **In 3D and nowhere else,** like the door's frame (E190): nothing on a layout, in the pack, the bill or Check, but that *Put together*'s picture (E254) has its gland plate on the same side. E255 stays struck through but for this.
  - **Plates on the top,** outside, with rounded corners and screws round their edge, **or on the bottom: a setting of the panel's,** by its frame, *Gland plates: top* or *bottom*. Left unset, they're on the top, or on the bottom where that's where the glands are laid out and none are on the top. Set in from the enclosure's sides and towards its back, as the sheets looked at have it. The glands go through it where they're laid out.
  - **How many: as drafted,** one up to 600 wide and another for each 600 after it (two to 1200, three to 1800), side by side and alike. A maker's 600 has one and its 800 has two, which is where 600 comes from.
  - *To look at once built:* CP-01, KS-01 (its three glands) and a panel 600 wide, from above and from below, and one set to the bottom.

- [x] **E260. A backplate's corners are cut off.** *Built: PR 555.* *Tweak, in place of E258. `plateshape.ts`, `GaLayer.svelte`, `PackPrint.svelte`, `scene3d.ts`, `checks.ts`, LA-85, LA-88. Logged during the build, 19 Dec 2026.* *Your words, 19 Dec 2026:* cut the corners off the backplate like the reference: it works in favour of not placing anything too close to the top or bottom edges. *Found:* the plates looked at, 600 × 800 and 800 × 1200, have the same cut, about 17 mm along and 24 down, whatever the plate's size.
  - **Drawn cut off** on the layout, on a sheet, in the pack and in 3D. **As drafted:** 18 mm along and 24 down, the same on every plate and with nothing to set.
  - **The pack's figures are as they were,** from the plate's edges where they'd meet, and it says so: *Measured from its top and left edges, not from its cut corner*.
  - **As drafted, Check warns of anything laid out over a cut corner,** as there's no steel under it. Trunking 20 mm in from both edges clears it.
  - *To look at once built:* CP-01's backplate on its sheet, marked out and in 3D; trunking put in the very corner.

- [x] **E261. The panel's earth bonds in the 3D view.** *Built: PR 557.* *Feature. `panel3d.ts`, `models3d.ts`, `states3d.ts`, LA-88. Logged during the build, 19 Dec 2026; built in its last PR.* *Your question, 19 Dec 2026:* is it difficult to draw the earth bondings on the 3D? It isn't, and they go in this build, for the same reason as E259.
  - **For show, always there and with nothing to set:** a green and yellow lead with a lug and a stud at each end. **As drafted,** one from each door's hinge side, low down, to the enclosure beside it, slack enough that the door opens; one from the backplate to the enclosure; and one to each gland plate (E259).
  - **What's bonded to what is the pack's** (E254): these are the same bonds, seen. No size, crimp or stud is said anywhere, and nothing is added to the bill.
  - The door's lead follows the door, shut, open and between.
  - *To look at once built:* CP-01 and KS-01 with the door shut, half open and open; a panel of two doors.

- [x] **E262. A door's lock goes by its height.** *Built: PR 557.* *Tweak. `doorFurniture()`, `rodLock()` (`models3d.ts`), LA-88. Logged during the build, 19 Dec 2026; built in its last PR.* *Your remark, 19 Dec 2026:* enclosures have a slightly different locking mechanism on different sizes. *Found:* every door in 3D has one lock, halfway down, working rods, whatever its height. The sheet looked at has three.
  - **Under 600 high:** one lock halfway down, its tongue behind the frame, with no rods.
  - **From 600 and under 1000:** two of them, each 150 mm in from the top and the foot, with no rods.
  - **1000 and over:** one halfway down, working rods to the top and the foot, as now.
  - Each turned by the same insert as now, outside. In 3D and nowhere else; nothing to set.
  - *To look at once built:* doors 500, 800 and 1200 high, shut from the front and open from behind.

- [x] **E263. A rain canopy, ticked in the panel's settings.** *Built: PR 557.* *Feature. `model.ts` (`PanelBox`), `PanelWindow.svelte` (by the frame), `panel3d.ts`, `models3d.ts`, LA-88. Logged during the build, 19 Dec 2026; built in its last PR.* *Your remarks, 19 Dec 2026:* do we model the rain canopy; add it to the 3D, by a tick in the panel's settings. *Found:* it's only words today, a *Weather protection* row in the panel's data and a box drawn on DB-01's door sheet.
  - ***Rain canopy*, a tick by the frame's.** Ticked, the panel has a sloped hood over its top in 3D, falling towards the front and standing out past the front and both sides, with a lip turned down round it; so it's on the pack's front page and a sheet's 3D picture too, as they're taken from it.
  - **Its gland plates are then on the bottom** (E259), unless they've been set by hand.
  - **For show, as the frame and the gland plates are:** nothing on a layout, in the bill or Check, and the panel's own sizes don't change. A panel with one isn't drawn with glands on its top unless they're laid out there.
  - *To look at once built:* DB-01 ticked, its door shut and open, from the front and from below; the same panel with its gland plates set back to the top.

## From 0.9.116

*Logged 20 Dec 2026 from your `qa_notes`, on your word, while your QA of 0.9.116 goes on. E268 to E271 were added later the same day, and E272 to E288 on 21 Dec 2026, all on your word; what the QA finds goes on from E289 (E289 to E320, logged 21 Dec 2026 under *From the QA of 0.9.116 with Level 4*, below; E321 to E340 under *From the UX review of Design*). What the QA finds after 21 Dec 2026, 22:46, goes on from E341. **Ruled** is your word; **as drafted** is a proposal of Claude's, to strike or change. Pointers are as read at 0.9.116. Sizes are from `frame-dimensions.md` in this folder, measured from a maker's CAD model and dimension sheet. That note and those files are reference only and never go in the repo (R45; the model's licence allows no altered copies): draw a generic frame to the sizes.*

- [x] **E264. The earth bonds come out of the 3D view.** *Built: PR 564.* *Tweak, reversing v0.9 E261. `panel3d.ts` (`bonds`, `bonds3d()`), `models3d.ts`, `scene3d.ts`, LA-88, LA-112.* *Your remark:* a nice addition, but they get in the way, and they won't line up with the real thing, so they only interfere with the model.
  - **As drafted:** they go altogether, with no tick to bring them back. LA-112 is struck through.
  - The build pack isn't touched: *Put together* still says what bonds to what (v0.9 E254), and so does its picture.
  - *To look at once built:* CP-01 and KS-01 in 3D, door shut and open: no leads, lugs or studs. The pack's *Put together* page as it was.

- [x] **E265. The mounting frame is drawn as real ones are.** *Built: PR 564.* *Tweak, over v0.9 E190 in part. `frameModel()` (`models3d.ts`), LA-88, LA-100.* *Your remarks:* the rear post reads as in line with the backplate, and the frame should be tailored to the make most used in this market, drawn generic. *Found:* Ferrule draws a solid bar 44 mm square in each corner, with holes on its front and its inside face. Real posts are thin folded channel, open to the outside.
  - **As drafted, the posts:** folded channel with its inside face 45 mm in from the enclosure's side and about 45 mm from front to back. The holes are in that face, looking across to the opposite post. Its front edge is a narrow return of about 8 mm.
  - **The rear posts** come to about 50 mm from the enclosure's rear face.
  - **As drafted, the rails:** one front to back along the top and the bottom of each side, 45 mm in and about 45 mm tall, its holes the same way. One across the top at the front and at the back, about 25 mm thick and 45 mm tall. Nothing halfway up.
  - **The plate level with the rear post is right** where it's fully back: its face is about 50 mm from the rear on one make and 51 on the other, and *Backplate stands off* starts at 51. *Backplate stands off* brings the plate forward of the posts; the posts don't move.
  - The frame inside each door is as it is.
  - *To look at once built:* a panel of 600 × 1400 × 400 with the frame ticked, its door open and *Walls* seen through: the posts' holes facing each other, and the plate between them.

- [x] **E266. A framed enclosure's backplate is 106 mm smaller each way.** *Built: PR 563.* *Tweak, over v0.9 E190 in part. `FRAME_ROOM` and `plateRect()` (`ga.ts`), LA-100.* *Found:* Ferrule takes 100 mm off the width and 112 off the height, which is one make's. The make you'd go by takes 106 off both, at every size looked at: 600 × 1400 has a plate of 494 × 1294, 800 × 1200 one of 694 × 1094, and 1000 × 2000 one of 894 × 1894.
  - **As drafted:** 53 mm each way, in place of 50 and 56. A plate with its size typed keeps it, as now. With no frame nothing changes.
  - A panel laid out already keeps its parts where they are on the plate, and Check says what's then off it, as E190 has it.
  - *To look at once built:* the three sizes above, with the frame ticked. One split in two.

- [x] **E267. A door switch, a light or a bracket fixed to the frame.** *Built: PR 563.* *Feature, turning round v0.9 E190 and your ruling of 18 Dec 2026 in part (*Mounting to an enclosure's frame*, under *Looked at and left*). `ga.ts` (`placedAs()`, `screwedHere()`), `GaLayer.svelte`, `GaProps.svelte`, `panel3d.ts`, `buildpack.ts`, `checks.ts` (CK-113), LA-80, LA-100, v0.9 E209, E222. After E265.* *Your remark:* with the frame on, nothing can be mounted to the sides: a door switch is swallowed by it, and the enclosure light is sometimes fixed to it too.
  - **As drafted, the frame shows on the surfaces:** its posts and rails as light outlines on *Left side*, *Right side* and *Top*. It's in 3D only today.
  - **Ruled 20 Dec 2026, by where it's placed,** not picked in *Mounting*: over a post or a rail it's fixed to the frame, and anywhere else to the panel's side, as now. Its Properties say which: *On the frame, front left post*.
  - **In 3D** it stands on the frame's face, 45 mm in from the side, or about 45 mm below the roof on *Top*. The check of what meets what by depth measures from there.
  - **Only a door switch, an enclosure light and a generic part** (what else goes on one is below). Rail across the frame stays out, as ruled (E207).
  - **In the build pack, as drafted:** a step of its own, *On the frame*, before *Put together*, with a picture of each side that has something on it.
    - A line for each part, with its box to tick: *Door switch: front left post, 1050 mm up from the bottom, nearest hole*. On a top or bottom side rail it's so far back from the front; on the front top rail, so far in from the left.
    - No marks, no drilling and no cut-out, and it isn't in *Marking out* or the drill list, as it goes to the frame's own holes.
    - Its fixings are said as *the frame's own screws or nuts*, and aren't counted with the self-drilling screws.
    - It's on the inventory, the bill and *Device labels* as any part is.
  - **As drafted,** placed on a post or a rail it goes along in 25 mm steps, the hole spacing on both makes looked at. *Nearest hole*, as where the first hole falls varies.
  - **What else goes on a frame,** from makers' accessory lists: cable clamp rails, trunking and cable conduit holders, brackets, shelves, side mounting plates, extra cross members and a wiring plan pocket on the door's frame. **As drafted,** each is a generic part, named for what it is, as R52 has it; none is a part of its own. *A drawing pocket has a shape to be drawn by (E285).*
  - **As drafted, in Check (R39):** a warning where one of the three is on the side or the top of a framed panel and not over the frame, as it would have to be fixed through the enclosure's skin.
  - *To look at once built:* a door switch on a front post and a light on the front top rail, in 3D with the door open, and their lines in the pack. The switch moved off the post: back on the side, and said by Check.

- [x] **E268. A moulded-case breaker (MCCB).** *Built: PR 563.* *Feature. A breaker's *Style* (`DeviceStyle` and `styleOf()` in `devices.ts`, `DeviceProps.svelte`), a 3D model of its own (`partmodels.ts`, `models3d.ts`), a pan's incomer (`pan.ts`), LA-82, v0.9 E153, E187.* *Your question:* is supporting MCCBs a good idea, as an alternative to an MCB, with a model for them? And a pan assembly can have one as its incomer, not only a switch disconnector.
  - **Agreed 20 Dec 2026:** yes, as another kind of breaker. On the schematic it's the breaker's part and symbol, as now.
  - **Ruled: it has a model of its own.** *Block* (E187) isn't it: that's a switch disconnector, with a rotary lever on its front.
  - **As drafted, *Style* on a breaker's device:** *Modular*, to start, which every breaker is today, or *Moulded case*: 3 or 4 pole, its size its device's, screwed to the backplate or to a pan and never on a rail, with a lug terminal a pole at each end. With no size typed it has a usual size of its own, looked up when this is planned and not the *Block*'s, which E271 makes smaller.
  - **As drafted, in 3D:** a moulded case with a toggle in the middle of its front, up for *I ON* and down for *O OFF*, and its trip unit below that with a test button. Its *Prints*, such as its rating and breaking capacity in kA, are on its front. In Simulate the toggle moves as a breaker's does; tripped, it stands midway.
  - **A pan's incomer:** the place for a block takes one of these as well as a block isolator. Which is the incomer, and the slot's size, now come from the schematic (E277, ruled 21 Dec 2026). **Its ways stay modular breakers,** ruled: a pan with MCCBs on its ways isn't something you'd build (*Looked at and left*).
  - **Left out:** trip settings, time curves, discrimination between breakers, and a handle through the door.
  - *For the plan to settle:* anywhere Check or Simulate looks for the panel's isolator, whether one of these as the incomer counts as it. Put to you before it's built.
  - *To look at once built:* one on a backplate beside an MCB and a *Block* isolator, in 3D, each told from the other at a glance; and one as a pan's incomer.

- [x] **E269. A door loom, in the build pack.** *Built: PRs 563, 568.* *Feature. `buildpack.ts` (the inventory, *Put together*), `PackPrint.svelte`, LA-75, v0.9 E252, E254.* *Your question:* is there a reason to support a harness for the door's cables? Type and size would be down to the builder, so give some details in the pack to choose by, purely as guidance notes.
  - **Agreed 20 Dec 2026: a line and some guidance, and no more.** Ferrule doesn't size it or pick its type, and it isn't drawn in 3D or on a layout: it would get in the way there, as the earth bonds do (E264).
  - **As drafted, on *Build inventory*:** *Door loom: 1, type and size to suit*, for each door, or leaf of one, with a wired part on it. A door with nothing wired on it has none.
  - **As drafted, in *Put together*,** one line to tick a door: *Door loom fixed both sides of the hinge; the door opens fully without pulling it and shuts without pinching it*.
  - **As drafted, a box beside it headed *Choosing a door loom*,** set apart from the steps with nothing in it to tick, as the pack says what's to be done and leaves how to the builder (your ruling of 19 Dec 2026):
    - *Spiral wrap:* a wire can leave it anywhere, and one can be added later.
    - *Braided sleeve:* neater, but harder to add a wire to.
    - *Flexible conduit:* the best protection, but stiffer, with a fitting at each end.
    - *Size:* the bundle's diameter is about 1.2 × √(number of wires) × a wire's outside diameter. In 3 mm wire, 10 wires come to about 11 mm, 20 to 16, 30 to 20 and 50 to 25. Allow some spare.
    - *Wire:* flexible only, with no joints where it bends. The door's earth bond is separate from it.
  - *The size is a rule of thumb, not from a standard:* to be checked against a loom you've made before it's printed in a pack.
  - Which wires cross the hinge, with their numbers and ends, is the wiring pack's (v0.10's ideas).
  - *To look at once built:* a panel of two leaves with devices on one: one line on the inventory, one tick, and the box once.
  - **Ruled 22 Dec 2026, 21:17, on 0.9.123 (the build's call 5): kept as built,** a door has a loom when a part with a wire to it on the schematic is on it. A generic part drawn only on the layout (the builder's example, a screen) has no wires there, so it adds none. *Your picture, 21:17,* kept as `mockups\ref-door-loom-not-for-repo.jpg`: a snakeskin loom across the hinge, the earth bonds apart from it (corrected at 21:32: not multicore cable, as first read).
  - **Ruled 22 Dec 2026, 21:32: a screen isn't a generic part.** *Your words:* a screen needs to be wired up to work; generic parts were meant wholly for physical things, and everything else is plant of some kind, with its connections and power (R51, R52). So the builder's case can't arise, and the generic part's own hint naming an operator screen is wrong (T27 in `qa-v0.9.123-findings.md`).
  - **Ruled 22 Dec 2026, 21:32: the door loom is a line item with its count,** a reminder to the builder, as the inventory has it (*Door loom, type and size to suit*). *As drafted,* in line with 21:22's ruling that the physical side is the builder's: the *Choosing a door loom* box goes from the pack, and *Put together*'s tick stays, as it's a check, not guidance.
  - **Ruled 22 Dec 2026, 21:40: confirmed,** just the generic line with its count, as the inventory has it already (*Door loom, type and size to suit*, 3 for three doors, tagged with their names), and the box goes: this part of the physical side is the builder's. *Put together*'s tick stays, as drafted at 21:32.
  - *Your question, 21:40:* worth drawing the loom in 3D, trunking to trunking, from the foot of the backplate's trunking, as it usually goes? You weren't sure, after the bonds. *As drafted:* no, as agreed on 20 Dec (above). Where it leaves the trunking, its length and its loop at the hinge are the builder's, so a drawn one wouldn't line up with the real thing and would be in the way at the hinge, which is why the bonds came out (E264). It would check nothing either, as Ferrule doesn't know its route.

- [x] **E270. The panel's views in colour: lamps, push buttons and handles.** *Built: PR 563.* *Tweak, turning round v0.8 E141 and your ruling of 18 Dec 2026 in part (a layout is line-only, with no colour). `GaLayer.svelte`, `ga.ts` (`lampColourOf()`, `buttonColourOf()`), LA-14, SC-9, SC-11, SC-12, R22.* *Your remarks:* Ferrule has to be marketable, and colour is on the sheets already by accident, in a 3D picture or any other picture. So bring it into what's part of Annotate or of the panel: label plates with their lamps on them, each in its colour. It's a big factor in how happy people are with a design, as much as we might like to ignore it.
  - **Ruled 20 Dec 2026: the schematic stays black and white,** a lamp's own part on it too. It's an engineering drawing, and isn't meant to be artistic.
  - *As found at 0.9.116:* a label plate and a legend plate print in their colour, as do pictures, the logo, highlights and the earth's green and yellow. A lamp's lens is white with a hatch and its code (*Gn*), and a push button is white with *PB* and its code. The specification says a layout's lamps keep their colour (SC-12), which isn't so.
  - **Ruled 20 Dec 2026, the rule for what's coloured:** the schematic is black and white, and colour is for what's physically made, as the earth terminals on a layout have it already. **In a sentence, yours: colour is only applied to things that have a colour attribute,** as a button or a lamp has. An emergency stop and an earth have none to set, as they're only ever the one colour, and are drawn in it. It goes by the drawing and not the sheet: the same lamp is black and white on the schematic and in its colour on a view of the door, even where the two share a sheet. What that takes in:
    - *A lamp:* its lens in its colour, unlit. Its hatch goes.
    - *A push button:* its cap in its device's colour; an illuminated one its lens.
    - *An emergency stop:* its head red.
    - *A door isolator's handle:* its *Handle colours*, which only the 3D view shows today.
    - *Label plates, legend plates and the earth:* as now.
    - *The rest stays line, as it has no colour to set:* the enclosure, rails, trunking, plain terminals and what's on the backplate. The 3D view shows them as they look. *A terminal's own colour, from its device, is E273's.*
  - **Ruled 21 Dec 2026, from the sweep, for what's on the backplate:** terminal and distribution blocks are drawn in their colour on a layout (E273). Everything else there stays line, a block isolator's red lever too (E271), which has its colour in 3D only. A way cover is an outline with its danger triangle (E284). Nothing's added to the 2D that isn't drawn there already: it's only whether it's filled.
  - **As drafted, the codes stay** (*Gn*, *PB*, *ES*), black or white by what reads best on the colour, as a label plate's text is. Printed in black and white nothing's lost, as the code still says it.
  - **As drafted, always, with no setting:** one drawing, drawn one way (R22, whose *no colour print* is reworded to the schematic's). The build pack's door pages are the same drawing, so they have it too. DXF is as it is.
  - In Simulate a lit lamp glows as now, and has to be told at a glance from an unlit one in its colour.
  - *To look at once built:* a door of lamps in all their colours with push buttons, a stop and an isolator, on label plates: on screen, as a PDF, and printed in black and white. Beside its 3D picture, the two agree.

- [x] **E271. The block switch disconnector drawn as a real one is.** *Built: PR 564.* *Tweak, over v0.9 E187 in part. `blockSwitchModel()`, `BLOCK_TURN` and `USUAL_DEPTH` (`partmodels.ts`), `states3d.ts`, `BLOCK_POLE` and `BLOCK_H` (`pan.ts`), LA-82, LA-97, LA-98.* *Your remarks and picture, 20 Dec 2026 (`mockups\ref-block-isolator-not-for-repo.png`: kept in the folder, never in the repo, R45):* it isn't as large; it's typically closer in size to a 4 pole switch disconnector with a lever. Its lugs are bolted, but the bolts aren't as big as Ferrule's, and they're slightly covered by plastic at the front. Note how the lever differs.
  - *Mock-up, 20 Dec 2026, for you to check:* `mockups\e271-block-isolator.png`, made with Ferrule's own 3D parts. The model it's drawn from is beside it, `e271-block-isolator.ts`, for the build to start from.
  - **Its size, as found:** Ferrule's usual 4 pole one is 180 wide, 170 high and 110 deep (45 mm a pole). A real 250 A one is **140 × 136 × 96**, at 35 mm a pole, by its maker's sheet, and the 3 pole is the same size as the 4. **As drafted,** that's the usual size for both, on a layout, in 3D and as a pan's place for its incomer. A size on its device is kept, as now. A pan whose size follows its parts gets smaller with it.
  - **Its lugs, as drafted:** a flat plated pad a pole, deep in a bay of its own, with the case's walls between the bays. A plain bolt on it, about 10 mm across and with no wide washer, where Ferrule's is 14 on a washer of 18. The bolt sits behind the front of the case: the bay's front wall comes up over the lower part of it, with a U-shaped notch in it to reach the bolt through.
  - **Its case, as drafted:** near-black, in one block, its middle standing forward of the bays at each end.
  - **Its lever, as drafted from the picture:**
    - It turns on a hub at the left of the front, not in the middle, so the right side is free for its *Prints*.
    - It's a broad moulded paddle, widest over its hub and tapering to both ends, the long end reaching past the bottom of the front. Ferrule's is a thin black bar.
    - It's red. *Handle colours* on its device, as a door isolator has: red to start, or black.
    - Its marks are behind it: *I ON* on white at the hub's top right, and *O OFF* on green at its left.
  - **Ruled 20 Dec 2026, from the mock-up: which way it lies.** *On* is as in the picture: tilted, its short end up to the left and its long end down to the right, about 28° from upright. *Off* is straight across, its long end to the right. So `BLOCK_TURN` is −28 for on and −90 for off, by its short end, in place of 90 and 180. The angle is judged by eye from the picture. A door isolator's lever stays as E189 has it.
  - In Simulate it turns between the two, about 60°, the short way round.
  - *To look at once built:* a 4 pole one on a backplate beside a 4 pole rotary one and an MCB, and as a pan's incomer, on and off, in 3D.

- [x] **E272. The 3D models of a panel's common parts, from your pictures.** *Built: PR 564.* *Tweak, over v0.9 E154 and E193 in part, and E243 for an RCBO. `partmodels.ts` (`transformerModel`, `supplyModel`, `relayModel`, `breakerModel`, `blockModel`), `models3d.ts` (`behind()`), `panel3d.ts` (`fittedModel`), LA-98.* *Your pictures and notes, 21 Dec 2026,* kept in the folder as `mockups\ref-*-not-for-repo.jpg` and never in the repo (R45). Every model stays generic: no maker's name, logo or colours that are only one maker's.
  - *Mock-ups, 21 Dec 2026,* in `mockups`, each beside Ferrule's model now where it has one: `e272-transformer.png`, `e272-relay.png`, `e272-supply-and-ups.png`, `e272-mcb-and-rcbo.png`, `e272-distribution-blocks.png` and `e272-selector-and-hmi.png`. They're drawn by `e272-parts-model.ts` and `e272-parts-model-2.ts`, beside them, for the build to start from.
  - **Agreed 21 Dec 2026:** what's drafted below, read from your pictures and notes, is right.
  - **Looked at from the mock-ups, 21 Dec 2026:** the transformer, the relay, the supply, the MCB, the selector's contacts and the screen's back (E274) are approved as they are drawn; the relay's socket, the RCBO and the distribution blocks changed as below, and their mock-ups redrawn.
  - **A transformer:** its body is mostly the iron core's layers, grey and finely lined, with the windings' black wrap showing each side of it, for dielectric protection. Its LV connections and its earth are at one end, its ELV ones at the other. The terminals are orange, each with a white label, and the earth's green and yellow.
    - *As drafted, from the pictures:* screwed down on a steel foot with slotted holes; the windings' carrier a pale yellow where it meets the terminals; a white label on the core's front. The terminals' labels are its pins' (*0V*, *230V*; *24V*, *0V*), and there are as many as it has pins.
  - **A DC power supply:** green pluggable connectors, a hatched opening in its top for the air out, and lights on its front for its status, in a half-tone grey and blue.
    - *As drafted:* a light grey metal case, its front grey above and slate blue below. Its input at one end and its output at the other, as they are on the schematic. *DC OK* lit green while it's supplied, as its light is now.
  - **A UPS** (a DC UPS, cased as a power supply today): the same body, green terminals at the top and the bottom, the top hatched for the air, lights on its front.
    - *As drafted:* three lights, *DC OK*, *BAT FAIL* and *BAT DISCHARGE*; the top terminals its alarm contacts, the bottom its battery and its DC. *DC OK* lit while it's supplied. *For the plan:* whether Simulate knows enough to light the other two; if not, they stay unlit.
  - **A relay:** about 1 × 1 × 2, its long side out from the plate, in a clear case. A red flag in its corner, which flips up to work the relay by hand. A small red light, seen from the front, while its coil is energised.
    - **Ruled 21 Dec 2026:** the flag only moves when it's worked by hand, just as the light only comes on when the coil's energised. So the flag stays put in Simulate, and the light, red where it's orange now, follows the coil.
  - **A relay's socket,** under it as now: dark grey, its release clip orange. **Ruled 21 Dec 2026:** its screws' heads silver, as Ferrule draws them now, a nice touch to keep. Along it, from the bottom: the commons' terminals; A1 and A2 just above them; the relay's seat; and at the top, above the relay, the NO and NC terminals. *As drafted,* each terminal has its number beside it, from the relay's part (11, 21…; A1, A2; 14, 12…), as many as it has.
    - **Approved from the mock-up, 21 Dec 2026:** the socket and the relay are built from its changeovers (2 or 4) and its device's width, a terminal a pole in each row; the ribs on the socket fall between the terminals, clear of their screws (the mock-up's first had them through 24 and 34). In `e272-relay.png`.
  - **An MCB's handle:** a bit thinner. Behind it, the green safe mark shows above the handle when it's off (open), and red below it when it's on (closed). In Simulate it follows the handle.
  - **An RCBO** looks the same, with two terminals at one end, its neutral's as well. **Ruled 21 Dec 2026:** N and L side by side at its load end, and **no fly lead**: Ferrule doesn't draw wires, not yet and maybe not at all (worth a brainstorm of what it could do). Mounted in a pan assembly, its two terminals face away from the middle, as a way's load end does. This changes E243's *a terminal a pole at each end* for an RCBO.
    - *For the plan:* where a pan's ways draw their breakers, the end with two terminals is the one away from the busbar.
  - **Distribution blocks** (*fantastic*, from the mock-up), as pictured: a block a pole, solid in its colour (brown, black, grey, blue, green), its name on its front (*L1*, *N*, the earth's mark), and one screw in its front for its cover. Cables in at the top and out at the bottom. The colours come from what each carries, as now.
    - **Ruled 21 Dec 2026:** more ways in at the top as a block's wider. A typical one has three at the top and two at the bottom, set apart (*XXX* over *X-X*). *As drafted,* the count from its ways, as `blockModel` takes them now.
  - **A selector's contact blocks:** an NO or NC block is added to the back of a 2 or 3 position switch, on the side for the position that works it. Green is NO and red is NC, as now (E193). They stack one behind another, so the more contacts a position has, the further they reach into the enclosure.
    - *Approved from the mock-up, 21 Dec 2026:* each side a column of its own, its blocks one behind another; a lit selector's lamp block in the middle. Where a contact's position isn't known, it goes in the middle. A push button's and a stop's blocks stay as they are.
  - *To look at once built:* each part in 3D beside its picture; a relay and an MCB on and off in Simulate; a selector with two contacts on one side and one on the other.
  - **Ruled 22 Dec 2026, on 0.9.123: kept as built:** *BAT FAIL* and *BAT DISCH.* stay unlit, as Simulate knows nothing of its battery; *DC OK* lit while it's supplied; one giving AC says *UPS*.

- [x] **E273. A terminal's colour, from its device.** *Built: PR 564.* *Feature. `devices.ts` (a terminal's device), `stripModel()` (`partmodels.ts`), the build pack's pick list and strip build-out (`buildpack.ts`, E24), `GaLayer.svelte`, E270.* *Your remarks, 21 Dec 2026:* terminal blocks come in different colours. The usual one for everything is a light grey; you've seen yellow used for UPS connections, blue for LV neutrals, and black or brown for LV lives. A lot of the others you've not seen used, but the colour can be taken from the device data. It's important information for the builders.
  - **Ruled 21 Dec 2026: beige to start** (*more like a mocha than a grey*, as in your picture `mockups\ref-earth-bar-and-terminals-not-for-repo.jpg`), not light grey. *As drafted,* the others: light grey, grey, blue, brown, black, yellow, orange, red, white or green. An earth terminal stays green and yellow, and has none to set.
  - **Where it shows:** in 3D; on the build pack's pick list, as a column beside each terminal's device; and on each line of a strip's build-out (E24), so the builder picks up the right one.
  - **On a layout, agreed 21 Dec 2026:** in its colour, by E270's rule, as a terminal now has a colour to set. Beige is drawn beige.
  - **Distribution blocks, by the same rule:** coloured by what they carry, as they are in 3D already, on a layout too.
  - Ferrule doesn't choose a terminal's colour or check it, as what each colour is for varies by firm. A fuse terminal starts black, and can be set like the rest (E283). The schematic stays black and white.
  - *To look at once built:* a strip of grey terminals with two blue and a yellow, in 3D, on its layout, in the pick list and in its build-out.

- [x] **E274. A network switch, and the back of a screen, built from their ports.** *Built: PR 564.* *Feature. `netSwitchModel()` (`partmodels.ts`), `screenModel()` (`models3d.ts`), `PortKind` (`model.ts`), as `moduleModel()` is built from a controller module's channels.* *Your remarks, 21 Dec 2026:* there are two styles of switch. An orange and black one with its terminals on top suits one that's purely an Ethernet switch, but it might be worth sticking to the single model, the dark blue one: terminals out of its front, Ethernet ports, and room for fibre ports. It would be good if they were all parametric, like the controller modules and their IO lights. The back of an HMI has ports on it as it needs them, terminal blocks for its connections, and a warning label.
  - **Ruled: one switch model, the dark blue one.** *From its mock-up, 21 Dec 2026: very, very good.*
  - **Ruled 21 Dec 2026: its pluggable terminal stays black, in this one instance,** as in the picture. Elsewhere pluggable terminals are green: they read at once as terminals and help ground the model in reality. A controller's modules keep theirs in their module's colour.
  - *Mock-ups, 21 Dec 2026:* `mockups\e274-network-switch.png`, drawn by `switchNew()` in `e272-parts-model.ts`; a screen's back in `e272-selector-and-hmi.png`, by `hmiBackNew()` in `e272-parts-model-2.ts`.
  - **A switch, as drafted:** dark slate blue, on a rail. On its front, from the top: a black pluggable terminal for its supplies and its alarm contact, flanged; its lights, *Power* and *Status*; its fibre ports, a duplex pair each; its Ethernet ports, two abreast; and an earth screw with its mark, and a white strip to write its address on. Its ports' numbers beside them.
  - **Its ports, from its data:** as many Ethernet and fibre ports as its ports say (`PortKind` has *ethernet* and *fibre* already), so its size follows. With none given, 8 Ethernet, as now.
  - **In Simulate:** *Power* lit while it's supplied; its ports' link lights as they are now.
  - **A screen's back, as drafted:** dark, with a ribbed edge; a green pluggable terminal for its supply; its ports as its data has them (Ethernet, USB, and a serial port for each serial comms point); a white label, and a warning label in yellow, with no maker's words.
  - *To look at once built:* a switch with 8 Ethernet and none, then 6 and 2 fibre; a screen on a door, open, from behind.

- [x] **E275. Lights that can be seen while Simulate runs, and the enclosure's own light.** *Built: PR 564.* *Tweak and feature, from testing 0.9.116. `scene3d.ts` (`PanelScene`: its hemisphere and directional lights; `show()`, which lights a part at an `emissiveIntensity` of 0.9), `Panel3dWindow.svelte`, `lightModel()` (`partmodels.ts`), `states3d.ts`, E155.* *Your remarks, 21 Dec 2026:* in Simulate the lights on the front of the panel weren't very visible. The 3D view has its own light to light the model, and that washes out the panel's lights when they're on. Maybe dim it greatly, or have a button to turn it off, so the lights can be seen; the model still needs lighting for its pictures. With it off and the door open, a panel would be pitch black inside, which might prompt a designer who's forgotten an enclosure light to add one.
  - ***Room light* in the 3D view's bar, while Simulate runs. Ruled 21 Dec 2026: it's dimmed when Simulate starts,** so the panel's lights can be seen, and pressing it turns it back on. *As drafted:* dimmed to about a tenth. Leaving Simulate turns it on again, as nothing's lit then. It isn't saved with the project.
  - **As drafted, a lit part glows brighter:** a lamp, a lit push button, and the lights on a relay, a supply or a switch, about three times as bright as now, so they read with the room light on as well. *Your remark:* you could never tell when the DC power supply's light came on. A lamp's lens has a soft glow round it while the room's dimmed. How bright is judged once built.
  - **As drafted, the enclosure's light lights the inside while it's on:** a real light at its place in the 3D view, shining into the enclosure and casting shadows. With the room dimmed and the door open, a panel with none is dark inside. Ferrule says nothing about it (R39): the dark is the prompt.
    - *Your remark, 21 Dec 2026:* it mustn't wash out the status lights on relays and supplies in turn, so it's only bright enough to bring the parts into view, and the lit parts stay easy to see, colours and all.
  - **Pictures, ruled 21 Dec 2026:** the ones Ferrule takes by itself, such as the build pack's front page (E155), are always taken with the room light on, as that's how they're meant to be looked at. A picture taken by hand can be an action shot, for a marketing department or a client: the room dimmed and Simulate's lamps lit.
    - *As drafted:* *Export picture…* and *Place on a sheet…* take the view as it stands, its room light and its lit parts as they are, which they do for the lit parts already. The room light is kept with the picture's shot (`Shot`, `shots.ts`).
    - *As drafted:* *Retake* on a sheet keeps the room light the picture had. Retaken outside Simulate nothing's lit, so an action shot is retaken with the room light on, unless Simulate is running.
  - **Ruled 21 Dec 2026, from the sweep: a door switch stays worked by hand in Simulate,** as any input is. Opening the door in the 3D view doesn't work it, so the enclosure light comes on when its switch is worked.
  - *To look at once built:* a door of lamps in Simulate, the room light on and then dimmed; then the door open and the room dimmed, with an enclosure light whose door switch is worked by hand, and with none.

- [x] **E276. Seven more models brought up to the same standard.** *Built: PRs 564, 569.* *Tweak, as E271 to E274 are. `trunkingModel`, `earthBarModel`, `contactorModel`, `switchModel` (v0.9 E158), `fuseModel`, `timerModel` (`partmodels.ts`); a thermostat is a timer with one dial today (`fittedModel` and `thermostatDial()`, `panel3d.ts`), LA-98.* *21 Dec 2026:* looked over Ferrule's other models as 0.9.116 draws them (`mockups\ferrule-models-now.png`), and you ruled which to bring in line. Your pictures are kept as `mockups\ref-fuse-holder-*`, `ref-timer-relay` and `ref-orange-modules-not-for-repo.jpg`, never in the repo (R45).
  - *Mock-ups, 21 Dec 2026,* in `mockups`, each beside Ferrule's model now: `e276-trunking-and-earth-bar.png`, `e276-contactor.png`, `e276-switch-and-fuse-holder.png` and `e276-timer-and-thermostat.png`, drawn by `e276-parts-model.ts`, beside them. Your picture of a good contactor is `ref-contactor-not-for-repo.jpg`.
  - **Looked at from the mock-ups, 21 Dec 2026:** the trunking and the fuse holder are good, and the thermostat and the timer much better; approved as drawn. The earth bar, the contactor and the switch disconnector changed as below, and their mock-ups redrawn.
  - **Trunking:** slotted, its fingers down each side under its lid, a line across each near its foot where it breaks off; the lid over the top of them; light grey. *As drafted,* a finger 6.5 mm and a slot 5.5, as slot spacing isn't standard between makes (19 Dec 2026).
  - **A contactor, ruled 21 Dec 2026: dark grey,** as in your picture, as it reads better as a device of its own than light grey did. Its main terminals at each end (1/L1, 3/L2, 5/L3; 2/T1, 4/T2, 6/T3), an auxiliary's beside them (13 and 21 at the top, 14 and 22 at the bottom, marked on its front), its coil's (A1, A2) on a step at the top with an orange label for its coil's voltage, and a base behind with its fixing slots. In the middle of its front, a window with an orange carrier in it, which goes in while its coil's on in Simulate; an orange tab beside it.
    - **Its auxiliary contacts, ruled: they follow the schematic.** Any of its contacts drawn on the schematic past the ones built in put a block on its front, of 2 or 4, numbered as the schematic numbers them; with none past them, there's no block.
    - **Ruled 21 Dec 2026, from the sweep: what's built in is the device's.** *Built-in auxiliaries* on a contactor's device: **none to start**, 1 NO (13 14), 1 NC (21 22), or 1 NO + 1 NC, as it depends on the range and size. The body marks only those, so the terminals drawn above (13 and 21, 14 and 22) are there only for 1 NO + 1 NC. *Found in the sweep:* the entry had said one was built in (13 14), while its body was drawn with two. *Your remark:* it's fine, as it's only visual: nothing but the model reads it.
    - *For the plan:* whether the front block's depth counts toward the part's depth, where it's checked against the enclosure's.
  - **A modular switch disconnector, ruled 21 Dec 2026:** the MCB's body and screws from E272, a module a pole, with one wide red handle across them (E158's red kept), in a dark window. **Its strip, ruled 21 Dec 2026 from the sweep: green while it's off and red while it's on,** above the window, as green is for safe. It's then the same way round as the MCB's mark (E272) and the block isolator's (E271). This turns round E158's strip as built (grey off, green on, `switchModel()`) and the line kept here earlier the same day. In Simulate it follows the handle.
  - **A panel thermostat:** a model of its own, not a timer's. Clip-on, light grey; a big dial on a °C scale, red where it switches a heater and blue where it switches a fan, as `thermostatDial()` decides now; its two terminals at the bottom.
  - **An earth bar:** brass, on two metal stand-offs, as they're conductive back to what it's fixed to (ruled 21 Dec 2026). **Ruled 21 Dec 2026: its M5 screws are for ring crimps,** so it has no wire holes. Each screw is on its washer, its head standing proud of the bar, and they're centred along it between its stand-offs.
  - **An earth block** (the Draft part from v0.6 E2, *Single* or *Double*, 2 to 24 terminals) has no model in 3D today, so it's drawn as a box. **Approved from the mock-up, 21 Dec 2026, as is the earth bar:** a solid brass bar **screwed flat to the backplate**, with no stand-offs (ruled 21 Dec 2026), through a screw at each end; a screw on its front for each terminal, with the wire's hole in its side under it, in one row or two (*2 up*) as its part has them. In `e276-earth-block.png`.
  - **A fuse holder:** light grey, a carrier a pole that hinges out from the top, a slot at its top to pull it by, and a label with its fuse's size and rating; its terminals at each end; an orange clip on the rail behind. No blown-fuse light, as that's left to procurement (18 Dec 2026).
  - **A timer relay:** bright orange, as in your picture, as it's commonly used and the colour sets it apart from the plain modular parts. Its terminals' numbers in a printed table at each end; its dials (three, as now) light grey on a scale; *U* green while it's supplied and *R* red while its output's on.
  - *To look at once built:* each in 3D beside its mock-up; a contactor with one auxiliary on the schematic and then three; a thermostat for a heater and one for a fan.
  - **Ruled 22 Dec 2026, on 0.9.123: an added contact block is a setting under the contactor's device, not a device of its own:** its size there (how far it stands proud of the contactor), drawn in 3D at that size and counted in Check's depth test, so a door part can't meet it unseen. *As found:* the block is put on by the schematic's contacts past those built in, at a set 34 mm proud (`contactorModel()`, `partmodels.ts`), with nothing for it on the device or the bill. *As drafted:* its maker's part beside its size, so the bill lists the block under the contactor, as it's ordered on its own.

- [x] **E277. A breaker's way on a pan assembly, set in Draft.** *Built: PR 563.* *Feature, over v0.9 E153 and E220 in part. `pan.ts` (`panSeats`, `panWays`, `ownLineSeat`, `drawnLines`), a breaker's Properties in Draft, `checks.ts` (`panChecks`), placing on a pan in Panel.* *Your question, 21 Dec 2026:* how are breakers assigned their way on a pan assembly, from the panel? That goes against the rule of design driving that kind of data. It should be driven from design, and then Check can flag a breaker that isn't drawn off a pan's supply, and so on.
  - *As found at 0.9.116:* a breaker's way is wherever it's placed on the pan in Panel (E153). Its phases come from how it's wired on the schematic, and E220 puts it on the nearest free poles of those. Check looks only at the neutral and earth bars' holes and the incomer. The pan joins nothing on the schematic (ruled 18 Dec 2026), so it has no part in Draft to hold its ways.
  - **Ruled 21 Dec 2026: set on each breaker.** *Pan way* in the Properties in Draft of a breaker, an RCD, an RCBO or a fuse fed from a pan's supply (PAN_L1 and so on, through its incomer). It offers only that pan's free ways whose poles match the lines it's wired from, as a point's *Channel* offers only free channels of its type (DE-40). *Not set* to start.
  - **Ruled 21 Dec 2026, from the sweep: only what's wired straight to the pan's lines gets *Pan way*.** An MCB on a rail fed from one of the pan's breakers is downstream of the pan, not on it, and has none. A 4-pole device wired straight to the pan's lines fits no way, as a way is three poles: Check says that, not that its *Pan way* isn't set.
  - **Ruled 21 Dec 2026: Panel adds it to the pan by itself,** on its way, with no step of placing it by hand, so there's nothing to get wrong there. Setting *Pan way* to *Not set* takes it off again.
  - **Ruled 21 Dec 2026: Panel only follows Draft.** A breaker on a pan can't be dragged to another way in Panel. *Your remarks:* a schematic is usually laid out in its ways' order (sheet 1 with 1L1, 1L2, 2TP and so on), so moving ways in Panel would leave the schematic's order inconsistent, and could be done by mistake. A way is part of the circuit's identity (its number, its neutral's and earth's holes), so it's set where the circuit is drawn, as a point's channel is set in Design and followed elsewhere.
  - Its neutral's and its earth's holes on the bars follow its way, as now (`barHole`).
  - **As drafted, Check:** one fed from a pan's supply with no *Pan way*; one given a way on a pan it isn't fed from, as its supply's been changed since. A way whose poles don't match the lines it's wired from is an error already (`panChecks`, *is drawn on L1, and on PAN1 it's on L2*), and stays. The bars' holes and the incomer are checked as now.
  - **Its way on the schematic, as it is now:** already printed by it (*PAN1 1L1*, *PAN1 way 3*; `seatSaid()` in `devicelabels.ts`), you noted. It's read from *Pan way* in place of where it stands in Panel.
  - A file from before: the way each breaker stands on in Panel becomes its *Pan way*.
  - **Ruled 21 Dec 2026, from the sweep: Draft decides the pan's incomer too,** as it does its ways. Today the incomer goes in its slot by being dropped near it in Panel (`panSeat()`).
    - *As drafted:* it's the device that switches a supply onto the pan's lines on the schematic (PAN_L1 and so on). Panel puts it in the slot by itself, and it can't be dragged out.
    - The slot's style and size follow that device: a modular switch disconnector, a block (E271), an MCCB (E268) or terminals. The pan's own *Incomer* setting is used only while nothing feeds it.
    - Check: a pan whose lines nothing feeds, or two things do.
    - A file from before: what's in the slot stays, and Check says if it isn't what feeds the pan's lines.
  - *To look at once built:* a pan of 8 ways and six breakers drawn off it, set in Draft; one rewired from L1 to L2; one drawn off another supply but given a way.

- ~~**E278. Parts on an internal wall's face.**~~ *Not wanted: struck through, ruled 21 Dec 2026 from the sweep: it's in 0.9.116 already. E150 made each internal wall's two faces surfaces, laid out as a side is, with rails, trunking and parts on them, drawn in 3D from the wall's face, and E166 and E167 have the pack say* bolt or welded stud *for what's fixed to one (`fixedWith()`, `buildpack.ts`). Its* As found *below was wrong. Try the socket on the C1:C2 wall in the QA; what falls short there is a finding.* *Feature. Panel's surfaces and canvas (`ga.ts`), internal walls (v0.9 E150), `panel3d.ts`, `buildpack.ts`.* *Your picture, 21 Dec 2026 (`mockups\ref-socket-on-internal-wall-not-for-repo.jpg`):* a socket on the C1:C2 wall, where C1 on the left is the pan assembly's section and C2 on the right the controls'. **Ruled: supported.**
  - *As found at 0.9.116:* an internal wall takes holes (a grommet, E192), but no part on its face.
  - **As drafted:** each internal wall's two faces are surfaces on the canvas, as the sides are (E267), named by the compartment each faces (*C1:C2 wall, C1 side*). A part, a generic part or a label plate can go on either, and is drawn on it in 3D.
  - Fixed as your ruling of 18 Dec 2026 has it: never a self-driller into an internal wall. The build pack marks its holes and says *bolts or studs*.
  - Its depth is room taken from the compartment it stands in, checked as a part on the backplate is.
  - *To look at once built:* a socket on a wall's C1 side, in 3D, on its layout and in the build pack.

- [x] **E279. An oval cut-out, edged with a grommet strip.** *Built: PRs 563, 568.* *Feature, over v0.9 E192. Cut-outs in `ga.ts`, `Hole3d` and `holeOutline()` (`scene3d.ts`), the build pack's cut list.* *Your picture, the same one:* an oval cut-out with a grommet strip all round it, for wires through an internal wall. **Ruled: supported.**
  - *As found:* a cut-out is square with an edging strip round it, or round (a gland, a grommet or a plain hole).
  - **As drafted:** *Oval* as a third shape, its width and height, its ends round; in an internal wall or a backplate; a black grommet strip round its edge, as E192's edging is.
  - In the build pack: marked by its two end centres and its width. How it's cut is the builder's, by your ruling of 19 Dec 2026 (corrected from the sweep, 21 Dec 2026). The strip is on the inventory by the length round it.
  - *To look at once built:* one in a wall between two compartments, in 3D and in the pack.
  - **Ruled 22 Dec 2026, 21:17 and 21:22, on 0.9.123 (the build's call 5): every cut-out is marked in the pack, and has a grommet on the inventory, generic, with its size.** *Your words:* if it's a cut-out it needs marking, and it'll be grommeted; just put *Grommet*, leave it generic and put the hole's size, or the oval's, or the rectangle's, and it's up to the builder to source. A line item prompts the need to get it, without Ferrule doing the heavy lifting: it's about digital acceleration, and a lot of the physical side is the builder's domain, like the screws ruled on earlier. So a plain round or square cut-out in a backplate or a wall is marked as the oval is, and every cut-out's line is *Grommet* with its size (*Grommet, Ø25*, *Grommet, 120 × 40 oval*, *Grommet, 92 × 92*), the oval's strip by its length going with it. *As drafted:* cut-outs of one size on one line, counted. *Your question, 21:26:* for an oval or a rectangle, the length round it or just its size? **Ruled 21:32, as drafted: both on its one line,** the size first, as it says which hole it's for and lets the builder pick a moulded grommet where one's made, then the length, as strip is bought by the metre (*Grommet, 120 × 40 oval, 0.29 m*; *Grommet, 92 × 92, 0.37 m*). A round one by its size, counted. With one only, the size: the length can be worked out from it, not the other way round.

- [x] **E280. The lock on a two-leaf door's other leaf.** *Built: PR 564.* *Tweak, over v0.9 E191 and E262. `doorFurniture()`, `behindLock()` and the lock's model (`models3d.ts`), `panel3d.ts`.* *Your picture (`mockups\ref-passive-leaf-lock-not-for-repo.jpg`):* the left leaf of a two-leaf door, where the right leaf has the lock. **Ruled 21 Dec 2026:** as found, each leaf has a lock of its own with a key on its front, and on a real door the leaf that shuts first has none.
  - **As drafted:** the leaf without the lock has a lever on its inside by its free edge, black, working a rod up and a rod down into the enclosure's top and bottom in their guides, and nothing on its front. The other leaf's lock closes over its edge, as now.
  - The right leaf has the lock to start, as pictured; a setting on the door swaps it.
  - **Ruled 21 Dec 2026, from the sweep: in 3D, opening the leaf without the lock opens both,** as it can't open while the locked one's shut on it. Shutting either leaves the other as it is.
  - *To look at once built:* a two-leaf door, shut and open, from in front and from inside.

- [x] **E281. A cam selector's back: its ways built into one body.** *Built: PR 564.* *Tweak, over v0.9 E151. `camModel()` (`models3d.ts`), a selector's device (*Style*: *Cam switch*).* *Your remarks and pictures, 21 Dec 2026 (`mockups\ref-cam-selector-back-not-for-repo.jpg`):* the other type of selector has a set number of ways built into it, as in the picture, rather than the modular blocks; its handle extends slightly.
  - *As found:* it's supported already, as a selector's device *Style* (*Cam switch*), for any selector. Its front is drawn, and its back as square stages.
  - **As drafted:** one round body behind the door's adapter plate, a stage for each pair of its contacts (from its poles and positions), its terminals on each stage at its top and bottom with their screws, and an end cap. Blue, as in your picture.
  - Its handle stands a little further proud than a 22 mm selector's, by *Stands proud* on its device, as now.
  - *Mock-up, 21 Dec 2026:* `mockups\e281-to-e285-mock-ups.png`, drawn by `e281-parts-model.ts`, beside it. Your remark on the first one: its terminals didn't meet its body (the lower ones were drawn as thin slivers apart from it). Each terminal now reaches into the body, top and bottom, shown from above and below.

- [x] **E282. Network and bus converters.** *Built: PR 564.* *Feature, alongside E274. `fittedKind` in `panel3d.ts` (network equipment gets the switch's model today), `netSwitchModel()`, a comms device's ports.* *Your picture (`mockups\ref-converters-and-relays-not-for-repo.jpg`):* converter modules, which have no model of their own: a comms device that isn't a switch gets the switch's model or a box. **Ruled: mock it up.**
  - **As drafted:** *Style* on network equipment, *Switch* (E274) or *Converter*. A converter is a dark DIN module, its width its device's; its supply and bus terminals pluggable and green (E274: green everywhere but the switch); its name and lights on its front, one for its supply, one for running and one for each bus; an Ethernet port on its foot where its ports have one. A narrow expansion module clips beside it, each its own device.
  - In Simulate its supply's and running lights are lit while it's supplied.
  - *Mock-up:* in `e281-to-e285-mock-ups.png`, a converter and three expansions. **Approved 21 Dec 2026** (*good*).

- [x] **E283. A fuse terminal's hinged carrier.** *Built: PR 564.* *Tweak. `stripModel()` (`partmodels.ts`), which draws a fuse terminal dark and a little deeper today.* *Your picture (`mockups\ref-fuse-terminal-not-for-repo.jpg`):* a black fuse terminal block. **Ruled: mock it up.**
  - **As drafted:** black, a little wider than a feed-through; its fuse in a carrier on its front that hinges out from its foot; *LINE* by its top terminal and *LOAD* by its foot; its marker on the carrier. A blown fuse in Simulate as now.
  - *Mock-up:* in `e281-to-e285-mock-ups.png`, two among beige feed-throughs (E273). **Approved 21 Dec 2026:** *look good*; real ones mightn't be black, but black sets them apart from feed-throughs at a glance, so it stays.
  - **Ruled 21 Dec 2026, from the sweep (`sweep-2026-12-21.md`): black is its colour to start, and its device can set another,** as any terminal's can (E273), so Ferrule still doesn't choose a terminal's colour. The pick list and its build-out show whichever it is.

- [x] **E284. Covers over a pan assembly's unused ways.** *Built: PRs 563, 568.* *Feature; needs E277. `panModel()` (`partmodels.ts`), the build pack's inventory.* *Your picture (`mockups\ref-pan-ways-and-covers-not-for-repo.jpg`):* yellow covers with the danger symbol over unused ways. **Ruled: add it.**
  - **As drafted:** each pole of a way with no breaker given it (*Pan way*, E277) has a yellow cover with a danger triangle, in 3D and on its layout. They come and go as breakers are given ways, and are never placed by hand.
  - **Ruled 21 Dec 2026, from the sweep: on a layout each is an outline with its danger triangle,** not filled yellow, so the 2D isn't crowded with colour. They're yellow in 3D.
  - On the build inventory: *Way cover*, one a pole left uncovered.
  - *To look at once built:* a pan of 8 ways with five breakers.
  - **Ruled 22 Dec 2026, 21:17, on 0.9.123 (the build's call 5), as suggested:** the way covers go on the bill of materials too, one a pole left uncovered, so they're ordered.

- [x] **E285. Shapes for the generic part: a drawing pocket and a UPS sled.** *Built: PR 563.* *Feature, over v0.9 E226 and E267's list. The generic part (`stands.ts`, R52), its Properties (`GaProps.svelte`), its model in 3D (`panel3d.ts`, `models3d.ts`).* *Your remarks:* some panel doors have A4 tray pockets for drawings and schedules. **Ruled: a generic model for it.** *From the sweep, 21 Dec 2026:* E267 had a plan pocket as a generic part, none of them a part of its own, so how it would be drawn was open. You'd wondered the same.
  - **Ruled 21 Dec 2026: a library of shapes for the generic part.** *As drafted:* *Shape* in its Properties, *Box* to start. The shape is only how it's drawn: it's still the generic part (R52), never a part or a device of its own, with its size, its depth and its cut-out, on the bill by its name. More shapes go on the list as they're asked for.
  - **A drawing pocket:** on a door's back (its *door back* surface), **A4 portrait to start (ruled 21 Dec 2026)** or landscape, its size its own; a grey tray open at its top, its front about two thirds of its height, fixed at its corners; drawings in it in 3D.
    - *Mock-up:* in `e281-to-e285-mock-ups.png`, portrait.
  - **A UPS sled, ruled 21 Dec 2026: one with diagonal braces.** *As drafted:* a steel tray as wide and as deep as the part, with a low lip along its front and sides, held by a diagonal brace under each end, from its front edge back down to the plate. It's screwed to the backplate through its back flange and the braces' feet. What stands on it (E226's *Stands on*) stands on its tray, as its top edge is the tray's.
  - *To look at once built:* a pocket on a door's back; a sled 300 wide and 200 deep with a UPS standing on it, in 3D and in the pack.

- [x] **E286. The second device label, on the trunking above to start, and drawn.** *Built: PR 563.* *Tweak, over v0.9 E253 and its ruling of 19 Dec 2026. *Second label* in *Rules of thumb* (`layoutRules.secondLabel`: `ga.ts`, `model.ts`, `PanelWindow.svelte`), *Device labels* (`devicelabels.ts`, `SchedulesDialog.svelte`), the fitting steps' line (`tickdone.ts`), the pack's rail pictures (`buildpack.ts`, `PackPrint.svelte`); the layout (`GaLayer.svelte`) and 3D (`panel3d.ts`, `trunkingModel()`).* *Your picture, 21 Dec 2026 (`mockups\ref-panel-overview-not-for-repo.jpg`):* each IO module's tag (MOD9 to MOD13) on a white label on the lid of the trunking above it, so it can still be read once the module's wired and its own label is covered. **Ruled 21 Dec 2026: supported, shown to start, and the trunking preferred.**
  - *As found at 0.9.116 (corrected from the sweep, 21 Dec 2026):* E253 is built. *Device labels* in *Schedules* lists a label for each device, two each. *Second label* in *Rules of thumb* puts the second *On the backplate above it* (to start), *On the trunking above it*, or *None*. The inventory counts them, the fitting steps have a line to tick, and the pack's rail pictures show both. The second label isn't drawn on a layout or in 3D. This entry was first logged with a setting (*Device tags*) and an inventory line (*Tag labels*) of its own, repeating E253's: both struck, ruled 21 Dec 2026.
  - **Ruled 21 Dec 2026: *Second label* starts at *On the trunking above it*,** turning round E253's ruling of 19 Dec (the backplate). *On the backplate above it* and *None* stay. Your note: IEC guidance prefers the backplate, since a label there can't be taken away with a lid, and E253 found a BMS contractor's specification that won't have one on a removable lid. But it reads badly once the wiring's in, and on the lid is the only way you've seen it on site so far, and a solid way of doing it.
  - **What's new is that it's drawn,** on the layout and in 3D, wherever *Second label* puts it: on the face of the run's lid, or on the plate just above the device. It moves with its device and is never placed by hand.
  - **Which run, ruled 21 Dec 2026** (what *above it* means on the trunking):
    - A run labels only what's below it, never what's above, even between two rows: one way round everywhere, so a label on a lid always means the device under it.
    - A vertical run labels what's to its right, never its left, as the panel's read left to right as it's read top to bottom.
    - One second label a device: from a run above it first, and only with none above, from the vertical run to its left. A relay in a corner between two runs is never labelled twice.
    - *As drafted, from the sweep:* a device counts as under a run where its middle is.
    - A device with neither is listed in *Device labels* as *no run to put it on*, for the builder's judgement, and so the gap shows in the pack.
    - On a horizontal run a label's centred over its device, near the lid's edge toward it; on a vertical run it's turned to read along the lid and centred on the device beside it.
  - **Ruled 21 Dec 2026, from the sweep: drawn no wider than its device,** its text fitted to it. It shows that a label goes there, not the size it's printed at, which is the builder's.
  - **Ruled 21 Dec 2026, from the sweep: what has its own stays out, as E253 has it:** a terminal strip and its terminals (SC-17), and a door device.
  - **Ruled 21 Dec 2026: a breaker on a pan isn't labelled.** *Your remark:* they usually aren't, and where they are it's on the middle of the assembly, by its way. So one on a pan's ways is left out of *Device labels*, neither label, and is never *no run to put it on*: the pan's cover already marks each way's number and its lines (E208), which is what names it there. The pan itself is labelled as any device is.
  - *Mock-up, 21 Dec 2026:* `mockups\e286-tags-on-trunking.png`, drawn by `e286-parts-model.ts`: a row of five IO modules, the run above them labelled, in 3D and on its layout.

- [x] **E287. A label plate's text split above and below its cut-out.** *Built: PR 563.* *Tweak, over v0.8 E4 and E23. `TEXT_PLACES` (`model.ts`), `plateLinesLayout()` (`plates.ts`), a plate in 3D (`panel3d.ts`) and as made (`platemake.ts`).* *Your picture, 21 Dec 2026 (`mockups\ref-lamp-label-plates-not-for-repo.jpg`):* a plate of its own under each lamp, its text in two parts, one above the lamp and one below. **Ruled 21 Dec 2026: supported, as a split.**
  - *As found at 0.9.116:* a label plate can have a lamp's cut-out and four rivets, but its text sits as one block in one of its places (top, bottom, a corner or a side, or the middle).
  - **As drafted:** *Split* as one more place for its text, above its cut-out and below it; with no cut-out, at its top and its foot. No new field: a plate's text is written as now, a line at a time.
  - **Ruled 21 Dec 2026, from the sweep: a blank line in its text marks the split,** so two lines can go above as easily as one. With no blank line, the first line goes above and the rest below. A help dot beside *Split* says so.
  - **The plate keeps its own colour** (v0.8 E23), and the lamp's lens is in the lamp's colour (E270): two colours, each set on its own, as in your picture of white plates under red lamps. A plate can be set to the lamp's colour, but isn't tied to it. *Corrected from the sweep, 21 Dec 2026:* this line had said the plate was in the lamp's colour. It's one plate on its layout, in 3D and on the engraving list.
  - Neither two plates to a lamp (two on the engraving list, lined up by hand) nor a plate made from the lamp itself (lamp plates set apart from every other plate) was taken up.
  - *To look at once built:* a door of five lamps, each with a split plate, in 3D, on its layout and on the engraving list.

- [x] **E288. Ferrule's own device letters: one set, IEC's where it reads well, R for a relay, C for a contactor, TX for a transformer, SKT for a socket, E for anything earth and B for a button.** *Built: PR 559.* *Tweak, reversing part of DESIGN.md §8. `designations.ts` (`IEC_81346_2_2019`, `STANDARDS`, `validateOverride()`), `tags.ts` (`tagPrefix()`), `model.ts` (`designation`, `PLANT_CLASSES`), `validate.ts`, `panel3d.ts` (`plant.prefix` read as C and K), `docs/designations.md`, `docs/DESIGN.md` §8.* *Your remarks, 21 Dec 2026:* demoing a drawing to a colleague who doesn't know panel drawings, you said *that's a contactor*, and it wasn't obvious beyond pointing at the symbol. As much as you like following the IEC, C for a contactor and R for a relay would make the drawings far easier to understand. It moves Ferrule away from the standard, but the drawings are read by a huge range of people, few of whom have read it.
  - **Ruled 21 Dec 2026: one set, Ferrule's, and the only one.** No choosing a standard and no overrides, as Ferrule is a platform with an encouraged style.
  - **Ruled 21 Dec 2026: single letters wherever there's one, and IEC 81346-2's letter kept wherever it still fits well.**
  - *As found at 0.9.116:* one standard, IEC 81346-2:2019, in `designations.ts`. Every project file carries `designation.standard` and per-kind `overrides`, but neither is on a screen. DESIGN.md §8 planned a list of standards to choose from, and overrides (*R for relays*) behind an advanced option, discouraged. Ferrule already parts from IEC in two places: A for a controller, and a breaker under F.
  - **Ruled 21 Dec 2026, later: a transformer is TX,** as on the panel builder's drawing below. Two or three letters where they read better than one; single letters everywhere else.
  - **Ruled 21 Dec 2026, later: a socket is SKT,** as X reads as a terminal to someone who's never read the IEC.
  - **Ruled 21 Dec 2026: no key on the drawing.** The letters are to explain themselves, which is why they're chosen as they are. (A key was floated, a table of the letters a project uses.)
  - *Your remark:* Ferrule had already parted from the IEC, with A for a controller, so this isn't the first step away.
  - **The set:**
    - **R** a relay and a timer relay (was K). A timer relay is a relay, as IEC's K had both.
    - **C** a contactor (was Q).
    - **TX** a transformer (was T), ruled.
    - **SKT** a socket outlet (was X), ruled.
    - **E** anything earth (was X), ruled 21 Dec 2026. It reads more directly as earth. *Found in the sweep:* the earth block is the only earth that takes a tag today: it's drawn as a *terminal* kind (so X), which it leaves for an earth kind of its own. An earth terminal in a strip is numbered by its strip, as every terminal is (X1, or whatever the strip's named); an earth symbol and the earth bar take no tag.
      - *PE, protective earth, was floated and left (21 Dec 2026):* not every earth Ferrule tags is protective (the earth block takes screens and functional earths too, v0.6 E2), and E covers them all.
    - **B** every push button (was S), ruled 21 Dec 2026, and **ES** an emergency stop: a push button whose *Head* is *Emergency stop*, given by Ferrule from it. *As found:* an emergency stop is tagged S today, as every push button is (*Head* on the push button, v0.7 E24); there's no ES yet. **A *Key* head, ruled 21 Dec 2026 by your test, latching or not:** a button that springs back is a button (B), one that stays where it's put is a switch (S). Ferrule's *Key* head stays where it's turned (v0.7 E24; Simulate latches it, `sim.ts`), so it's a key switch: **S**. A key that only lets a button be pressed, which then springs back, isn't a head Ferrule has; if it's ever added, it's a button (B). An emergency stop stays in too, but it's its own: ES.
    - **S** a selector or key switch (was also push buttons).
    - **A switch worked by a quantity is lettered by what works it** (was B), from its *Operated by*, ruled 21 Dec 2026: **TS** temperature (a thermostat), **PS** pressure (a differential pressure switch too), **FS** flow, **LS** level. Ferrule knows what works it, so it's given by itself. Position: **AS**, *actuated switch* (*ruled 21 Dec 2026, your suggestion:* more generic than DS, as it isn't only ever a door). A ΔP sensor in the field stays plant, class B.
    - Kept as IEC has them: **Q** an isolator or switch disconnector (*ruled 21 Dec 2026: it reads well enough*; I is barred as it reads as a 1, and S is push buttons); **F** every protective device, a fuse, MCB, RCBO, RCD or surge device, as now; **P** a lamp (a pilot light, so it reads either way; *ruled 21 Dec 2026: P stays*, as L was floated but L1, L2 and L3 are on every power sheet, and a lamp at sheet 1, column 5 would be L1-5); **X** a terminal or connector; **W** a busbar, distribution block or cable; and **A** a controller, as now.
    - *No motor:* a motor isn't a part any more. It's plant, its class set by the user (M, *Motor or actuator*), so it has no letter here; `designations.md`'s Motor row goes.
  - **From the panel builder's drawing in `C:\Temp\eCAD`** (a job document, private, never for the repo), looked at on your word: its relays are R (R30, R40, and FR1 and ESR1 named for what they do), its breakers are MCBs named for where they sit (PMCB1 before a transformer, SMCB1 after it, CMCB1 for a socket), its transformers TX, and its lamps carry no tag, only their legend. It has no contactor. So R agrees with what's out there, and TX was taken from it.
  - **Ruled, as a rule (R53), 21 Dec 2026: a tag identifies; it never describes.** *Your words:* tags are purely an identifier, not information. They're about instant recognition: a relay, R1-12, at a glance; putting information in a tag perverts that. You'd got carried away by the panel builder putting it in theirs, and forgot why Ferrule keeps a very specific, basic way of tagging. It goes in `rules.md` beside R3 (*Generate, don't type*), which it sharpens.
    - **Ruled with it, 21 Dec 2026: every part's and controller's tag is generated; every plant's is the user's.** A plant's letters are always typed (SEF, AHU, DPS); its number is Renumber's from where its first view is, its family's next free (v0.8 E348), or typed with them. *Your remark:* a controller is its own thing, not plant (it's Design's, with its own window). Its modules are held beside plant in the file so they can be laid out as plant is, but they're the controller's: tagged A from its map (R16), never typed.
    - **How a plant named by the site is found on the drawing** (*your question, 21 Dec 2026: does a plant named FCU-04-N-02-TT break the ethos that everything has a sheet-column?*). As found at 0.9.116: given only letters, a plant's tag is them and its sheet-column, as a part's is (TT-7-12); given the site's name, typed or from a family, that's its tag, with no sheet-column, as it has to match the points list, the BMS and the labels in the field. It's found through the wiring, which carries the sheet-column: from its channel on a module tagged by sheet-column (A7-12), the wire runs to its view on the same sheet, or ends in a link end that prints its partner's place (11-3, sheet 11, column 3) where it carries on to it. The *what* is the plant's tag; the *where* is the link end's reference. Elsewhere, the points schedule gives its module and channel; the cable schedule gives the panel terminal it lands on (7-14); Check's finding jumps to its view. A plant drawn more than once also shows its other views' places in brackets (v0.6 E28). *Corrected the same day:* a plant's point isn't named with its sheet beside it, as first said here; only a module's point drawn away from its module's first view is (`pointLabel()`). Nor does the channel on the drawing say the plant's tag: E139's naming of a channel by its point is the Expectations window's (`channelSaid()`).
    - **Ruled 21 Dec 2026: a plant needs no sheet-column of its own, and 0.9.116 is right as it is.** *Your words:* a part carries its sheet-column to marry the physical world up with the drawing: see fuse F1-31 in the panel and you go to sheet 1, column 31. Field equipment is identified through its terminals, which follow the same numbering, and if it's on another page you follow the wire, which is what link ends are for. Nothing's lost and everything's findable; the rule that every single thing has a sheet-column was one you'd told yourself, not Ferrule's.
    - **Ruled 21 Dec 2026: a controller's *Prefix* box goes** (*A unless the project uses another*, in its Properties, `ControllerProps.svelte`), an override of the kind this entry removes, found writing this up. A controller and its modules are always A. A file from before that changed it goes back to A when opened, unless its tags are fixed or its numbering's locked.
    - **Why the line falls where it does** (*your words, 21 Dec 2026*): what's within the panel is within Ferrule's scope, so Ferrule defines it and it has a set tag: we own it, it's part of the panel. Everything external, in the field, can be anything (an AHU, a DPS), so it has to be flexible and set up by the user. A power supply or battery that sits in the panel is still plant, a device rather than a consistent part like a relay or a transformer, so it's named by the user too: PSU, or PUPS for a combined power supply and UPS. So it's parts and controllers Ferrule defines, and plant, which varies, the user sets up.
  - **Ruled 21 Dec 2026, on second thoughts: a part's tag is only ever its letter and its sheet-column; what it's for goes in its label, as now.** The aim was tags that read straight away (R a relay, C a contactor), not names. PMCB or FSR in a tag puts a description into an identifier and muddies how tags are managed, so a breaker before a transformer is F1-12, with what it's for in its label. *Struck, the same afternoon:* purpose names typed as a part's tag (PMCB, SMCB, FSR), and then typed as its prefix with letters only.
    - **The sheet-column stays on every tag.** *You asked whether, foundational as it's been, it's still the best call; as drafted, yes:* it's what finds a part on a printed sheet on site, as a wire's and a terminal's number does. The panel builder's FR1 and PMCB1 carry their purpose in the tag because their numbers are only a count; Ferrule's labels already say it.
    - *As found at 0.9.116:* a part's *Tag* box takes anything typed (FSR1), kept through Renumber only with *Tag fixed* ticked.
    - **Ruled 21 Dec 2026:** the box shows the tag Renumber gives and can't be typed in, as R3 already has it. *Tag fixed* freezes it, through Renumber and a move, for a drawing that's been issued. A file from before with a tag typed by hand keeps it while it's fixed, and Check says it isn't a letter and a sheet-column.
    - Four letters, allowed for PMCB, aren't needed for parts now: the set's longest is three (SKT).
  - **Ruled 21 Dec 2026: plant's hyphen rule holds for parts too.** A prefix of more than one letter is followed by a hyphen, a single letter isn't, as plant's are (SEF-3-13, B3-13). So R1-12 and C11-4 are as they were, and TX-12-2, SKT-3-5, ES-4-8 and TS-6-2 take one, which stops PS-1-5 reading as PS1. *(Your worry was R-1-12: a single letter never takes one.)*
  - **Ruled 21 Dec 2026: plant has no classes to pick from, reversing v0.7 E28's list.** Its prefix is typed, as SEF, AHU and DPS are now under *Other*: you'd usually choose them yourselves. (LT was floated for a light in the field, but LT is the lamp test terminal.)
    - *As drafted:* `PLANT_CLASSES` and its pick list in *Plant set up* (`PlantSetUp.svelte`) go, and *Prefix* is a box. With nothing typed a plant shows `?`, Renumber leaves it and Check counts them, as now.
    - A file from before keeps each plant's letter as its typed prefix, so nothing on a drawing changes.
    - **How 3D picks a plant's model** (*as found,* `fittedKind()`, `panel3d.ts`), in order: a controller's module; the *3D model* picked on its device (E195: Heater, Filter fan, Exhaust filter, Enclosure light, Thermostat); a device of network equipment (the switch, E274); its mark (an energy or usage meter, a battery, a power supply); the letters C (a battery), T (a drive) and K (a module); anything that gives a supply, as a power supply. With none of these (no mark and no device, or a device with nothing picked) it's a plain block at its size, dashed where its depth is a guess.
    - *As drafted, from your question:* keep it automatic, with the device's pick first, as now: only the letters go. K is covered by the module already, a battery by its mark. A drive, which only had T, gets *Drive* on the device's *3D model* list. So a pick is needed only where nothing else says what it is, and with nothing at all it stays the plain block, which is honest: something of that size is there.
    - With no classes, the clashes that held E and B back (plant's *Heater or light* and *Sensor, switch or meter*) are gone.
  - **R and C are Ferrule's now, not IEC's** (IEC has R for restricting, a resistor or diode, and C for storing, a battery or capacitor). If a resistor or battery symbol is ever added, it takes another letter.
  - **`rules.md` with it:** R53 added; R23's example (`K2-12/2`) becomes `R2-12/2`; R16 (controllers tagged A) stands.
  - **The choice goes:** `designation.standard` and `overrides` leave the model; `designations.md` becomes *Ferrule's letters*, its reasoning kept, saying where and why it parts from IEC (A, R, C, TX, SKT, E, B, ES, the switches lettered by what works them, breakers under F); DESIGN.md §8 says there's one set.
  - **A file from before:** its tags take the new letters when it's opened (K10-16 becomes R10-16, Q11-4 on a contactor C11-4, T12-2 TX-12-2, X3-5 on a socket SKT-3-5 and on an earth block E3-5, S4-8 on a push button B4-8 or on an emergency stop ES-4-8, B6-2 on a thermostat TS-6-2); their positions don't change. A fixed tag (*Tag fixed*, or held by *Lock numbering*) is kept as it is. Plant keeps its letter, now typed. Wire and terminal numbers are positions, so they're untouched; *Device labels* follow the tags.
  - *To look at once built:* Level 4 opened: relays R, contactors C, transformers TX, sockets SKT, earths E, buttons B and an emergency stop ES, a thermostat TS, isolators still Q, cross-references and contact tables with them, the build pack's device labels; a plant's *Prefix* typed, and a battery, a drive and a module still drawn as themselves in 3D.

## From the QA of 0.9.116 with Level 4

*Logged 21 Dec 2026, on your word, from your QA of 0.9.116 with Level 4 (the QA pack, Part A, 1 to 4, up to drawing 2). Your* LB *notes were looked into in `QA 0.9.116 with Level 4\QA 0.9.116 findings so far.md` (its F, X, T and N numbers are named in each entry) and ruled one by one in chat the same evening. **Ruled** is your word; **as drafted** is Claude's, to strike or change. Pointers are as read at 0.9.116. Two reviews close the section and come before anything they hold is built: the UX review of Design (E319) first, then N1's review of Design's data (E320). F3 and N7 are folded into E320, N3 into E319, F4 into E314 and F5 into E292.*

- [x] **E289. A step moves on when you answer it.** *Built: PR 558.* *Fix (F1). `Steps.svelte` (a step opens the next only when it goes from unanswered to answered), `PlantSetUp.svelte` (*Nothing to add* only `{#if fresh}`; each mark tile calls `saw("mark")` on its click).* *Your notes:* picking a *Group* doesn't move on; *Nothing to add* on Information does nothing the second time; *Mark* → *Other* closes the step before its letters are typed.
  - *As found:* a default already counts as answered, so picking it changes nothing; *Nothing to add* shows only on a new plant; every mark tile marks Mark as seen, *Other* included.
  - **Ruled 21 Dec 2026, as described:** any pick made by hand folds the open step and opens the next, a default picked again included. *Other* keeps Mark open until its letters are typed. *Nothing to add* always ends the step, and always shows while Information is open.
  - *To look at once built:* a new plant set up by clicks alone, each step folding as it's answered; Information reopened and *Nothing to add* pressed again; *Other* with nothing typed staying open.

- [x] **E290. Network goes by the item, never its tag, and leads with its description.** *Built: PR 562.* *Fix (F2). `NetworkView.svelte` (the port picker, `${plantId}|${group}` labelled `plantLabel` and group; *Put a device on it…*; `eqByTag` and the diagram's `pickOf`), `networkdraw.ts` (a bus's `from` matched to equipment by tag), `network.ts` (`updateNetwork()`), the equipment set-up.* *Your notes:* picking a port for a bus, *U? A*, it doesn't know which device, and whichever you pick it goes on one; you picked all four and every one took you to the same. *Your screenshots, 20:14:* clicking either *U?* box on LAN 1 highlights both.
  - *As found, in `L4-01_20261221.ferrule`:* both MS/TP buses are on Converter 1's COM A, while the diagram draws both under Converter 2. Undrawn equipment has no tag yet, so all of it reads *U?*: the picker lists *U? COM A* twice with nothing between them, the diagram hangs a bus from the first box whose tag matches, and a click picks every box of that tag. The picker's values and the store both go by the item, so the slip that sent every pick to one gateway is elsewhere: to find at build with your file. LoRaWAN behaves only because it's drawn and has its tag, U1-56.
  - **Ruled 21 Dec 2026:** everything in Network identifies an item by the item itself, never by its tag or name: the diagram's boxes, a bus's tie to its equipment, a click, the port picker and *Put a device on it…*. A click on a box picks that item alone.
  - **Ruled 21 Dec 2026: the diagram and the pickers lead with the description.** *Your words:* a tag on network devices is kind of pointless in the network diagram, secondary at best. A box reads its description first, its tag under it or left off while it's *U?*; its IP under the box and a bus device's unit id stay as now. The picker reads *Media Converter 2 · COM A*, grouped by device.
  - **Ruled 21 Dec 2026: network equipment must have a description.** Its set-up can't be finished without one, only thrown away. To make that easy, a new one starts with a generic description to change: *Gateway 2*, *Switch 1*.
  - *To look at once built:* Level 4's two converters, each bus put on its own *COM A* and drawn under it; a click on each box picking it alone; a new gateway starting as *Gateway 3*, and its description emptied refusing *Done*.

- [x] **E291. A switch on a network is listed with its devices.** *Built: PR 562.* *Fix (F7). `NetworkView.svelte` (`listed` and the rows built with `!m.host && !m.switch`, the device list in the network's set-up), the switch's page.* *Your note:* you put the switch on LAN 1 and it vanished: nothing says whether it's on the network, and it can't be taken off.
  - *As found:* a switch isn't drawn as a device (it's drawn as a layer once something's wired through it), and the network's *Devices* list leaves it out the same way, so nothing shows it and nothing removes it.
  - The diagram's rule stays as it is.
  - **Ruled 21 Dec 2026:** a network's device list shows its switches as devices like any other, in their place in the order, with the same ↑, ↓ and ✕. *From the sweep, 21 Dec 2026:* that list is the page's *Devices on it* card, by E321 (the fly-out's *Devices* tab goes), so a switch's row there has E321's drag handle and ✕.
  - *As drafted:* the switch's own page says which network it's on, with the same ✕ to take it off.
  - *To look at once built:* a switch put on LAN 1 listed among its devices, moved, and taken off again.
  - *Seen on 0.9.123, 22 Dec 2026:* the switch's set-up says nothing of its network, and its page's head says it only where Design has the switch on one. Yours is wired on the network in Draft and not put on it in Design, so nothing shows. Answered by N10, Design following Draft (`qa-v0.9.123-findings.md`).

- [x] **E292. A point keeps its settings when its terminals go.** *Built: PRs 558, 566.* *Fix (F6). `deletePin()` and `updatePlant()` → `cleanPoints()` (`ops.ts`), which drops a point once none of its terminals is left; the point's Terminals step (`PointTerminals.svelte`, in `PointSetUp.svelte`); `checks.ts`.* *Your note:* deleting the alarm terminals from *Terminals* deleted the alarm point on the plant.
  - *As found, tried on a copy of your file:* deleting both of FAI-04's terminals with `deletePin()` took the *Alarm* point with them, its form, roles and condition lost.
  - **Ruled 21 Dec 2026, as described:** a point stays when its terminals go, keeping everything set on it. Its Terminals step shows as not done, and Check says it has none. A point is deleted only by *Delete* in its own set-up.
  - *To look at once built:* FAI-04's terminals deleted and added again, the *Alarm* point there throughout. And **F5**, earmarked for this QA (ruled 21 Dec 2026): whether picking from a drop-down in the *Terminals* fly-out still sometimes closes it. It couldn't be made to happen reliably, so it's watched for here rather than built.
  - **Ruled 22 Dec 2026, on 0.9.123 (the build's call 3): an edit in the one line that would delete a point asks first,** naming the point, with *Keep* as the default. *Your words:* ask on one-line edits that may delete a point, with the expectation they may be accidental.

- [x] **E293. Check gives an error for a supply shorted to its return through contacts.** *Built: PR 558.* *Fix (F8). `checks.ts` (no short check today), the short `sim.ts` finds while running (*Supply shorted straight to return through closed contacts*), the colour graph (`legcolours.ts`) left as it is.* *Your note:* you took a relay's switched output straight into 0V; Check didn't flag it, and you'd made a switched short circuit. The only sign was the wire's colour, *Auto · none*, because CCT's orange and 0V's white meet there.
  - *As found:* Simulate catches it only once it's running and the relay has made; Check has nothing.
  - **Ruled 21 Dec 2026: an error, not a warning**, as it's a significant fault: any path that joins a supply's line to its return through contacts alone, with no load between, whether it's closed at rest or only when something makes. It names the supply, the return and what closes it: *CCT is shorted to 0V when FR1 makes (sheet 1)*. Worked out as Simulate already does.
  - **Ruled 21 Dec 2026: nothing more for the wire's colour.** It's a user error, and the error is enough.
  - *To look at once built:* the wire from 0V to 1-36 put back on a copy of Level 4, and Check's error; the drawing as it now is, with none.

- [x] **E294. A module's points each have a form of their own, and only channels take plant.** *Built: PR 558.* *Fix (F9), with the QA pack's Part C, 1. `generateModule()` (`controllers.ts`), `channelTypes()` (`design.ts`), a module's points in *Terminals* (`TerminalsBody.svelte`), `suggestAllocation()` (`design.ts`), `checks.ts`.* *Your notes:* you couldn't find how to change *24V out* to *Power output*; a universal module's channel has no *Form* to change.
  - *As found, in your file:* *Generate* gave each universal module's *24V out* a channel's form (*Volt-free contact*). On a universal module any channel's form makes a universal channel, so *24V out* sat among the channels, with no *Form* step, and *Suggest* put a sensor on it on all three: FCU-04-N-07-TT, FCU-04-S-09A-TT and ACU-04-TT. Part C, 1: *Generate*'s *Form* does nothing to a channel that keeps its name, drops its roles, and leaves Check reading every sensor as a dry input wired to a live conductor (39 false errors).
  - **Ruled 21 Dec 2026, as suggested:**
    - Each point in a module's *Terminals* has its own *Form*, so *24V out* is set to *Power output* where it is.
    - The form picked in *Generate* is the form its channels get, and only the channels: a point *Generate* doesn't make keeps its own.
    - *Suggest* only uses points whose form is a channel, so power and comms points are never offered.
    - Check gives an error for a plant point on a module point that isn't a channel: *FCU-04-N-07-TT Value is on 24V out, which isn't a channel*.
  - *To look at once built:* Level 4's three universal modules generated again without emptying the line, each channel *Analogue input* and *24V out* untouched; *Suggest* leaving *24V out* alone.

- [x] **E295. A tag's family is everything up to its unit number.** *Built: PR 559.* *Tweak (X1). `web/tagfamilies.ts` (`familyOf()`, `freeTag()`; a tag is read as `/^([A-Za-z]+)-(\d+)-(.+)$/`).* *Your notes:* the tag lets you edit only *N-08B-TT* of *FCU-04-N-08B-TT*; it says *FCU* but fills in *FCU-04*; what's renumberable?
  - *As found:* a family is read as letters, a number and the rest: *AHU-01-SF* is *AHU*, unit *01*, then *SF*. *FCU-04-N-08B-TT* reads as *FCU*, unit *04*, then *N-08B-TT*, so the number counted on is the level.
  - **Ruled 21 Dec 2026: a family is everything up to the unit number,** so *FCU-04-N-01*'s is *FCU-04-N*, and the next free counts on the unit number (*FCU-04-N-15*). What follows it (*-TT*) is kept.
  - *As drafted:* the unit number is the tag's last number, letters after it included: *FCU-04-N-08B-TT* is family *FCU-04-N*, unit *08B*.
  - *To look at once built:* a new plant in *FCU-04-N* offered *FCU-04-N-15-TT*; *AHU-01-SF* families as before.
  - **Ruled 22 Dec 2026, on 0.9.123: kept as drafted.**

- [ ] **E296. A copy's description is worked out from its tag.** *Feature (X2), reversing v0.5 A74 (a copy's description left empty). The plant set-up (`PlantSetUp.svelte`: *Tag* before *Description*), `DuplicateDialog.svelte`, `importpoints.ts`, a pattern per tag shape and its words in the project (`model.ts`), `validate.ts`.* *Your note:* a copy's description wasn't copied. With 39 sensors that's 39 descriptions typed by hand, differing only by what's already in the tag.
  - **Ruled 21 Dec 2026: a description follows its tag,** from a pattern Ferrule learns from the first description you type, with nothing to set up first.
    - **The tag comes first** in the set-up, then the description.
    - **The pattern is kept for each tag shape** (its family and its ending), so every *FCU-04-N-…-TT* shares one, and *EF-04-N-001* and *EF-04-N-001-TT* have one each.
    - **A part of the tag found word for word in the description is linked to it by value:** *FCU Supply Air Temperature, Level 04, North, Unit 02* links *FCU*, *04* and *02*. A part that stands for a word (*N* for *North*, *TT* for *Temperature*) is linked by meaning, its words kept by the part's place in the tag, so *N* third means *North* without meaning it everywhere.
    - **A new code asks once:** a copy with *S* shows *South?* as a gap; filled in once (*Read S as South from now on?*), it's known from then on.
    - **A generated description shows in grey** until it's kept. Typed over, it's yours, and the pattern leaves it alone. Skipped altogether, the description is plain text and a copy keeps it as typed.
    - **A tag with fewer parts than its pattern needs** leaves the gap blank and is marked for you to type it.
    - **Changing the pattern updates every description it made,** never one you typed. Renaming a tag fills its description again. Each is one undo.
    - **Import:** a row with no description takes the pattern's; one with a description keeps the file's.
  - **The file:** each plant keeps its finished description as text, as now, plus a flag saying whether it follows its tag; each tag shape its pattern (a hundred or two bytes) and each learnt word (some 25). So nothing else that reads a description changes.
  - **Ruled 21 Dec 2026: how it looks goes to N1's review (E320), with mock-ups:** the tag's parts as chips, dropped onto the words they drive, a click on a linked word to switch it between value and meaning or unlink it, and a whole system's descriptions filled from one. *Mock-up from chat:* the set-up with a copy and a word taught.
  - *To look at once built:* *FCU-04-N-02-TT* described once, thirteen copies described by themselves; *FCU-04-S-09A-TT* asking *South?* once.
  - **Held for N1's review (E320), 21 Dec 2026, planning the eighth build:** its interface is that review's to design, so it's built with it. Until then a copy's description stays as v0.5 A74 has it.

- [x] **E297. The plant list sorts by your choice.** *Built: PR 561.* *Tweak (X3). `PlantList.svelte` (each system's plant in the order it was made).* *Your screenshot:* *FCU-04-N-09B-TT* above *09A*, as *09B* was made first.
  - **Ruled 21 Dec 2026:** a *Sort by* choice at the list's head: *Tag* (to start), *Description*, *Type* (by device kind, then tag), *Channel* (by controller and channel, the unwired ones first) and *Your order* (as dragged, E315; dragging a row switches to it).
  - Numbers sort as numbers in every one (*08A*, *08B*, *09*, *10*). Picking the same choice again reverses it.
  - It's remembered for that list on your machine, as a setting is, and isn't saved in the project, so it isn't a change to it.
  - *To look at once built:* Level 4's list by tag with *09A* above *09B*; by channel with the unwired first; reversed.

- [x] **E298. No channels yet is one line, and *Suggest* asks how first.** *Built: PR 562.* *Tweak (X4). `checks.ts` (*goes to a channel and has none*, held back until there's a controller), `SuggestDialog.svelte`, `suggestAllocation()` (`design.ts`).* *Your note:* adding the controller took Check from 4 warnings to 89, and it couldn't be removed.
  - *As found:* those warnings are held back until there's a controller to go on, then given one by one, about 46 here plus the modules' own. A controller can be removed: *Delete controller*, red, at the foot of its Properties (made easier to find by E312 and E317).
  - **Ruled 21 Dec 2026:** while no point is on a channel yet, they're one line: *46 points have no channel yet · Suggest…*, a click on *Suggest* running it. Once any point is on a channel, they're listed one by one as now.
  - **Ruled 21 Dec 2026: *Suggest* opens a short dialog before it places anything,** as it does a lot of work at once:
    1. **System order:** the systems in a column you drag, in tag order to start, so safety systems can go first, north before south, or south before north.
    2. **Order within each system:** by tag, description or type, as E297's, numbers as numbers.
    3. **How the modules fill:** each system kept together on one module where it fits, or the modules filled in order. Either way each module's spare (E317) is left.
    4. **A preview, then *Apply*:** a table of each point and the channel it'll get; *Apply* places them all as one undo.
  - The answers are kept in the project: the next *Suggest* goes in the same order, and only places points that have no channel.
  - *To look at once built:* Level 4 with the controller added, one line in Check; *Suggest* with the fire alarm system first and south before north, previewed and applied, then undone in one.

- [x] **E299. A module's supply points are listed where you'd look.** *Built: PR 558.* *Tweak (X5), with E294. `ControllerView.svelte` (*Its other points*, by form), `channelTypes()` (`design.ts`).* *Your note:* you couldn't find how to change *24V out*: it was listed among the channels, about the 24th row, as *Generate* had given it a channel's form.
  - **Ruled 21 Dec 2026:** *Its other points* lists any point named as a supply (*24V*, *0V*, *+V* and the like) whatever its form, until its form is set by hand; then the form decides where it's listed.
  - *To look at once built:* a universal module's *24V out* under *Its other points*, its *Form* there.

- [x] **E300. *Import* gets its own button and its own window, and the template moves there.** *Built: PR 561.* *Tweak (T1). `PlantList.svelte` (its bar: *New system*, *New plant*), `StartFrom.svelte` (the import and *Get points template*, reached through *New plant*).* *Your notes:* the import works very well, but it's hard to find through *New plant*, and the fly-out is too small for it; it's the main thing you're doing at that point.
  - **Ruled 21 Dec 2026:** an *Import* button beside *New system* and *New plant*, opening in a window of its own, not the fly-out.
  - **Ruled 21 Dec 2026: the template lives there.** The window's first screen offers three things side by side: *Choose a file…*, *Get the template* (blank but for its example rows, E320) and *Export what's here* (the current plant in the same layout, often the best template, as it's your own data). *Start from* keeps a link that opens the window.
  - What's inside the window is N1's (E320); this is the way in, to build now.
  - *To look at once built:* *Import* from Design's bar, its window, the template and an export from it.

- [x] **E301. Tags are capitals and hyphens.** *Built: PRs 559, 566.* *Tweak (T2). Every tag box (the plant set-up, `DuplicateDialog.svelte`, the import's tags in `importpoints.ts`), and a file opened (`validate.ts`).* *Your notes:* a space is quicker to type but isn't wanted in a tag, so a typed space should become a hyphen; and there's no reason to allow lowercase letters in a tag.
  - **Ruled 21 Dec 2026:**
    - A typed space shows as a hyphen at once, and a typed letter as a capital: *fcu 04 n* becomes *FCU-04-N* as it's typed.
    - Two or more spaces or hyphens together become one hyphen. A space at either end is dropped.
    - A pasted or imported tag is made the same way.
    - A file from before has its tags made capitals when it's opened, with one note, *14 tags changed to capitals*, as one undo. Where that would make two tags the same (*fcu-01* and *FCU-01*), that pair is left as it was and listed for you to put right.
    - Only the tag: descriptions, labels and names keep the case they're typed in.
  - So every tag splits cleanly into its parts, which E295's family and E296's pattern rely on.
  - *To look at once built:* *fcu 04  n 02 tt* typed, giving *FCU-04-N-02-TT*; a file with a lowercase tag opened.
  - *The build's call 3, 22 Dec 2026, on 0.9.123:* MCP's `update_element` can still write a part's tag, which the editor stopped in E288; it's made capitals and hyphens (`updateElement()`, `ops.ts`), and Check's CK-136 warns it isn't Renumber's. *Your question:* so MCP keeps a way to do what a user can't? *Yes.* *Suggested now:* MCP follows the editor, refusing a part's tag with the editor's reason; files from before keep their fixed tags, with CK-136's warning, and the bench sets its typed tag through `updateElement()`, not MCP, so it's unaffected. *To rule.*
  - **Ruled 22 Dec 2026, 20:57: MCP follows the editor,** refusing a part's tag with the editor's reason. *Your words:* it doesn't make sense for the MCP tool to do something a user can't.

- [x] **E302. A system made where you pick one.** *Built: PR 561.* *Tweak (T3). The plant set-up's System step (`PlantSetUp.svelte`), `DuplicateDialog.svelte`, `addSystem()` (`design.ts`).* *Your notes:* the System step only offered *No system*; you want to make the sensor and put it straight into the system it belongs in, without losing what you're doing, and move copies into a new system the same way.
  - **Ruled 21 Dec 2026:**
    - The System step's list ends with *New system…*: a name box there and then, Enter, and the plant goes into it. The set-up stays open where it was.
    - The Duplicate window has *Put copies in:*, with the same list and *New system…*; to start, the original's system.
    - Dragging plant between systems is E315's.
  - *To look at once built:* a plant made straight into a new system; copies put into another.

- [x] **E303. *Plant* at the top of a device's *Suits*.** *Built: PR 561.* *Tweak (T4). `SUITS` (`ga.ts`), *Suits* in `DeviceProps.svelte`.* *Your note:* *Plant* is at the foot, but it's what many devices end up as and fits none of the other kinds.
  - **Ruled 21 Dec 2026:** *Suits* opens with *Anything*, then *Plant*, then the rest in their order now.

- [x] **E304. Buttons coloured by what they do, everywhere.** *Built: PRs 562, 566.* *Tweak (T5). Every window and fly-out; *Done* and *Throw away* in `NewPlant.svelte` and `SuggestDialog.svelte` to start.* *Your note:* in *New plant*, *Done* should be blue and *Throw away* red, and the same wherever such a pair is.
  - **Ruled 21 Dec 2026, three kinds of button, the same in every window:**
    - **Blue keeps your work:** *Done*, *Apply*, *Save*, *Import*. One blue button to a window, so the way on is plain.
    - **Red loses something:** *Throw away*, *Delete*, *Discard*, *Delete controller*.
    - **Plain changes nothing:** *Cancel*, *Close*, *Back*, *Skip*.
  - **The one exception, ruled 21 Dec 2026 (the UX review, B13):** a window's close stays its red circle, as it draws the eye to the way to get the window out of the way; a fly-out's stays a grey ✕.
  - **Ruled 21 Dec 2026: the build sweeps them all,** every window and fly-out, and lists any button that's none of the three, for you to rule. It's one of E319's rules.
  - *To look at once built:* the sweep's list; *New plant*, *Suggest*, a point's set-up and a system's delete.
  - **Ruled 22 Dec 2026, 21:04, on 0.9.123 (the build's call 4), as suggested, a window's one blue being its way on:** blue for the start screen's *Create project*; red for Draft's *Reset route* and *Reset wire routes*, as they throw away routes drawn by hand; the rest plain, being actions on a row or on what's ticked among others (the Devices window's *To library…*, *Sync to the library…*, *Use in this project* and *Sync to this project…*; *Place parts*' *Place* and *Show*; Templates' *Stamp…* and *Import into project*; Check's *Confirm by hand*), in a window with no one way on (Templates' *Save this sheet* and *Save selected section*), or changing nothing in the drawing (*Download CSV*, *Print test sheets*, the 3D view's *Reset view*, Simulate's *Reset*, the start screen's *Remove from list*). While a point's rule is built, its *Done* is the blue one, the window's plain until then. **Your word: the top bars aren't touched,** their buttons the same across the app, so they don't fill with colour.

- [x] **E305. A point's set-up closes from its button, and has *Done*.** *Built: PR 560.* *Tweak (T6). The point's fly-out (`PointFly.svelte`: its frame, ✕ and *Delete point*), its button on the points' table (`DesignTable.svelte`).* *Your note:* clicking the point set-up button again doesn't close it; there's a *Delete* and an ✕, but nothing tells you that closing keeps what you've set.
  - **Ruled 21 Dec 2026:**
    - The button toggles: clicked again, the set-up closes.
    - *Done*, blue (E304), at the foot: it keeps what's set and closes. The ✕ keeps it too, as now.
    - *Delete* stays red, at the other end of the foot from *Done*.

- [x] **E306. A point's Terminals step lists all the plant's terminals, to tick.** *Built: PR 561.* *Tweak (T7). The Terminals step (`PointTerminals.svelte`, in `PointSetUp.svelte`), the name link between a point and its terminals (`pointOfPin()`, `points.ts`).* *Your note:* a terminal only shows in step 8 once it's been given the point's name in the terminals editor, and from then on they're tied: it works, but isn't intuitive.
  - **Ruled 21 Dec 2026:**
    - The step lists every terminal the plant has, each with a tick. Ticking one ties it to this point; unticking frees it. The name link underneath stays as it is, so it needn't be known about.
    - A terminal on another point shows that point's name in grey; ticking it here moves it, and the list says so: *Sig, moved from Alarm*.
    - *New terminal* at its foot adds one to the plant and ticks it, without leaving the step.
  - *To look at once built:* a fan's *Enable* given terminals 1 and 2 by ticks alone; one moved from *Fault*.

- [x] **E307. A click anywhere on a header folds it.** *Built: PR 560.* *Tweak (T8). A system's header (`.ghead`, `PlantList.svelte`), the controller's (E312), every foldable header in Design.* *Your note:* you have to click the arrow itself.
  - **Ruled 21 Dec 2026:** the whole header row folds and unfolds, lit on hover so it reads as one button. A button inside it (its name to rename, its ··· menu) does only its own job. The same for every foldable header in Design; E319 checks for any missed.

- [x] **E308. *Hide terminal numbers* in the one line.** *Built: PR 561.* *Tweak (T9). `formatQuickEntry()` and `parseQuickEntry()` (`points.ts`), `setQuickEntry()` (`ops.ts`), `numbersHidden()` (`terminals.ts`), *In one line* (`TerminalsBody.svelte`), the MCP tool's description of the line (`mcp-tools.ts`).* *Your notes:* copying the one line from one extract fan to the next was amazing, a great time saver; could *Hide terminal numbers* go with it?
  - **Ruled 21 Dec 2026:** the line can end with a setting in square brackets: `Enable: Sig Ret | Fault: C NO [hide numbers]`.
    - It's written whenever the box is ticked, so a line copied from one fan carries it to the next. Typed or deleted, it ticks or unticks the box.
    - It takes effect only as the box does, once every terminal has an id; with a bare number in the line (*Fault: 3 4*), the terminals are set, the setting waits, and the box says why, as now.
    - Square brackets at the end of the line are kept for settings, so they're never read as a terminal. Nothing else uses them yet.
  - What more the line carries (its roles) is the import's, in E320.
  - *To look at once built:* the line copied from one fan to another with *[hide numbers]*, and the box ticked on both.

- [x] **E309. A network's kind first, then only the protocols that run on it.** *Built: PR 562.* *Tweak (T10). The network's set-up steps (`netSteps` in `NetworkView.svelte`: *Protocol*, *Kind*, *Port*, its settings, a bus's return), `kindsFor()` (`network.ts`), `PROTOCOLS` (`model.ts`).* *Your note:* step 1 should be LAN or bus, filled in from what you picked to make it, as now; step 2 the protocol, narrowed to what runs on that kind.
  - **Ruled 21 Dec 2026:**
    1. **Kind:** LAN or bus, set already where the network was made from an Ethernet port (LAN) or a serial port (bus), folded with its answer and still changeable.
    2. **Protocol:** only those that run on that kind. On a LAN, BACnet/IP, Modbus TCP, MQTT, OPC UA and the like; on a bus, BACnet MS/TP, Modbus RTU, M-Bus, DALI and the like. One that runs on both (KNX) is offered on both. It's `kindsFor()` read the other way.
    3. **Port:** only ports of that kind, as now.
    4. Its protocol's settings, and a bus's return leg, as now.
  - Changing the kind after a protocol that doesn't run on it clears the protocol and opens its step again, so it's never left on something that can't work.

- [x] **E310. A system's delete asks what becomes of its plant.** *Built: PR 561.* *Tweak (T11). `deleteSystem()` (`design.ts`: its plant moves to *No system*), the system's ··· menu (`PlantList.svelte`), `deletePlant()` (`ops.ts`: takes its views off the sheets).* *Your note:* you can delete a system but not all the plant in it.
  - **Ruled 21 Dec 2026:** *Delete* on a system with plant in it asks:
    - ***Keep its plant*** (plain): it moves to *No system*, as now.
    - ***Delete its plant too*** (red): it says first exactly what goes, *14 plant, their points' channels freed, and 9 views of them drawn on sheets 3 and 4*.
  - Either is one undo. An empty system just goes.

- [x] **E311. What picked parts have in common, edited together.** *Built: PR 561.* *Tweak (T12), as a rule. The several-picked part of `Props.svelte` (the device when alike, v0.9 E225; terminal strip; jumper; *Flip*; a plant view's text; a lamp's test feed, each added on its own).* *Your note:* with two power rails picked, edit *Name at both ends* on both together.
  - **Ruled 21 Dec 2026: a general rule, not more one-offs.**
    - Several of one kind picked: Properties shows every setting they have, as for one. One they differ on shows *(mixed)*, or a half-ticked box. A change sets it on them all, as one undo.
    - A setting that belongs to one part alone, such as its place, isn't shown.
    - Kinds mixed: only the settings every kind has, such as *Flip*.
  - E316 is the same rule in Design's lists. It's one of E319's rules.
  - *To look at once built:* two power rails given one name at both ends; three relays with a mixed setting.

- [x] **E312. One way into the controller.** *Built: PR 560.* *Tweak (T13). `ControllerView.svelte` (its header, *A? Panel controller*, and *Overview*).* *Your note:* *Overview* opens the same page as the controller's header, which holds its description, its modules' set-up and *Delete controller* but doesn't look like a button, so *Overview* is a second way to the same place.
  - **Ruled 21 Dec 2026:**
    - The header folds and unfolds the controller, as a system's does (E307), and is no longer a hidden button.
    - The row under it, *Overview* now, is named for what it opens, *Controller: set-up and channels*: the one way to its page, with its description, its modules, its spare IO (E317) and *Delete controller*. *From the sweep, 21 Dec 2026:* by E327 its *Delete* is in its head's ···, and by E317 (B11) the page holds *Spare IO wanted*, its figures being the Needs line's.

- [x] **E313. Resistance sensors: the curves controllers read.** *Built: PR 560.* *Tweak (N2). `READ_GROUPS` (`model.ts`: *Resistance (passive)* has PT100, PT1000, Ni1000, NTC 10k, NTC 20k and *Other resistance*), a module device's signal ticks (`READ_NAMED`).* *Your note:* a list of the thermistor and RTD curves controllers use, from a controller maker's lettered table. Ferrule draws and checks no curves (ruled 15 Dec 2026), so these are names only.
  - **Ruled 21 Dec 2026, the group's list:**
    - RTDs: PT100, PT1000, Ni1000, Ni1000 TK5000.
    - Thermistors: NTC 10k, NTC 20k, 10K3A1, 10K4A1, 20K6A1, 2.2K3A1, 3K3A1, 30K6A1, 50K6A1, 100K6A1.
    - *Other resistance*, as now.
  - **Left out, by R45:** the makers' names; the table's letters A to Z, one maker's ordering scheme; and the codes with a maker in them (SAT1 to SAT3, STA1 and STA2, TAC1, SIE1). A sensor of one of those is *Other resistance*, its exact type typed into its *Sensor type* box, which is there now, for reference, and shows in the schedules.
  - A module's device ticks the curves it reads, as now.

- [x] **E314. Duplicate by ranges, every copy shown.** *Built: PR 561.* *Feature (N4), with F4. `DuplicateDialog.svelte` (steps a tag's first or last number; its preview shows the first 12, `plan.slice(0, 12)`, of up to 200), `web/tagfamilies.ts`.* *Your notes:* the preview stops at 12 rows though many more would fit; duplicating could step more than the first or last number, and you're fluent-ish in regex.
  - **Ruled 21 Dec 2026, as you laid it out, building ranges from the tag's parts:**
    - The tag shows as chips, its parts between the hyphens: FCU · 04 · N · 02 · TT.
    - **A range** is the tag with chips changed, and one chip set to count. Click *N* and change it to *S* (or *A*, *AA*…); click *02* and count it from *01* to *15*, or *by 2*. One counter to a range keeps it simple: a different count is another range. So *S* can run to 15 and *E* to 11.
    - Numbers keep their width (*02*, *03*), and letters step as letters.
    - **The ranges list together, each with its count, every copy shown** (F4, ruled: all of them, in two or three columns when long).
    - **Each row's actions are icons with a hover hint naming them** (ruled 21 Dec 2026, one of E319's rules): a pencil to edit that row's tag (*03* to *03A*); a copy to add the next letter below it (*03A* gives *03B*); ✕ to drop a number that isn't on site. On a row with no letter, the copy splits it: *03* becomes *03A* and *03B* in one click.
    - A tag that's already in the project is marked and skipped. Tags are capitals (E301). Each copy's description follows its tag (E296), a new code asking once (*Read S as?*). *Put copies in:* as E302.
    - *Create* makes them all, as one undo.
  - A pattern typed as a regex isn't offered: the ranges do for tags what one would. If a case turns up that they can't, an advanced box can come later.
  - **Mock-up, ruled 21 Dec 2026 as drawn:** `mockups\ux-review\e314-duplicate-ranges.png`. On the left, the tag's chips, the ranges (a changed chip amber, the counting chip blue, each range's count and its ✕), the open range's edits as plain boxes (*Change N to E*, *Count 02 from 01 to 11 by 1*), *+ Range*, the new letters asked once (*Read S as South and E as East*, *Keep*), and *Put copies in*. On the right, every copy by range, each row's icons with their hints (the copy's: *Add the next letter below it: 03B*); a tag already there struck through, *already in the project · skipped*; a dropped one struck through, *dropped: not on site · click to put back*. At the foot, *25 to make · 1 skipped · 1 dropped*, *Cancel* and *Create 25 plant*, blue.
  - *Until E296 is built,* a copy's description is left empty, as v0.5 A74 has it now, and the new letters aren't asked.
  - *To look at once built:* *FCU-04-N-02-TT* made into *S* 01 to 15 and *E* 01 to 11, *E-03* split into *03A* and *03B*, *E-07* dropped: 26 made at once.

- [x] **E315. Systems kept in order as you work: move, drag, reorder.** *Built: PR 561.* *Feature (N5). `PlantList.svelte` (`pick()`, the system's ··· menu with *Move up* and *Move down*), `moveSystem()` and `setPlantDesign()` (`design.ts`).* *Your notes:* a way to organise systems inline without losing what you're doing, and move copies into a new one; and dragging from one system to the next, which is an automatic instinct.
  - **Ruled 21 Dec 2026:**
    - Several plant picked in the list (Ctrl or Shift and a click) show *Move to*, with every system and *New system…*, as E302. *From the sweep, 21 Dec 2026:* picked by E325's tick boxes, Ctrl and a click ticking one, Shift and a click a range.
    - A plant dragged onto a system's header moves into it, or all those picked do. The header lights as it's hovered.
    - A plant dragged up or down within its system sets its place, and the list switches to *Your order* (E297).
    - A system's header dragged reorders the systems, in place of *Move up* and *Move down*.
  - Each move is one undo. A plant drawn on a sheet is untouched: only its system changes.

- [x] **E316. One device, or one network, for everything picked in Design.** *Built: PR 561.* *Feature (N6): E311's rule in Design's lists. *Equipment* and the plant list (`DesignProps.svelte`), `putOnNetwork()` (`network.ts`); on a sheet, v0.9 E225 does it already.* *Your note:* there's no way to give several picked pieces of equipment one device.
  - **Ruled 21 Dec 2026:** several picked in *Equipment*, or in the plant list (ticked, by E325), and the page shows what they share:
    - *Device*, offering only devices that suit them all, *(mixed)* where theirs differ.
    - *Put on network*, putting them all on a LAN or bus at once.
    - Any other setting they share, as E311.
  - One change sets them all, as one undo.
  - *To look at once built:* Level 4's two converters given one device and put on LAN 1 together.

- [x] **E317. Spare IO wanted, on the controller's page.** *Built: PR 562.* *Feature (N8). The controller's page (`ControllerView.svelte`, `ControllerProps.svelte`), `checks.ts`.* *Your question:* does a controller need a set amount free for the future, like 20 %? *As found:* Ferrule says nothing of spare capacity. Specifications often ask for some (10 to 20 % is common), but it's the job's call, not a rule.
  - **Ruled 21 Dec 2026:**
    - ~~The controller's page shows what's spare of each kind: *UI 9 of 40 spare, 23 %*.~~ *Turned round by B11, below: the figures are the Needs line's.*
    - A *Spare IO wanted* setting on it, beside its description, empty to start. (*Delete controller* goes into its head's ···, E327.)
    - Check warns of a kind that falls below it.
  - E298's *Suggest* leaves it free.
  - **Ruled 21 Dec 2026, from the UX review (B11), turning round the page's figures:** the spare figures stay on the Needs line along Design's foot (*Spare DI 4 · DO 2 · AI 0 · AO 0 · UIO 8*), where they are already, and aren't repeated on the controller's page. Once a target is set, each spare figure gains its percentage (*UIO 8 · 40 %*) and turns amber when it falls below what's wanted. The page holds the setting, beside the controller's description; its *Delete* goes into its head's ··· (E327).

- [x] **E318. A compact plant list, and a wider bar to put it in.** *Built: PR 561.* *Feature (N9). `PlantList.svelte` (a row is three lines: its tag and Check's dot, its description, its points' badges, `.row`), `DesignView.svelte` (the list's column, `minmax(280px, 360px)`).* *Your note:* only about 9 plant fit on a 27-inch screen, which makes going through the list tedious: sorting and dragging help, but density is the root of it.
  - **Ruled 21 Dec 2026:**
    - The left bar's edge can be dragged wider, and its width is remembered on your machine.
    - A *Compact* toggle at the list's head. Wide, a row is one line in columns, lined up row to row: `FCU-04-N-02-TT   Supply air temp, level 04 north   AI   ●`. Narrow, two lines: the tag, badges and dot, then the description.
    - Hovering a row shows its whole description where it's cut short.
  - *As estimated from today's row heights:* about 20 rows where 9 fit now, 13 with two-line rows.
  - The wide compact list is a read-only cousin of N1's grid: E320 makes them one, so the bar widened far enough is the grid. E319 gives every long list the same toggle.
  - **Mock-ups, ruled 21 Dec 2026 as drawn:** `mockups\ux-review\e318-compact-list.png` (wide: one line a row in columns, tick box, *Tag*, *Description*, *Points* in their IO colours, Check's mark; a header naming the columns; a group's own tick and count; about 30 rows at 1080 high against 12) and `e318-compact-list-narrow.png` (two lines a row). The list's head: *New system*, *New plant*, *Import* (E300), *Sort by: Tag ▾* (E297), the *Compact* switch, *Collapse all*; then the search and the chips. The bar's edge drags.
  - *To look at once built:* Level 4's 43 plant in compact rows at two widths.

- [x] **E319. A UX and UI review of Design, before anything else in Design is built.** *Built: PR 560.* *Review, first of the two (E320 follows it). Every window, fly-out and step in Design. Started 21 Dec 2026: `ux-review-design.md` in this folder.* *Your words:* this is most of the UI for the whole project, and it's vital that it's consistent, usable and capable. It builds on the Design review of 15 Dec 2026 (`design-review.md`: the Equipment page as the strong design the rest of Design follows).
  - **Ruled 21 Dec 2026, how it's done:**
    1. Every window, fly-out and step in Design, a screenshot each, so nothing's missed.
    2. The rules they should all follow, written down and numbered as the R rules are.
    3. Every place that breaks one, listed for you to rule, as tonight's findings were.
  - **Rules it starts from, ruled tonight:** buttons coloured by what they do (E304); when a step counts as answered (E289); how a set-up closes and keeps your work (E305); what folds on a click (E307); sorting (E297); making a system without leaving where you are (E302); what's picked edited together (E311, E316); long lists compact (E318); when something gets a window and when a fly-out (E300; F5, E292); wording, help dots and the keyboard.
  - **Ruled 21 Dec 2026: name things as the trade does, and explain them in plain words underneath.** *Your words:* it reads better and is more approachable, but felt less professional; with the trade's term leading, it's both. The professional term is what you pick; the plain line only explains it.
  - **Ruled 21 Dec 2026: a row's actions are icons with a hover hint,** the same icon meaning the same thing everywhere (from E314).
  - **N3, a point's *IO type*, goes in it as a rule-led redesign, with mock-ups.** *Your note:* *Group* is unclear, and *From the plant* reads oddly for a sensor; it's more about where the processing happens, the sensor being the active part that changes the signal by what it is; and the form says nothing of thermistors until *Signal*, two steps on. **Ruled 21 Dec 2026 as the starting point:**
    - The first step is ***IO type***, as a points schedule's column is, each option its code and name first with a plain line under it: **AI · Analogue input**, *gives the controller a measurement*; then DI, DO and AO the same way, and *Power* and *Comms*. *As drafted:* the plain lines' wording (*tells it on or off*, *switched by it*, *driven by it*) is the review's to settle, with a plant wired only to the panel's relays in mind.
    - Then what kind: for AI, resistance (thermistor or RTD, E313's list), voltage, current or potentiometer; for DI, a volt-free contact or a voltage; for DO, volt-free or a voltage to the plant; for AO, voltage, current or PWM.
    - Ferrule works out the form from the answers, so *Group* goes. The step folds to read as a schedule line: *AI · Resistance · 10K3A1*. A plant wired only to the panel's relays fits as well, the panel being what it is to.
  - *Next:* the review's first stage, its screenshots and rules, is in `ux-review-design.md`; each break goes through you, one by one, as tonight's did.
  - **Held and ruled, 21 Dec 2026, 21:50 to 22:40,** in two stages (`ux-review-design.md`; 31 screenshots, then 25 more in the dark theme, at 1440 × 900, with the keyboard and the import; `mockups\ux-review\`). Its breaks are logged as **E321 to E339** (B11 folded into E317, B22 into E320, B13 left). What this entry itself builds:
    - **R54, in `rules.md` under G:** *Design follows its pattern, P1 to P23* (the review's §2): P1 to P10 as the review of 15 Dec 2026 has them, P9 reworded by E328; P11 trade words first, plain words under; P12 a row's actions icons with hover hints, one icon one meaning; P13 buttons by what they do, one blue to a window, a window's red close its one exception (B13); P14 a step answered by a pick made by hand; P15 a set-up's foot, *Delete* left and *Done* right; P16 a header folds on a click anywhere; P17 *Sort by*, numbers as numbers; P18 several picked by tick boxes and edited together; P19 made where it's needed; P20 a thing's settings a fly-out, a job across many things a window, a fly-out closing only by its ✕, Esc or its button; P21 a long list's *Compact*; P22 one place for one thing; P23 adding one of several kinds a *+ Kind ▾* menu button.
    - **N3, a point's *IO type*, ruled 21 Dec 2026 as in its mock-up** (`mockups\ux-review\n3-io-type.png`): *IO type* first, each option its IO type's coloured badge (AI green, DI blue, DO amber, AO violet, as `TypeBadge.svelte`; *PWR* and *COMMS* grey, as the plant list's), its name, and its plain line: *gives the controller a measurement*; *tells the controller on or off*; *the controller switches it*; *the controller drives it*; *power into or out of the plant*; *RS-485, Modbus, BACnet and the like*. Then *What kind* (for AI: resistance, voltage, current or potentiometer), then for a resistance its curve (E313's list, searchable). The form is worked out, shown under the name (*Its form, worked out: analogue output, the plant's side of an AI*); *Group* goes. Done, the three fold to one row: *AI · Resistance · 10K3A1*, then *Channel* and *Terminals*.
    - *As drafted, from the sweep:* each IO type's *What kind* gives the form, as the starting point has it: DI, a volt-free contact (*Volt-free contact*) or a voltage (*Digital output (voltage)*, the plant's side); DO, volt-free (*Dry input*) or a voltage to the plant (*Digital input (voltage)*); AI, *Analogue output*, its kind of sensor set by what kind (a resistance is passive); AO, *Analogue input*. *Power*'s *What kind* is the power forms as now (*Power input*, *Power output*, *Power in/out*, *Through*); *Comms* has none. The forms' names stay as R40 has them; only how they're reached changes.
    - **Ruled 21 Dec 2026, for every mock-up from now on:** consistent with the UI as it is, the features you know and love: Ferrule's own palette, its IO type colours, its badges, marks, chips and steps.
  - **Ruled 22 Dec 2026, on 0.9.123: the plain lines kept** (*gives the controller a measurement*, *tells the controller on or off*, *the controller switches it*, *the controller drives it*). *Your remark:* add a line from the plant's point of view, such as *the controller switches it, the plant provides the voltage*? *As drafted:* not on the IO type; *What kind*'s lines say whose voltage the contact switches. **Your word, 20:21:** a DO is a switch and can't give a plant a voltage. *Checked:* the app's lines already say so (*Volt-free*: the controller joins its terminals, the voltage is the plant's own; *A voltage to the plant*: the panel puts a voltage on it; `IO_KINDS`, `iotype.ts`); only this note said *the controller gives it*, now put right.

- [ ] **E320. N1: Design's data as a table, and an import that carries everything.** *Review, after E319, with mock-ups. `importpoints.ts` (System, Tag, Description, Point, Form, Signal, Type: it makes no terminals and sets *Form* and *Signal* only), `PlantList.svelte`, `StartFrom.svelte`, the network's set-up (`NetworkView.svelte`, `network.ts`).* *Your words:* the set-up took a fair while, all of it data entry in a very non-standard way. It isn't drafting time, so it earns nothing: it's only worth doing if it saves drafting time and errors, simple, easy and effective, or plant is a massive interference point. Either make the entry standard (cells, as in Excel) or make the import top-notch and let Excel, and takeoff software's CSV, make the data. Networks the same.
  - **Earmarked 21 Dec 2026, for a design review with mock-ups, as one piece of work:**
    - **Plant and networks as raw data:** a grid, cellular as a spreadsheet is, with drop-downs filtered by field; one row a point, systems kept as groups; typed in and pasted into from Excel. E318's wide compact list and the grid become one thing.
    - **Import, export and templates,** and **a review engine**: each row to take, keep or skip, with defaults and bulk actions; each shown as *Add*, *Change*, *Same* or *Problem*; a renamed row found as a rename; all of it one undo.
  - **F3, folded in (ruled 21 Dec 2026).** *Your notes:* step 3 came in as *Other resistance* with nothing in step 4; *Sig* and *Ret* weren't set; *NTC 10k* and *NTC 10K* didn't match; no terminals came in. *As found:* the import matches a signal's text exactly; where your sensor's point was *Signal* and the CSV's *Value*, it added *Value* beside it, with no terminals. *As suggested:* text matched in any case and stored in Ferrule's spelling; a signal that's only ever one kind of sensor sets it (an NTC is always passive), in the import and in a point's step 4 where one choice picks itself; and where a plant's only point would get a second, the preview says so plainly.
  - **The *Terminals* column (ruled 21 Dec 2026),** in the one line's grammar (E308), so Ferrule already speaks it:
    - Each row is one point, so the column holds that point's part of the line, with no *Name:* and no `|`: `Sig=Signal Ret=Return`.
    - **A role is set as a pair, `terminal=role`,** your idea, so nothing is guessed and v0.6 E27 (roles set by hand, never guessed) stands. `=` rather than `:` or `|`, which the line already uses for a point's name and the next point. Role words are single words, in any case: *Signal*, *Return*, *Common*, *NO*, *NC*, *Input*, *Line*, *Neutral*, *Earth*, *+V*, *0V*, *In*, *Out*. A terminal with no `=` gets no role. A role that doesn't suit the point's form is flagged in the review, and the one-line box refuses it, saying why.
    - **The one line writes the roles too,** so a line copied from one fan to the next carries them, as well as its terminals.
    - **No numbers:** a plant's terminals are numbered in order, which is all plant needs; controllers keep *Generate* and *Auto number*. `Sig(3)=Signal` was noted for a number, if ever wanted; not now.
    - The points schedule's export writes the same column, so a file goes out to Excel and back.
    - Ferrule writes spaces between terminals; a comma in a CSV cell needs quotes, which Excel adds itself.
  - **The template (ruled 21 Dec 2026),** from the Import window (E300):
    - Three example rows at its top, a sensor, a command and a contact, their tags starting `#`: a row whose tag starts `#` is always skipped, and the review says so (*3 example rows skipped*). Made-up tags, never a job's.
    - A *Notes* column, filled only on the example rows, beside the example in Excel. The import reads columns by heading, so it's ignored.
    - The rest is taught by the review: each row's terminals as read (*Sig → Signal*), anything it can't read in red with the fix beside it (*NO doesn't suit an analogue output: use Signal or Return*), and a help dot on the column listing every role word.
  - **E296's pattern, how it looks:** the tag's parts as chips, linked to words by value or meaning, dropped onto the word they drive, a click to switch or unlink, a system's descriptions filled from one.
  - **N7, networks, folded in (ruled 21 Dec 2026).** *Your note:* networks need an import as well; there are established ways of setting this up (cellular sheet data), to be preferred when working with data alone. *Your words:* the import is for the hierarchy, the IPs and the standard, frequent network data; anything niche or out of the usual is set in the app.
    - One row a device on a network: *Network*, *Kind*, *Protocol*, *Parent*, *Tag*, *Description*, *Address*.
    - ***Parent*** (*Under* at first; your word, the standard one) names the device a network hangs off: a row of the same sheet, by its description or tag (Bus 1's parent is Gateway 1, itself a row on LAN 1), or the controller.
    - **The controller is *A1*** (the second *A2*, and so on): only in an import sheet, as a shorthand that needs nothing known of the panel, so whoever designs the networks needn't be the panel's designer. On the drawings it's still its tag (*A6-12*). *Controller 1* was floated, as *A1* could read as the *A* on sheet 1; *A1* chosen.
    - **A sheet that names a controller the project hasn't got adds it,** empty, with no modules, and the review says so first: *Adds A1, which LAN 1 hangs off*. *Your words:* naming one on a network sheet says you need one. (Holding the reference until one was made was floated, and dropped as more to look after.)
    - *Network*, *Kind*, *Protocol* and *Parent* need filling only on a network's first row.
    - **No port column:** it's seldom known in advance. Where the parent has one free port of the right kind it's set; otherwise the review lists it, to pick in the app.
    - Baud rate, parity and the like aren't imported: set in the app, as now.
    - It matches by the item (E290), and network equipment always has a description (E290). It uses the plant import's review, template button and export.
    - *To settle in the review:* how *sets* come in, many field devices with no plant each.
  - **Ruled 21 Dec 2026, from the UX review (B22):** the import's count line reads *6 rows: 4 to take, 2 can't be taken* (it says *4 rows read, 2 that can't be taken* for six: the four are those it can take, `StartFrom.svelte`), the plan after it as now; and *a analogue* becomes *an analogue* (the QA pack's Part C, 7). Built by E340.
  - **Split 21 Dec 2026, on your word (option 1):** what's ruled and can be built now is **E340**, in the eighth build: F3, the *Terminals* column and its `=` roles, the template, the count line, and the network sheet without sets. **What stays here, for N1's review with mock-ups, before the build after:** the grid (cellular, drop-downs filtered by field, one row a point, the compact list's wide form); the review engine (take, keep or skip each row, defaults and bulk actions, *Add*, *Change*, *Same*, *Problem*, renames found, one undo); how *sets* come in; and E296's look. With whatever the QA of 0.9.116 brings up from E341.
  - **Ruled 22 Dec 2026, 20:11, on the review's mock-ups: the grid is a view of its own, led by the data, for configuration and setting up,** with easy copy and paste, import and export; the list and its pages stay for everything else. **The import marries a points list spreadsheet's cells up to Ferrule's,** however the list is laid out: its columns matched to Ferrule's fields, its values to Ferrule's words. **Ruled 20:21: the matching is done each time,** nothing kept between imports, so the data is always reviewed. *As drafted:* Ferrule suggests each column's match from its heading, for you to confirm. *Mock-ups:* the canvas *Ferrule mock-ups: N1, Design's data*, seven boards (pictures in `mockups\n1-review\`), each with its own calls still to rule; the seventh, at your ask (20:42), a matrix-style points list as an example, a row a plant and a column a point.
  - **Ruled 22 Dec 2026, 20:57: no matrix sheets.** *Your words:* you don't think you'd use a matrix points list, as it doesn't hold all of each point's information. Board 7 stays on the canvas as the example it was.

## From the UX review of Design

*Logged 21 Dec 2026, on your word, from the UX and UI review of Design (E319), held the same evening: `ux-review-design.md` in this folder, its screenshots and mock-ups in `mockups\ux-review\`. Each break (B1 to B22) was ruled one by one in chat; B13 was left (below, under* Looked at and left as they are*), B11 is folded into E317 and B22 into E320 (built by E340). E340, N1's ruled parts, split from E320 the same evening, closes the section. The pattern each entry names, P1 to P23, is the review's §2, going into `rules.md` as R54 with E319. Pointers are as read at 0.9.116.*

- [x] **E321. A network's devices and sets in one place, its page's card.** *Built: PRs 562, 566.* *Tweak (B1). The network's fly-out (`NetworkView.svelte`: its *Devices* and *Sets* tabs), the page's *Devices on it* card.* *As found:* the fly-out's *Devices* tab orders devices (↑, ↓) and takes them off (✕); its *Sets* tab adds sets; the page's card holds the same devices with their addresses, *Fill down* and the sets as rows. The fly-out says so itself: *moving a device here moves its row*. Breaks P22 and P10.
  - **Ruled 21 Dec 2026:** the card is the one place. Each row has a drag handle to reorder, as the equipment's ports card has (`grip`), and a ✕; addresses and *Fill down* as now; sets as rows that open, as now; E291's switches rows like any device. *Put a device on it…* and *+ Set* are the card's actions at its right (P6). Where the port is wired and the order is the drawing's, there's no reordering, as now.
  - The fly-out keeps only *Set up*, with no tabs.
  - **Ruled 22 Dec 2026, on 0.9.123 (the build's call 3), as suggested:** a network whose kind changes is taken off a port the new kind can't be on (a bus's serial port, once it's a LAN), with a note saying so, all one undo.

- [x] **E322. *New plant*'s *Throw away* and *Done* once, at the fly-out's foot.** *Built: PR 560.* *Tweak (B2). `NewPlant.svelte` (the pair in the page's head and again in the fly-out's foot).* Breaks P22 and P13.
  - **Ruled 21 Dec 2026:** the pair at the fly-out's foot only (P15). The page's head keeps its title and its line, *being set up · pick where it starts from*.
  - **Ruled with it:** while *Done* is greyed, its hover says why, *Pick where it starts from first*, as *Unallocate*'s does (*Pick an allocated point first*). It says *Add it to the list, picked* today, greyed or not.

- [x] **E323. A module's *Move* as two arrow icons.** *Built: PR 560.* *Tweak (B3), as v0.9 E48 ruled. A module page's head (`ControllerView.svelte`: *← Move*, *Move →* as text buttons beside the *Terminals*, *Set up* and ··· icons).* Breaks P4.
  - **Ruled 21 Dec 2026:** two arrow icons, each with its hover hint (P12), *Move it one place left along the rail* and *…right*, before the other three. Dragging a module along the rail stays.

- [x] **E324. *+ Equipment ▾*, a menu button.** *Built: PR 562.* *Tweak (B4). *+ Add equipment* in Network's list head (`NetworkView.svelte`: a `<select>`), `EQUIPMENT_KINDS` (`equipment.ts`).* *As found:* *+ Network ▾* and *+ Module ▾* are menu buttons; *+ Add equipment* is a list box that looks and acts differently.
  - **Ruled 21 Dec 2026 (P23):** ***+ Equipment ▾***, a menu button: Switch, Gateway, Level converter, Serial converter, Pulse converter, DALI converter, Media converter, Patch point. Picking one adds it and opens its set-up, as now, with a generic description to start (*Gateway 3*, E290).

- [x] **E325. Several picked by tick boxes, in every list.** *Built: PR 560.* *Tweak (B5), settling P18. Parts' list and the Devices window (tick boxes with a group tick, `DevicesView.svelte`), *Devices on it* (ticks for *Fill down*), the plant list (no way to pick several), `keys.ts` (R41's *select-add* on a sheet).* E315 and E316 had ruled Ctrl or Shift and a click.
  - **Ruled 21 Dec 2026:** tick boxes in every list that acts on several, as Parts and Network have.
    - A plain click picks one row and opens its page, as now.
    - Ctrl and a click ticks or unticks one; Shift and a click ticks the range from the last one ticked, so *01 to 14* is two clicks: as any Windows list does, so R41's *keys people already know keep their meaning*. A row of its own in `keys.ts`, for lists.
    - A tick on a group's header ticks the group.
    - With several ticked, the page shows what they share (E311, E316); the foot counts them, as now (*3 picked*).
  - E315's *Move to* and E316's shared settings use these ticks.

- [x] **E326. Check's mark the same on every list's rows.** *Built: PR 560.* *Tweak (B6). The one mark (v0.9 E68, E131: `markOf()` in `checkdots.ts`), Parts' rows (`DevicesView.svelte`: a plain `dot`, *● none yet*, and a red *N left* on a group), Network's rows (no mark).* Breaks P3.
  - *As found (corrected from the review's first pass):* the one mark is a number, the steps left to set, in Check's colour (red for an error, amber otherwise), or *!* where a finding is all that's left. Plant and module rows have it.
  - **Ruled 21 Dec 2026:** Parts' and Network's rows take it. A part with no device shows *1*, amber; a finding shows in its colour; *!* where Check is all that's left. A group's count of what's left is amber, red only where one is an error.

- [x] **E327. A system's page and the controller's page as every other page.** *Built: PR 560.* *Tweak (B7). The system's page (*Name*, *Move up*, *Move down*, a red *Delete system* in sight), the controller's (`ControllerView.svelte`: *Description*, *Prefix*, *Module views*, a red *Delete controller* in sight).* Breaks P4 and P5.
  - **Ruled 21 Dec 2026:** both heads as P4: icon tile, title, summary (*System 1 · 14 plant*; *A5-6 · the panel's controller · 8 modules*), and ··· at the right with *Delete*, red, last. A system's *Delete* asks what becomes of its plant (E310).
  - Their settings stay edited in place on the page: the system's name; the controller's description, *Module views* and *Spare IO wanted* (E317). The controller's *Prefix* box goes (E288). *Move up* and *Move down* go, as systems are dragged (E315).

- [x] **E328. A fly-out titled by its kind and its name.** *Built: PR 560.* *Tweak (B8). Every fly-out's head (`Flyout.svelte`'s `title`): *Set up: U1-8*, *Set up: A33-7*, but *Point: Run* and *Network: LAN through a switch*.*
  - **Ruled 21 Dec 2026:** *Plant: U1-8*, *Point: Run*, *Module: A33-7*, *Network: LAN through a switch*, *Equipment: X18-21*, and so on for every fly-out, as a point's tabs would make *Set up: Run* read wrongly over *Expectations*. The line under it stays (*Supply fan · 7 of 7 set · Esc closes it*). *New plant* stays, as it's being made. P9's example is reworded with it.

- [x] **E329. A done step opens on a click, and its answer isn't cut short.** *Built: PR 560.* *Tweak (B9). `Steps.svelte` (a done step's row: its answer, *Change* and *Clear* as text).* *As found:* answers cut to *Supply fa…*, *From the …*, *Digital inp…*, *Universal …* (the plant's, a point's and a module's set-ups), the two links taking about a quarter of the row.
  - **Ruled 21 Dec 2026:**
    - A click anywhere on a done step opens it, as a header folds on a click anywhere (P16), so *Change* goes.
    - *Clear* becomes a small eraser icon with its hover hint (P12), shown while the row is hovered: not ✕, which takes off or deletes.
    - The answer gets the room, and wraps onto a second line rather than being cut.

- [x] **E330. A module's commons a step, and its views' link in its head.** *Built: PR 562.* *Tweak (B10). A module's set-up (`ControllerProps.svelte`: *sheet 33, column 7* links and *Commons linked inside* under the steps, `setModuleCommons()` in `controllers.ts`).* Breaks P9.
  - **Ruled 21 Dec 2026:** *Commons* a step of its own, *Linked inside* or *Each its own*, shown only where the module has more than one common, as now. The view's link goes in the page head's summary: *UIO-8 · module 3 of A5-6 · 6 of 8 used · sheet 33, column 7*, a link as now.
  - **Ruled with it, by R46 (your word):** a module's device can say its commons are linked inside. With a device, the step shows the device's; with none, it's set in the step.

- [x] **E331. The Devices window's *New device* plain.** *Built: PR 562.* *Tweak (B12). `DevicesWindow.svelte` (*New device*, filled blue).* Breaks P13.
  - **Ruled 21 Dec 2026:** plain, as *New plant* and *+ Network* are.

- [x] **E332. Schedules as a list and a page, its list folding away.** *Built: PR 560.* *Tweak (B14), to try. `SchedulesDialog.svelte` (eleven tabs, wrapping onto two rows at 1920 wide).* *Mock-ups:* `mockups\ux-review\b14-schedules-open.png`, `b14-schedules-folded.png`.
  - **Ruled 21 Dec 2026, to try:** the Supplies window's model. A list down the window's left, each schedule with its count and a plain line under it (P11), grouped *Wiring* (Terminals, Cables, Markers), *Points* (Points, IO points, Plant points, Network), *Panel* (Bill of materials, Cut list, Device labels) and *Testing* (Test sheets): *the groups as drafted*. The picked schedule is the page: icon tile, its name and count, what it is, *Download CSV* (or *Print test sheets*) at its head's right.
  - **Your addition, ruled:** the list folds away with the sheet browser's collapse icon (`Browser.svelte`), a *» Schedules* tab at the window's left bringing it back, the table then the window's full width; which way it was left is remembered on your machine, as the browser's is.
  - **Schedules only:** Devices, Supplies and Expectations keep their lists as they are. It's the width of Schedules' tables that wants it.
  - *To look at once built:* whether the list's width sits well; the window can be made wider.
  - **Ruled 22 Dec 2026, on 0.9.123: the groups kept as drafted.** *Testing* moves to Verify with v0.10.

- [x] **E333. A piece of equipment's set-up as steps.** *Built: PR 562.* *Tweak (B15). The equipment's fly-out (`NetworkView.svelte`: *Kind* and *Device* lists, a *Description* box, a full-width red *Delete equipment*).* Breaks P9 and P15.
  - **Ruled 21 Dec 2026:** steps, as every other set-up: *Kind*, *Device*, *Description* (needed, E290), with its progress; *Done* and *Delete* at its foot (E335).

- [x] **E334. A part's set-up: its steps, and *Edit in Devices →*.** *Built: PR 560.* *Tweak (B16). `PartPage.svelte` (tabs *Its device* and, once a device is picked, *Edit {device}*, which edits the device there).* *As found:* a device can be changed in two places, the Devices window and this tab: P22, and R48 has it as the Devices window's.
  - **Ruled 21 Dec 2026:** the part's set-up has its steps only, with no tab bar. Once a device is picked, *Edit in Devices →* opens the Devices window on it, as a point's set-up does already (*Set on its device. Edit in Devices →*).

- [x] **E335. Every fly-out's *Delete* at its foot, opposite *Done*.** *Built: PR 560.* *Tweak (B17), with E305 and E333. *Delete point* (right, under the steps, `PointFly.svelte`), *Delete network* (left, under the steps), *Delete equipment* (full width).* Breaks P15.
  - **Ruled 21 Dec 2026:** one foot for every fly-out with a *Delete*: *Delete*, red, at its left; *Done*, blue, at its right. Plant, modules, the controller and systems keep theirs in their page head's ··· (P5, E327). Checked in E304's sweep.

- [x] **E336. *Show* scrolls the list to what it picks.** *Built: PRs 560, 566.* *Tweak (B18). Check's *Show* into Design (`editor.checkBack`, `DesignView.svelte`), the lists.* *As found:* *Show* on a finding about B40-13 picked it and opened its point, with *← Back to Check*, but the list stayed at its top, B40-13 far below.
  - **Ruled 21 Dec 2026:** the list scrolls to the row *Show* picks, unfolding its group first if it's folded, in every Design list.
  - **Ruled 22 Dec 2026, on 0.9.123 (the build's call 3), as suggested: *Show* clears a filter that's hiding its row,** saying so, so it always shows what it picks.

- [x] **E337. Design's lists worked from the keyboard.** *Built: PR 560.* *Tweak (B19). Every Design list's rows (`role="button" tabindex="-1"` and an empty `onkeydown`: `PlantList.svelte`, `DevicesView.svelte`, `ControllerView.svelte`, `NetworkView.svelte`), `keys.ts`.* *As found:* Tab goes from the chips to the groups' fold buttons, past every row, and ↑ and ↓ don't move the pick. *Your words:* quality of life with no negative impact.
  - **Ruled 21 Dec 2026:**
    - Tab reaches a list as one stop, outlined while it holds the keyboard.
    - ↑ and ↓ move the pick, its page following; Home and End.
    - Space ticks or unticks (E325); Shift with ↑ or ↓ ticks a range.
    - Enter opens its set-up; Esc closes it (E338).
    - ← and → fold and unfold a group whose header is picked.
    - The keys are rows of their own in `keys.ts` (R41), so the bottom bar's hints show them.

- [x] **E338. A fly-out takes the keyboard as it opens.** *Built: PR 560.* *Tweak (B20). `Flyout.svelte`, `Steps.svelte`.* *As found:* with a plant's set-up open, Tab walks the page behind it (*Terminals*, ···, *+ New point*, the points' icons). *Your words:* useful, no downsides; you use Tab to sift through things.
  - **Ruled 21 Dec 2026:**
    - As a fly-out opens, the keyboard moves into it: onto the open step's first box, or the first step still to set, or its name or description box.
    - Tab goes through the fly-out first, then on to the page, so nothing's trapped.
    - Esc closes it and puts the keyboard back on what opened it: the button, or the list's row (E337).

- [x] **E339. The network diagram zooms with the wheel.** *Built: PR 562.* *Tweak (B21). The diagram card (`NetworkView.svelte`: an `svg` with its `viewBox` scaled to the card's width, `.picture` with `max-height: 52vh; overflow: auto`).* *As found:* with KS-01's six networks, its boxes' text is too small to read at 1920 wide, and there's no zoom.
  - **Ruled 21 Dec 2026, simply:** the wheel over the diagram zooms in and out round the pointer. When it's bigger than its card, the card's own scrollbars move round it. No refitting and no new buttons: picking another network leaves the zoom as it is. *Your words:* so long as it's simple and doesn't need the network viewer's technology changing much. It's the same drawing, drawn bigger.

- [x] **E340. N1's ruled parts: the import reads and writes terminals, roles and networks.** *Built: PR 561.* *Feature, split from E320 on your word (21 Dec 2026, option 1: build what's ruled now, keep the rest for N1's review). `importpoints.ts` (`IMPORT_COLS`: System, Tag, Description, Point, Form, Signal, Type; it makes no terminals and matches a signal's text exactly), the points schedule's export (`POINTS_COLS`), `parseQuickEntry()` and `formatQuickEntry()` (`points.ts`), the Import window (E300), `network.ts`, `equipment.ts`.* What stays for E320's review: the grid, the review engine, how *sets* come in, and E296's look.
  - **F3, ruled 21 Dec 2026, as suggested.** *Your notes:* step 3 came in as *Other resistance* with nothing in step 4; *Sig* and *Ret* weren't set; *NTC 10k* and *NTC 10K* didn't match; no terminals came in.
    - A signal's text is matched in any case, and stored in Ferrule's spelling (*NTC 10K* is *NTC 10k*).
    - A signal that's only ever one kind of sensor sets it on import (an NTC is always passive). In a point's set-up, E319's *What kind* does it.
    - Where a plant's only point would get a second (your sensor's *Signal* and the file's *Value*), the preview says so plainly, before anything's taken.
  - **The *Terminals* column (ruled 21 Dec 2026),** in the one line's grammar (E308), so Ferrule already speaks it:
    - A row is a point, so the column holds that point's part of the line, with no *Name:* and no `|`: `Sig=Signal Ret=Return`.
    - **A role is set as a pair, `terminal=role`** (your idea), so nothing's guessed and v0.6 E27 stands. `=`, as `:` and `|` already mean a point's name and the next point. Role words are single words, in any case: *Signal*, *Return*, *Common*, *NO*, *NC*, *Input*, *Line*, *Neutral*, *Earth*, *+V*, *0V*, *In*, *Out*. A terminal with no `=` gets no role. A role that doesn't suit the point's form is flagged in the preview, and refused in the one-line box, saying why.
    - **The one line writes the roles too** (`Enable: Sig=Signal Ret=Return | Fault: C=Common NO=NO`), so a line copied from one fan to the next carries them.
    - A plant's terminals are numbered in order, as now; no number is written. (`Sig(3)=Signal` was noted for a number, if one's ever wanted.)
    - The points schedule's export writes the same column, so a file goes out to Excel and back. Ferrule writes spaces between terminals; a comma in a cell needs quotes, which Excel adds.
  - **The template (ruled 21 Dec 2026),** from the Import window (E300):
    - Three example rows at its top, a sensor, a command and a contact, their tags starting `#`. A row whose tag starts `#` is always skipped, and the preview says so (*3 example rows skipped*). Made-up tags, never a job's.
    - A *Notes* column, filled only on the example rows. Columns are read by heading, so it's ignored.
    - The preview teaches the rest: each row's terminals as read (*Sig → Signal*), anything it can't read in red with the fix beside it (*NO doesn't suit an analogue output: use Signal or Return*), and a help dot on the column listing every role word.
  - **The count line (ruled 21 Dec 2026, from the UX review, B22):** *6 rows: 4 to take, 2 can't be taken*, the plan after it as now; *an analogue output*, not *a analogue*.
  - **Networks (N7, ruled 21 Dec 2026).** *Your words:* the import is for the hierarchy, the IPs and the standard, frequent network data; anything niche or out of the usual is set in the app.
    - A row is a device on a network: *Network*, *Kind*, *Protocol*, *Parent*, *Tag*, *Description*, *Address*.
    - ***Parent*** names the device a network hangs off: a row of the same sheet, by its description or tag (Bus 1's parent is Gateway 1, itself a row on LAN 1), or the controller as ***A1*** (the second *A2*): a shorthand for import sheets only, which needs nothing known of the panel. On the drawings the controller is still its tag (*A6-12*).
    - **A sheet that names a controller the project hasn't got adds it,** empty, no modules, and the preview says so first: *Adds A1, which LAN 1 hangs off*. *Your words:* naming one on a network sheet says you need one.
    - *Network*, *Kind*, *Protocol* and *Parent* are needed only on a network's first row.
    - **No port column.** Where the parent has one free port of the right kind it's set; otherwise the preview lists it, to pick in the app.
    - Baud rate, parity and the like aren't imported: set in the app.
    - It matches by the item (E290); network equipment always has a description (E290). *Sets* aren't imported yet: E320 settles how.
    - *As drafted:* the Import window takes either sheet, knowing a network sheet by its *Network* column, and offers both templates; *Export what's here* writes both.
  - *To look at once built:* the template filled in Excel and imported; a fan's line copied with its roles; *NTC 10K* taken; a network sheet with a LAN, a gateway on it and a bus under the gateway, into a project with no controller.
  - **Ruled 22 Dec 2026, on 0.9.123 (the build's call 3): kept as built:** a point's run written with no `=` at all keeps the roles it has, so a quick line doesn't wipe them.

## Raised during the eighth build

*Logged 22 Dec 2026, on your word in chat while PR 7 was being built, from a panel you were looking at; built in PR 7, the last before the build. **Ruled** is your word; **as drafted** is Claude's, to strike or change.*

- [x] **E341. Trunking over a cut-off corner isn't warned of.** *Built: PR 564.* *Tweak. Check's cut corners (v0.9 E260: `overCut()`, `checks.ts`), CK-44, LA-103.* *Your words:* don't flag a warning in Check if trunking goes over the corner of the backplate.
  - **Ruled 22 Dec 2026:** trunking over a corner that's cut off isn't said; anything else laid out over one still is, as it has no steel under it.
  - *To look at once built:* KS-01's backplate C2: its trunking along the foot from the left edge, over the corner, and Check says only CL1.

- [x] **E342. Fixings neither named nor counted.** *Built: PR 564.* *Tweak. `fixedWith()` (`buildpack.ts`) and the lines that use it (the inventory, the fitting pages' foot, E242), `screwsOf()` and `fixingsAlong()` (the count, by *Fixing inset* and *Fixing spacing*, v0.9 E10), the label plates' push rivet (`PUSH_RIVET`, `plates.ts`), LA-75, LA-104, LA-106.* *Your words:* holes are drilled and tapped, not self-tappers. Do we want to specify every screw type? Builders might need to use different to what we suggest for certain reasons, and ultimately specifying something wrong is worse than not specifying. Say where to put the fixing holes, as we do, then just count fixings. *Then, with your photo of trunking fixed at its four corners:* we should ignore fixing count all together.
  - **Ruled 22 Dec 2026:** no fixing is named by its type. A backplate's *self-drilling screws*, the *welded studs* on a side, the top, the bottom and the door's inside, an internal wall's *bolts or welded studs*, and a frame's own *screws or nuts* (E267) are each just ***fixings***.
  - **Ruled 22 Dec 2026, later: a rail's and trunking's fixings aren't counted,** on the inventory or on their *Rail and trunking* page, and *Fixing inset* and *Fixing spacing* go from the Panel window's *Rules of thumb* with the count: how many and where are the builder's. Where each piece goes is marked as before.
  - **The label plates' push rivets stay counted,** one a hole drawn, as *push rivet for a Ø3.2 hole*: its colour, grip and head go.
  - *To look at once built:* KS-01's build pack: the inventory's fixings, a *Rail and trunking* page and its foot, and the label plates' rivets; the Panel window's *Rules of thumb*.

- [x] **E343. An M4 earth bar, in steel.** *Built: PR 564.* *Feature. `EARTH_BAR_THREADS` (`model.ts`), `EARTH_THREADS` (`devices.ts`), `earthBarPitch()` and `earthBarWidth()` (`ga.ts`), `earthBarModel()` (`partmodels.ts`), LA-98.* *Your words:* add an M4 earth bar that's in steel colour, not copper.
  - **Ruled 22 Dec 2026: M4 joins the threads,** M4 to M10, on a bar and on an earth bar's device; its pitch and width by the rule the others have (v0.8 E254): 19 mm a way, 15 mm wide.
  - **An M4 bar is steel in 3D,** its stand-offs and screws as they are; the others stay brass. The layout draws every bar alike, in outline.
  - *To look at once built:* KS-01's M4 bar in Panel and in 3D, beside its M5 and M6 ones.

- [x] **E344. End plates where the terminals side by side differ in size.** *Built: PR 564.* *Feature. `stripPieces()` (`strips.ts`: with *End plates* ticked, a plate goes wherever the device changes, and one at the strip's end), `StripWindow.svelte`, the pick list, LA-73, LA-74.* *Your words:* automatic end plates where terminals next to each other aren't dimensionally equivalent in height or width; able to remove if wanted.
  - **Ruled 22 Dec 2026:** with *End plates* ticked, **a plate goes between two blocks that differ in width or height,** and one at the strip's end, as now. Two blocks the same size side by side take none, whatever their devices or colours.
  - **Any one of them can be taken off,** and it's kept off: its row's × in the strip's window, *Remove end plate*. A plate taken off stays in the list, greyed, with *Put back*. *End plates* still turns them all on or off, and the pick list and the bill count those there.
  - *As drafted:* KS-01's X5 has its last two feed-throughs blue, for neutrals, a device of their own the grey's size, so none between them; none is taken off there to start.
  - *To look at once built:* KS-01's X5 in its window, on the layout and on the pick list; a plate taken off and put back.

## For the next build

*Logged 22 Dec 2026, on your word in chat while PR 7 was being built, with your photos of panels as you saw them that day (kept out of the repo). **Ruled** is your word; **as drafted** is Claude's, to strike or change.*

- [x] **E345. A device's label, one, on the trunking above it, as an annotation of its words.** *Built: PR 568.* *Tweak, over v0.9 E253 and E286. `devicelabels.ts` (`labelsEach()`: two a device, one on it and one beside it, or one with *Second label* at *None*; `secondLabels()`, drawn on a run's lid or on the backplate), the Panel window's *Second label*, SC-18, LA-117.* *Your words:* device labels are more of a suggestion: you've always seen one label, mounted on the trunking; sometimes one on the part, and rarely, on occasion, one on the backplate. For the 3D and the drawings, just show it on the trunking. Then: a label is basically an annotation on the panel of what's on it; supporting labels as such becomes difficult, making sure what's on one matches what's available as a label.
  - **Ruled 22 Dec 2026: one a device, on the trunking above it,** drawn there in 3D and on layouts. The label on the part goes, and *Second label*'s backplate choice with it; the inventory counts one each.
  - *As drafted:* an annotation of its words, never matched to a stock item: Schedules' *Device labels* still lists each to print, and one with no trunking above it is still said there, for the builder's judgement. A door device's on its back stays.
  - **Ruled 22 Dec 2026, 19:55, on 0.9.123's Panel window: labels on the trunking are the only way supported,** so *Second label* is redundant and goes from the Panel window altogether: with one place left there's nothing to choose. *Your words:* labels on trunking is the only substantially common method you've seen; a small panel with labels on its relays was very cluttered, and a relay that burnt out and was replaced was no longer labelled.
  - **Ruled 22 Dec 2026, 19:58: with no trunking above it, a device's label goes on the surface it's fixed to, above it:** the backplate, or for a door device (a lamp, a button and the like) the inside of the door, beside its back. This replaces the two lines drafted above: a label with no trunking isn't left to the builder, and a door device's isn't on its back. *Your words:* you've never seen door devices labelled; if they were, there's plenty of space on the door, which usually isn't as cluttered as the backplate.
  - *To look at once built:* KS-01's backplates in 3D and on their layouts; *Device labels* and the inventory's count; no *Second label* in the Panel window.

- [x] **E346. Initials at the end of each step of the build pack.** *Built: PR 568.* *Tweak, over v0.9 E252 and E256. `PackPrint.svelte` (each step's *Tick when done*), `buildpack.ts`, LA-75.* *Your question, 22 Dec 2026, 21:41,* while ruling Verify's V2 (`..\v0.10.0 Notes\verify.md`): do we have initials and a sign-off on the build pack? *As built:* the sign-off, on its last page (*Built by* and *Checked by*, each a name, a signature and a date: E256); tick boxes on its rows and on each step's *Tick when done* list (E252); no initials anywhere.
  - **Ruled 22 Dec 2026, 21:51: ticks as they are; initials for the end only; no date on every step, only on completion.** *Read by Claude as:* one *Initials* box beside each step's *Tick when done* list, where the work changes hands, and no date there; the last page's *Built by* and *Checked by*, with their dates, as now.
  - The wiring pack (v0.10) follows it, as it's laid out as the build pack is (20 Dec).
  - *To look at once built:* KS-01's pack: an *Initials* box beside each *Tick when done*, none on the rows, and its last page as it was.

## From the QA of 0.9.123

*Logged 22 Dec 2026, 23:50, on your word, from your QA of 0.9.123 (your notes in chat, 19:44 to 23:33, with your pictures and files), looked into in `qa-v0.9.123-findings.md` (its F, X, T and N numbers are named in each entry) and ruled one by one in chat the same evening. **Ruled** is your word; **as drafted** is Claude's, to strike or change; a fix you didn't rule on by itself is logged as suggested, as drafted. Pointers are as read at 0.9.123 (the `v0.9.123` tag). X9 is folded into E376, F18 into E379 and N14's ruling into E378; X6 and X10 are as built, and N11, a UX review of the rest of the app, follows N1's review (E320). All are for the ninth build, with E35, E345, E346 and your rulings of 22 Dec on E269, E276, E279, E284, E292, E301, E304, E321 and E336. Where a fix is to find with your file, it's `QA 0.9.116 with Level 4\L4-01_20261221.ferrule`, as you last saved it on 0.9.123, read where it is and never brought in.*

- [x] **E347. The 3D view's lights built once, so turning one on doesn't stall.** *Built: PR 565.* *Fix (F9). `scene3d.ts` (an enclosure light switched by showing and hiding it: `l.on.visible`); three.js builds every material's shader again when the number of lights shining changes, and the point light's shadow needs its own.* *Your notes:* a wait the first time Simulate's turned on, and a freeze the first time a breaker's turned off; related to lighting?
  - *As found, most likely yes:* the graphics driver keeps what it built, which is why it's only the first time. The breaker's freeze fits if that breaker takes out a lit enclosure light; if it doesn't, it's to find at build, with your file.
  - *As drafted:* the light stays in the scene with its brightness at nothing, never hidden, so the count never changes, and its shaders are built once, as the 3D view opens and before it's seen.
  - *To look at once built:* the built app, fresh: KS-01 in Simulate, turned on, then the enclosure light's breaker off and on: no wait, no freeze; your file's breaker the same.

- [x] **E348. Only what gives light glows: a breaker's window changes colour unlit.** *Built: PR 565.* *Fix (F10). `breakerModel()` (`partmodels.ts`: the window coloured by `glow: "closed"`, the glow that lights a lamp), an isolator's red flag the same, `states3d.ts`.* *Your note:* in the off position the red strip glows bright red; it's misleading, as that part doesn't light.
  - *As found:* the window's red while the breaker's on and green while it's off, as an MCB's is, and it lights as well: a side effect, not meant to show state better.
  - *As drafted:* the colour changes with no light. Only what really gives light glows: lamps, a relay's LED, screens and displays, and the enclosure light.
  - *To look at once built:* KS-01 in Simulate: a breaker and an isolator off and on, their windows changing colour unlit; a lamp still lit.

- [x] **E349. A flagged relay moves its lever and leaves its LED dark.** *Built: PR 565.* *Fix (F11). `states3d.ts` (`case "coil"`: flagged or energised, the same two states), `relayModel()` (`partmodels.ts`: its LED; its red lever never moves).* *Your note:* the light looks like it's been worked electrically.
  - *As drafted:* flagged, its lever moves to manual and the LED stays dark; the LED lights only while the coil is energised.
  - *To look at once built:* KS-01 in Simulate: a relay flagged, its lever over and its LED dark; then energised, its LED lit.

- [x] **E350. *Names* on Simulate's bar while it shows the panel.** *Built: PR 565.* *Fix (F12). `EditorView.svelte` (*Names*, v0.8 E381, offered while `bench === "ga"` only; Simulate's panel is another bench).*
  - *As drafted:* on Simulate's bar too, while it's showing the panel, doing there what it does in Panel and kept as Panel's is.
  - *To look at once built:* KS-01's panel in Simulate, *Names* on and off.

- [x] **E351. Check warns of a part through an internal wall.** *Built: PR 565.* *Fix (F13). Check's depth test (`depthClashes()`, `ga.ts`: a wall's parts set against the backplate's and the door's, a door's against the backplate's).* *Your picture:* the enclosure light runs through the inside wall; does Check catch it?
  - *As found: no.* Nothing sets a part against an internal wall's own sheet, or one wall's parts against another's.
  - *As drafted:* Check warns of a part that crosses an internal wall's sheet: *the enclosure light on the top crosses internal wall C1:C2* (R39: asked for here).
  - *To look at once built:* KS-01's enclosure light moved through an internal wall, one warning naming both; moved clear, none.

- [x] **E352. A wire laid straight onto a lamp's test terminal stays straight.** *Built: PR 565.* *Fix (F14). The test terminal's `dir` (`symbols.ts`: it faces right), `refitManual()` (`wires.ts`; `ops.ts` the same: a route made by hand kept only while it has three points or more).* *Your pictures:* from the rail, the wire leaves the junction, goes right and round, and comes back into *LT* from the right; dragged straight down, it goes back round.
  - *As found, two things:* the router always takes a wire away from the test terminal to the right, even from straight above; and straight down is two points, so it's handed back to the router, which goes round again.
  - *As drafted:* a straight wire you've laid is kept straight while its ends stay in line; and the router lets a wire into the test terminal's dot from above or below when nothing's in the way, as it lets a terminal strip's.
  - *To look at once built:* KS-01: a lamp's *LT* fed from the rail above, routed, then laid straight by hand; the lamp moved sideways and back.

- [x] **E353. The controller's settings show on its page.** *Built: PR 565.* *Fix (F15). `ControllerProps.svelte` (*Description*, *Spare IO wanted* and *Module views*, put under the page's head by E312 and E327), `ControllerView.svelte`.* *Your picture:* the controller's page, *Controller: set-up and channels* picked, and no settings to be seen: its head, then the modules' cards, nothing between.
  - *As found:* to find at build, with your file.
  - *As drafted:* its settings in place under its head, as E312 and E327 have them, whatever was picked before.
  - *To look at once built:* your file's controller page and KS-01's, their settings there.

- [x] **E354. The 3D view drawn again at once, after a new size or a fold.** *Built: PR 565.* *Fix (F16). `scene3d.ts` (`size()`, from a `ResizeObserver`: `renderer.setSize()` clears the picture, drawn again on the next frame marked `dirty`), `Modal.svelte` (a folded window's body taken out: `{#if !min}`), `Panel3dWindow.svelte` (the scene started once, `onMount`, on the first box).* *Your notes:* 19:53, the 3D view sometimes doesn't draw the panel while its window's dragged to a new size; 20:21, folded away and opened again, it stays blank until it's closed and opened afresh.
  - *As found:* opened again, the window's body is made afresh with a new, empty box, but the scene goes on drawing into the old one; and any change of size clears the picture until the next frame, so a blank frame shows each time, every frame while it's dragged.
  - *As drafted:* the picture drawn again in the same step as its size changes; and the scene moves its picture into the new box when one's made, or a folded window keeps its body, hidden.
  - *To look at once built:* KS-01's 3D window dragged to new sizes, folded away and opened again: never blank.

- [x] **E355. *By Renumber* goes from a plant's Tag step.** *Built: PR 565.* *Fix (F17), finishing v0.9 E288. The Tag step (`PlantSetUp.svelte`: *By Renumber*'s box holds a `prefix`, the tag emptied, for Renumber to number it from where it's drawn), Duplicate's *has no tag* (`DuplicateDialog.svelte`).* *Your picture, 20:04:* Duplicate says *SEF-03-A-01?* has no tag, and its copies' are left blank for Renumber; you'd given it a tag.
  - *As found:* the **?** says it's waiting for Renumber (*SEF* → *SEF-3-12*), which is why Duplicate talks of drawing.
  - *As drafted:* *By Renumber* goes for plant, as E288 made a plant's tag whatever you type, with no sheet and column in it; the Tag step keeps a family's next free and typed. A plant that has only a prefix shows it as its tag, to keep or retype.
  - *To look at once built:* a new plant's Tag step without *By Renumber*; *SEF-03-A-01* typed and duplicated, its copies tagged by their ranges.

- [x] **E356. The 3D view doesn't flicker as the pointer crosses parts.** *Built: PR 565.* *Fix (F19), with E354 and E372. `Panel3dWindow.svelte` (the line under the view: the hint, two lines while the window's narrow, or the part's name, one line).* *Your recording, 20:53,* the window narrow.
  - *As found:* the view takes the rest of the window's height, so it changes size each time the pointer goes on or off a part, and blanks for a frame as it does.
  - *As drafted:* nothing under the view that changes its height (E372, ruled 22:46: the line goes), and E354's fix.
  - *To look at once built:* KS-01's 3D window narrow, the pointer over parts and off them: the view still.

- [x] **E357. A drawing's routes come out the same every time.** *Built: PR 565.* *Fix (F20). The fan's sort in `wires.ts` (wires meeting a terminal from one side fanned apart, sorted by where they come from, then by id).* *The build's call 6 (`qa-v0.9.123.md`) and your pictures, 21:26:* CP-02 sheet 11's tee to a selector's I and II, a clean junction in one build and jogs round it in another. *Your words:* a non-issue unless the router isn't deterministic; the awkward one is unintentional.
  - *As found:* the examples' ids are made afresh each build, and an id breaks one tie, in one place: that sort. How routes are found doesn't depend on it.
  - **Ruled 22 Dec 2026, 21:32 and 21:40: do it,** being a clean fix: the wires' order on the page in place of the id; how routes are found doesn't change. *Knock-on:* only exact ties, where a saved drawing's fan may swap its sides once, and the examples' pictures move where they tie. A copy then fans as its original does.
  - *To look at once built:* CP-02's sheet 11 the same in two fresh builds of the examples; whichever way it comes out, §6 says.

- [x] **E358. A louvre, as a generic part.** *Built: PR 569.* *Feature (X7), under R52. The generic part's shapes (`stands.ts`: *Box*, *Drawing pocket*, *UPS sled*, E285), its model in 3D (`panel3d.ts`, `models3d.ts`: the filter fan's louvred frame, as *Exhaust filter*, v0.9 E195), the build pack's inventory and the bill of materials.* *Your question:* do we support panel louvres without a fan, for airflow?
  - *As found:* the louvred frame is there as *Exhaust filter*, a plant's device's model, so it has to be plant, which a louvre isn't. *Your words, 23:09:* a vent's physical only, so it can be a generic part.
  - **Ruled 22 Dec 2026, 23:11: a generic part, with no device: R52 stands.** *Your words:* don't muddy the waters by attaching devices to generic parts. A *Louvre* shape for the generic part, its louvred frame in 3D, its cut-out in the pack as now, and a line on the inventory and the bill of materials by its size, *Louvre, W × H × D* (*W × H* where it has no depth), counted, for the builder to source, as the grommets (E279) and way covers (E284) are. *Exhaust filter* stays for a filter that's part of a fan's system.
  - *To look at once built:* a louvre on KS-01's side: its layout, 3D, its cut-out in the pack, one line on the inventory and the bill.

- [x] **E359. The IO bar's badges in their IO colours, its spare numbers the warning.** *Built: PR 566.* *Tweak (X8), over v0.8 E348, v0.9 E198 and E317. `NeedsLine.svelte` (spares green where some are left and grey where none are, UIO cyan, amber below what's wanted), `TypeBadge.svelte`'s colours.* *Your note:* it's lost its IO colourways; *Needs* and *Have* plain, *Spare* with DI and DO green, AI and AO grey, UIO cyan.
  - *As found:* it never had the IO colours; it now reads half in them, with green, AI's colour, on DI and DO.
  - **Ruled 22 Dec 2026, 20:32 (your idea): the badges keep their IO colours, and the spare numbers carry the warning:** DI blue, DO amber, AI green, AO violet, universal cyan, all along the bar; a spare number goes amber as it nears the spare wanted, and red once it's past it, fewer spare than wanted.
  - *As drafted:* amber once three quarters of what can be used before the spare wanted is used; the bar's spare % the same way; *short* as now. *Mock-up:* `mockups\x8-needs-line.png`, drawn from the N1 canvas's Needs line: plenty spare, nearing what's wanted (UIO's 7 in amber, 22 %, 20 % wanted) and past it.
  - *To look at once built:* KS-01's Needs line, then plant added until a kind's spare nears what's wanted, and passes it.

- [x] **E360. A door isolator's body shows whether it's on.** *Built: PR 569.* *Tweak (T14), over v0.9 E271. `blockSwitchModel()` (`partmodels.ts`), its shaft and coupling; the handle on the door turns, the body on the backplate shows nothing.* *Your note and photos:* without needing to look at the door.
  - **Ruled 22 Dec 2026, 22:25, as suggested:** the body's *I* and *O* by its shaft, as the real one has, with a pointer on the shaft's coupling that turns with the handle.
  - *To look at once built:* KS-01's isolator in 3D, its door open, on and off in Simulate.

- [x] **E361. A strip's numbers on one line, a block's levels stacked on it.** *Built: PR 568.* *Tweak (T15), over v0.9 E103. The layout's strips (`GaLayer.svelte`, `ga.ts`: a block's levels' numbers at its ends), `stripModel()` (`partmodels.ts`) and `panel3d.ts` (the block's upper terminal's kind for all of it), the strip's window (`StripWindow.svelte`), the pack's strip pictures (`buildpack.ts`, `PackPrint.svelte`).* *Your picture:* a stacked terminal reads as if the top terminal's a different one to the bottom. *Your note, 22:26:* on a block of two or three levels the upper level can be fused or a disconnect, so the numbers' place has to allow for it.
  - *As found:* since 22 Dec a strip's up is its field side, so numbers at a block's ends read as its two sides. In 3D only the upper level's number is drawn, with two screws, both on the upper step, and the block's colour and its fuse or knife from the upper level alone; a layout's colour is the upper level's too.
  - **Ruled 22 Dec 2026, 22:36: as drawn, the 3D gaps with it** (`mockups\t15-stacked-terminals.png`, `t15-long-numbers.png`): every number on one line along the strip's middle, a block's levels together on it, upper first, with a line between; a level's fuse carrier or knife drawn against its own number, the upper level's just above and a lower level's just below; nothing at a block's ends, so an end only ever means a side. On an upright rail the same, turned. Numbers too long to fit across a block (sheet-and-column ones, *25-51*) turn to read along it, a block's levels end to end on the line, upper first, nearest the field side, with a short line between; if any of a strip's numbers has to turn, they all do. In 3D, each level's own two screws on its own step, every level's number on the marker in the middle, upper first, and each level's fuse or knife on its own step.
  - **Ruled with it: a disconnect's knife drawn as a blade along the block,** not a bar across it (your picture, `mockups\t15-knife-as-a-blade.png`).
  - *As drafted:* the strip's window and the pack's strip pictures draw the knife the same way, as 3D has it already; each level in its own colour on its own step, in 3D and on the layout.
  - *To look at once built:* KS-01's blocks of two and three levels, fused and with a knife, on their layouts, in 3D, in the strip's window and in the pack; a strip of sheet-and-column numbers.

- [x] **E362. A coil's contact table: one click on a row goes to its contact.** *Built: PR 567.* *Tweak (T16), reversing v0.8 E156. `labeldrag.ts` (a click on the table picks its coil and goes nowhere; a double click on a row goes to its contact), `labeldrag.test.ts`; v0.8 E46 (dragged only once its coil is picked).* *Your words:* clicking the table selects it, when a part's other labels and tables only select once the part is; it's inconsistent and gives odd feedback when you're trying to go to a contact. Going to a contact should be a single click on a value.
  - **Ruled 22 Dec 2026, 22:37, as suggested:** a click on a row goes to its contact. The table moves only once its coil is picked, as a label block does; a click on it otherwise picks nothing.
  - *To look at once built:* KS-01: a relay's contact table, a row clicked, then the table off its rows (nothing picked); the coil picked and the table dragged.

- [x] **E363. The equipment list starts compact.** *Built: PR 566.* *Tweak (T17), over v0.9 E318. `PlantList.svelte` (*Compact*, kept on your machine).* *Your picture:* the one line a plant of E318's *Compact*.
  - **Ruled 22 Dec 2026, 22:24:** *Compact* on when a project's first opened, then as you leave it, kept on your machine.
  - *To look at once built:* a project opened for the first time on a machine, compact; turned off, closed and opened again, still off.

- [x] **E364. Several picked, listed on the page.** *Built: PR 566.* *Feature (T18), over v0.9 E316 and E325. The page for several picked (`ManyPlantProps.svelte`, `PlantPage.svelte`: *What they share*, one change setting them all, one undo), the list's tick boxes and a heading's box (E325), `DesignTable.svelte`.* *Your words:* selecting a system heading, or a part type heading, opens up the system's or the category's data in the main section.
  - *As found:* it clashed with E307, a heading folding on any click, and a system's page holds only its name, opened from its name on the heading already. *Your idea, 22:42, in its place:* everything picked shown in the main section, listed with its details, so ticking a heading's box, which picks its whole system (E325), lists the system there.
  - **Agreed 22 Dec 2026, 22:45, with your details:** each picked one listed with its tag, its description, its system where the picked ones come from more than one, its buttons (*Set up*, *Terminals* and ···, the icons its own page's head has), and some other basic bits, for ease of updating. P16 and E307 stand: a heading folds on a click; its box picks.
  - *As drafted:* *What they share* stays at the page's top, as built; under it a *Picked* card, a row each: its tick box (unticked, it comes off the page), its tag and description edited in place (P10), its device picked there as the shared one is, its points as IO badges and Check's mark to read, its buttons; a click on the row away from its fields opens that one's own page. Parts the same with several parts picked (E367). *Mock-up:* `mockups\t18-several-picked.png`.
  - *To look at once built:* KS-01: a system's heading ticked, then plant from a second system; a tag edited in a row, a device picked in one, a row unticked; a row's own page opened by a click.

- [x] **E365. Duplicate: each range its own *Put in*.** *Built: PR 566.* *Tweak (T19), over v0.9 E302 and E314. `DuplicateDialog.svelte` (one `into` and one `newSystem` for every copy).* *Your picture:* *Put copies in* is one choice for every copy, and only one new system can be made there.
  - **Ruled 22 Dec 2026, 22:46, as suggested:** each range has its own *Put in*, a new system made there as now, so two ranges can go into two new systems.
  - *To look at once built:* a plant duplicated in two ranges, each into a new system of its own, as one undo.

- [x] **E366. *Import…* on Design's bar.** *Built: PR 566.* *Tweak (T20), over v0.9 E300. Equipment's heading (`PlantList.svelte`: *Import*), Design's bar, the window (`ImportDialog.svelte`: the plant and network sheets, *Get the template*, *Export what's here*).* *Your words:* the file for the network comes from *Import* under Equipment; should the button be in the top bar?
  - **Ruled 22 Dec 2026, 22:24, as suggested:** the window takes both sheets, plant and networks, so *Import…* goes on Design's bar beside *Check* and *Schedules*, and goes from Equipment's heading.
  - *To look at once built:* *Import…* on Design's bar in each of Design's views; Equipment's heading without it.

- [x] **E367. Parts gets Equipment's list.** *Built: PR 566.* *Tweak (T21), over v0.9 E297, E307, E318 and E325. Parts' list (`DevicesView.svelte`), as the plant list's (`PlantList.svelte`): the compact row, *Sort by*, headings that fold, the ··· for what's less used.* *Your words:* the Parts menu needs the identical treatment; not sure why the UX review didn't bring it up to speed.
  - *As found:* the review looked at Parts (B5, how it picks; B6, its marks), but what came of the plant list was built for the plant list only.
  - **Ruled 22 Dec 2026, 22:47:** Parts as the plant list, row for row: compact, *Sort by*, its kinds as the systems' headings, picking the same, with E363's *Compact* on to start and E364's page for several picked. *Your words:* the controller and network lists can take some of these too, though not to the same degree, as they work a little differently.
  - *As drafted:* the controller's and the networks' lists take *Compact* and headings that fold; tick boxes, and E364's page, where several can be acted on together; *Sort by* only where the order isn't the panel's own, so not a controller's modules, which keep their order on the rail. The build says which it took for each, and why.
  - *To look at once built:* Parts, the controller's list and Network's, beside the plant list: compact, sorted, folded, several picked.

- [x] **E368. *Go to network* beside *Go to plant*.** *Built: PR 566.* *Tweak (T22). A part's Properties in Draft (`Props.svelte`: *Go to plant*, *Go to module*), a plant's page in Equipment (`PlantPage.svelte`), its row on its network (`NetworkView.svelte`).* For a plant on a network: from its part in Draft and from its page in Equipment, to its row on its network.
  - **Ruled 22 Dec 2026, 22:24.**
  - *To look at once built:* KS-01: a networked plant's part in Draft, and its page, each going to its row in Network.

- [x] **E369. A cam switch drawn as itself on a layout.** *Built: PR 569.* *Tweak (T23), with E378. A door part on a layout (`ga.ts`, `GaLayer.svelte`: its front plate the size its device gives, drawn as a plain box with its tag), `camModel()` (`models3d.ts`), which the layout follows.* *Your question:* should it draw differently in 2D?
  - **Ruled 22 Dec 2026, 22:49, as suggested:** on the door's front, its square plate with its pointer and its positions' words round it; inside, its body. *With N14's ruling, 23:07:* the body alone, no fixing screws drawn.
  - *To look at once built:* KS-01's door layouts, front and inside, beside the 3D view.

- [x] **E370. *Its size* goes from a pan's incomer.** *Built: PR 568.* *Tweak (T24), over v0.9 E187 and E277. A pan's device (`DeviceProps.svelte`: *Its size*, shown only for *Incomer: Block switch disconnector*, 20 to 600 mm, the usual 140 × 136 greyed in it), `pan.ts` (`panParts()`, `panSize()`).* *Your note:* *Its size*?? 20 minimum, but too small.
  - *As found:* it's the incomer's place; once Draft feeds the pan, the feeding device's own size is used instead (E277).
  - **Ruled 22 Dec 2026, 20:57: *Its size* goes.** *Your words:* it changes the pan's size, but a pan's size comes from its product's data, imported onto its device, so it isn't a valid way to set it.
  - *As drafted:* the incomer's place is its own device's size, from Draft (E277), and the usual 140 × 136 until something feeds it; *Size from its parts* stays, as a start for a pan with no maker's size yet.
  - *To look at once built:* KS-01's pan device without *Its size*; its pan fed from Draft, then not.

- [x] **E371. A pan's neutral bars blue-cased, its earth bar screwed down.** *Built: PR 568.* *Tweak (T25), with E379. `panModel()` (`partmodels.ts`: each bar brass on two feet, blue under a neutral bar and yellow under an earth bar).* *Your pictures, 20:42:* `mockups\ref-pan-neutral-bar-not-for-repo.png`, `ref-pan-earth-bar-not-for-repo.png` and `ref-pan-neutral-bar-blue-not-for-repo.png`.
  - **Ruled 22 Dec 2026, 20:57: the neutral bar blue-cased,** as in the third picture, with its *N* disc, as it gives better protection and a clear identity, being blue.
  - *As drafted:* the earth bar brass, screwed straight to the pan, as it's bonded to it, with a yellow earth disc by its foot.
  - *To look at once built:* KS-01's pan in 3D.

- [x] **E372. The 3D view's controls in the footer, and a part's name in a balloon.** *Built: PR 565.* *Tweak (T26), with E356. `Panel3dWindow.svelte` (the line under the view: the hint, or the name of the part under the pointer), the foot's status line.* *Your ideas, 20:53:* you hadn't noticed that hovering over a part named it.
  - **Ruled 22 Dec 2026, 22:46, as drafted:** while the pointer's over the 3D view, the footer holds its controls, short: *Drag: turn · Right-drag or Shift-drag: move · Scroll: zoom · Nothing is edited here*. A part under the pointer shows a balloon beside it, with its tag and its name (its device's, else what it is), and *no depth set: drawn at a stand-in* where that's so. The line under the view goes, and E356's flicker with it.
  - *To look at once built:* KS-01 in 3D, in its window and in Simulate: the footer's words with the pointer over the view; a balloon on a part, and on one with no depth.

- [x] **E373. The generic part's hint names no operator screen.** *Built: PR 569.* *Tweak (T27), from E269's ruling of 21:32. Layout's tool hint (`partkeys.ts`: *a tray, a bracket, a grommet, an operator screen*), the notes in `stands.ts` and on `addGaDevice()` (`ops.ts`).* An operator screen is plant, its back drawn from its plant's data (v0.9 E274); R52 itself names no screen.
  - **Ruled 22 Dec 2026, 21:32, with E269: a screen isn't a generic part,** so the hint naming one is wrong. *Your words:* a screen needs to be wired up to work; generic parts were meant wholly for physical things.
  - *As drafted:* *an operator screen* out of all three, a drawing pocket and a louvre in its place, as E285 and E358 make them the generic part's shapes.
  - *To look at once built:* the generic part's tool hint in Panel.

- [x] **E374. The QC line on power and signal wiring says what's checked.** *Built: PR 567.* *Tweak (T28). `DEFAULT_INSPECTION_CHECKS` (`model.ts`, v0.7 E35): *Power and signal wiring kept apart*, on every *Inspection* sheet.* *Your question, 22:01:* power and signal wiring basically always share trunking, so ELV and LV end up mixed: is this a standard line on a QC sheet?
  - *The rule:* sharing is allowed. BS 7671 (528.1) lets extra-low and low voltage circuits share a wiring system where every cable or conductor is insulated for the highest voltage present, or they're kept apart by a partition, a compartment or an earthed screen; EN 60204-1 (13.1.3) says the same for a machine's wiring. Panel wire is rated for it, so the mix is normal; what can fall short is a field or data cable brought into the panel's trunking.
  - **Ruled 22 Dec 2026, 22:23, as suggested:** reworded, *Every wire and cable rated for the highest voltage in its trunking, or kept apart*.
  - *As drafted:* a new project starts with the new words, and the examples are changed to match; a project that has the old line keeps its own list until it's edited, as the list is the project's.
  - *To look at once built:* a new project's *Inspection* sheet, and KS-01's.

- [x] **E375. Jumpers drawn on layouts and in 3D.** *Built: PR 568.* *Feature (N9), with E361. Jumpers are drawn in the strip's window (v0.9 E75), on the schematic (E104) and on the bill, not on a layout (`GaLayer.svelte`) or in 3D (`stripModel()`, `partmodels.ts`).* *Your question:* they aren't drawn there; a good idea?
  - **Ruled 22 Dec 2026, 22:40, as drafted:** a red bar across the terminals it joins, as the strip's window draws it, against its level's numbers as a fuse or knife is: the upper level's, and a single terminal's, just above E361's line of numbers, a lower level's just below, a fuse or knife moving out past it. In 3D, a plug-in bridge in the terminals' centre channel, on its level's step. *Mock-up:* `mockups\n9-jumpers.png`.
  - *To look at once built:* KS-01's jumpered terminals on their layouts, in 3D, in the strip's window and in the pack.

- [x] **E376. Design follows Draft on networks.** *Built: PR 566.* *Feature (N10), with X9; over v0.9 E321. A network's devices (`NetworkView.svelte`: one wired on it but not on it in Design noted *Wired on it, not on it in Design*, with a **+** to put it on), `network.ts`, Check.* *Your words:* should Design just follow Draft here, with a mark for what it's taken from Draft? Draft is ultimately the main driver, as we've discussed. And the display on the door: put on a network in Draft, it should be added to Design as a network device by itself. *X9, your words:* the note isn't very clear: wired in Draft, not on the network, so it needs adding.
  - **Ruled 22 Dec 2026, 23:32, as suggested:** what the wiring puts on a network is on it in Design, marked *from the drawing*, with no **+** and no note, so the display on the door, put on a network in Draft, is in Design as a network device by itself. Design still adds what isn't drawn yet, marked *in Design only* until it's wired. A device wired to one network and put on another in Design is the one thing left to say: Check says it (R39). X9's note and its **+** go. E291's switch, wired on its network, then shows it on its page.
  - *Also seen, to look at with your file:* clicking *Display, on the door* lights the whole LAN, as it's no network equipment of its own, and nothing says it's drawn but not in Design.
  - *To look at once built:* your file's LAN, the display on the door; KS-01's networks: what's drawn marked *from the drawing*, a device added in Design only and then wired, one wired to one network and put on another, with Check's line.

- [x] **E377. The drawing's status as dots in the title block.** *Built: PR 567.* *Feature (N12), over v0.7 E31. A revision's *Status* (free text, *For approval*, *For construction* and *As built* offered: PR-7), `titleblock.ts` (`REVISION_ROWS` 4; the band printing the latest status), `TitleBlock.svelte`, *Project…*'s revisions, Check.* *Your words:* you liked the dots once and have come round to them: they give a set process and say what stage it's at; move to them in place of the free text. *Your picture:* *Provisional*, *For approval*, *Issued for construction*, *As built*, *As fitted*, each with a dot.
  - **Ruled 22 Dec 2026, 23:29: good as drawn** (`mockups\n12-status-dots.png`): a revision's status picked from those five, no free text, an old project's text mapped; a *Status* column of 30 mm beside the revisions, a dot each, the latest revision's filled, each status's issues by its dot, issues next to each other in the list at one status as a run (*C–F*, by the list's order, not the alphabet), one that comes back to a status later after a comma; the band goes; the revision table's columns named, *Issue* 6, *Date* 14, *Drawn* 7, *Description* 28 mm, five rows of 3.6 mm in line with the dots, the oldest dropping off the top as now, its letter staying on its dot; each issue's *Description* always at 1.8 mm, squeezed by a fifth at most, then cut at a whole word with *…*, the whole kept in *Project…* and Check saying which are cut; *Project* 80 mm; nothing else changes.
  - *As drafted:* old text mapped where it matches (*For construction* to *Issued for construction*), anything else *Provisional*, its words kept at the end of that revision's description; *Issue*, *Date* and *Drawn* stay at 2.5 mm.
  - *To look at once built:* a KS-01 case of seven issues across the five statuses, one with a long description, and Check's line; CP-01's title block, mapped from its old text.

- [x] **E378. A cam switch's body and stages to the 48 mm size.** *Built: PR 569.* *Tweak (N13), over v0.9 E281. `camModel()` and `camBack()` (`models3d.ts`: a round body sized from its front, its stages stretched to fill its depth, one a pair of contacts), a selector's device (*Handle*, *W*, *H*, *D*), `selectorPoles()` (`symbols.ts`: 1 to 4 poles).* *Your files:* a datasheet, a picture of a switch's back and a maker's catalogue, kept as `mockups\ref-cam-switch-datasheet-not-for-repo.png`, `ref-cam-switch-stages-not-for-repo.png` and `ref-cam-switch-catalogue-not-for-repo.pdf`. *Your words, 23:03:* we're probably designing to its 48 mm size.
  - *What the catalogue gives:* two contacts a stage at most; the 48 mm size has a 48 mm square front, a 43 mm square body, and a depth behind the panel of 33.5 mm with one stage and 9.5 mm more a stage; terminals top and bottom as an option, as your photos show and the model draws.
  - **Ruled 22 Dec 2026, 23:07, as suggested:** its body square, 43 × 43, where its device's *W* × *H* aren't typed; its depth 33.5 + 9.5 a stage after the first where *D* isn't typed, its stages filling *D* where it is; two contacts a stage, as now, so 1 to 4 poles take 1 or 2 stages and no warning's needed; terminals top and bottom, as now. Ferrule's 4 poles and 4 positions stay.
  - **Ruled 22 Dec 2026, 23:07 (N14): only the main cut-out's place matters,** centred on the shaft as a door part's is now; the fixing holes are the builder's, so none is drawn or marked, and a cut-out stays one hole, its size from its device (22.3 for a selector with none, as now).
  - *To look at once built:* KS-01's cam switch with no *W*, *H* or *D* typed, then with them, in 3D and in Check's depth test; one of 1 pole and one of 4.

- [x] **E379. A pan drawn after the benchmark design.** *Built: PR 568.* *Tweak (N15), with E370 and E371; over v0.9 E153 and E185. `pan.ts` (`panParts()`, `panSize()`), `panModel()` (`partmodels.ts`), the pan on layouts.* *Your files, 21:04:* a pan assembly's drawn views and its simplified 3D model, the design used very commonly in the London market, kept in `mockups\ref-pan-benchmark-not-for-repo\` with `views.png` drawn from them; *21:17,* a bigger one, `views-larger-variant.png` there.
  - *What they show:* a 6-way pan 350 × 421 × 104.7; the busbar from 33 mm down, 9 poles a side at 18 (odds left, evens right, E185); under it an n-shaped moulded shroud, the incomer between its legs, on a 35 mm rail if modular, or screwed to the pan if a block switch or a moulded-case breaker; one earth bar upright down the right edge, screwed straight to the pan; one each side on bigger ones. *Your notes, 21:17:* the neutral bars are under the shroud's legs, blue-cased.
  - *Against Ferrule's:* its size within 4 mm, but Ferrule's busbar starts 10 down, its incomer's place is the switch's own, its bars' terminals are 12.5 apart, and its neutral and earth bars stand either side of the incomer, where the legs are: F18's clash.
  - **Ruled 22 Dec 2026, 23:33, as suggested, with no mock-up first** (*your words:* all the CAD data is there, so one wouldn't change the outcome): the busbar from 33 mm down; under it the n-shaped shroud, the incomer between its legs, on its rail if modular or screwed to the pan if a block or moulded-case one; a blue-cased neutral bar under each leg (E371); the earth bar upright down the right edge, screwed down, and one down each edge where there are more ways; the bars' terminals 8 mm apart. It clears F18's clash.
  - *As drafted:* the number of ways that takes a second earth bar read from the bigger one's views; the sizes read from the folder, never brought in, and the pan generic (R45).
  - *To look at once built:* KS-01's pan on its layout and in 3D, beside `views.png`; a pan with more ways.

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
- **Mounting on the outside of the panel** (ruled 19 Dec 2026): not supported (E218, struck through). Industrial panels would use it more than building services ones; to take up as a tick on the part, with no new faces, if it's asked for often.
- **A front page made by Ferrule** (ruled 19 Dec 2026): not wanted, as templates do it. A cover is drawn once with the project's details as fields, saved with *Save this sheet* and *To library*, and stamped in each project, where its details fill in (tried in 0.9.110 with CP-01's cover in the review's project). It's best put in first: it takes a sheet number, so one added in front of a finished set renumbers it at the next *Renumber*.
- **Gland plates** (ruled 19 Dec 2026, striking E255): not set up, marked out or counted, and modelled only for show in 3D (E259, ruled the same evening). What's drilled in them is the site's, as v0.9 E10 has it. They're bonded, by one line in E254's step.
- **What the build pack leaves to the builder** (looked at again 19 Dec 2026, against a UK occupational standard, a government and a BMS contractor's panel specification, and trade guides): how it's masked, punched and drilled. Screws *drilled and tapped*, which the government specification prefers, or self-drilling: Ferrule says self-drilling (v0.9 E166), and how is the builder's (E242). Deburring, swarf and treating bare metal were left out with them (ruled 15 Dec 2026) and are in now, by E252 and E256: that it's done, and not how. Tightening terminals to a torque is wiring's, and Verify's.
- **Wires routed again as a project opens** (19 Dec 2026, on 0.9.110): left for now. It isn't the wait you saw, which is an example being made (E210); it was found looking for that. Before a project shows, every sheet with a wire whose saved route doesn't meet its ends is routed again, all at once (`Editor`'s constructor, `routesStale()` in `wires.ts`). A wire of no length, between two terminals that touch, is saved as one point and never counts as meeting them, so its sheet is routed again at every opening (KS-01's sheet 1). Measured here on CP-02's sheets six times over, 211 in all: the page is held 0.3 s, and 2.8 s with one such wire on each busy sheet. To take up if opening a large project is ever slow: count such a wire as routed, and route the sheet that shows first and the rest after.
- **MCCBs on a pan assembly's ways** (ruled 20 Dec 2026, with E268): not something you'd build. It's easy to add if it's ever asked for. One as the pan's incomer is in E268.
- **Opening a door in 3D working its door switch** (ruled 21 Dec 2026, from the sweep): left. A door switch is worked by hand in Simulate, as any input is (E275).
- **A window's red close** (ruled 21 Dec 2026, from the UX review, B13): kept. *Your words:* red pulls the eye to *I can close this to get it out of my way*. A fly-out's stays a grey ✕; P13 notes the window's as its one exception.
- **Stickers** (ruled 22 Dec 2026, from your photos of a panel): not modelled or drawn. A danger or warning sticker isn't a build requirement and needn't be seen in 3D or on a layout; adding one is a builder's nicety. Label plates are for what a panel must say.
- **A clear insulated cover over a row of breakers** (ruled 22 Dec 2026, from your photos): left out. It's made to order, laser cut, and needs tooling of its own, a minor thing for a panel shop starting out, and it does little to insulate: finger-safe breakers and trunking lids do that job. A generic part laid over the breakers would hide them in 3D, so there's no stand-in either.

## Carried from v0.8: dropped

*Dropped 22 Dec 2026, 21:32, on your word: superseded, or too far out of date to rule on. The list is in `..\v0.8.0 Notes\qa-v0.8.231.md`, `qa-v0.8.243.md` and the sixteenth build's plan, §5 and §6, if it's ever wanted. Two of them still show on 0.9.123's examples, should that matter: CP-02's five* no reference *warnings (its 0 V, v0.8 E341), and analogue cables drawn unscreened (v0.8 E342: 25 warnings on CP-02, 7 on BMS-01). You're looking at those two yourself (21:40).*
