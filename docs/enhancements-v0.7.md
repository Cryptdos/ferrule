# Ferrule v0.7: enhancements

The list for v0.7. It carries on from `..\v0.6.0-pre Notes\enhancements.md`, which is closed: everything on it (E1–E49) is built.

Only decided points are here. A point still open is in `qa.md`, and moves here once it's decided. Entry numbers start again at E1 for v0.7.

36 entries, E1 to E36: 31 to build, and five looked at and left as they are (E1, E14, E29, E30, E36). The order to build them in is in `design-v0.7.md`.

The pictures in `mockups\` are sketches in a stand-in font, not osifont: read them for layout and sizes, not lettering.

Statements such as `DR-66` are from the functional specification, `docs/functional-specification.md` in the repo (a copy is in `..\v0.6.0-pre Notes`).

## How entries are written

- Each entry has a number that's never reused (E1, E2…), its kind, the statements it's about, the build it was found on and the date it was ruled. Where it came from a point in `qa.md`, it names that point's number.
- **Fix:** it doesn't do what it's meant to. **Tweak:** it does, but it should work differently. **Missing:** it isn't there. **Docs:** the build is right and a document is wrong.
- `- [ ]` is to build. It's ticked with the PR number when it's merged.
- An entry that's dropped or replaced stays on the list, struck through, with the reason and no box to tick.
- **Goes with** names entries to build together or in that order.
- When an entry is built, its statements in the specification are rewritten in the same PR and keep their IDs.

---

## Drawing

- [x] **E19. One drawing for a plant view.** *Built: PR 178.* *Tweak. DR-66 to DR-74. From point 27. Build 0.6.27. Ruled 30 Nov 2026.*

  **Built first in v0.7,** before E4, E6, E8 and E12, so each of those is built once.

  **What's wrong.** A plant view is one part with three separate drawings behind it: the usual view (terminals along the top), the sides view (used as soon as any group is on another side), and the module view (terminals along the bottom). Each places the boxes, ids, brackets, group names and text for itself, so every rule is written three times and they've drifted:

  | | Usual | Sides | Module |
  |---|---|---|---|
  | Mark | yes | no | none wanted |
  | Broken edge for terminals shown elsewhere | yes | no | yes |
  | *Power by others* | yes | no | none wanted |
  | Equal padding at both ends | yes | no (E7) | not with a width (E9) |
  | Groups kept clear of each other | yes | no (E7) | yes |
  | A typed width spreads the groups | yes | top and bottom only | yes |

  **The rule.** One layout and one drawing. Every group has a side.

  - The usual view is every group on the top. A module view is every group on the bottom. A view with groups on chosen sides is the same layout with those sides.
  - A module's title row, its heading and its job labels are things the one drawing adds when the item is a module. They aren't a drawing of their own.
  - Everything in the table is drawn on every view it applies to, by the one piece of code.
  - **Nothing changes on a sheet** for a usual view or a module view as they stand at 0.6.27. The example's sheets are compared before and after, sheet by sheet, and differ only where a sides view gains what it lacked.
  - E7 and E9 are what it must satisfy, and are ticked with it. E8 then removes Flip with nothing left to bring up.

  **Goes with** E7, E8, E9; then E4, E6, E12.

  **For whoever builds it.** Three drawings in `src/core/symbols.ts`: the `plant-view` symbol's own `draw` (with `plantViewLayout`), `drawModuleView` (with `moduleViewLayout`, built on `plantViewLayout`) and `drawSideView` (with `sideViewLayout`), chosen by `usesSides`. Widths are read through `viewLeastWidth` and `viewWidth`; flip through `flipAxis` and `drawnFlip`. Routing and Check read the geometry, so look at wiring onto views afterwards.

- [x] **E2. The line joining a module's commons goes.** *Built: PR 176.* *Tweak. From point 1. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** With *Commons are linked inside the module* ticked, a module view draws a thin line under the joined terminals with a dot at each. It isn't a wire in the panel, so it reads as one to fit, and it's clutter. Any engineer takes it that commons are linked inside.

  **The rule.** Nothing is drawn for a link inside a device.

  - The line and its dots are no longer drawn on a module view.
  - The tick stays and means what it did: Simulate and the wiring check treat those terminals as one point.
  - Plant views draw nothing for their plant commons today, and stay that way.

  **For whoever builds it.** `drawModuleView` in `src/core/symbols.ts` draws the line and its dots (the block commented *Commons linked inside the module*). Only the drawing goes: the tick and `module.commons` stay (`setModuleCommons`, `src/core/controllers.ts`; read in `src/core/sim.ts`).

- [x] **E3. A link end can be turned by hand.** *Built: PR 181.* *Tweak. DR-8, DR-40. From point 2. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A link end points along its wire by itself (v0.6 E5). Sometimes the wire arrives vertical where the end is wanted sideways, and there's no way to override it. R gives "A link end doesn't turn: current runs from the top of the sheet to the bottom".

  - R turns a selected link end a quarter turn, as it turns any part. The message goes for link ends.
  - A link end turned by hand stays as turned: it no longer follows its wire when the wire is moved or the sheet is routed again. This is kept on the link end.
  - Its Properties show a button, **Follow the wire**, only while it's turned by hand. It puts the end back to pointing along its wire, the way *Label back to its place* puts a label back.
  - A link end never turned by hand follows its wire as now.

  **For whoever builds it.** A link end is `followsWire` (`symbols.ts`), so `canRotate` refuses it and `rotateElements` (`src/core/ops.ts`) throws the message. `turnLinkEnds` (`src/core/routing.ts`) turns every link end again on each route, from `linkEndTurn`. The hand-set turn needs a flag on the element that `turnLinkEnds` leaves alone. R while placing is in `EditorView.svelte`'s keydown.

- [x] **E4. A terminal's number and id.** *Built: PR 179.* *Tweak. DR-66, DR-67. From points 3 and 20. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Makers print a number on a terminal for reference and beside it a symbol or name for what it does. *Number* and *Id* are there for those two, but names (L, N, BAT+) get typed into *Number* with *Id* left empty, because that's the only way to get one box showing. And each terminal's number is written up a box 2 wide and at least 3 tall at 2.5 mm, though a number is never more than two digits: height wasted on every view on the sheet.

  See `mockups\terminal-boxes.png` (option B) and `mockups\terminal-no-id.png` (2 and M3).

  **The rule.** The id is what's read, so it's the large one. Where there's only one thing to read, it's large. A number beside an id can be small, because the id is there to make the terminal clear.

  **What goes where**

  - **Number** is the terminal's number and takes whole numbers only. No two terminals of a device have the same number. A port still needs none (v0.6 E48).
  - **Id** is where L, N, +, -, Y1, COM and the like go. The same id can be on several terminals of a device: every return marked the same, or L on a mains in and L on a mains out.
  - A tick on a plant or a module, **Hide terminal numbers**. Unticked by default. The numbers are always there; ticked, they're not drawn where an id is.

  **How a terminal is drawn, in plant views and module views**

  - *With an id:* its number in a square box, 2 by 2, at the view's edge, written across at 1.8 mm; its id in a box behind it at 2.5 mm. With *Hide terminal numbers*, the id's box alone, at the edge.
  - *With no id:* its number stands in as its id. One box with the number in it at 2.5 mm, and no small number box with it, since that would say the same thing twice. It's drawn the same whether numbers are hidden or not, so no terminal is ever unnamed.
  - **Short ids read across.** Where every id on a view is one or two characters, ids are written across and their boxes are square too. A view with any longer id (COM, 24V) writes all its ids up their boxes, each box as tall as the longest needs.
  - That's the intended trade (confirmed 30 Nov 2026, on `mockups\sensor-after.png`): ids of one or two characters keep a view short, and a view that needs longer ids grows taller for them. Nothing is shrunk or widened to avoid it: ids are always 2.5 mm and boxes always 2 wide.
  - **A view's rows stay even.** Every terminal's boxes together are the same height. On a view where some terminals have ids and numbers are shown, a terminal with no id has one box the full height of the two.
  - A view where no terminal has an id (a pressure switch, 1, 2, 3) is one row of square boxes.
  - Boxes stay 2 wide and 3 apart (v0.6 E1). Brackets, group names and everything under the boxes move up by the height saved. The same on every side a view's terminals can face.
  - The rule that every view's boxes are tall enough for a five-character name goes: it was there for names typed into *Number*.
  - **The boundary terminal block's cells don't change.** They may need to hold a long name (ETHERNET, say) and stay 2 wide and 3 tall with the number written up them at 2.5 mm.

  **What a terminal is called**

  - By its id, and by its number where it has none. That's what the terminal schedule, Check, a point's terminals in Properties and a wire marker use.
  - Where an id is on more than one terminal of the device, what tells them apart follows in brackets: the number where numbers are shown, `RET (62)`; the group where they're hidden, `L (MAINS IN)`. In Check and the schedules.
  - A wire marker carries just what's printed at the terminal, with no brackets: it has to match what the installer sees there.
  - Inside Ferrule a terminal is still told apart by its number. Wiring, Simulate and Check work from it as now, so a repeated id is never a functional problem.

  **What this replaces**

  - Today two points that use the same terminal name (two relays each with C, NO, NC) are kept apart by storing the second as its point's name and the name together, printed without it. With names in *Id* and every terminal on its own number, that's not needed and goes.
  - The one-line entry at the bottom of *Terminals…* puts what's typed into *Number*. It now numbers the terminals on from the highest and puts what's typed into *Id*; something typed that is a whole number is the terminal's number, with no id.
  - A form guessed for a point from its terminals' names (C, NO, NC is a contact; L, N, E a supply) is guessed from their ids.
  - A module's *Generate* already gives a first number and a channel's ids, and doesn't change.

  **To look at once built.** The power supply, the pressure switch, a relay output with COM, NO, NC, and a module's channels, with numbers shown and hidden. Whether 2.5 mm across a square box is comfortable for two wide characters (NO, Y1).

  **For whoever builds it.** A plant item's terminals are `PlantItem.terminals` (`src/core/model.ts`), keyed by what's typed into *Number*. Today a name shared by two points is stored as `point.name` and printed without it (`printedPin`, `src/core/points.ts`); a port is stored as `~name` (`isUnnumbered`, `ops.ts`), which stays. Numbers, ids and groups reach a view through `params.ppins` (`parsePlantPins`, `symbols.ts`), written by `syncPlantViews`. The window is `TerminalsDialog.svelte`; the one-line entry is `setQuickEntry` (`ops.ts`); form guessing is `guessForm` (`points.ts`). Box sizes are `PLANT` in `symbols.ts`, where `minName` goes. What a terminal is called: `terminalSchedule`, `wireMarkers`, `pointsSchedule` (`src/core/schedules.ts`) and `src/core/checks.ts`. The boundary cell is the `terminal` part's on-block branch, and doesn't change.

- [x] **E5. A boundary terminal's number stays in its cell.** *Built: PR 176.* *Fix. DR-60. From point 4. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A terminal's label (500 mA, say) and its number move as one block. On a terminal in the boundary's terminal block the number is inside its cell, so dragging the label drags the number out of the cell.

  - On a terminal in the terminal block, only the label moves. The number stays in its cell.
  - A terminal by itself (the small circle) is as now: its number and label move together.

  **For whoever builds it.** `inLabelBlock` (`symbols.ts`) puts every text with `role: "tag"` in the block that moves, and the `terminal` part's on-block branch draws its number as `role: "tag"`. Keep that number out of the block (`labelBlockRect` follows `inLabelBlock`).

- [x] **E6. A plant's mark sits on the bottom edge of its box.** *Built: PR 180.* *Tweak. DE-16, DR-66, DR-68. From points 6 and 18. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** The mark is inside the box at its right end and makes every plant 3.4 units wider (a lozenge of letters more). On a view 13 wide that's a quarter again, and eight IO across a sheet barely fit: 143 of 150 units, against 111 without the mark's room.

  See `mockups\plant-marks.png`, option A, and the pressure switch in `mockups\terminal-no-id.png`.

  - The mark is centred on the box's bottom line, half inside and half outside, white behind it so the line doesn't run through it. The tag and description sit under it.
  - It's the same picture at the same size: a circle 2.2 units across, or a lozenge for three or four letters.
  - The box no longer keeps room for it at the right end. A view's least width is what its terminals and group names need, and a typed *Width* is the box alone.
  - **It must clear the group names.** On a narrow view of one group the name is centred where the mark is. A view with a mark is about a unit taller under its group names, so the mark's top half never touches a name or a bracket. Views are getting shorter under E4, which pays for it.
  - The tag and description start lower by the half of the mark that's outside the box. Dragging the label block moves the tag and description; the mark stays on the box.
  - **The mark slides round the box's outline,** as a wire's label slides along its wire: it's dragged to anywhere on any of the four edges and stays half in, half out. *Mark back to its place* in Properties undoes it.
  - Its place to start with is the middle of the edge opposite the view's own side: the bottom line for a usual view, the top line for a view with its terminals on the bottom. With terminals on both, it starts there and is dragged clear by hand; nothing moves it automatically.
  - Views with terminals on other sides draw the mark the same way. They draw none today.
  - **Looked at and decided against:** beside the tag (first chosen, then dropped: it makes the tag's line wider, and the tag is already what limits how close plant can be parked on some sheets), and in the box's corner under the group names (2 taller).

  **For whoever builds it.** `markPrims` and `markWidth` draw and size it; `markRoom` in `plantViewLayout` keeps its room (`symbols.ts`). For sliding it round the outline, follow how a wire's label slides: `gesture.kind === "wiretext"` in `Canvas.svelte`, with `fractionAlong`.

- [x] **E7. Terminals on other sides: equal padding, and no overlaps.** *Built: PR 178.* *Fix. DR-69. From point 7. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Two faults in a view with groups on chosen sides.

  1. *Padding.* With MAINS (L, N, E) on top and 24V OUT on the bottom the view is 9 wide and the last top box ends at 9: nothing spare on the right, a full unit on the left. The width is made a whole number and each group is then rounded onto the grid, which pushes the margin to one side.
  2. *Overlap.* With MAINS on top and 24V OUT on the left, the top group's boxes, bracket and name land on the left group's. Each side is sized by itself, and a group on the top or bottom is centred across the whole width without keeping clear of the room a left or right group takes. Other mixes of sides do the same.

  - The space from a side's first box to the view's edge and from its last box to the other edge are equal, and never less than half a unit. The view is made a unit wider (or taller) where that's what it takes.
  - A group on the top or bottom is laid out in the width left between the left and right groups. A group on the left or right is laid out in the height left between the top and bottom groups. Nothing of one group overlaps another: boxes, id boxes, brackets or names.
  - **The tag and description stay where they are placed today** (opposite the view's own side, under the box for left and right). With groups on both top and bottom they can land across the bottom wires; they're moved by hand, as any label block is. Nothing moves them automatically.

  **Goes with** E19, which builds it, and E8.

  **For whoever builds it.** Met by E19's one layout (`sideViewLayout` in `symbols.ts` is what's wrong today).

- [x] **E8. Flip goes from plant views.** *Built: PR 178.* *Tweak. DR-3, DR-8, DR-69. From point 8. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Flip puts a plant view's terminals on its bottom edge. Putting every group on the bottom does the same, so there are two ways to one result, and they don't draw alike: Flip leaves the tag and description under the box, where the wires now leave; the bottom layout puts them above, clear of the wires, but draws no broken edge and no *Power by others*.

  - First, a view with terminals on other sides draws everything the usual view does: the broken edge where terminals are shown on another view, the *Power by others* break and its words, and the mark (E6).
  - Then the *Flip* tick goes from plant views. Terminals are put on the bottom by the view's side, or a group's.
  - A file with a flipped plant view isn't carried over: there's no compatibility owed before release.
  - Flip stays where v0.6 E5 has it otherwise: changeover contacts, selectors with a changeover pole, the incoming supply.

  **Goes with** E7, which is built first.

  **For whoever builds it.** `flips` on the `plant-view` symbol and `flipAxis` in `symbols.ts`; the tick is in `Props.svelte`.

- [x] **E9. A view given a width keeps its padding at both ends.** *Built: PR 178.* *Fix. DR-68. From point 9. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A module view given a *Width* can have no space between its last terminal and its right edge. The groups are spread across the width and each is rounded onto the grid, so the gaps at the two ends stop matching: eight single terminals in a width of 32 leave 0.8 of a unit on the left and 0.2 on the right. Plant views given a width share it.

  - With a typed width, the gap from the first box to the left edge and from the last box to the right edge are equal, to within the half unit the grid allows, and neither is less than half a unit.
  - Terminals stay on the grid.

  **For whoever builds it.** Met by E19's one layout: the spread is in `plantViewLayout` (`symbols.ts`), under *A chosen width*.

- [x] **E10. Energy meter and usage meter marks.** *Built: PR 176.* *Missing. DE-16. From point 11. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** The only meter mark is a box with kWh in it. It's right for an energy meter and wrong for a water meter or any meter of a quantity used.

  - *Meter* is renamed **Energy meter**. Its picture doesn't change.
  - A new mark, **Usage meter**: the same box with m³ in it, so the two read as a pair.
  - The list of marks reads: None, Fan, Pump, Valve, Damper, Energy meter, Usage meter, Power supply, Battery, ΔP, Other.

  **For whoever builds it.** `PLANT_MARKS` (`src/core/model.ts`) and `markPrims`'s `meter` case (`symbols.ts`).

- [x] **E11. A field wire doesn't print its colour.** *Built: PR 176.* *Tweak. DR-23, DR-25. From point 12. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Field cables print a colour across the example. A field cable's cores aren't the panel builder's to choose, and the labels crowd the IO sheets.

  - A field wire prints no colour unless *Show colour* is ticked on it, the same rule as its number and *Show number*.
  - A field wire is what it is today: set as field by hand, or with an end outside the panel boundary.
  - The colour is still kept on the wire, shown in Colour check, and carried by colour inheritance as now. Only the printed label is held back.

  **For whoever builds it.** `legLabels` in `src/core/wires.ts` prints a colour unless `showColour === false`. Give colour the rule its number has: `numberByDefault` and `isFieldWire` in the same file.

- [x] **E12. A plant view's group names are 1.8 mm.** *Built: PR 180.* *Tweak. DR-66. From point 13. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A group's name (DRIVE OPEN) is in 2.5 mm capitals, and a group is made as wide as its name, so the name is what spreads the terminals apart.

  **The rule.** Words can be 1.8 mm; codes stay 2.5 mm. A terminal number or wire number misread (12-21) is a wiring mistake; a word isn't misread.

  - Group names in a plant view are 1.8 mm, still in capitals, wrapped as now.
  - A module view's channel names are already 1.8 mm. Its heading (ANALOGUE OUTPUTS) stays 2.5 mm: it spreads nothing.
  - Wire numbers and tags stay 2.5 mm. (Terminal numbers in a view's boxes go to 1.8 mm under E4, where there's a box round each one.)

  **For whoever builds it.** `PLANT.group` in `symbols.ts` is the group names' size; `sideViewLayout` already uses `DETAIL` for a module.

- [x] **E13. A rail's or block's name at each end can be moved.** *Built: PR 176.* *Missing. DR-52, DR-53. From point 14. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** The name at the end of a power rail or distribution block can't be dragged. Its tag and label can.

  - The name at each end is dragged by itself: the left one and, with *Name at both ends*, the right one, each to its own place (both up and in, say, where the sheet is tight).
  - Each has its own way back to its place in Properties, shown only while it's moved.
  - The tag and label move as they do today.

  **For whoever builds it.** `drawBar` in `symbols.ts` draws the names as `role: "note"`, outside the label block. Each end wants its own offset on the element.

- [x] **E18. Fused and switched terminal symbols are one and a half times the size.** *Built: PR 176.* *Tweak. DR-60. From point 5. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** The fuse and the knife drawn over a fused, disconnect or switched fuse terminal are too small beside the terminal now that cells are 2 wide.

  See `mockups\terminal-types.png`, option A.

  - Each is drawn one and a half times its size today: the fuse 1 wide and 2.3 tall, the knife 2.1 tall, its hinge dot and contact bar in proportion.
  - They sit in 3 units of wire above the terminal, where they had 2, so a fused, disconnect or switched fuse terminal's upper connection is 1 unit higher.
  - The same on the boundary's terminal block and on a terminal by itself.
  - **Looked at and decided against:** twice the size (2 units taller).

  **For whoever builds it.** The `terminal` part's draw in `symbols.ts`: the `fn === "fuse"` and knife branches, and `top`, which sets how much wire they sit in.

- [x] **E23. Overload relay and motor protection breaker.** *Built: PR 182.* *Missing. PT-4. From point 26. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A motor starter can't be drawn complete: the isolator, breaker, contactor and motor are there and the overload isn't.

  - Two more choices of *Function* on the isolator / MCB / contactor part: **Overload relay** (tagged F) and **Motor protection breaker** (tagged Q).
  - An overload relay is three poles in line, each with the thermal mark, and no operator. Its auxiliary contacts are numbered as makers number them: a normally closed one is 95-96 and a normally open one 97-98. *Rating* prints its setting (*2.5 to 4 A*).
  - A motor protection breaker is a breaker with the thermal mark on its poles, with poles and auxiliaries as a breaker has.
  - In Simulate an overload relay is clicked to trip and clicked to reset, as a fuse is clicked to blow: tripped, its poles open, 95-96 opens and 97-98 closes.
  - **To look at once built.** A direct-on-line starter: isolator, breaker, contactor, overload relay, motor, with 95-96 in the contactor's coil circuit and 97-98 to a trip lamp. Tripping the overload drops the contactor and lights the lamp.

  **For whoever builds it.** The `isolator` symbol in `symbols.ts`, with its `function` param; `xref.ts` and `ga.ts` switch on it. In Simulate (`compile`, `sim.ts`) a fuse's click-to-blow input is the model for tripping.

- [x] **E24. Emergency stop and key heads.** *Built: PR 182.* *Missing. PT-2, PT-3. From point 26. Build 0.6.27. Ruled 30 Nov 2026.*

  - The push button has a **Head**: Push (as now), **Emergency stop**, **Key**.
  - *Emergency stop* is drawn with the mushroom head and stays in when pressed. In Simulate a click latches it and a click releases it; it isn't held with the mouse.
  - *Key* on a push button draws the key operator and latches the same way.
  - The selector has a **Head**: Knob (as now), **Key**. Only the picture changes.
  - Poles and their numbering don't change.

  **For whoever builds it.** The `pushbutton` and `selector` symbols in `symbols.ts`. Held and latched presses: `isPress` and `hold` in `sim.ts`, used in `Canvas.svelte`.

- [x] **E25. A contact worked by pressure, temperature, level, flow or position.** *Built: PR 183.* *Missing. PT-1. From point 26. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A switch inside the panel that's worked by a quantity (a panel thermostat running the enclosure fan, a door switch for the panel light) has no part. An unlinked contact can stand in for it but doesn't say what works it.

  - A contact not linked to a coil has **Operated by**: Nothing (as now), **Pressure, Temperature, Level, Flow, Position**.
  - It's drawn as the same contact with the IEC operator mark for what works it, and tagged B.
  - In Simulate it's clicked, as an unlinked contact is today.
  - A switch in the field is still plant, as now: this is for a switch in the panel.

  **For whoever builds it.** The `contact` symbol in `symbols.ts`. An unlinked contact's input is made in `compile` (`sim.ts`), labelled *Contact (no coil)*.

- [x] **E26. A plant point that passes power through.** *Built: PR 183.* *Missing. DE-12 onwards, DR-27, NU-7. From point 26. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** An inline energy meter, a filter and a surge unit each take a supply in on one terminal and give the same supply out on another. They're plant in the panel (terminals, a pulse output, often a comms port), but a plant view doesn't join the two terminals, so the wire beyond has no supply, no colour and no number from it.

  - A new point form, **Through**: two terminals with the roles In and Out, which are one conductor.
  - A supply's tag, a wire's colour and current in Simulate carry on through it, as they do through a terminal.
  - A three-phase device has a *Through* point for each line.
  - **No meter part and no safety relay part.** Both are plant in the panel. A safety relay's contacts are points that follow its inputs, so Simulate closes them only with both channels made.

  **For whoever builds it.** `POINT_FORMS` (`model.ts`); roles through `pinWithRole` and `signalPins`; plant points in Simulate in `compile` (`sim.ts`). A terminal's two sides are joined through `bridged` and `poleMates` (`symbols.ts`): colour (`setWireColour`, `ops.ts`) and a supply's tag (`src/core/renumber.ts`) follow those, so a *Through* pair wants to join the same way.

- [x] **E33. Wire sizes.** *Built: PR 185.* *Missing. DR-23, SC-4, SC-5, SC-8. From point 30. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A wire has a number, a colour and a cable type and no conductor size. A panel can't be wired from a drawing that doesn't say what size each wire is.

  **The rule.** Size is standard across a panel and is said once, in a block. A wire that differs says so on its own label. Sizes are never printed on every wire.

  See `mockups\panel-data-status.png`.

  - A size (*1.0 mm²*) is set on each supply's conductor, in Supplies, where its colour is. A wire on that conductor has that size without being told, as it has its colour.
  - A wire can be given a size of its own in its Properties. It then prints it at the end of its label, after its colour, at the colour's size (*8-28 Bn 6.0mm²*). A wire at its supply's size prints nothing.
  - **Ruled 30 Nov 2026, after it was built:** a size printed for a wire always has its unit, *1.5mm²*: a bare 1.5 isn't clear on a cable.
  - A wire on no supply (switched power, a signal) has no size unless it's given one. The table below has a row to say what such wires are.
  - **A Wire sizes table** in Annotate, under *Tables*, placed on a sheet: a row for each supply's conductor with its tag and name, colour and size, a typed row for *Signals* and one for *Earth*, and *Unless marked on the wire* under it. It keeps itself up to date, as the revision list does.
  - Size is a column on the Markers and Cables schedules, and the bill of materials lists wire by size and colour where it lists it at all.
  - Ferrule records the size the designer gives. It works none out and checks none.

  **For whoever builds it.** A conductor's colour is on `Distribution` (`model.ts`), edited in `SuppliesDialog.svelte`. Wire labels: `legLabels` (`wires.ts`). Schedules: `wireMarkers`, `cableSchedule`, `billOfMaterials` (`schedules.ts`). A table that keeps itself up to date: the `legend` and `revtable` symbols, and `legendEntries` in `src/core/annotations.ts`.

- ~~**E36. Colour codes in capitals.**~~ *Looked at and left as it is. From point 34. Build 0.6.27. Ruled 30 Nov 2026.*

  Colour codes stay as they're written: Bu, Bn, GnYe. IEC 60757 writes them in capitals; mixed case is easier to tell apart at 1.8 mm and isn't a large departure. Nothing to build.

- ~~**E14. Labels moving without snapping.**~~ *Looked at and left as it is. From point 15. Build 0.6.27. Ruled 30 Nov 2026.*

  A label block moves in half-unit steps, and freely with Ctrl held. That's one of the two ways asked for, and it's what's built. Nothing to build.

## Design

- ~~**E1. A module's title.**~~ *Looked at and left as it is. From point 10. Build 0.6.27. Ruled 30 Nov 2026.*

  The tag at the start of a module's title (A24-49) didn't seem to belong to anything. It's the module's own tag, taken from where its first view is drawn: here the module overview on sheet 24, column 49. The rest of the title reads as intended. Nothing to build.

- [x] **E21. Importing a points schedule.** *Built: PR 189.* *Missing. DE-81 to DE-84. From point 24. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Points are typed into Design one at a time. On a job with a few hundred that's a day.

  - Design has **Import points…**. Its window has **Get points template**, which downloads an empty CSV with Ferrule's own columns: System, Tag, Description, Point, Form, Signal, Type. It's the same layout the points schedule exports.
  - Only that layout is read. There's no column mapping: a schedule in another layout is pasted into the template.
  - Choosing a file shows a table first, as Renumber does: each plant item and point that would be added, and each row that can't be (a form or signal that isn't one of Ferrule's, with the line it's on). *Apply* adds them as one undo step.
  - The window asks how the file is taken, one of three:
    - **Add what's new** (as it opens). A row whose tag and point are already in the project is skipped and listed as skipped.
    - **Add, and update what's there.** A row that matches takes the file's description, system, form, signal and type.
    - **Make the project match the file.** As above, and plant and points that aren't in the file are removed.
  - The table shown first says, row by row, what each choice would add, change and remove. Something to be removed that's drawn on a sheet, allocated to a channel or named by an interlock or expectation says so on its row, and *Apply* names the count (*Remove 12 plant items, 3 of them drawn*).
  - A match is by tag, and by tag and point name for a point.
  - It allocates nothing, picks no device and makes no terminals: a point arrives with its form and signal, and the rest is designed by hand as now.

  **For whoever builds it.** The layout is `pointsSchedule` and `POINTS_COLS` (`schedules.ts`, `SchedulesDialog.svelte`), written by `toCsv`. There's no CSV reader yet. Plant and points: `addPlant` (`ops.ts`) and `POINT_FORMS` (`model.ts`). For the table shown first, follow Renumber's: `renumberPreview` (`src/core/renumber.ts`) and `RenumberDialog.svelte`.

- [x] **E22. Device addresses and network settings.** *Built: PR 188.* *Missing. DE-59 to DE-67, DE-14. From point 25. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A network has a name, a kind, a protocol and a port. Nothing holds an address or a bus's settings, so the Network view says who's on what and not how to reach it.

  **The rule.** A network holds its settings and each port on it holds its address, and which fields those are comes from the protocol. Each protocol is a row of data; one piece of code draws, checks and schedules all of them.

  | Protocol | On the network | On each device | Must be unique |
  |---|---|---|---|
  | BACnet/IP | Subnet, gateway, UDP port (47808), BACnet network number, BBMD address | IP address, device instance (0 to 4194302), device name | IP on the network; instance in the project |
  | BACnet MS/TP | Baud rate, BACnet network number, max master | MAC address (0 to 127 a master, to 254 a slave), device instance, device name | MAC on the bus; instance in the project |
  | Modbus TCP | Subnet, gateway, TCP port (502) | IP address, unit id | IP on the network |
  | Modbus RTU | Baud rate, parity and stop bits (8E1, 8N1, 8N2) | Unit id (1 to 247) | Unit id on the bus |
  | Other (typed) | A free *Settings* line | A free *Address* | Address on the network |

  The other protocols on the list (M-Bus, KNX, DALI and the rest) use *Other*'s fields until each is given a row of its own.

  **Ports**

  - Anything with a port can be on a network by that port: the controller's host, a module, or a plant item, where a group of its terminals is marked as an Ethernet or serial port (DE-64, DR-93).
  - A device has an address for each of its ports that's on a network. The controller's Ethernet port has its address on the LAN and its COM A has its place on the bus.
  - Comms plant with no terminals drawn can still be put on a network and given an address, as it can be put on one today.

  See `mockups\network-addresses.png` (a wireframe: the windows don't match Ferrule's own).

  **Where it's entered**

  - **The tree stays.** The Network view still draws the controller, the switch, each LAN's trunk and each bus's chain, as now (DE-63), with each device's address under its tag. Picking a network in the tree shows that network's table under it.
  - In the Network view only. Picking a network shows its settings in Properties and its devices as a table, with a column for each of the protocol's device fields. Addresses are typed down the column.
  - **Fill down:** with the first address typed and several rows picked, the rest count on from it (192.168.10.21, .22, .23; unit id 1, 2, 3).
  - A plant item's Properties shows its addresses, not for editing.
  - Every field is optional. A network can be ticked **Addresses by others**.
  - A network can hold **addresses used elsewhere**: a list or range Check treats as taken, for the other panels on a job.

  **What a host can do**

  - On the device, in the device table: for each kind of port, the protocols it speaks (*Ethernet: BACnet/IP, Modbus TCP. RS-485: BACnet MS/TP, Modbus RTU*) and the most devices a bus port takes. Optional text for its BACnet profile, and whether it can be a BBMD or route.

  **Where it shows**

  - The Network view and the Network diagram sheet: each device's address under its tag, and each network's settings in its heading (*Bus 1 · Modbus RTU · 19200 8E1 · COM A*).
  - A **Network** tab in Schedules, with CSV: Network, Protocol, Settings, Device, Description, Port, and the address fields.
  - Nothing on a device's view on a sheet. `{address}` can be used in its *Information* line.

  **Check**

  | Level | Finding |
  |---|---|
  | error | Two devices on a network have the same address |
  | error | Two devices in the project have the same BACnet device instance |
  | warning | An address is outside what the protocol allows |
  | warning | An IP address isn't in its network's subnet |
  | warning | A network's protocol isn't one its port's device speaks |
  | warning | A bus has more devices than its host's port takes |
  | info | *n* devices have no address yet (not on a network with *Addresses by others*) |

  **Not held:** network card MAC addresses, firmware, passwords, object lists and point mapping. They're commissioning.

  **For whoever builds it.** `Network` and `PROTOCOLS` in `model.ts`; `src/core/network.ts` (`networkChain`, `networkData`, `portName`); `src/core/networkdraw.ts` (`networkDiagram`); the view is in `DesignView.svelte`'s Network view. A port is a group marked as one (`portGroups`, `setGroupPort`, `ops.ts`). Device data is `src/core/devices.ts`. Existing network checks: CK-36 and CK-58 in `checks.ts`.

- [x] **E28. Plant has a class, and no default prefix.** *Built: PR 183.* *Tweak. DE-12, DE-13, NU-10. From point 28. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Plant with no tag typed is tagged from its *Prefix*, which defaults to U. In IEC 81346-2 U is *holding*: supports and brackets. It's wrong for a sensor.

  - *Prefix* in a plant's Properties is a drop-down of the standard's classes, each said in plant terms, with *Other* to type one (SEF, AHU):

    | Letter | Shown as |
    |---|---|
    | B | Sensor, switch or meter |
    | G | Fan or pump |
    | M | Motor or actuator |
    | Q | Valve, damper or isolator |
    | T | Drive or power supply |
    | C | Battery |
    | E | Heater or light |
    | K | Controller |
    | P | Indicator or display |
    | X | Socket or junction |

  - There's no default. Plant with no class and no typed tag shows `?`, and Check says *n plant items have no class or tag*.
  - A typed tag is kept exactly as now. The *Mark* stays a separate setting.
  - **Checked 30 Nov 2026** against the copy of IEC 81346-2:2019 in the project folder, which is the 15-page preview (Table 1 whole; Table 2 for B and C only):
    - *Meter:* B. An electric energy meter, an energy meter and a kWh sensor are listed under BH, sensing object for energy; a flow sensor and flow transmitter under BF. Both meter marks are B.
    - *Battery:* C, not G. A rechargeable battery is listed under CC, storing object for electric energy.
    - *Drive and power supply:* T fits the class as defined (*object for transforming*), but the T subclasses aren't in the preview, so what the standard lists under them isn't confirmed.
    - U is *object for localising of other objects*, the holding object: confirmed as wrong for plant.
    - `docs/designations.md` is brought up to date with these.

  **For whoever builds it.** The default `"U"` is written in several places: `renumber.ts`, `templates.ts`, `GaLayer.svelte`, `SimPanel.svelte` and wherever a placeholder tag is drawn. Search for `|| "U"`.

- ~~**E30. The controller's A.**~~ *Looked at and left as it is. From point 29. Build 0.6.27. Ruled 30 Nov 2026.*

  Controllers and their modules stay tagged A. It's a project decision and may change later. To know: the standard doesn't only leave A unused, it says A, I and O shall not be used as a class code, and would class a controller as K. Nothing to build.

## Layout

## Simulate

- [x] **E15. Clicking a coil's table in Simulate goes to the contact.** *Built: PR 177.* *Fix. From point 16. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** In Draft, a click on a row of a coil's contact table goes to that contact. In Simulate it does nothing: a click there only operates an input or pans the sheet.

  - In Simulate a click on a row of a coil's table goes to that contact, ringed as any jump is.
  - The table can't be dragged in Simulate. Nothing is edited there.

  **For whoever builds it.** In `Canvas.svelte`'s pointerdown the `if (sim)` branch returns before `hitTable` is reached. The jump to a row's contact is in the release of `gesture.kind === "table"` (`editor.goTo`).

- [x] **E17. Current is drawn returning the right way where loads share a return.** *Built: PR 177.* *Fix. SM-5. From point 19. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** On sheet 8, with the panel live, current is drawn leaving P8-35 at -V, into pole 4 of F8-28, and then down into PSU-01 at N. It should come back from N up to pole 4.

  Reproduced: a two-pole breaker feeding a power supply's L and N, and a lamp across the same line and neutral. Without the lamp the leg from N runs the right way. With it, it runs backwards.

  **Why.** Which way a wire runs is worked out by counting parts passed from the supply's line. The lamp is one part from the line to the neutral; the power supply is three. So the neutral counts as nearer the supply than the power supply's own N, and current is drawn running from the neutral into N. It isn't to do with the lamp as such: any two loads that share a return and aren't the same count from the line do it, a plant view beside a coil or lamp on one 0 V included.

  - On the return side of a load, current runs towards the supply's return. Direction there is counted from the return, not from the line.
  - A wire's direction never depends on what else shares its return.
  - A test for the case above, with and without the lamp.

  *Size:* one function and its test. Not a one-line fix, but contained: nothing else reads these directions.

  **For whoever builds it.** `currentFlow` in `src/core/sim.ts` counts `dist` from the supply's phases only, and `flowOnPage` (`src/core/flow.ts`) orders each wire by it. Reproduced with an Incoming supply on L1 and N, a 2-pole `isolator`, a plant view with a `supply-in` point (L line, N neutral) and a `lamp` across the isolator's outputs; without the lamp the N leg runs the right way.

## Check and schedules

- [x] **E20. Export DXF.** *Built: PR 190.* *Missing. SC-9 to SC-12. From point 22. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Output is PDF and CSV. A client's record set often has to be CAD files. DXF is the published exchange format every CAD program opens and saves as DWG, so it answers both. DWG itself isn't written.

  - **Export DXF** beside *Export PDF*: it saves first, then downloads a zip of one DXF file a sheet, named as the PDF is with the sheet's number.
  - Each sheet is what Print shows (SC-12), at real size in millimetres: lines, polylines, circles, arcs and text.
  - Layers by what a thing is: frame and title block, parts, wires, text, annotations, layout. Everything black; a wire's colour isn't carried.
  - Text is text, in a style named for ISO 3098 lettering at its printed height, so it stays editable. A CAD program without the font substitutes one.
  - Parts are loose lines, not named blocks.
  - One way only: nothing is imported from DXF.
  - **To look at once built.** The example opened in two CAD programs: every sheet to scale, text in place and upright, nothing missing against the PDF.

  **For whoever builds it.** Print and PDF render the sheets in a browser (`exportPdf` in `src/server/main.ts`, `src/server/pdf.ts`). The DXF writer reads the same `Prim` list the sheet is drawn from (`Prim` in `symbols.ts`): line, poly, circle, ellipse, arc and text. Sizes: `TEXT_MM` and `UNIT_MM` in `src/core/geometry.ts`.

- [x] **E32. Check says what it doesn't check.** *Built: PR 177.* *Missing. CK section. From point 33. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Check is thorough enough to be taken for a design verification. It compares the drawing with itself and with the devices picked. It doesn't check cable sizes, protection, fault levels, segregation or temperature rise, and it can't see the panel as built.

  - One line in red at the foot of the Check window, always there: *Check compares the drawing with itself and the devices picked. It doesn't verify the design, or the panel as built.*
  - The same sentence in the README and in Help.
  - See `mockups\panel-data-status.png`.

  **For whoever builds it.** `ChecksDialog.svelte`, `HelpDialog.svelte` and the README.

- [x] **E35. Test sheets.** *Built: PR 191.* *Missing. SC-1. From point 35. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** After a panel is built and before it's shipped it's inspected and tested against the drawings, and the results are recorded and signed. Ferrule covers nothing of that stage, though almost every test is a row it can already make.

  **This is the first step.** The sheets are made, printed and filled in by hand. Nothing a tester writes is kept in the project. A Test workbench that records results is planned for v0.8 (`..\v0.8.0 Notes\test-workbench.md`) and will be built on these sheets.

  - *Schedules* gets a **Test sheets** tab, with the sheets below listed, each with its row count, *Download CSV*, and one **Print test sheets** for the set as a PDF.
  - Every sheet has the same head (project, panel, drawing reference, and the issue and status tested against, from E31) and the same last three columns, left empty: **Pass / Fail**, **Value**, **Remarks**.

  | Sheet | A row for | Made from |
  |---|---|---|
  | **Inspection** | Each general check, and each device on the layout: present, in place, labelled | A short list of general checks (below), then the bill of materials |
  | **Wire check** | Each wire, end to end: wire, from, to, colour, size, sheet | The Markers schedule (SC-5), one row a wire |
  | **Insulation and earth** | Each reading | A fixed list (below), with the test voltage and the reading left to fill in |
  | **Supplies** | Each supply: what it should give, where it's measured, measured value | Supplies |
  | **IO check** | Each point: what to do at the plant's terminals, what to see at its channel | The points schedule and *Wired to* (DE-82 to DE-84) |
  | **Functions** | Each interlock and each expectation, as a step: what to do, what must happen | Interlocks and expectations |
  | **Sign-off** | The form below | |

  - **General checks on Inspection,** in a new project (rows can be added, reworded and removed under *Project…*): enclosure undamaged and doors aligned; finish as specified; rating plate, labels and terminal markings fitted and legible, as the drawings; earthing and bonding of doors, gland plates and backplate; devices as the layout, the right way up and secure; doors, locks and handles work; cable entries and gland plates as specified; nothing loose, no sharp edges; ventilation and fans fitted and clear; power and signal wiring kept apart; terminals tight.
  - **Readings on Insulation and earth:** insulation resistance of each supply's line to earth, at a test voltage typed on the sheet; protective conductor continuity from the main earth to each door, gland plate and the backplate; continuity of each cable screen. Each row has the instrument used and its calibration reference to fill in.
  - **Sign-off** is one sheet, for quality control: the issue and status tested; the count of rows on each sheet; open snags and their numbers, left to write in; instruments used and their calibration certificates; and three lines to sign and date, **Tested by**, **Checked by (QC)** and **Witnessed by**.
  - Rows are in the order they'd be worked through: by sheet, then top to bottom, left to right.
  - **To look at once built.** The example's set printed: whether a tester could work down it with the panel in front of them and nothing else.

  **For whoever builds it.** Tabs are in `SchedulesDialog.svelte`. Rows from `wireMarkers`, `billOfMaterials`, `pointsSchedule`, the supplies, `src/core/interlocks.ts` and the expectations. The printed set follows Print (SC-11).

## Interface

- [x] **E16. Terminals is a prompt, and nothing is tiled in Design.** *Built: PR 177.* *Fix. WN-10. From point 17. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** In Design the Terminals window has the button that puts it in a tile. Design shows no tiles, so the window goes into a tile that isn't on screen: it disappears and can't be closed or brought back without reloading the page.

  - Terminals is a prompt, like Renumber: it always floats, can't be put in a tile and has no tile button, in any workbench.
  - In Design no window can be tiled. None shows the tile button there, and dragging one shows no dock guides.

  **For whoever builds it.** `DOCKABLE` in `src/web/docking.svelte.ts` lists `terminals`. `Modal.svelte` shows ⌃ when `dockName && docking.beside`; `EditorView.svelte` sets `docking.beside`. Design is `editor.mode === "design"`.

## Projects

- [x] **E27. Lock numbering.** *Built: PR 186.* *Missing. NU-9, PR-7. From point 21. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** Tags, terminal numbers and wire numbers come from where things are drawn. Once a panel is being built a number is a label on a wire, and a Renumber after a small change could move it. The locks are per item (*Tag fixed*, *Lock number*), so protecting a whole drawing means ticking every one.

  - *Project…* has **Lock numbering**, on or off at any time, set by the drafter when they decide the numbers are final. It's off in a new project.
  - While it's on, every tag, terminal number and wire number that exists is kept through Renumber, as if each were locked.
  - It sits over the per-item locks and doesn't change them. Turned off, each item is as it was: one locked by hand is still locked.
  - One item can be released while it's on, in its Properties, so it can be renumbered; that's kept on the item until the lock is turned off.
  - Something added while it's on is numbered by position at the next Renumber and can't take a number a locked item holds: it gets the next free letter (3-22B).
  - A locked part that's moved keeps its tag, so its tag no longer says where it is. Cross-references still point at where it really is, and Check says so as an info.
  - Turning it on notes the latest revision's issue beside it (*Locked at issue C*), so the set says when its numbers were fixed.
  - **Check says where the locks stand,** as info, so nothing is locked or loose without it being seen. There's no such finding today: the only one about locks is a locked wire number that disagrees with its terminal (CK-12).
    - With *Lock numbering* off: *n items have a fixed tag or a locked number* (the ones locked by hand), with *Show* stepping through them.
    - With it on: *Numbering is locked (at issue C)*; *n items are released*; *n items added since aren't numbered yet*.
    - Either way: a locked part whose tag no longer says where it is, as above.

  **For whoever builds it.** The locks today: `params.locked` on a part (*Tag fixed* in `Props.svelte`), `locked` on a plant item, and a wire's lock (`cond.locked`). All are read in `renumber` (`src/core/renumber.ts`). Project settings are `ProjectDialog.svelte`.

- ~~**E29. Several panels on one job.**~~ *Looked at and left as it is. From point 23. Build 0.6.27. Ruled 30 Nov 2026.*

  One project stays one panel. Wiring to another panel is already drawn as plant, and details carry over by duplicating a template project. The one real gap, addresses that must be unique across a job, is met by *addresses used elsewhere* in E22. Nothing to build.

- [x] **E31. A revision has a status.** *Built: PR 184.* *Missing. PR-7, SH-15. From point 31. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** A revision has an issue, a date, who drew it and a description. Nothing says what the issue is for, which is the first thing a reader of an issued set looks for and what tells a builder whether to build from it.

  See `mockups\panel-data-status.png`.

  - Each revision has a **Status**: free text, with *For approval*, *For construction* and *As built* offered.
  - The latest revision's status is printed in the title block of every sheet, and each revision's row shows its own.
  - The Revision list table shows it as a column.
  - A project with no revisions prints no status.

  **For whoever builds it.** `Revision` in `model.ts`; `titleBlock` in `src/core/titleblock.ts`; the `revtable` symbol in `symbols.ts`; revisions are edited in `ProjectDialog.svelte`.

- [x] **E34. A Panel data table.** *Built: PR 184.* *Missing. AN-1. From point 32. Build 0.6.27. Ruled 30 Nov 2026.*

  **What's wrong.** BS EN 61439 expects an assembly to carry a rating plate and to have documents stating what it's rated for. A drawing set normally gives them on its first sheet. Ferrule has nowhere for them.

  See `mockups\panel-data-status.png`.

  - A **Panel data** table in Annotate, under *Tables*, placed on a sheet. It's a template: every row is there with its name, and its value is typed in the table's Properties.
  - **Each row has a tick.** Unticked, the row isn't drawn. A new table has the rows marked ● ticked.
  - Everything is typed by the designer. Ferrule fills none of it in and checks none of it: if the design changes, the designer knows.

  | Row | Example | |
  |---|---|---|
  | Manufacturer | | ● |
  | Type or identification number | | ● |
  | Date of manufacture | | |
  | Built to | BS EN 61439-2 | ● |
  | Rated voltage (Un) | 400 V 3PH+N | ● |
  | Rated frequency | 50 Hz | ● |
  | Rated operational voltage of circuits (Ue) | 230 V AC, 24 V AC, 24 V DC | ● |
  | Rated insulation voltage (Ui) | | |
  | Rated impulse withstand voltage (Uimp) | | |
  | Rated current of the assembly (InA) | 63 A | ● |
  | Rated short-time withstand current (Icw) | 10 kA 1 s | ● |
  | Rated peak withstand current (Ipk) | | |
  | Rated conditional short-circuit current (Icc) | | |
  | Short-circuit protective device | 63 A gG fuses upstream | ● |
  | Rated diversity factor (RDF) | | |
  | Earthing system | TN-S | |
  | Degree of protection | IP54 | ● |
  | Resistance to impact (IK) | | |
  | Form of internal separation | Form 1 | |
  | Pollution degree | | |
  | Location | Indoor | |
  | EMC environment | A | |
  | Enclosure | 800 × 1000 × 300, steel | ● |
  | Weight | | |

  - **To check before it's built.** The rows are what IEC 61439-1 asks for on the rating plate (its clause 6.1) and in the documents (6.2), listed from knowledge of the standard, not from a copy. The row names are checked against the standard when one is to hand, and the table corrected.

  **For whoever builds it.** An Annotate table like `revtable` in `symbols.ts`, its values on the element's params, edited in `Props.svelte`.
