# Ferrule v0.6: enhancements

The list for v0.6. It carries on from `..\v0.5.0-pre Notes\advancements-v0.5.md`, which is closed: everything on it was built by build 0.5.28.

Statements such as `DR-66` are from the functional specification, `docs/functional-specification.md` in the repo (a copy is in `..\v0.5.0-pre Notes`), which describes build 0.5.28. Build 0.5.29 added only fixes on top of it. Every ID named here is in it.

## How entries are written

- Each entry has a number that's never reused (E1, E2…), its kind, the statements it's about, the build it was found on and the date it was ruled.
- **Fix:** it doesn't do what it's meant to. **Tweak:** it does, but it should work differently. **Missing:** it isn't there. **Docs:** the build is right and a document is wrong.
- `- [ ]` is to build. It's ticked with the PR number when it's merged.
- An entry that's dropped or replaced stays on the list, struck through, with the reason and no box to tick.
- **Goes with** names entries to build together or in that order.
- *The Generic Fan Coil Unit* is the user's test project, where much of this was found. It isn't in the repo; each entry says enough to rebuild its case.
- When an entry is built, its statements in the specification are rewritten in the same PR and keep their IDs.

---

## Drawing

- [x] **E1. Terminals sit 3 apart, and a group has a bracket.** *Built: PR 151.* *Tweak. DR-56, DR-66, DR-68, DR-69, DR-74. Build 0.5.28. Ruled 27 Nov 2026.*

  **What's wrong.** Two spacings are fixed and don't agree. The poles of a part are 3 units apart: isolator, MCB, fuse, push button, selector, contactor, transformer, incoming supply, plug and socket, socket outlet. The terminals in a group of a plant view or a module view are 2 apart, and terminals on the boundary only have to be 2 apart. So a two-pole part can't be wired straight down onto two neighbouring terminals: the second wire has to step across a unit. Wires closer than 3 apart also crowd each other's labels.

  **The rule.** Anything side by side that takes a wire is 3 units apart. Poles already are. Terminals follow.

  See `mockups\terminal-spacing.png`.

  **Plant views and module views**

  - A terminal's box stays 2 units wide, with its name written up the box as now. Boxes in a group sit 3 apart, so there's a 1 unit space between them. They no longer share a wall.
  - The pin id box under a terminal (C, Y1, VO) follows its terminal: 2 wide, 3 apart.
  - **Each named group has a bracket:** one thin line under its boxes, from the outside edge of its first box to the outside edge of its last, with both ends turned up a short way. The group's name is centred under the bracket. Where there's a row of pin ids, the bracket goes under that row.
  - A group of one terminal has a bracket too, the width of its box.
  - Terminals with no group or point name have no bracket, as they have no name today.
  - The gap between one group and the next is worked out as now. A view given a *Width* still spreads its groups with equal gaps, and inside a group the spacing stays 3.
  - The view is taller by the room the bracket takes, about 0.7 of a unit.
  - **The same on every side a view's terminals can face** (DR-69, confirmed 27 Nov 2026). On the left or right the spacing is 3 and the bracket runs alongside the boxes, so a view reads the same whichever way its terminals face. The line-up problem itself is only across the sheet, since parts in a drop don't turn.

  **Boundary terminals**

  - A cell stays one column wide (2 units). It isn't made wider.
  - Terminals in the block are at least 3 apart, where it was 2, so there's always a 1 unit space between cells (confirmed 27 Nov 2026). A terminal dropped closer than that moves along to the next free place, as it does today.
  - No two terminals share a column, as now, so nothing changes in how they're numbered.

  **What doesn't change**

  - Poles stay 3 apart. No symbol is redrawn.
  - Names stay up the box, at the same size. A terminal looks the same in a view as on the boundary.
  - Text sizes, wire labels and the grid.

  **What it costs.** Views get wider, by 1 unit for every terminal after the first in each group. Measured on the BMS example in build 0.5.28:

  | View | Now | At 3 apart |
  |---|---|---|
  | 24 terminals in 16 groups | 80 units | about 88 |
  | 16 terminals in 8 groups | 47 units | about 55 |
  | 16 terminals in one group | about 32 | about 47 |

  A sheet is 150 units wide.

  **Existing drawings.** Nothing is owed to them. Views drawn before this get wider and their terminals move. The examples are rebuilt by their scripts.

  **For whoever builds it**

  - `PLANT.pitch` in `src/core/symbols.ts` is 2 and is used for two things: how far apart terminals are, and how wide a box is drawn. They become two values, 3 and 2. It's read in `plantViewLayout()`, `sideViewLayout()` and where plant and module views are drawn.
  - `CELL_PITCH` in `src/core/blocks.ts` is the least distance between terminals in the block: 2 becomes 3. `CELL_HALF_W` in `src/core/symbols.ts` stays 1.
  - Check what happens to a wire already drawn to a view's terminal when the terminal moves, and to a route adjusted by hand.

  **Looked at and decided against**

  - *A spacing choice on each group* (close or wide). A group left close would still have its wires' labels crowding.
  - *Poles 2 apart, a column each.* Under 3 units between lines, labels start to overlap.
  - *Boxes 3 wide with names across.* Names of up to three characters fit at 2.5 mm; BAT+, AO12 and 10V+ don't, so a view would need two looks.
  - *Boxes 3 wide with names up the box.* Lines up, but the terminals look fat.
  - *A wider gap between groups* in place of the bracket. Costs width with every group.
  - *A shared base line joining a group's boxes.* The view's top edge already closes the space above, so each gap reads as one more narrow terminal.

  The pictures these were judged from are `mockups\terminal-spacing-options.png` and `mockups\terminal-group-options.png`. All three pictures are sketches at true proportions in the drawing's font, not prints from Ferrule.

  **To look at once built**

  - A two-pole and a three-pole part wired straight down through the boundary into a view.
  - A view with long group names, and one with sixteen or more terminals, on a printed sheet.
  - A view stretched with *Width*, and one with its terminals on a side.
  - The bracket under a row of pin ids.

- [x] **E2. The connector block becomes the earth block.** *Built: PR 152.* *Tweak. PT-11, DR-3, DR-8. Build 0.5.28. Ruled 28 Nov 2026, and amended the same day: `R` in place of a Direction setting, and an even count on a double strip. Its drawing approved the same day. From `qa.md` item 1.*

  **What's wrong.**

  - It's called a connector block, but a connector block in a real panel is made up from terminals. This part is a solid, uninsulated bar: an earth block.
  - *Columns* goes from 1 to 12, but a real earth block has one row of terminals or two. From 3 columns up the build draws a wide block of two rows that's at least half its terminals across, so on a 12-terminal block 3, 4, 5 and 6 columns all draw 6 across.
  - One column is drawn the same width as two.
  - It can't be turned, and flipping it puts its numbers out.

  **The rule.** An earth block has four layouts: a single or a double strip, drawn vertical or horizontal.

  **Settings**

  - *Terminals*: 2 to 24. A double strip always has an even count and goes up in twos. Made double from a single strip with an odd count, it goes up to the next even number (5 becomes 6), so a terminal with a wire on it is never dropped.
  - *Strip*: Single or Double, a drop-down.
  - **`R` switches it between vertical and horizontal:** two ways round and no more. There's no *Direction* setting.
  - *Columns* goes.
  - It doesn't flip (E5).

  **How it's drawn**

  - **Vertical.** Each row is 2 units tall. A single strip is 2 units wide with its terminals on the left. A double is 4 wide, with the odd numbers on the left and the even on the right.
  - **Horizontal.** Terminals are 3 apart, by E1's rule for anything side by side that takes a wire. A single strip is 2 units tall with its terminals on top. A double is 4 tall, with the odd numbers along the top and the even along the bottom.
  - **Numbers** run along the strip from 1. On a double, 1 and 2 are opposite each other, then 3 and 4, and so on. This changes today's wide block, which numbers along the top row and then the bottom. Numbers stay upright.
  - **The two unnumbered end points stay,** one at each end of the strip. An earth symbol of whichever type is wanted (general, protective, functional) is drawn off one.
  - **No earth mark of its own.** The earth symbol drawn off an end point says what it is.

  **What it's for.** Earths and screens. It isn't for a 0 V common, as it's uninsulated: that's a distribution block, or terminals. It's still one potential throughout.

  **The name.** *Earth block* in the parts list, the legend, the device table and the bill of materials, and in PT-11.

  **What doesn't change**

  - Its tag, its label and where they sit.
  - Every terminal and both end points are one potential.

  **Its wires and earth** (ruled 28 Nov 2026, `qa.md` item 1b). The block isn't an earth by itself. Its wires count as earth wires, and print no number, only when an earth symbol is drawn on it, as today. That keeps the choice: with no earth symbol drawn, its wires are numbered like any other.

  **Existing drawings.** Nothing is owed to them. The examples are rebuilt by their scripts.

  **For whoever builds it**

  - The symbol is `connector-block` in `src/core/symbols.ts`. Its `draw()` already lays out two looks by hand: one or two columns (the vertical layouts) and `wide` (the horizontal double). Horizontal single is new. In `wide`, the numbering changes from row by row to odd on top and even below, and the spacing from 2 to 3.
  - Its texts are `placed: true`, which is why the general rotate can't turn it. `R` switches between the two drawn layouts and nothing more, as it does for text (`turnsText` and `nextRotation()`): don't hand the block to the general rotate.
  - `connectorColumns()` goes. `connectorNames()` stops at 12: it becomes 24.
  - Nothing bars a part from flipping today (`flipElements()` in `src/core/ops.ts`): E5 adds that.
  - `src/core/ga.ts`: `connBlock` takes its length from half the terminals. On a single strip it's all of them. Its labels say *Connector block*.
  - Tests that draw it: `v04x.test.ts`, `v05step4c.test.ts`.

  **Looked at and decided against**

  - *Letting `R` rotate it a quarter turn at a time.* That gives four ways round where two are wanted, and the general rotate keeps text upright by a rule made for a tag beside a symbol, not numbers inside a box.
  - *A Direction drop-down.* Ruled first, then dropped: `R` is what people reach for to turn a part.
  - *A setting for which way a single strip faces.* Not needed.
  - *An earth mark on the block.* Drawn off an end point, the type of earth can be chosen.
  - *Keeping a number of columns.* There are only ever one or two.

  **Approved drawing:** `mockups\earth-block-layouts.svg` (28 Nov 2026), the four layouts at 1 unit to 10 px, with an earth symbol drawn off an end point by hand. An earlier sketch in the chat had earth marks on the block itself: that's what was decided against.

  **To look at once built**

  - All four layouts at 6 and at 12 terminals.
  - A single strip of 24, each way, on a sheet.
  - A horizontal double under a row of parts 3 apart, wired straight down.
  - An earth symbol drawn off each end point.

- [x] **E3. Wire colours by function goes.** *Built: PR 154.* *Tweak. DR-23, DR-24, DR-28, DR-48, DR-53, PR-5. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 2.*

  **What's wrong.**

  - It's a second way to colour a wire that takes as much effort as the first. Setting a wire's function is as many clicks as setting its colour, and anyone changing the function would be changing the colour.
  - *Phase* is one row, but L1, L2 and L3 are different colours.
  - A wire's *Function* is free text, matched to the table's rows by name.
  - **It breaks the colour being passed on.** A wire coloured by the table shows the colour but doesn't hold it, so the next wire has nothing to take. Measured on build 0.5.29: a rail on a distribution with no colour, the table giving 0 V white. The drop off the rail shows Wh; the wire past a contact has no colour.
  - *Function* on a distribution, and on a block or rail, is typed in and then ignored: the table goes by the distribution's kind.

  **What goes**

  - The *Wire colours by function* table in the Distribution window.
  - *Function* on a wire, on a distribution, and on a block or rail. Nothing else in the build reads them.
  - The line in a wire's Properties saying where its colour came from.
  - In DR-24, the sentence about the function being how a wire takes its colour.

  **What's left.** A distribution has a *Colour*, and a block or rail on no distribution can have its own *Core colour* (E29). How a wire takes it is E4. L1, L2 and L3 are three distributions, each with its colour.

  **Existing drawings.** Nothing is owed to them. A wire that showed a colour from the table has none until it's given one or takes one by E4.

  **For whoever builds it**

  - `src/core/wirecolours.ts`: `FUNCTION_ROWS`, `WIRE_FUNCTIONS`, `distributionFunction()`, `functionColour()`, `functionRows()` and `conductorLooks()`. The last is read for the wire's label (`src/core/wires.ts`), Colour check (`Sheet.svelte`) and Properties (`Props.svelte`): they read the wire's own colour.
  - `project.wireColours` in `model.ts` and `validate.ts`, and its setter in `ops.ts`.
  - `function` on a conductor and on a distribution, and the `function` setting in `barParams()`.
  - `DistributionDialog.svelte`, and the wire tools in `src/server/mcp-tools.ts` that list and set a function.

- [x] **E4. A wire's colour is held by each leg, and taken from what it's connected to.** *Built: PR 154.* *Tweak and Fix. DR-19, DR-25, DR-27, DR-33, DR-45, DR-48. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` items 2 and 3. Goes with E3.*

  **What's wrong.**

  - **A tee can't differ.** Colour is held once for the whole wire, and a wire is everything joined without passing through a part: tees, through terminals, across linked link ends. A functional earth teed off a white 0 V has to be white. It should be GnYe.
  - **Colour is taken once only,** at the moment a wire is drawn. A rail given its distribution or its colour after its wires were drawn passes nothing on (measured on build 0.5.29).
  - A new wire only takes a colour that's set on the wire next to it, not one that wire is merely showing (E3).

  **The rules**

  1. **Colour is held by each leg.** A leg is one drawn wire between two ends: a terminal, a tee or a link end. The number still belongs to the whole wire.
  2. **A leg with no colour takes the colour of what it's connected to:** another leg, or a block or rail that has one (its supply conductor's *Colour*, or a local one's own *Core colour*, E29).
  3. **It happens at two moments:** when the leg is drawn, and when something it's connected to is given a colour, a rail being assigned its distribution included. Legs that take a colour pass it on in turn, so colouring a distribution fills the uncoloured wires on it and beyond them. A leg cleared by hand stays clear until one of those moments.
  4. **Connected** means joined directly (at a tee, through a terminal, across a linked pair of link ends, on an earth block), or across the poles DR-27 lists: a contact, a push button, a selector, an isolator, a fuse, and the pins of a switching point on a plant or module view. A load ends it: a coil, a lamp, a transformer, a motor.
  5. **A leg that has a colour is never changed by this.**
  6. **Two colours meeting.** A leg with no colour that's connected to two different colours is left as it is. It stays uncoloured and *Colour check* shows it in grey dashes.
  7. **It's a copy.** Once a leg has taken a colour, the colour is its own. Changing the colour it came from doesn't change it, except by the pop-up.

  **The pop-up**

  - Changing the colour of a leg that already had one, or of a distribution, block or rail, asks: *Change the 6 connected wires that are Og as well?* with *All of them* and *Just this one*.
  - It changes only the connected legs that had the old colour. A leg set to something else, such as the GnYe earth tee, is left alone.
  - It only appears when there are any such legs. *Connected* is as in rule 4.

  **The label**

  - A wire's label prints once per sheet as now (DR-25), with the colour of the leg it sits on.
  - A leg whose colour differs from that prints its own label.
  - Where a link end prints the label for a short wire (DR-45), it's that leg's colour.

  **What doesn't change**

  - DR-27's list of poles. A wire past a breaker, fuse, isolator or switch is the same potential and starts in the same colour.
  - A wire's number, and how it's given.
  - A colour set by hand.

  **Existing drawings.** Nothing is owed to them. The examples are rebuilt by their scripts.

  **For whoever builds it**

  - `colour` moves from the conductor (`model.ts`) to the segment, which is a leg. `refreshConductors()` in `src/core/conductors.ts` stops carrying it. `splitSegment()`, which makes a tee, gives both halves the colour.
  - `inheritBusbarColour()` in `src/core/ops.ts`, called from `connect()`, is today's rule: once, and only from a colour set on the neighbour. `poleMates()` in `src/core/symbols.ts` gives the poles. It becomes the fill in rule 3, run as well when a colour is set on a leg, on a distribution, or on a block or rail, and when a block or rail is assigned.
  - Everything that shows a wire's colour reads the leg's: the label, *Colour check*, Properties, the wire tools in `src/server/mcp-tools.ts`.
  - Tests of today's rule: `busbar.test.ts` (takes its colour once), `step5.test.ts` (T5), `v05step4c.test.ts` (A24).

  **Looked at and decided against**

  - *Dropping the passing on of colour,* and colouring every wire by hand.
  - *A special case for earth.* Tailored.
  - *A live link,* where a wire with no colour of its own shows its source's until one is set. That's how the table worked, and nothing past it could take the colour.
  - *Colour stopping at every part.* The wire past a switch is at the same potential. Marking a switched 230 V line in a signal colour would be dangerous.
  - *Picking one colour where two meet.*
  - *The pop-up covering only the rest of the same wire.* A wire past a switch should follow its feed.

  **To look at once built**

  - The earth tee: a white 0 V with a GnYe leg to earth. What number the tee prints where it joins a 0 V supply to an earth (NU-7), and whether *Check* says anything.
  - A rung drawn before its rail has a distribution, then the rail assigned: the rung fills down to the coil.
  - A changeover with two feeds of different colours.
  - A distribution changed from Og to Rd with one leg on it set to Pk by hand: the pop-up, and what it leaves.
  - A leg printing its own label beside the wire's.

- [x] **E5. Flip and rotate: which part does what.** *Built: PR 152.* *Tweak and Fix. DR-3, DR-8, and `F` and `R` in the shortcuts. Build 0.5.28. Ruled 28 Nov 2026; link ends and Annotate's shapes 29 Nov 2026 (`qa.md` item 9).*

  **What's wrong.**

  - Every part can be flipped with `F`, and most can be turned with `R`, whether or not it makes sense. A rail can be stood on end, an earth symbol turned until it's hard to read, a lamp fed from below.
  - Flipping a selector turns over its position names (0, I, II) as well as its symbol.
  - Turning a plant view doesn't work as intended.

  **The rule.** Current flows from the top of the sheet to the bottom. A part is flipped only where that changes how it's used, not which way current enters it. A part is turned only where it's still read as easily turned.

  | Part | `R` turns it | *Flip* |
  |---|---|---|
  | Contact set to changeover | no | yes |
  | Contact, normally open or closed | no | no |
  | Selector with a changeover pole | no | yes, the whole switch |
  | Selector without one | no | no |
  | Push button, isolator, MCB, contactor, fuse, coil, lamp, motor | no | no |
  | Transformer | no | no |
  | Plant view | no (it could) | yes |
  | Module view | no (it could) | no |
  | Terminal | no (it could) | no |
  | Socket outlet | no (it could) | no |
  | Connector (plug and socket) | no (it could) | no |
  | Earth | no (it could) | no |
  | Distribution block, power rail | no (they could) | no |
  | Earth block | between vertical and horizontal only (E2) | no |
  | Incoming supply | yes | yes |
  | Cable screen | yes | no |
  | Terminal strip line | yes | no |
  | Text | level or up the page, as now | no |
  | Link end | no: it points along its wire | no |
  | Arrow, polygon | no | no |
  | Box, highlight, call-out | no | no |
  | Table | level or up the page, as text | no |
  | Picture | yes, all four ways | no |

  **Why each one**

  - **A changeover,** on a contact or a selector, is flipped to put its common at the bottom: two feeds into one wire, where the usual way round is one feed into two.
  - **A plant view** is flipped to get at its terminals. It doesn't change how current flows in the panel. *Terminals on* still puts them on any side, and its label is dragged to where it's wanted.
  - **A module view** always sits at the top of a sheet with its terminals along the bottom.
  - **A transformer** has its primary on top and its secondary below.
  - **An earth** loses its readability turned or flipped.
  - **A block or rail** is drawn across the sheet: that's why it's drawn as a line. Stood on end, it's a drawing laid out differently from how everyone reads one.
  - **Text** flipped would be upside down.
  - **A link end** points along the wire it ends, so its direction always comes from the wire, and stays right when the wire is moved or redrawn (E13).
  - **An arrow or polygon** has a handle on every corner, so it's pointed any way by dragging; a 90° step adds nothing.
  - **A box or highlight** turned is the same as resized. **A call-out** is a numbered circle: turned, only its number goes on its side.
  - **A table** turned can fit a layout, though level is better. It reads as text does: never upside down.
  - **A picture** turns all four ways, for a photo that comes in sideways or upside down.

  **How Flip is given**

  - **The `F` key goes,** when placing a part too (DR-3). With so few parts left that flip, it's no longer a shortcut used all over.
  - A *Flip* tick box in Properties, on the parts in the table that flip and no others.
  - **Only the symbol turns over.** The tag, the label and a selector's position names stay exactly where they were. Terminal numbers go with their terminals and still read the right way up.

  **Existing drawings.** Nothing is owed to them. A part that was flipped or turned and no longer can be is drawn the usual way.

  **For whoever builds it**

  - `rotateElements()` and `flipElements()` in `src/core/ops.ts`. Turning is barred per symbol by `noRotate` in `src/core/symbols.ts`; nothing bars a flip, so that's new, and it depends on a setting for a contact and a selector (changeover or not).
  - `R`'s refusal says *F flips it*: reword.
  - The keys are in `src/web/components/EditorView.svelte`.
  - *Colour check* draws a block or rail along its turn (`Sheet.svelte`); it no longer has one.
  - A flipped selector's position names: `localGeometry()` in `symbols.ts` keeps the label block in place on a flip and should keep these too.

  **To look at once built**

  - A changeover contact and a three-position selector, flipped: names, tag and label where they were.
  - A terminal wanted in a wire that runs across the sheet, now that it can't be turned.
  - A plant view with its terminals on the bottom and its label dragged to the top.
  - A link end on a wire turned from down the sheet to across it: it turns with the wire.
  - A sideways photo turned upright; a table turned to read up the page.

- [x] **E6. A plant view's width is set in Properties, and a typed width is the width drawn.** *Built: PR 152.* *Fix and Tweak. DR-68. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.**

  - **A typed width draws too wide on a view with a mark.** Measured against a power rail: with the box empty the view is 21 units, as its greyed figure says. Type 21 and it draws 25; type 22 and it draws 26. The room for the mark is added on top of the typed width: 3.4 units for a picture or one or two letters, about 4 for three or four letters. A view with no mark draws right.
  - **The box starts empty.** The greyed figure is the view's least width, but stepping the box up counts from 0, so nothing happens until the count passes it.
  - **A width typed at or under the least is thrown away** and the box clears, with nothing to say why.
  - **Dragging the right edge** behaves oddly: a small drag goes wider than it should.

  **The rule**

  - **The drag handle goes.** Width is set in Properties. *Fit to sheet* stays.
  - **The box always holds the view's real width,** edge to edge, mark and break line included.
  - **It starts at the least width** and stepping down stops there.
  - **The view redraws with every step,** so its size is judged by eye. No extra label or hint.
  - **A typed width is the width drawn.** Typing the least changes nothing.
  - A view nobody has widened keeps following its least width as terminals are shown or hidden.

  **For whoever builds it**

  - `plantViewLayout()` in `src/core/symbols.ts`: the typed `span` is compared and applied (`right = left + span`) before the mark's room is added (`markWidth() + 1.2`). The mark has to be inside the typed width.
  - `setViewSpan()` in `src/core/ops.ts` deletes a width at or under the least.
  - The box is in `src/web/components/Props.svelte`: `min="0"`, empty unless a width is set, the least shown as a placeholder.
  - The handle is `spanHandle()` and the `span` gesture in `src/web/components/Canvas.svelte`.
  - Check a module view's width for the same three faults.

  **To look at once built**

  - A view with a picture mark and one with a four-letter mark, typed to a width and measured against a rail.
  - A view with a break line.

- [x] **E7. The transformer: the form 2 symbol, an earth terminal, and a safety isolating mark.** *Built: PR 152.* *Tweak and Missing. PT-13, DR-8. Build 0.5.28. Ruled 28 Nov 2026; its sketch approved the same day. From `qa.md` item 4.*

  **What's wrong.**

  - The symbol is IEC 60617's form 1, two circles (S00841). Form 2, two windings drawn as half-circles (S00842), is the more common on control drawings and takes less room.
  - A transformer's body is always metal and has to be earthed, but nothing can be wired to the symbol for it. *Earthed screen* draws a dashed line and a stub with no terminal.

  **The rule**

  - **The symbol is form 2:** the primary winding on top, the secondary below, with the core's lines between them.
  - **P1, P2, S1 and S2 stay 3 apart,** at switch pole pitch, so it still wires straight down from an isolator or MCB.
  - **Every transformer has an earth terminal,** on a short line off the core. An earth symbol of whichever type is drawn off it.
  - ***Earthed screen* goes,** and its dashed line with it.
  - **A *Safety isolating transformer* tick box** takes its place. Ticked, the mark for one (IEC 60417-5222, two circles in a shield) prints beside the symbol. It's a check for whoever buys and fits it: the transformer going in is the kind the drawing expects.
  - **It doesn't flip or turn** (E5).

  **What doesn't change**

  - *Rating*, and that what it gives and its rating are its device's.
  - Simulate: it's a supply once its primary is energised. The earth terminal does nothing there.

  **Approved from the sketch, 28 Nov 2026.** See `mockups\transformer-form-2.svg`.

  - **Its size:** 8 units tall, where today's is 12. P1 and P2 are 4 above its centre, S1 and S2 are 4 below.
  - **The windings:** three half-circles each, across the 3 units between the leads, bulging towards the core.
  - **The earth terminal:** on a short line off the right of the core, 5 units right of P1. It prints no name.
  - **The mark:** beside the symbol at the lower right, only when the box is ticked.

  **For whoever builds it**

  - The symbol is `transformer` in `src/core/symbols.ts`. Its setting `screen` becomes the tick box.
  - The earth terminal is one more terminal. It isn't a winding end: keep it out of the supply the simulator makes from P1, P2, S1 and S2.
  - Take the mark from the standard's own sheet for 5222. 5221 is the plain isolating transformer, without the shield.

- [x] **E8. Colour check: a white wire gets a thicker dark edge.** *Built: PR 148.* *Tweak. DR-33. Build 0.5.28. Ruled 28 Nov 2026.* *Reversed 29 Nov 2026, in the chat: white is drawn as in 0.5.28 again (PR 169).*

  **What's wrong.** *Colour check* draws each wire in its core colour over a dark edge. The edge shows under a tenth of a unit each side, which is enough round a colour and not round white: on the off-white sheet a white wire all but disappears.

  **The rule.** A white wire's dark edge is slightly thicker, about twice what shows now. A white block or rail the same.

  **For whoever builds it.** `polyline.cc-edge` in `src/web/components/Sheet.svelte` is 0.62 wide under a core of 0.45, for every colour.

  **To look at once built.** Yellow, the next palest, beside white.

- ~~**E9. An incoming supply's AC or DC comes from its system.**~~ *Tweak. PT-21. Build 0.5.28. Ruled 28 Nov 2026. Replaced by E29, 29 Nov 2026: not to be built.*

  **Replaced by E29.** The Incoming supply part no longer has *System*, *Gives* or AC or DC: it picks a supply, and takes all three from it.

- [x] **E13. A link end's place and label move as one block.** *Built: PR 153.* *Fix. DR-44. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** A link end's label can be dragged, but its partner's place in brackets, `(2-19)`, stays where it was. It's left on its own, away from its label, and can't be moved.

  **The rule.** The place and the label are one block, the place above and the label below, dragged together. It's the same as a lamp's tag above its label.

  **What doesn't change**

  - What the place says (DR-44), and that an unlinked end has none.
  - Where a link end prints its wire's label for a short wire (DR-45).

  **For whoever builds it.** In the `link` symbol's `draw()` (`src/core/symbols.ts`) the label has the role `label` and the place the role `xref`. Only the first is in the label block (`inLabelBlock()`), which is what the drag moves (`labelblock` in `src/web/components/Canvas.svelte`).

- [x] **E26. A link end's place carries a letter when it shares a column.** *Built: PR 153.* *Tweak. DR-44, NU-4. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 5.*

  **What's wrong.** A link end prints its partner's place in brackets, sheet and column only. A wire that goes out at the top of a column and comes back in lower down, on the same sheet, gives two link ends in one column, and both read `(1-24)` from their partners. There's no telling which to look for.

  **The rule**

  - **A link end's place is sheet, column and a letter,** as a tag's is (NU-4): the highest link end in a column keeps the plain place, and the ones below it, working down, get A, B, C. `(1-24)`, `(1-24A)`, `(1-24B)`.
  - **The letter counts link ends only.** Parts, terminals and wires in the same column don't count, as a tag's letter counts only parts of its own kind.
  - **It's worked out live,** with the place, as the place is now: move a link end and its partner's bracket follows. No Renumber needed.

  **What doesn't change**

  - Every other place: a contact's coil reference (`/3-16`), a coil's contact table, the schedules' *Where*. No ambiguity has been seen there; they can follow later if it is.
  - An unlinked end has no place (DR-43).

  **Example.** Column 24 of sheet 1 has, top down, a terminal, a source, a coil and a destination. The source's partner reads `(1-24)`; the destination's partner reads `(1-24A)`.

  **For whoever builds it.** `xrefText()` in `src/core/xref.ts` prints a link end's place from `address()`, which is sheet and column. The letter is `collisionSuffix()` in `src/core/numbering.ts`, counted over the link ends on the partner's sheet in the partner's column, highest first. Renumber already letters tags per kind (`assign()` in `src/core/renumber.ts` groups by prefix before lettering): the same rule. The *Go to* button and the *Continues at* list in Properties (`Props.svelte`) show the same place.

  **To look at once built.** Out and back in on one column; three link ends in one column; a link end moved up past another, and both partners' brackets swapping.

- [x] **E28. A plant drawn more than once says where else it's drawn.** *Built: PR 153.* *Missing. DE-72, DR-76. Build 0.5.28. Ruled 28 Nov 2026; modules 29 Nov 2026. From `qa.md` item 16.*

  **What's wrong.** A plant with views on several sheets prints its tag on each and nothing more. A fan drawn on sheets 1, 2 and 3 reads `U1-30` on all three, so the other places can't be found from the drawing.

  **The rule** (option A of `mockups\other-views-options.svg`)

  - **Each view prints the places of the plant's other views, in brackets after its tag:** `U1-30 (2-25, 3-40)` on sheet 1, `U1-30 (1-12, 3-40)` on sheet 2.
  - **The brackets are 1.8 mm,** the size of a wire's colour code, after the 2.5 mm tag. The tag stays what's read first.
  - Brackets already mean a place on the drawing (DR-44); a place is sheet-column, as everywhere.
  - A long list wraps as a long tag does, at a comma, within the view's width plus 1.5 units each side.
  - Worked out live, from where the views are.
  - A plant drawn once prints no brackets.

  **A module split across views does the same** (ruled 29 Nov 2026, `qa.md` item 16): each view lists the places of its other views in brackets after its tag. It's usually one other place, but a module divided three or more ways is then as easy to follow. This replaces a split module saying only where a continuation carries on from (DR-76).

  **For whoever builds it.** A plant view's tag line is in the `plant-view` symbol's `draw()` in `src/core/symbols.ts` (the label block under the box, `wrapTag()`). The sheet-column of each view is `address()` in `src/core/xref.ts`.

  **To look at once built.** A plant on three sheets; one with two views on the same sheet; five views wrapping. A module split in two, and in three.

- [x] **E29. Supplies: one container for each voltage system.** *Built: PR 156.* *Tweak and Fix. Build 0.5.29. Ruled 29 Nov 2026. Replaces E9. Goes with E3.*

  **What's wrong.** Found on the Generic Fan Coil Unit project.

  - Each distribution is a loose row with its own *Kind* and *Voltage*, and they can disagree: CCT is *DC +* with `24VAC` typed. The kinds read as mains (*AC line*, *AC neutral*), so nothing plainly fits a 24 V AC control circuit.
  - *Voltage* is free text, with AC or DC typed into it on top of the kind.
  - **A return's rail is drawn at the wrong weight.** The band is read from the first number in *Voltage*, so N typed as `0V` is drawn as an extra-low-voltage rail on a 230 V supply.
  - *Function* is typed or picked, and its only job was to look up the *Wire colours by function* table (E3).
  - The Incoming supply part says its system and voltage again (*System*, *Gives* and AC or DC), apart from the rows it feeds.

  **The rule.** The Distribution window becomes **Supplies**. A supply is a container for one voltage system: its voltage and system are set once, and its conductors sit under it. Drawn in `mockups\supplies-draft.svg`.

  - **+ New supply** asks for a name, a voltage and a system, and makes the conductors to suit, each named as its role, to be renamed.

    | System | Conductors, by role |
    |---|---|
    | Single phase AC | Line, Neutral |
    | Three phase AC | L1, L2, L3 |
    | Three phase AC + N | L1, L2, L3, Neutral |
    | DC | +V, 0V |
    | DC split | +V, M, -V |

  - **On the supply:** *Name* (typed), *Voltage* (a number, in volts), *System* (a drop-down). The voltage is between lines: 400 on a three-phase supply, and Check works out 230 V for a load between a line and Neutral. On DC split it's either side of M: 15 for ±15 V, so +V to M is 15 V and +V to -V is 30 V. Changing the system adds or takes away conductors; a conductor whose role is still there keeps its name, tag and colour.
  - **On each conductor:** its role, shown and not picked; *Name* (typed, printed beside a block or rail); *Tag* (a number); *Colour* (a drop-down); *Sheets* (read only).
  - **A rail's weight is worked out** from its supply's voltage and system: extra-low up to 50 V AC or 120 V DC, low above. 110 V AC is drawn heavy, 110 V DC light. A return is drawn at its supply's weight: N on a 230 V supply is heavy.
  - **Blocks and rails pick a conductor,** as they pick a distribution now, listed by supply: *Controls: CCT*.
  - **A block's or rail's Properties lose what its supply already says.** On a supply it shows the conductor picked, *Name at both ends* and its length: the greyed *Name* and the *Core colour* override go, and *Function* goes (E3). The name and colour are the conductor's, so everything at one potential is one colour (DR-27). A local block or rail, on no supply, keeps *Name* and *Core colour*, as it has nothing else to take them from.
  - **Each supply has its own 0V** (or Neutral). Where two are bonded, the drawing joins them with a wire, and Simulate takes the join from the wire.
  - **Separate systems at one voltage are separate supplies:** two LV transformers, or Pos1 CCT and Pos2 CCT on an ATS.
  - **Earth isn't a supply.** An earth connection goes to the earth symbol, an earth terminal or an earth block (E2), where it's made, not to a rail.
  - **The Incoming supply part picks a supply,** as a rail does. *System*, *Gives* and the AC or DC beside it go from its Properties. Its arrows are counted and named from the supply's conductors, and its label stays free text for the drawing (`415V 3PH+N 50Hz`). What Check and Simulate's load read as its voltage and system comes from the supply.
  - **Every box is a drop-down, a number or plain typing.** Nothing is type-or-pick.
  - **The help at the top is one line.**
  - **Gone:** *Kind*, the free-text *Voltage*, *Function*, the *Wire colours by function* table with its add row (both E3), and earth as a kind.

  **Existing drawings.** Nothing is owed to them.

  **Looked at and decided against**

  - *One table of loose rows, with Type and Voltage on each* (concept A in `mockups\distribution-window-concepts.svg`, then `mockups\distribution-window-draft.svg`). A line and its return could still be given different voltages.
  - *A band (ELV or LV) in place of a voltage.* The voltage is wanted on screen, a 110 V rail has to come out right, and Check can use it.
  - *One 0V shared between supplies.* A bonded 0V is a wire on the drawing, where it can be seen.
  - *Earth as a supply.* Earths aren't drawn distributed: each goes to an earth symbol where it's needed, for less clutter.

  **For whoever builds it**

  - `Distribution` in `src/core/model.ts` becomes a conductor of a supply: a new `Supply` (name, voltage, system) holds them. The simulator reads `kind`, which becomes the conductor's role: Line, L1 to L3 and +V feed; -V feeds against M; Neutral, 0V and M return. `voltageBand()` reads the supply. The `earth` kind goes.
  - `src/web/components/DistributionDialog.svelte` becomes the Supplies window. The distribution list and rail hints in `src/web/components/Props.svelte` list conductors by supply; `name` and `colour` in `barParams()` (`src/core/symbols.ts`) show only on a local block or rail.
  - The Incoming supply part's params in `src/core/symbols.ts`: `system` and `GIVES_PARAMS` give way to a supply picked. `elementGives()` in `src/core/supplies.ts` reads the supply; `supplySystem()` in `src/core/sim.ts` takes its phases and return from the supply's conductors.
  - `src/core/validate.ts`, `src/core/ops.ts`, the distribution tools in `src/server/mcp-tools.ts`. `src/core/wirecolours.ts` goes with E3.
  - In the other entries, a distribution means a supply's conductor.

  **To look at once built**

  - The Generic Fan Coil Unit set up afresh: Mains, 230 V single phase, L and N; Controls, 24 V single phase, CCT and 0V. A rail on N drawn heavy; CCT and 0V light.
  - A supply changed from single phase to three phase + N: L becomes L1 and keeps its name, tag and colour; L2 and L3 are added.
  - An Incoming supply picking Mains: two arrows, named L and N.
  - A 230 V device fed from L1 and N of a 400 V three-phase supply: no warning. A 400 V device across L1 and L2: none either.
  - A rail moved from a supply to local: *Name* and *Core colour* come back, empty.

- [x] **E32. *Fuse / fuse carrier* is called *Fuse*.** *Built: PR 148.* *Tweak. PT-5. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** The part's name says the same thing twice. It shows in the Browser, the Table's *Type*, Devices and the GA device kinds.

  **The rule.** It's *Fuse*, everywhere it's named. Its tag letter (F), poles and *Rating* don't change.

  **For whoever builds it.** `name` in `src/core/symbols.ts` (the fuse symbol) and the `fuse` kind's `label` in `src/core/ga.ts`. PT-5 in the specification.

- [x] **E46. Wires that share a terminal fan in.** *Built: PR 153.* *Tweak. DR-29. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 26.*

  **What's wrong.** Two wires landing on one terminal from the same side are drawn down the same line, so each reads as one wire passing over the terminal with a tee: a bus in and out of a controller's RS485 terminals (+, -, G) is drawn so on every terminal.

  **The rule.** Drawn in `mockups\rs485-fan-in.svg`.

  - **Where two or more wires land on one terminal from the same side,** their last run is drawn 1 unit apart, centred on the terminal, and turns in to meet it over the last unit. Three: one either side and one straight in. More: they share the space the same way.
  - **It's how they're drawn, not what they are:** the same wires, ends, numbers, colours and markers. Nothing to set. Print and PDF the same.
  - **Only the shared end moves;** the rest of each wire's route is as drawn.
  - A bus is still drawn as a wire for each core and a link end for each: six wires and six link ends for a 3-core bus in and out.

  **For whoever builds it.** Where a wire's end is drawn in `src/web/components/Sheet.svelte`, from its route in `src/core/wires.ts`: the last run of each wire sharing a terminal and side is offset and given a short turn-in. The hover and selection outline follow the drawn line. The wire's label keeps its place unless it sits on the moved run.

  **To look at once built.** Two, three and four wires on one terminal from above; two from above and one from below (only the two fan); a wire label on the last run; *Colour check* on.

- [x] **E47. A core can have a stripe.** *Built: PR 155.* *Missing. DR-24, DR-33. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 28. Goes with E46.*

  **What's wrong.** A bus cable's cores are two colours (blue with a white stripe, white with a blue stripe, orange with white), and a wire's *Core colour* offers single colours and green-yellow only. Ferrule already draws a two-colour code striped in *Colour check*, as it does green-yellow; there's no way to pick one.

  **The rule.**

  - **Beside *Core colour*, a second drop-down: *Stripe*,** None or any listed colour. Blue with a white stripe is *Bu* with stripe *Wh*. Both are lists: nothing is typed.
  - **It prints with a slash, main colour first: `Bu/Wh`,** on the wire's label and its markers. Green-yellow prints as `Gn/Ye` the same way, and stays a single pick on the list, as the one two-colour core the standard names.
  - **It's drawn striped in *Colour check*,** as green-yellow is, and a stripe is inherited along with its colour (E4).
  - The same pair of drop-downs wherever a core colour is picked: a wire, and a supply's conductor (E29).
  - Ferrule writes the standard's letters (IEC 60757): blue is *Bu* and white *Wh*, where a cable maker's sheet may say *Bl* and *Wt*.

  **For whoever builds it.** `src/web/components/ColourSelect.svelte` is the one select used for a wire and a distribution; a stripe is a second one beside it. Two-colour codes are already held and drawn: `coreCss()` and `colourCode()` in `src/core/wirecolours.ts` read `BuWh` as two colours. The label is DR-24's, in `src/core/wires.ts` and `Sheet.svelte`; markers are `wireMarkers()` in `src/core/schedules.ts`.

  **To look at once built.** A 3-core bus in and out with Bu/Wh, Wh/Bu and Og/Wh, fanned in (E46), in *Colour check*. An earth tee from a Gn/Ye core.

- [x] **E48. A terminal can be shown as a port, and a wire can be a cable.** *Built: PR 166.* *Missing. SC-4. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 25. Supersedes the v0.4.x ruling that an Ethernet port is an ordinary terminal named ETH0.*

  **What's wrong.** A controller's Ethernet and USB ports can't be shown as they are on the device, so a drawing can't show how a controller reaches its switch and the next controller, or where its service port is.

  **The rule.** Kept close to what's there: a port is a terminal shown as a symbol, and its wires are ordinary wires. Drawn in `mockups\ports-ideas.svg`.

  - **The Terminals window gets one column, *Shown as*:** Terminal (the default), Ethernet, USB-A, USB-B, USB Micro-B, USB-C. A port needs no number; it can have one. *Generate* and quick entry make terminals, as now.
  - **A port's symbol takes the terminal's box and number,** in the terminal's own place on the view's edge, facing out, its name read up the page beside it. Everything else is a terminal's: name, group and bracket, wires, wire numbers, link ends. **Module and plant views' layout doesn't change.**
  - **A wire gets a *Cable* box,** free text (Cat6, USB, 2-pair screened); set, it prints beside the wire's label. **A cable screen gets the same box,** for the cores it crosses.
  - **Schedules lists every wire and every screen with a *Cable*** as a cable with its cores, beside E43's field cables: patch leads and bus cables.
  - **Check warns where a wire's two ends are ports that can't take one lead:** Ethernet only to Ethernet; USB-A to USB-B, Micro-B or C; USB-C to anything USB.
  - **Ethernet wires to a switch put a device on that LAN:** the Network view reads them.
  - An RS485, KNX or M-Bus bus stays ordinary terminals (E46 draws it; E47 colours its cores).

  **For whoever builds it.** A terminal row's fields are in the Terminals window (`src/web/components/TerminalsDialog.svelte`) and on a plant item's `terminals` in `src/core/model.ts`; *Shown as* is a new field on the row. The symbol is drawn where the terminal's box is, in the `plant-view` and module view `draw()` in `src/core/symbols.ts`. A wire's *Cable* sits with its colour and number on the conductor (`setConductorInfo()`); the screen's in the cable screen's params. The cables list joins E43 in `src/core/schedules.ts`.

  **To look at once built.** A compact controller with KNX terminals, two Ethernet ports among them and a USB service port: wired to a switch and on to the next controller by a link end. Cat6 printed on both wires. The cables list with both. A USB port wired to an Ethernet port: a warning.

- [x] **E49. A supply's switched lines.** *Built: PR 174.* *Missing. DR-48, DR-50, DR-51, SM-15, CK-17, CK-53. Build 0.6.20. Ruled 29 Nov 2026. Goes with E29.*

  **What's missing.** A supply has only its system's conductors. A panel's 24 V control supply often carries more lines than CCT, each fed from it through a switch and returning on the same 0V: a lamp test line through the lamp test button, a fire switched line through the fire alarm healthy relay, a pressure switched line fed from that. Today each is a local rail, with no tag for its wires and nothing to check it.

  **The rule.** `mockups\switched-lines-draft.svg`, as drafted.

  - **In Supplies,** under a supply's own conductors, *+ Switched line* adds a line switched from one of that supply's lines, as many as the panel has. It's listed under the line it's switched from, indented, with its own *Name*, *Tag* and *Colour*, and a ✕ that deletes it (its blocks and rails become local). The supply's own lines stay as its system makes them.
  - **Lines only:** a return (Neutral, 0V, M) is never switched.
  - **From any line of the supply,** a switched one too (PCCT from FCCT), never itself or one switched from it; the list shows them as a tree.
  - **What switches it is read from the drawing, never typed:** the parts between it and its line, every switch closed. The window says *Switched by S7-49 LAMP TEST, from the drawing*; with nothing drawn, *On no sheet yet*.
  - **On the drawing,** a block or rail picks it like any conductor, *Controls: LT (switched from CCT)*: everything on it is joined on every sheet, and its wires carry its tag.
  - **Same supply:** its voltage, band and return are the supply's, so a lamp from LT to 0V is fed 24 V and its draw is the supply's.
  - **Simulate:** it isn't a source. It's live only while something switches it from its line.
  - **Check:** drawn, but nothing on the drawing switches it from its line, every switch closed: a warning. Joined to its line by wires, terminals, fuses or breakers only: a warning that it's wired straight to its line. Joined to another supply, or to another line of its own other than through a switch, is *Supplies joined* (CK-53), as now.
  - **A system change** keeps it on its line: from single phase to three phase + N, a line switched from Line stays switched from L1. A line that goes takes the lines switched from it.
  - **Local rails stay as they are,** for a one-off with no tag and no check.

  **To look at once built.** The lamp test: LT switched from CCT by a push button, four lamps' test terminals on the LT rail; Supplies saying what switches it; FCCT and PCCT under it as a tree; the lamps lit in Simulate only while the button is held; LT wired straight to CCT, and not wired at all.

## Design

- [x] **E10. ΔP comes back as a plant mark.** *Built: PR 148.* *Missing. DE-16. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** A pressure switch's mark went when the letter marks were replaced by *Other*. It's used often, and typing it under *Other* means fetching the Δ symbol each time.

  **The rule.** *Mark* has a choice for it. It's drawn as *Other* draws two letters: ΔP in the 4 mm circle.

  **For whoever builds it.** `PLANT_MARKS` in `src/core/model.ts`, and `markPrims()` and `markWidth()` in `src/core/symbols.ts`.

- [x] **E14. Plant commons: one terminal is the return for a device's signals.** *Built: PR 157.* *Missing and Fix. DR-67, SM-17, SM-18. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 8.*

  **What's wrong.**

  - **A powered output with one pin feeds nothing in Simulate.** It's a source on its first pin against its second. With one pin it has no return, and an input only counts a live pin against the return of the same source. Found on the Generic Fan Coil Unit project: the PCB's *Signal* on CTRL made the fan's Ctrl terminal live, but the fan's *Speed* never came on, so *Running* never followed.
  - **A real device has one common for several signals.** On the PCB, COM is the return for the enable, the control signal and the feedback. Today each point needs a second pin of its own, so COM would have to be in three points at once.
  - **The way round costs terminals that aren't on the device.** On the call a C1, a C2 and a com were added to the PCB and the fan, each wired back to 0 V, before the signal path worked.

  **The rule**

  - **A terminal can be ticked *Plant common*,** in the Terminals window.
  - **A point with no *Return* pin (E27) is measured against its device's plant common.** A digital output (voltage) puts its signal out on its *Signal* pin and returns on the common. A digital input (voltage) is on when there's a voltage between its *Signal* pin and the common.
  - **Every plant common on a device is linked,** inside it, as one return.
  - **A point with a *Return* pin returns on it,** and that pin can be a plant common too.
  - **A contact isn't touched by any of this.** It's a switch between its own pins. A relay's common is the common of that relay alone: it isn't ticked, and nothing else returns on it.

  **Checked against the project as it ended the call.** To make the signal path work, this had been added:

  - on the PCB, terminals C1 and C2; on the fan, terminal COM;
  - a second pin on the PCB's *Signal* (C2) and on the fan's *Running* (COM);
  - three wires, taking C1, C2 and COM to the 0 V rail.

  On a copy with all of that taken away, and COM on the PCB and 0V on the fan standing as the plant commons, the panel does the same at every step: at rest, run button held, running proved after its 0.5 s, safety switch tripped and cleared, button released. So a plant common makes each of them unnecessary.

  The *Feedback* point made for F1 stays. A terminal in no point receives nothing, with or without a common.

  **What each pin does** is set by its role (E27), not by its order.

  **For whoever builds it**

  - `signalPins()` in `src/core/points.ts` gives a point's first and second pin. `compile()` in `src/core/sim.ts` makes a source with no return when there's no second (`ret: []`), and makes no load for an input unless it has both.
  - A module's linked commons (`item.module?.commons`, the same function) are the pattern for linking a device's plant commons.
  - The tick is one more thing kept per terminal, with its group (`pins` on a plant item, `src/core/model.ts`), set in `src/web/components/TerminalsDialog.svelte`.
  - Check how a module's one-pin channel is measured today, and keep it as it is.

  **To look at once built**

  - The fan and its PCB with COM and 0V ticked and every signal on one pin.
  - A device with two plant commons, only one of them wired to 0 V.
  - A relay contact on the same device as a plant common: the two stay apart.

- [x] **E15. A point reads as its plant's description, then its tag in brackets.** *Built: PR 159.* *Tweak. SM-17, SM-25, DE-75, and Check's findings. Build 0.5.28. Ruled 28 Nov 2026, widened the same day from `qa.md` item 12.*

  **What's wrong.** Wherever a point is picked or named it reads `U1-29 Speed (sh 1)`. The tag says where the plant is drawn but not what it is, so *Running follows U1-29 Speed* has to be looked up.

  **The rule**

  - A point reads *Fan Speed (U1-29)*: the plant's description, the point, then the tag in brackets.
  - **The sheet note goes,** everywhere. A tag given by Renumber already says the sheet, and a tag typed by hand is rare and gets none either.
  - It reads this way in *Follows*, in an interlock's conditions, in Expectations and in the Simulate panel.
  - **Plant with no description** reads tag first, as now: *U1-30 Speed*.
  - **A part** reads the same way round, its label then its tag: *Fan Run (K2-25)*. A part with no label is its tag alone.
  - **A controller's channels** stay as they are: `A3-23:DI2`.
  - **Check's findings** name points and parts the same way: *Condense Pump Safety Switch (U1-21) goes to a channel and has none*.

  The description leading makes it plain what's meant; the tag in brackets says where to find it. See `mockups\lists-and-check-draft.svg`.

  **For whoever builds it.** `pointLabel()` in `src/core/modules.ts` and `things()` in `src/core/points.ts` make the name. The sheet note is added in `src/web/components/Conditions.svelte`. A point's Properties builds its own list of names (`tablePoints` in `DesignProps.svelte`). Check's wording is in `src/core/checks.ts`.

- [x] **E16. A point's expectations are added and deleted from its Properties.** *Built: PR 159.* *Tweak. SM-25, DE-75. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.**

  - An interlock is set on its point: its Properties lists them and adds one. An expectation about the same point is only shown there as a line of words. To add or change one, *Expectations…* opens the list for the whole panel, and the one wanted has to be found in it.
  - An expectation is deleted by an ✕ beside its note, which reads as clearing the note.

  **The rule**

  - A point's Properties lists the expectations about it, each one edited there, with a button to add one for this point.
  - **An expectation is deleted by a red × in its top corner,** as an interlock is. In the Expectations window too.
  - **The Expectations window stays** as the whole panel's list, on the top row.

  **For whoever builds it.** The section is *Interlocks and expectations* in `src/web/components/DesignProps.svelte`: interlocks are edited in place, expectations are one `describeExpectation()` line each. The window is `ExpectationsDialog.svelte`.

- [x] **E24. A controller's host can have inputs and outputs of its own.** *Built: PR 158.* *Missing. DE-38, DE-39, DE-46, DE-47, DE-49. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 17.*

  **What's wrong.** A compact controller has its IO on the controller itself: one seen in use has 2 DI, 4 universal inputs, 4 AO and 8 triac outputs on board, with a KNX bus port. In Ferrule a host has no channels, whatever points it's given, and *Generate* isn't offered on it (ruled in v0.5, A68). The only way round is a host with a separate IO module beside it for each kind, which draws, lays out and counts as several devices where there's one.

  **The rule**

  - **A host can have channels,** of any mix of kinds, and they're allocated like an IO module's: dragged onto in the Controller view, or picked in the table or in Properties.
  - ***Generate* is offered on a host,** and can be run once for each kind of channel it has, each run adding to the list instead of replacing it.
  - **A channel's kind comes from the channel,** as it already does: a DI channel, a DO channel, an AI channel, an AO channel. A mix on one module needs nothing new there.
  - **Universal is something a channel can be, not only a kind of module.** A channel is either:
    - **Universal input:** takes a DI or an AI, no output. A compact controller's *UI*.
    - **Universal IO:** takes any of the four. Today's UIO module is a module whose channels are all this.
  - **A host can have a *Comms* point,** as plant has, for a bus port such as KNX, Modbus or BACnet MS/TP. It takes no channel.

  **What doesn't change**

  - A power supply and an adapter have no channels.
  - An IO module (DI, DO, UIO, AI, AO) works as it does: *Universal IO* as a module type stays, and fills every channel as universal IO.
  - Allocation is by hand (DE-39).

  **Goes with E40:** Check tells a host with no terminals to *Generate…* or open *Terminals…*, which a host can do once this is built.

  **For whoever builds it**

  - `channelTypes()` in `src/core/design.ts` returns nothing for a module whose type has `channels: false` (`MODULE_TYPES` in `src/core/modules.ts`), which is the host. It returns all four for a `uio` module. Universal becomes a setting per channel point, read here.
  - `generatePins()` in `src/core/modules.ts` replaces the list; on a host it adds.
  - *Generate* is held back from a host in `src/web/components/TerminalsDialog.svelte`.
  - The Controller view (`ControllerView.svelte`) lists a host's channels as it does an IO module's.
  - The DI, DO, AI and AO counted for a module (DE-33, the IO schedule) count a host's channels too.

  **To look at once built**

  - A compact controller drawn as one host: 2 DI, 4 universal inputs, 4 AO, 8 DO and a KNX comms point, with points allocated to each kind.
  - A universal input offered a plant's analogue output, and refused a plant's dry input.

- [x] **E25. A point's forms: their names, grouped, with the controller's side shown.** *Built: PR 157.* *Tweak. DE-20. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 7.*

  **What's wrong.**

  - The names mix vocabularies: *dry* is the North American word, *Contact* doesn't say it's volt-free, and *Supply in* and *Supply out* don't say supply of what.
  - The list is nine forms in no groups, and nothing says whether a form is clicked, follows or receives in Simulate.
  - Every *input* and *output* is read from the plant's side, so a plant's output needs a controller's input. Nothing says so. Setting up a fan and its PCB, *Contact* was picked for an input and *Supply out* for a feedback signal.

  **The names**, from IEC 61131-2 (digital and analogue inputs and outputs) and IEC 61000-6-2 (power ports), and UK usage for the two trade words:

  | Today | Becomes |
  |---|---|
  | Contact | Volt-free contact |
  | Powered output | Digital output (voltage) |
  | Analogue output | Analogue output |
  | Dry input | Dry input |
  | Powered input | Digital input (voltage) |
  | Analogue input | Analogue input |
  | Supply in | Power input |
  | Supply out | Power output |
  | Comms | Comms |

  *Dry input* stays to keep it apart from a volt-free contact: the plant puts its own voltage on the terminals, and the panel closes them, with a relay or a DO, to switch it on. An enable.

  **The list** (layout A, `mockups\point-form-draft.svg`)

  - **Grouped,** with a divider and a heading over each: *From the plant* (volt-free contact, digital output (voltage), analogue output), *To the plant* (dry input, digital input (voltage), analogue input), *Power* (power input, power output), *Other* (comms).
  - **Each form says what it is** in a few words beside its name in the list.
  - **The controller's side beside each,** in the list, under the box and in Design's table: *→ DI*, *→ DO*, *→ AI*, *→ AO*, nothing for power and comms. The words stay from the plant's side, the side its datasheet labels its terminals from, and the only side that always exists: a point to the panel only, or from one plant to another, has no channel.
  - **Under the box,** once one is picked, three lines: what it is; what it does in Simulate (*you click it on and off, or it follows a condition*, or *it's on while…*); and what it needs of the controller (*needs a DI, unless it goes to the panel only*).

  **Looked at and decided against**

  - *Two questions in place of one* (which way, then what), and *a table to pick from* in a window of its own (options B and C of `mockups\point-form-options.svg`).
  - *Switched voltage output* and *Switched voltage input*: plainer, but from no standard. *Power source* and *Power intake*: *source* reads either way round.
  - *Naming the forms from the controller's side.*

  **For whoever builds it.** `POINT_FORMS` in `src/core/model.ts` holds the names and hints. The stored values (`contact`, `powered-out`, `supply-in`…) don't change, only what's shown. The list is a `<select>` in `DesignProps.svelte`; groups are `<optgroup>`s. The channel each needs is `pointType()` in `src/core/design.ts`. The spec's DE-20 table changes with it, and every place that names a form (Design's table, the points schedule, Claude's tools).

- [x] **E27. What each pin of a point does is set, in the point's Properties.** *Built: PR 157.* *Fix and Missing. DE-19, DE-20, SM-17, SM-18. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` items 8b to 8e.*

  **What's wrong.**

  - **What a pin does is guessed.** A contact's common, NO and NC are read from the pin's printed name (C, COM, NO, NC), and anything else falls back to the order: two pins are taken as common and NO. A normally closed contact labelled 11 and 12, as makers label them, simulates as normally open, and nothing says so.
  - **Other points go by order:** the first pin is live and the second the return. A third pin does nothing, yet its box fills in Simulate.
  - None of it can be seen, so none of it is transparent.

  **The rule** (option C of `mockups\pin-roles-options.svg`; worked examples in `mockups\pin-roles-properties.svg`)

  - **Each pin of a point has a role,** picked from a drop-down beside it in the point's Properties, under its *Form*. The form decides what's offered:

    | Form | Roles | In Simulate |
    |---|---|---|
    | Volt-free contact | Common, Normally open, Normally closed | On: Common–NO closes, Common–NC opens. A changeover has all three |
    | Dry input | Input, Common | On while the panel joins its two pins |
    | Digital output (voltage) | Signal, Return | On: a voltage on Signal against Return |
    | Digital input (voltage) | Signal, Return | On while there's a voltage across Signal and Return |
    | Analogue output, analogue input | Signal, Return, Supply | As the digital forms. With a Supply pin, only while the plant is powered: Supply against Return |
    | Power input, power output | Line, Neutral, Earth, or +V, 0V | Line against Neutral, or +V against 0V. Earth is drawn only |
    | Comms | None | Not simulated |

  - **No *Return* pin:** the device's plant common is the return (E14).
  - **Nothing set up, nothing simulated.** A point with no *Signal* pin (or *Line*, or *+V*), or a contact without *Common* and one of NO or NC, does nothing in Simulate. A pin with no role does nothing, and only the pins that carry something fill when the point is on.
  - **What's missing is said in the point's Properties,** in amber under its pins (*+10V has no role: it does nothing in Simulate*), not in Check.
  - **A quick reference sits in Properties.** A *?* beside *Pins* opens it in place, for the form picked: each role it offers and what that role does (*Normally closed: joined to Common while the point is off*), and four lines on how to set a point up (set each pin by hand; a pin with no role does nothing; the Id is what's printed, the role what it does; nothing set up, nothing simulated). *All forms…* opens the whole table. *?* again closes it. Drawn in `mockups\pin-roles-properties.svg`.
  - **The printed name stays the maker's** (11, 12, 14; Y, G, G0; C, NO, NC). It's what's drawn, and the simulator no longer reads it.
  - **The Terminals window is unchanged.** It lays out terminals and groups them; a point is set up in its Properties (v0.5 A67).
  - **Roles are set by hand.** Nothing fills them in: not from the printed name, not from the order. A point's pins start with no role, so whoever sets up the point knows what each pin is doing.
  - **Changing a point's form** keeps the roles the new form also has, and clears the rest, to be set again. Digital input to analogue input keeps *Signal* and *Return*; volt-free contact to digital output clears them all.
  - **Roles go with the points** through Design templates and a module saved as a device. *Generate*'s pattern takes a role for each terminal id of one channel, set by hand once (`I C` as Input, Common), and gives it to every channel it makes. Quick entry gives pins and no roles. Ruled: the roles are still picked by hand, once for each pattern rather than once for each pin. To be tried in testing to see how it works in use.

  **What doesn't change**

  - A point's form, *Signal*, *Goes to*, channel and what it follows.
  - What's printed on the drawing.

  **Existing drawings.** Nothing is owed to them. Their points' pins start with no role and don't simulate until they're set.

  **Looked at and decided against**

  - *A Role column in the Terminals window* (option A): a point's set-up would be in two places.
  - *The printed name as a drop-down of C, NO, NC* (option B): the drawing would print C and NC, not what's on the device.
  - *Reading what a pin does from its order or its name*, as now.
  - *Filling roles in by themselves*, from the name or the order, to be changed if wrong. Set by hand is the transparent way.

  **Wording** (E40, 29 Nov 2026): what this entry calls a point's *pins* the interface calls its *terminals*: the heading in Properties is *Terminals*, with the *?* beside it, and a pin's role is a terminal's role.

  **For whoever builds it**

  - A role is kept per pin on the point (`IoPoint` in `src/core/model.ts`), not on the terminal: the terminal's `id` is the printed name and stays free text.
  - `contactPins()` and `signalPins()` in `src/core/points.ts` are the guessing; they become a lookup of the roles. `compile()` in `src/core/sim.ts` uses them for plant points and module channels.
  - The fill in Simulate (`simPins` in `src/web/components/Canvas.svelte`) fills only the pins with a role that carries the point.
  - The Properties section is in `src/web/components/DesignProps.svelte`. The reference's words for each role sit with the roles, so the list, the reference and the spec can't drift apart. *Generate*'s pattern (`ModulePattern` in `src/core/modules.ts`) gains a role per terminal id.

  **To look at once built**

  - The Condense Pump's safety switch on 11 and 12, set to Common and Normally closed: closed at rest.
  - A changeover on 11, 12, 14.
  - An actuator: G as Supply, Y as Signal, G0 as the plant common, U as a second point.
  - The Fan PCB's *Signal* with +10V given no role: +10V doesn't fill, and Properties says so.

- [x] **E40. A device's pins are called terminals.** *Built: PR 148.* *Fix. Build 0.5.28. Ruled 29 Nov 2026. From `qa.md` item 15.*

  **What's wrong.** Check's finding on a module reads *Module A? (Host) has no pins: Generate… or Pins and points…*. That window has been *Terminals…* since v0.5, and a device's connections are terminals everywhere else on the drawing.

  **The rule.** Wherever the interface says *pins* for a device's connections, it says *terminals*: in Check's findings, in Properties and in hints. The finding reads *Module A? (Host) has no terminals: Generate… or Terminals…*. With E24 a host can have channels and *Generate*, so the advice holds for a host too. *Points* stays as it is.

  This takes in E27: its *Pins* in a point's Properties is *Terminals*.

  **For whoever builds it.** The finding is in `src/core/checks.ts`. The rest is a search of `src/web/components/*.svelte` and `src/core/checks.ts` for *pin* in text shown to the user; names in the code can stay.

- [x] **E41. Signals and protocols are picked from a list, and checked.** *Built: PR 160.* *Tweak and Missing. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 19. Goes with E25 and E30.*

  **What's wrong.** A point's *Signal* and a plant's or network's *Protocol* are type-or-pick boxes, so the same thing is written several ways (`0-10V`, `0–10 V`, `0..10 VDC`) and nothing can be compared.

  **The rule.**

  - **A point's *Signal* is a fixed list for its form.** Drafted as below; the lists are settled when it's built.

    | Form (E25) | Signals |
    |---|---|
    | Volt-free contact, Dry input | Volt-free |
    | Digital input (voltage), Digital output (voltage) | 12 V DC, 24 V DC, 24 V AC, 48 V DC, 110 V AC, 230 V AC |
    | Analogue input | 0–10 V, 2–10 V, 0–5 V, 4–20 mA, 0–20 mA, PT100, PT1000, Ni1000, NTC 10k, NTC 20k |
    | Analogue output | 0–10 V, 2–10 V, 4–20 mA, 0–20 mA, PWM |
    | Power input, Power output | Their *Takes* and *Gives* (E30) |

  - **Check compares the two ends of a signal.** Where a point's output is wired to another's input (a plant's to the controller's, or plant to plant), their signals must match: *U1-28 Speed takes 0–10 V; it's driven by A1 AO3, 4–20 mA.* Said only when both have a signal. Simulate still treats signals as on or off: this is a wiring check, not a simulation.
  - **A plant's and a network's *Protocol* is a fixed list of the common ones,** drafted as BACnet/IP, BACnet MS/TP, Modbus TCP, Modbus RTU, M-Bus, KNX, DALI, LonWorks, OPC UA, MQTT, and *Other…*. *Other…* opens its own text box beside the list for an edge case: the list itself is never typed in.
  - **Check compares plant with its network:** a plant on a network whose protocol differs is a warning. *Other* compares by what's typed.
  - **The voltage suggestions in Design** go with E30, where *Takes* and *Gives* are a number and AC, DC or Either.
  - **The GA scale boxes stay:** they're numbers with suggestions, not names.

  **For whoever builds it.** *Signal* is `ferrule-signals` in `src/web/components/DesignProps.svelte`; *Protocol* is `ferrule-protocols` there and `ferrule-net-protocols` in `src/web/components/NetworkView.svelte`. `Network.protocol` and a plant's `protocol` in `src/core/model.ts` are free text today. The checks go in `src/core/checks.ts`.

  **Ruled 29 Nov 2026 (in the chat).** The analogue lists go by the controller's side, as they're drafted: the *Analogue input* list is what the controller reads (a plant's analogue output, a controller's AI), and the *Analogue output* list what it drives (a plant's analogue input, a controller's AO). A controller's channel has a *Signal* in its Properties, from the lists for the types it takes, so the check has both ends. A power point has no *Signal* until E30 gives it *Takes* and *Gives*.

  **To look at once built.** The Generic Fan Coil Unit's fan speed (0–10 V) on the PCB's 0–10 V output: nothing. One set to 4–20 mA: a warning. A Modbus RTU plant on a BACnet MS/TP network: a warning. *Other* with the same text on both: nothing.

## Simulate

- [x] **E11. Analogue points simulate as present or not.** *Built: PR 162.* *Missing. SM-19, DE-20. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** Analogue points are drawn and scheduled but not simulated, so a signal path can't be proved: a 0–10 V signal from one device into another does nothing, and an analogue point can't be followed.

  **The rule.** No values. A signal is there or it isn't, which is all that's needed to prove its path.

  - **An analogue output** (a signal from the device) behaves as a digital output (voltage) (E25): clicked on and off, or following its conditions.
  - **An analogue input** (a signal to the device) behaves as a digital input (voltage): on when the signal reaches it.
  - Both are offered wherever a point can be picked: *Follows*, and expectations.
  - **The controller's analogue channels too.** An AO is switched on to prove the wiring to a valve or a fan; an AI shows what reaches it.
  - Their terminal boxes fill as any other point's do.

  **What doesn't change**

  - Simulate doesn't read *Signal* (0–10 V, 4–20 mA). E41 makes it a list and has Check compare the two ends of a signal: a wiring check, not a simulation.
  - Check still warns where a conductor joins an analogue point to a digital one (CK-24).
  - Comms points aren't simulated.

  **Goes with E14 and E27.** An analogue signal is often one terminal and a shared common: with no *Return* it's measured against its device's plant common, as a digital point is.

  **For whoever builds it.** `compile()` in `src/core/sim.ts` skips a point where `isAnalogueForm()` is true, and `src/core/points.ts` leaves it out of what a condition can name.

- [x] **E17. Simulate shows current flowing, and a point that's on fills its box in blue.** *Built: PR 163.* *Missing, Fix and Tweak. SM-5, SM-19. Build 0.5.28. Ruled 28 Nov 2026; the blue chosen from the options the same day. From `qa.md` item 11.*

  **What's wrong.**

  - **A red wire says there's voltage on it, not that anything is working.** On the call the wire into the fan's Ctrl terminal was red while the fan's input was off: live, with no return, so nothing flowing. It read as working.
  - **A point that's on fills half its terminal box.** The fill is 1 unit wide in a box 2 wide.
  - **The fill is grey,** which reads as shading and not as on.

  **The rule**

  - **Red stays as it is:** voltage is present.
  - **A wire carrying current shows dashes moving along it,** from the live side round to the return.
  - **A wire carries current when it's on a complete loop:** from a supply, through something that's on, back to that supply's return. A live wire that goes nowhere is red and still.
  - **A point that's on fills its whole terminal box in blue,** with a blue outline. Blue is a colour of its own: red is a live wire, green and red are an expectation met or not, and amber is a point that's been clicked.
  - **An expectation's green or red takes the blue's place,** as it takes the grey's now. The amber outline round a clicked point stays.

  **What doesn't change.** Print and PDF show no simulation state.

  **Looked at and decided against** (`mockups\point-on-options.svg`, where the blue is option D)

  - *Black, with the name in white.*
  - *A heavy outline and a bold name.*
  - *A dot under the box.*

  **For whoever builds it**

  - The simulator already gives which loads are on and which conductors are live or on a return (`live` and `returns` in `SimState`, `src/core/sim.ts`). What's new is which of them lie on a path through a load that's on.
  - The fill is `simPins` in `src/web/components/Canvas.svelte`: across a box it's `w = 1`, where the box is `PLANT.pitch` wide. Its grey is `.sim-pin.on` in the same file.

  **To look at once built**

  - A live wire into an input with no return, beside one with its return wired.
  - A lamp with both sides on 0 V: nothing red, nothing moving.

- [x] **E18. A follow's delay is for coming on, going off, or both.** *Built: PR 163.* *Tweak. SM-17. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** An output that follows a condition after a delay is held back by it both ways. A fan's *Running* set to follow its *Speed* after 0.5 s, for the time it takes to spin up, also stays on for 0.5 s after the speed signal goes.

  **The rule.** A drop-down beside the delay: *Coming on*, *Going off* or *Both*. It starts at *Coming on*.

  **Existing drawings.** Nothing is owed to them. A follow with a delay becomes *Coming on*.

  **For whoever builds it.** `compile()` in `src/core/sim.ts` gives every follower a timer of the mode `on-off`. The modes `on` and `off` are already there. The delay's box is in `src/web/components/DesignProps.svelte`.

- [x] **E19. Check logic and Prove go.** *Built: PR 161.* *Tweak. SM-29 to SM-32, DE-74, DE-79, DE-80, CK-35. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** Found on the Generic Fan Coil Unit project, on the call:

  - **A false pass.** With the fan's interlock bypassed by a wire on purpose, *Check logic* read *Every expectation held, no shorts, no chatter.* Operated by hand, the same circuit broke the expectation and was ringed red.
  - ***Prove* read *Never on: is it powered?*** for a point that had just been watched coming on by hand.

  **Traced on the project as it ended the call.** Both come from one thing: the search presses and releases a push button in an instant, with no time passing while it's down. *Running* follows the fan's speed after 0.5 s, and the fan only has its speed signal while the run button is held. So *Running* is off in every state the search can reach. It tried 6 states and found nothing wrong, and found nothing again with the interlock bypassed by a wire, as on the call. By hand on that bypassed copy: button held, safety switch tripped, and *Running* stays on.

  A checker that passes a broken interlock is worse than none, because people stop testing when they see a pass. Making it right for every case (delays, buttons that have to be held, outputs that follow) would be more work than the simulator it sits on. Stepping through a panel by hand is easy for an engineer, and it's what found the fault here.

  **What goes**

  - *Check logic* in Simulate, with *Replay* and *Also try opening isolators and breakers*.
  - *Prove* in a point's Properties and *Prove all* in To draw.
  - An interlock's state: proved, fails, never on, not proved yet.
  - Check's findings on an interlock's proving (CK-35): fails, never on, not proved yet, too many sequences.
  - The `check_logic` tool Claude is given.

  **What stays**

  - **Expectations,** judged live as the panel is operated (SM-25 to SM-28).
  - **Interlocks,** as the quick way to write a *never* on a point (DE-75 to DE-78).
  - **The red rings** round what's named when a *never* comes true, and the green or red on an input that has an expectation.

  **Check still warns when an expectation names a point that isn't drawn.** *Ruled 29 Nov 2026, from `qa.md` item 13; to be looked at again in v0.6 testing.* It's the one part of CK-35 that isn't about proving: Simulate can't judge an expectation on a point that's on no sheet, so it never comes true or false and nothing says why. It now covers every expectation, not only interlocks, as an interlock is only the quick way to write a *never*: *Never U1-28 Running on while U1-21 Safety Switch on: U1-21 Safety Switch isn't on any sheet.* A warning, with *Show* opening the expectation.

  **For whoever builds it**

  - The search is `search()` and what it calls in `src/core/sim.ts`. `judge()` is the live judging and stays.
  - `interlockStatus()` in `src/core/interlocks.ts`, and `proofs` and `proveInterlocks()` in `src/web/editor.svelte.ts`.
  - `SimPanel.svelte`, `DesignProps.svelte` (the state line and *Prove*), `ToDrawView.svelte`, `src/core/checks.ts`, and `check_logic` in `src/server/mcp-tools.ts`.
  - The wording on *+ Interlock* and on *Expectations…* that says it's proved, or checked by Check logic.
  - The not-drawn test is `pointDrawn()`, used in `interlockStatus()` today; it moves to a finding in `src/core/checks.ts` over every expectation.

## Check and schedules

- [x] **E21. Check's *Show* opens the workbench the finding is in.** *Built: PR 148.* *Fix. DR-88, and Check's *Show*. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** In Design, *Check* lists *Sheet 1: earth isn't connected* with *Show*. Pressing it closes the window and leaves Design's Plant view open. The sheet is opened and the part selected behind it, but the workbench never changes.

  **The rule.** *Show* always opens the workbench the finding belongs to and goes to the item, whichever workbench it's pressed from: a part or wire in Draft, an annotation in Annotate, a GA item in Layout, plant or a point in Design, a device in Design's Devices view.

  **For whoever builds it.** `goTo()` in `src/web/editor.svelte.ts` sets the sheet, the selection and the highlight, and not `mode`. It's what `ChecksDialog.svelte` calls for a finding on the drawing, and what every *Go to* and *Show* link calls.

- [x] **E30. Supplies and devices check each other.** *Built: PR 164.* *Tweak, Fix and Missing. CK-15 to CK-19. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` items 10 and 18. Goes with E29.*

  **What's wrong.**

  - *Takes* and *Gives* start at *V DC*, so a voltage typed without touching the drop-down is DC: the Generic Fan Coil Unit's EMI filter (U1-9) takes 230 V DC, and Check says so.
  - CK-15 compares a device's *Takes* with an Incoming supply's or a transformer's *Gives*. A drawing with neither is never checked.
  - Nothing checks what a transformer's or power supply's output is wired to.
  - *A wire joins supplies* reports a bonded 0V the same as 230 V wired onto a 24 V rail, and misses a join made through a fuse.

  **What it's for.** Sanity-checking the hardware: the right transformer, the right coil and sensor voltages, and no supply wired into another. Each check speaks only once what it needs is filled in, so a quick mock-up panel stays quiet and a full design is checked properly.

  **What's filled in**

  | Where | What | |
  |---|---|---|
  | A supply (E29) | Voltage and system | Always |
  | A device | *Takes*: a voltage, and *AC*, *DC* or *Either* | When it's known |
  | A transformer's or power supply's device, or a plant item with a power output | *Gives*: a voltage, and *AC* or *DC* | When it's known |
  | A device | *Draw (VA)*; and *Rating (VA)* and *Efficiency* where it gives | When it's known |
  | The Incoming supply part | The supply it brings in (E29) | Always |

  - **AC or DC starts with nothing picked,** on *Takes* and on *Gives*. *Either* is for a device that runs on both. A voltage with nothing picked is kept, shown in amber in Devices, and left out of every check until AC or DC is picked.

  **What's checked**

  | Check | What it says | Speaks when |
  |---|---|---|
  | **Load against its supply** (CK-15) | *K1 takes 24 V AC; it's fed from Mains, 230 V AC.* A coil, lamp, plant's power input (E25), transformer primary or power supply input, against the supply it's fed from, every switch closed. *Either* matches AC and DC. Across a line and Neutral of a three-phase supply it's the voltage between lines over √3 (E29) | The device has *Takes* |
  | **Source against what it feeds** (new) | *T1 gives 24 V AC; its output is wired to Mains, 230 V AC.* A transformer's or power supply's output, against each supply it reaches, every switch closed. The Incoming supply needs none: it picks its supply | The device has *Gives* |
  | **Supplies joined** (*a wire joins supplies*, sharpened) | *Mains L is joined to Controls CCT* as an error, where a feed of one supply is joined to any conductor of another by wires, terminals, blocks, links, fuses or MCBs. Two returns joined (0V to 0V, N to 0V) is bonding and says nothing. A join made through a contact, button, selector or isolator is Simulate's, as a short | Always |
  | **Return to another supply** (new, on trial) | *K1 is fed from Controls CCT and returns to Mains N.* A load with one end on a supply's feed and the other on a different supply's return, every switch closed. Returns bonded by a wire are one, so a bonded 0V says nothing. Simulate doesn't change: it still lights the load. To be judged in testing, kept or dropped on what it reports | The load is fed from a supply |
  | **Loads that don't say** (CK-16) | An info, as now: *n loads don't say what supply they take* | As now |
  | **Nothing supplies it** (CK-17) | As now | As now |
  | **Over its rating** (CK-18) | As now: a supply's worst case against its rating, a transformer's load passed to its primary through its efficiency | A rating is set |
  | **No device yet** (CK-19) | As now | As now |

  **What doesn't change.** The wiring checks: a dry input on a live conductor (CK-23), analogue joined to digital (CK-24). Simulate's load figures (SM-22, SM-24).

  **Looked at and decided against**

  - *Taking the voltage comparison out of Check* (`qa.md` item 18, option A). Filling in voltages is the point: a panel designed for DC with a sensor that needs AC is a real fault, and it's what the check catches.
  - *Moving CK-18 and CK-19 to Simulate only, or CK-19 to an info.* They can be ignored, and on a complex panel they catch real issues.
  - *Not keeping a voltage until AC or DC is picked* (item 10's first proposal). Losing what was typed is worse than an amber box.

  **For whoever builds it**

  - *Takes* and *Gives* in `src/web/components/DeviceProps.svelte` (`dev.takes?.kind ?? "dc"` and `dev.gives ... : "dc"` are the defaults). `Takes` in `src/core/devices.ts` gains an unset kind, and `Gives` an unset AC or DC.
  - `supplyChecks()` in `src/core/supplies.ts` reads each load's supply from E29's supplies, not from `elementGives()`; the source check and the return check are new beside it. `supplyJoinChecks()` in `src/core/checks.ts` follows fuses and MCBs, and tells feeds from returns.
  - `supplyLoads()` in `src/core/supplyload.ts` and CK-18 are unchanged but for reading supplies from E29.

  **To look at once built**

  - The Generic Fan Coil Unit: U1-9's *Takes* set to 230 V AC, no warning; left at 230 with nothing picked, amber in Devices and no warning.
  - A 24 V AC coil on CCT: nothing. Moved onto L: a warning.
  - A transformer, *Takes* 230 V AC, *Gives* 24 V AC, its output wired through a fuse to CCT: nothing. *Gives* changed to 24 V DC: a warning.
  - A wire from L to the CCT rail, and one through a fuse: an error each. A wire from the Controls 0V to a 24 V DC supply's 0V: nothing.
  - A changeover contact choosing Pos1 CCT or Pos2 CCT: no *supplies joined*.
  - A small mock-up with no *Takes*, *Gives* or ratings: only CK-16's info and CK-19.
  - A coil from CCT back to N: *return to another supply*. The Controls 0V bonded to N by a wire: nothing.
  - The amber on an unfinished *Takes* or *Gives* reads as a notice on a form, not a finding: Check is where faults are reported.

- [x] **E31. Check shows a count on its button, and the Checks window filters by kind.** *Built: PR 150.* *Missing. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** Check says nothing until it's opened, so there's no telling whether there's anything to look at. In the window, every finding is in one list: on a full design the errors are lost among the warnings and info, and the line at the top counts errors and warnings but not info.

  **The rule.** Drawn in `mockups\check-count-and-filter.svg`.

  - **The Check button carries a count** on its corner: errors and warnings together, not info. Red when there's an error, amber when there are only warnings, no count when there's only info or nothing. Over 99 shows *99+*. Hovering it says *2 errors, 1 warning, 3 info*.
  - **It's worked out a moment after an edit,** when editing pauses, not on every keystroke, so a large project doesn't slow drawing down.
  - **The Checks window opens with a row of counts:** *All*, *Errors*, *Warnings*, *Info*, each with its number. It replaces today's *2 errors, 5 warnings* line.
  - **The row is the filter.** Clicking one shows only that kind, with *Showing 4 of 9* beside it; *All* shows everything. One at a time. A kind with none is shown at 0, greyed, and can't be picked. It starts on *All* each time the window opens.
  - It stays quiet: a count, and nothing else, until Check is opened.

  **What doesn't change.** The findings, their order, *Show* (E21) and *Confirm by hand*.

  **For whoever builds it**

  - `src/web/components/ChecksDialog.svelte` works out the findings only while it's open (`checkProject()`). They move to the editor, worked out after a pause in editing, and are read by both the window and the button.
  - The button is the `LabelButton` labelled *Check* in `src/web/components/EditorView.svelte`, once for each workbench. It gains a count.

  **To look at once built**

  - A drawing with no findings: no count. Only info: no count.
  - Drawing quickly on a large project: no lag, and the count catches up when drawing stops.
  - *Errors* picked, the error fixed: the list empties and *Errors* greys at 0.

- [x] **E33. Markers open with duplicates grouped.** *Built: PR 148.* *Tweak. SC-5. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** *Markers* opens as one row per wire end (95 on the Generic Fan Coil Unit). What's ordered from a marker supplier is each marker once with a count (18).

  **The rule.** *Group duplicates* starts ticked. Unticked, it's one row per wire end, as now, for finding where a marker goes. Its CSV follows the tick, as now.

  **For whoever builds it.** `grouped` in `src/web/components/SchedulesDialog.svelte` starts `true`.

- [x] **E43. Field cables lists cables.** *Built: PR 165.* *Fix. SC-4. Build 0.5.29. Ruled 29 Nov 2026, for review once built. From `qa.md` item 21.*

  **What's wrong.** Found on the Generic Fan Coil Unit project. The tab says 27 field cables: it's one row per wire landing on a plant view, so it counts cores, not cables. It counts plant in the panel (the EMI filter and the Fan PCB are 15 of the 27), lists the EMI filter's earth twice, and shows a core that ends at a link end as going to `link:1`. The project has two field devices: the condense pump with 4 cores and the fan with 8.

  **The rule.**

  - **One row per cable,** field plant only (not plant in the panel, not a controller's module), with its cores under it: core, plant terminal, panel end, wire. The tab counts cables. *Cores per device* folds into it.
  - **A device's cores are split by band** (E29): low-voltage cores in one cable, extra-low in another, as they're kept apart in practice. Earth goes with the low-voltage cable, or with the only cable when there's one. A core on no supply (a 0–10 V signal) counts as extra-low.
  - **A core's panel end is its real end,** followed through link ends, as IO points already is (SC-6). A core is listed once however many wires make it up.
  - On the Generic Fan Coil Unit: the fan, a 3-core power cable (L, N, E) and a 5-core control cable; the pump, a 2-core power cable (L, N) and a 2-core cable for its safety switch on CCT. Four cables.

  **For whoever builds it.** `cableSchedule()` and `coresPerDevice()` in `src/core/schedules.ts`; `cableSchedule()` works from segments, and wants conductors, as `wiredTo()` does. The tab is in `src/web/components/SchedulesDialog.svelte`. SC-4 in the specification.

  **To look at once built.** The Generic Fan Coil Unit: four cables, as above. A field device with only extra-low cores: one cable. To be reviewed once it's in use.

- [x] **E44. Plant points says what the wiring does, not how it's drawn.** *Built: PR 165.* *Fix. SC-7. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 22.*

  **What's wrong.** *Wired to* lists link ends, from both sides: the condense pump's safety switch reads *via link 1-24 → 3-7, CCT 4, via link 3-7 → 1-24, via link 1-25 → 3-7, via link 3-7 → 1-25, K2-7:A1*. Link ends are for drafting; a panel has none. The schedule is printed for building and as a quick reference.

  **The rule.** *Wired to* lists what each terminal is wired to in the panel, by terminal, as the physical wiring results: *C → CCT 4 · NC → K2-7:A1*. Link ends and tees are left out, as IO points already leaves them (SC-6).

  **For whoever builds it.** `wiredTo()` in `src/core/schedules.ts` already follows the conductor to its real ends; its `link` branch goes, and the ends are grouped by terminal. SC-7 in the specification.

  **To look at once built.** The Generic Fan Coil Unit's safety switch, as above; the Fan PCB's relay: *C → CCT 4 · NO → P2-31:+V*.

- [x] **E45. The points schedule is a tab in Schedules.** *Built: PR 165.* *Tweak. DE-81, SC-1. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 27.*

  **What's wrong.** Design's *Export points schedule* downloads a CSV straight away, with nothing seen first. Every other schedule is shown as a table, with *Download CSV* beside it.

  **The rule.**

  - **Schedules gets a *Points* tab:** the points schedule as the export has it today, by system, with its channel and how it's wired, unallocated points too. Its CSV is downloaded from the tab, named as now.
  - **Design's button is *Points schedule*** and opens Schedules on that tab.
  - **Every schedule stays.** *Points* (by system), *IO points* (each controller's) and *Plant points* (each plant's, with what it's wired to) each give their own view of the points: cheap, out of the way until opened, and each says something the others don't.

  **For whoever builds it.** `exportPoints()` in `src/web/components/EditorView.svelte` gives way to opening Schedules on the new tab; `pointsSchedule()` and `POINTS_COLS` in `src/core/schedules.ts` stay. The tab is in `src/web/components/SchedulesDialog.svelte`. DE-81 and SC-1 in the specification.

## Interface

- [x] **E20. Keys 1 to 6 pick a part.** *Built: PR 150.* *Missing. The shortcuts, WN-13, WN-23. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** A part is picked from the list with the mouse every time. There's no key for a contact.

  **The rule**

  - **Keys `1` to `6` pick a part or tool** from the list of the workbench that's open, ready to place.
  - **They're set in Settings,** with a column for each workbench that has a list: Draft, Annotate and Layout.
  - **They start as the first six in each list,** top down, so it's plain from the first look that they exist:

    | Key | Draft | Annotate | Layout |
    |---|---|---|---|
    | `1` | Contact | Section | DIN rail |
    | `2` | Push button | Revision cloud | Trunking |
    | `3` | Selector | Text | Dimension |
    | `4` | Isolator / MCB / contactor | Box | Label plate |
    | `5` | Fuse | Arrow | Device |
    | `6` | Coil | Highlight | Detail |

  - **Each of them shows its number beside it in the list.**
  - **They're kept for this browser,** with the other settings (WN-23), not in the project.
  - They don't act while typing in a box or a window (WN-13).

  **Looked at and decided against.** *A hotbar along the bottom of the drawing,* with parts dropped onto it. Over the top: a key and a number in the list do the same.

  **For whoever builds it.** No number key is used today. Draft's and Annotate's lists are `src/web/components/Palette.svelte`; Layout's is `TOOLS` in `GaPanel.svelte`. Annotate's six are as read out on the call: check them against the list as it's drawn.

- [x] **E22. Dark interface: the tab that brings the browser back.** *Built: PR 148.* *Fix. WN-21. Build 0.5.28. Ruled 28 Nov 2026.*

  **What's wrong.** With the browser folded away, the tab that brings it back is drawn in the light interface's colours when the interface is dark.

  **For whoever builds it.** `.tab` in `src/web/components/Browser.svelte` has its colours written in.

- [x] **E34. Dark interface: four places stay light or glow.** *Built: PR 148.* *Fix. WN-21. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** Found sweeping every window, workbench, menu and prompt in the dark interface on the Generic Fan Coil Unit. Everything else turns dark as it should.

  - **A tile's bar stays light,** the strip above the sheet with its name, *split right*, *split down* and *close*: pale grey, and pale blue on the active tile. The dark rule turns `.split > .bar` dark, which is the bar between split tiles, and misses the bar on each tile (`.tile > .bar`).
  - **The Table window's contents are light.** `.table-view` is turned dark by itself so it's dark when docked in a tile; inside a window, which is turned dark too, it's turned back again.
  - **A light band runs down the Browser's right edge.** Its shadow, turned over with the rest, glows instead of shading.
  - **A docked window goes light,** all of it: Schedules docked beside the sheet is white. Docked, a window is drawn in `.docked`, which the dark rule doesn't name; floating it's `.window`, which it does. Found by the user.

  **The rule.** All four are dark like the rest: a docked window as dark as the same window floating; the tile's bar dark grey, the active one marked as every active thing is in the dark interface; the Table dark whether it's floating or docked; the Browser's edge with no glow.

  **For whoever builds it.** The rules under *Dark interface* in `src/web/style.css`: add `.tile > .bar` and `.docked` (`src/web/components/Modal.svelte` draws a docked window in it); turn `.table-view` dark only where it isn't inside something already turned (`.window`, `.float`, `.docked`); drop or reverse the Browser's shadow in the dark interface.

  **To look at once built.** Split right and down: every bar dark. Every window docked, Schedules and the Table first. The Table floating, then docked. The Browser's edge against the desk and against the paper.

- [x] **E35. Dock guides: a window docks only where it's dropped on a target.** *Built: PR 149.* *Tweak. WN-18. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 23.*

  **What's wrong.** A window dragged within 80 px of any tile's edge (a quarter of a small tile) docks there when let go, which is easy to do when only moving it out of the way.

  **The rule.** As in Visual Studio.

  - **While a window is dragged over a tile,** four small targets show in the tile's middle: left, right, top and bottom of a centre mark. They show only while dragging.
  - **Over a target,** the half of the tile the window would take is shaded, as the tile is lit today.
  - **Dropped on a target it docks** there, splitting the tile on that side. **Dropped anywhere else it only moves.** A tile's edge no longer docks by itself.
  - `Esc` while dragging still cancels the drag (WN-12).
  - A window pulled out of a tile is being dragged as it comes out (E37), so it can go straight onto another tile's target.

  **Looked at and decided against.** *Halving the edge band to 40 px:* still docks by nearness, only less often.

  **For whoever builds it.** `zoneAt()` and `DOCK_BAND` in `src/web/tiles.ts` give way to a hit test on the targets. `move()` in `src/web/components/Modal.svelte` sets `docking.hint` from it. The targets are drawn with the hint, in `src/web/components/Tiles.svelte`. WN-18 in the specification.

  **To look at once built.** A window moved across a tile's edge and let go: it only moves. Dropped on each target: it docks on that side. Two tiles split: each has its own targets. A small tile: the targets still fit.

- [x] **E36. The top bars fit a narrow window.** *Built: PR 149.* *Fix. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 24.*

  **What's wrong.** The bars scroll sideways instead of fitting, and nothing shows there's more. At 1000 px wide row one loses *Project…*, save as, PDF, print, help, settings and the save state off the right, and row two loses *Templates*, *Plant*, *Distribution* and *Table*. The bar also shows the file's name before the title, so the name is said twice when they're the same: *Generic Fan Coil Unit Generic Fan Coil Unit*.

  **The rule.**

  - **The bar shows the project's title only.** The file's name isn't shown: it matters on the project list, not here. A project with no title yet shows its file's name in its place.
  - **Row one fits by stages.** The title shortens first, to *Generic Fa…*, with the whole of it on hover. Then the workbench buttons go to icons only, whatever *Buttons* is set to, and get their names back when there's room.
  - ***Project…* is an icon button,** like save as, PDF and print, named on hover.
  - **Row two wraps** onto another line, keeping its names, so *Buttons: Labels* still shows labels.
  - Hovering an icon-only button names it.

  **For whoever builds it.** `header`, `.row` and `.row.two` in `src/web/components/EditorView.svelte`: `.row` scrolls (`overflow-x: auto`); row two wraps instead, and row one measures itself to know when to drop the workbench buttons' names. The title is the `strong.title` beside the projects button; its `.sub` (the title beside the file's name) goes. *Project…* is a `LabelButton`; it becomes a `button.icon`.

  **To look at once built.** 1440, 1200, 1000 and 800 px wide, on each workbench: nothing off-screen. *Buttons* set to Labels, Both and Icons at each width. A project with no title.

- [x] **E37. A docked window comes out of its tile as soon as it's dragged.** *Built: PR 149.* *Tweak. WN-18. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** Dragging a docked window's tile bar shows nothing until the pointer is let go, and only then does the window float, where the pointer was. There's no sign it's coming out until it has.

  **The rule.** Once the bar is dragged a few pixels the window comes out of the tile and follows the pointer as a floating window, its title bar under the pointer, the tile closing behind it. From there it's an ordinary window drag: dropped on a dock guide (E35) it docks, anywhere else it floats there. `Esc` puts it back in its tile.

  **For whoever builds it.** The tile bar's `onpointerdown`, `onpointermove` and `onpointerup` in `src/web/components/Tiles.svelte` (`pulling`) undock on release, with `floatNextAt()` and `editor.undockWindow()`. They undock on the first movement past a small threshold and hand the drag to the window in `src/web/components/Modal.svelte`, which keeps it until it's let go.

  **To look at once built.** Pull a docked window out slowly: it comes out at once and follows. Pull it straight onto another tile's guide. Pull it out and press `Esc`.

- [x] **E38. A narrow window lays itself out to fit.** *Built: PR 149.* *Fix. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** Docked in a narrow tile, a window's rows of tabs and buttons don't fit and go off the side on a scroll bar: Schedules' tabs squeeze to two lines each and run off the right.

  **The rule.**

  - **A row of tabs or buttons in a window wraps** onto as many lines as it needs, each keeping its name on one line.
  - **Very narrow,** where wrapping would leave one per line anyway, tabs stand in one column, full width.
  - A table that's wider than the window still scrolls sideways: its columns are its content.

  **For whoever builds it.** `.tabs` in `src/web/components/SchedulesDialog.svelte` is `display: flex` without wrapping; every window's tab and button rows want the same rule, so it belongs with the window's own styles in `src/web/components/Modal.svelte` or `src/web/style.css`.

  **To look at once built.** Every window docked in a tile a third of the screen wide, and in one a sixth wide: every tab and button on screen. Schedules first.

- [x] **E39. The Browser is as tall as what's in it.** *Built: PR 148.* *Tweak. Build 0.5.29. Ruled 29 Nov 2026.*

  **What's wrong.** The Browser always runs to the bottom of the tile, so with its sections folded, or with few parts on Annotate or Simulate, it's mostly empty and covers the drawing for nothing.

  **The rule.** Its height follows what it holds: folding *Sheets* or *Parts* shortens it. It never runs past the bottom of the tile: beyond that, as now, its list scrolls inside it.

  **For whoever builds it.** `.browser` in `src/web/components/Browser.svelte` is `position: absolute` with `top: 8px` and `bottom: 8px`. `bottom` goes, and a `max-height` of the tile less 16 px takes its place, so the list still scrolls when it's long.

  **To look at once built.** Draft with both sections open: as now. *Parts* folded: the Browser ends under *Sheets*. A tile shorter than its contents: the list scrolls.

- [x] **E42. The paper's colour on screen is a setting.** *Built: PR 150.* *Missing. WN-21. Build 0.5.29. Ruled 29 Nov 2026. From `qa.md` item 20.*

  **What's wrong.** In the dark interface the sheet is the only bright thing on the screen, and too bright to look at for long. Its colour is fixed (`#faf8f3`).

  **The rule.**

  - ***Paper* in Settings,** with presets: *White*, *Warm* (today's, the default), *Soft*, *Grey*, *Dim*; and *Custom*, with a hex box.
  - **For the screen only.** Print and PDF stay white.
  - **One setting for both interfaces.**
  - **A custom colour is used as it's typed.** How dark is the user's choice: nothing refuses it. The presets are chosen so black lines and dark cores stay easy to read on each.
  - E8's edge on a white core shows on every preset.

  **For whoever builds it.** `--paper` on `.canvas` in `src/web/components/Canvas.svelte`, also read by `src/web/components/Sheet.svelte` and `src/web/components/Atlas.svelte`. Settings are in `src/web/settings.svelte.ts` and `src/web/components/SettingsDialog.svelte`.

  **To look at once built.** Each preset, in both interfaces, with *Colour check* on: white, black and brown cores readable. A PDF exported with *Dim* set: white paper.

## Projects

- [x] **E12. A new project keeps its latest 3 backups.** *Built: PR 148.* *Tweak. PR-8. Build 0.5.28. Ruled 28 Nov 2026.*

  **The rule.** A new project starts at a copy every 30 minutes, keeping the latest 3, where it was 10. It's still set per project under *Project…*. Projects that exist keep what they have.

  **For whoever builds it.** `DEFAULT_BACKUPS` in `src/core/model.ts`.

- [x] **E23. A project's row shows its first sheet and its details, with one menu button.** *Built: PR 150.* *Tweak. ST-8. Build 0.5.28. Ruled 28 Nov 2026. From `qa.md` item 6.*

  **What's wrong.** Each project in the list has five buttons down its side (*Duplicate…*, *Rename…*, *Backups…*, *Remove from list*, *Delete*). They make the row taller than its text, and they're rarely needed: a project is opened by clicking it.

  **The rule.** Option A of `mockups\project-list-row-options.svg`.

  - **A small picture of sheet 1** on the left.
  - **The project's name, larger.**
  - **Two lines of details:** its panel name and client; then its latest revision, how many sheets, and when it was saved.
  - **One `⋯` button** on the right, always there, opening a menu of the five actions. *Delete* stays red. *Remove from list* is there only where it is now.
  - **The file's path leaves the row.** It's the row's tooltip, as it already is.
  - Every row is the same height.

  **What doesn't change**

  - Clicking the row opens the project.
  - What each action does, and the question *Duplicate…* and *Rename…* ask.
  - A file that can't be opened: its row says why, as now.

  **Looked at and decided against**

  - *Buttons that show only on the row the pointer is over.* Nothing to see until the pointer is there, and nothing at all on a touch screen.
  - *Tiles.* Fewer projects fit on a screen.

  **For whoever builds it.** The list is `src/web/components/Picker.svelte`. For each project it's given a name, title, sheet count, saved time and path. The client, panel name, latest revision and a picture of sheet 1 have to be read from each file.

  **To look at once built**

  - A project with no revision, and one with an empty first sheet.
  - A long name and a long client on a narrow window.
