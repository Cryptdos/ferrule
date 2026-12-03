# Ferrule v0.8: the plan for round one

v0.8 is built in two rounds (ruled 1 December 2026; `enhancements-v0.8.md`, *The order it's built in*). **This plan is round one only:** the 24 fixes and tweaks found testing build 0.7.19. Round two, the 12 new features, has no plan yet and nothing of it is built here.

Round one runs straight through, with no stop inside it. It ends with a build that has the three examples on the project list, and then it stops for as long as the user's testing takes. The reason for the order: basic drafting has a lot of friction at 0.7.19, and it's to be made very stable before anything new goes on top.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 rewrites it for v0.8.
2. `docs/enhancements-v0.8.md`: the list, 37 entries. Read its head (the lock, the two rounds) and the 24 round-one entries. Each has *What's wrong*, what's wanted, *For whoever builds it* and *To look at once built*.
3. `docs/functional-specification.md`: what build 0.7.19 does, as numbered statements.
4. The pictures the round-one entries name, in `docs/mockups/`: `door-plates.png` (E1, E5) and `fused-terminals.png` (E27, option B). They're sketches in a stand-in font: read them for layout and sizes, not lettering.
5. The screenshots the entries name, in `C:\Temp\eCAD\v0.8.0 Notes\qa_pics\`. They show the fault each entry is about. Stage them to look at; they never come into the repo.

**Each entry names where its code is, as read at 0.7.19.** Those were checked against the source when the entry was written, but they're pointers, not a design. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan. Where an entry and its picture disagree, the entry wins.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user, not into the build.
- **Round one is these 24 and nothing else:** E1, E5, E8, E9, E10, E11, E13, E14, E15, E16, E17, E24, E25, E26, E27, E28, E29, E30, E31, E32, E33, E35, E36, E37.
- **Round two isn't built, in whole or in part:** E2, E4, E6, E7, E12, E18, E19, E20, E21, E22, E23, E34. Where a round-one entry names one of them (E1 and E5 *go with* E4; E1's picture is shared with E23), build the round-one entry by itself and leave what belongs to the other.
- **E3 is struck through** and isn't built, nor anything under *Looked at and left as they are*.
- **The feature list is locked.** Nothing is added to v0.8 but fixes for what testing finds, and those only as entries the user has logged in the list (E38 on). A new feature or a wider entry waits for v0.9.
- **A fix logged while the round runs** (a new entry in the folder's `enhancements.md`, marked for round one) is built in the step it belongs to, or in step 5 if that step has merged. Note it in §6.
- **One place for each thing.** A value set in two places, or a button doing what another does, is a fault in the step.
- **Plant and modules share code** wherever an entry covers both (E24 says so; the same holds for E15, E25 and E31). They drifted apart once and v0.7 E19 brought them back.
- **No backwards compatibility.** A step that changes what a file holds moves `FORMAT_VERSION` on and rebuilds the examples.
- **The specification moves with the code,** in the same PR: each statement an entry changes is rewritten to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section.
- **Standards named in the list are the user's references.** Never write that Ferrule complies with one.

## 3. The order of work

Six steps after step 0.

| Step | Entries | What it is |
|---|---|---|
| 0 | | Set up: the list, this plan and round one's pictures into the repo; `CLAUDE.md` rewritten for v0.8 |
| 1 | E10, E11, E14, E28, E30, E37 | Fixes that move nothing on a printed sheet |
| 2 | E8, E9, E13, E15, E25, E24 | Marks and plant views |
| 3 | E31, then E32 | The Terminals window |
| 4 | E16 with E29; E33 with E35; E36, E26, E27 | Wires, link ends and names on the sheet |
| 5 | E1, E5 | Label plates and door legends |
| 6 | E17 | The three examples on the project list; **the build; stop** |

## 4. Each step

**Step 0. Set up.**
- Copy into the repo: `enhancements.md` as `docs/enhancements-v0.8.md`; this plan as `docs/design-v0.8.md`; `mockups\door-plates.*` and `mockups\fused-terminals.*` into `docs/mockups/`. Look at each picture before it goes in: if anything reads as a real job's, redraw that text as a generic one in its `.svg`.
- Copy the other way: `docs/functional-specification.md` into the folder as `functional-specification.md`, so the copy synced after each PR is there from the start.
- Not into the repo: `review.md`, `qa.md`, `test-workbench.md`, `kickoff-v0.8.md`, `serial-footer-test.pdf`, anything in `qa_pics\`, every other picture in `mockups\` (they're round two's and come in with its plan), or anything in `..\v0.9.0 Notes\`.
- Rewrite `CLAUDE.md` for v0.8. It keeps the rules and the checking notes it has, and changes: this plan and list; the folder `C:\Temp\eCAD\v0.8.0 Notes\`; versions `0.8.<n>`; the lock; the two rounds, with §7 of this plan copied in so round two's stops aren't lost; no stop inside round one; the fixtures as they stand (CP-01, DB-01, CP-02 and BMS-01).
- The version moves to `0.8.0` in this PR.

**Step 1. Fixes that move nothing on a printed sheet.** Each is small and separate.
- E28 is a bug in `flowOnPage`: build the entry's case (two lamps' returns and a meter's *Through* point on one neutral) as a test, and check CP-01's 0 V with several coils on.
- E30 changes what Align lines up. Check the six ways on a contact over a coil, and **a plant view among them:** it lines up by its terminals' edge and not its outline. If that reads badly, note it in §6 for the user; build it as ruled.
- E37 is a rounding in `updateElement`. E11 takes Help out. E14 takes datasheets out of the library. E10 is one function.

**Step 2. Marks and plant views.** Things on a view move here.
- **Before changing anything, take print pictures of every sheet of CP-01, DB-01, CP-02 and BMS-01.** After the step, compare: a sheet may differ only where one of this step's entries says it should.
- E8, E9 and E13 together: every mark has an outline, and the outline is what's backed in white.
- E15 is a choice per terminal id where it was one flag a view. The box heights don't change.
- E25 before E24. E25 limits a view's groups to one side or two opposite sides: check the examples' build scripts for a view that mixes sides that meet, and redraw any that does. E24 greys a terminal or channel that's shown on another view, with *Go to*: one piece of code for the plant list and the module list.

**Step 3. The Terminals window.**
- E31 first. It's the largest entry of the round: a typed number in use swaps; *Clear all numbers* and *Auto number*; a port holds no number. **A terminal can have no number for the first time,** so everything that reads one has to cope: views, schedules, the wire check, Renumber, quick entry, Check. Move `FORMAT_VERSION` on if the file changes. Give it its own PR.
- E32 after it: a refused edit puts its field back. Try it with something E31 still refuses (letters in *Number*). Look for the same fault in other typed fields and fix those found.

**Step 4. Wires, link ends and names on the sheet.** Things on a sheet move here too.
- **Take the print pictures again before this step,** and compare after, as in step 2.
- E16 with E29, in one PR: both change how colour spreads (`recolourFromBars` and the fill when a leg is drawn). A field wire takes no colour and passes none on; an Incoming supply's arrow passes on its conductor's colour, and the leg on the arrow is coloured, the one exception to E16.
- E33 with E35, in one PR: both redraw the link end's texts. E35's block: a label at 1.8 mm; with no label, the end's own place at 2.5 mm over its partner's bracket; every line centred on the others, wrapped lines too, on vertical and horizontal ends alike. E33's wire label reads bottom-up alongside a vertical end.
- E36 (a block's or rail's name), E26 (the lamp's colour label) and E27 (the fused terminal's fuse, option B) are each one change in `symbols.ts`.

**Step 5. Label plates and door legends.**
- E1: every plate is tagged LP1, LP2…, counting on and never reused; where a plate's text won't fit a view, its tag is printed in its place. The file gains the highest number used: move `FORMAT_VERSION` on. The schedule and its export are E4, round two.
- E5: a door device's *Legend* is Below, Above, Left or Right, and the hole doesn't move.

**Step 6. The examples, and the build.**
- E17: CP-01, DB-01 and CP-02 each on the project list's example line. They're in the repo already (`src/bench/`, `scripts/build-*.ts`); rebuild them with everything round one changed, and check each opens, prints every sheet, and that Check finds only what its benchmark lists.
- **Make the build** (the publish job), and check the three examples add and open in the built exe.
- **Stop, push-notify the user with the release's link, and send the report** (§5 and §6, each step's PRs, anything left unticked and why). Round one is done. Nothing of round two starts without the user's word and its own plan.

## 5. Built as ruled, to be judged in testing

Calls made while the entries were written up that the user hasn't ruled on. Build them as the entry has them; they're judged at the stop.

- ~~**E31:**~~ ruled as written by the user at the kickoff, 1 Dec 2026: a port can't be given a number any more; a terminal with no number shows a dash, prints none and is an error in Check; *Auto number* changes nothing and says so where it would reach a number in use.
- **E30:** a plant view aligns by its terminals' edge.
- **E32:** which other typed fields were found with the same fault.

Point 45 in the user's `review.md` (DB-01 and CP-02 against their drawings) is judged on this build too.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

- **Step 0 (PR to come):** `docs/mockups/door-plates.svg` said a plate's tag is given *by Renumber* (twice). E1 says a tag is given when the plate is placed and Renumber leaves it alone (the user confirmed at the kickoff: LP1, LP2, LP3; LP2 deleted; the next is LP4). Those two texts are reworded in the repo's copy and its PNG redrawn; the picture in the notes folder is left as it is.
- **Step 1, PR 196:** E30 is built as ruled: with two or more picked on a schematic sheet, a part lines up by the outline of its terminals. *For the user to judge:* a plant view among them lines up by the row of its terminals, so *Align top* with a plant view whose terminals face down puts that row level with the other parts' top terminals, and the view's box sits above them. It reads as intended for *left*, *centre* and *right*; *top* and *bottom* with a plant view may want the body back.
- **Step 1, PR 196:** E14: a picture is made small in the browser (`src/web/pictures.ts`) before it's sent; the server still refuses anything but a picture, and still caps a file at 25 MB as a guard. A GIF is stored as a still WebP like any other picture. In the library's cards and a device's Properties a picture is shown by its name with 🖼, as before; the 📄 for a datasheet is gone with them.
- **Step 1, PR 196:** E11: the help button, its window and its icon are gone; nothing else in the interface pointed to it. WN-25 now says there's no help window.
- **Step 2, PR 197:** E8: the backing is a filled copy of the outline drawn as a polygon (a circle or a lozenge as 48 straight sides), and the tag's clearance below a mark on that edge is now half the outline's true height. So a tag under a valve's mark starts 0.4 unit lower than at 0.7.19, its circle (E13) being taller than the bare bow-tie was: seen on BMS-01, CP-01 and CP-02, and the only movement on the fixtures' sheets besides the marks themselves. A lozenge's clearance comes out a little less than before (its old box was taller than the lozenge); no fixture has one on its tag's edge.
- **Step 2, PR 197:** E15: a terminal with no id, whose number stands in for it, follows the same rule by its number on a view where the ids are turned (two digits across, three up); on a view where every id is short, nothing changes.
- **Step 2, PR 197:** E25: when the view's own *Terminals on* is changed, a group that faced the opposite side goes to the new opposite, so the view never ends up with sides that meet. A file with a group on a side that meets the view's is read with that group on the view's side (not refused), as the rest of `validate.ts` tidies what it reads. CP-02's UPS had its fault contact on the right with mains in on top and the output on the bottom: the fault contact now sits on the top beside mains in, its link end above it, and the UPS's tag is moved beside the output wires; its wires there number afresh (the fault wire 14-17 is now 14-14).
- **Step 2, PR 197:** E24: a terminal already on two views (pasted in, or from a file) stays on both while the others are changed; only ticking a new one that's shown elsewhere is refused, with the place (*Terminal 3 is shown on 1-16: untick it there first*). A module's channel is greyed when any of its terminals is shown on another view and none here.
- **Step 3, PR 198:** E31: a terminal with no number is kept under `~#1`, `~#2`…, as a port is kept under `~` and its name, so everything that already copes with a port having no number copes with it too; nothing prints the key. In the list its *Number* is empty with a dash; a port's *Number* field is disabled (it can't hold one). A single number can also be cleared by hand, leaving that terminal with none (the entry leaves this open; it's the same state *Clear all numbers* makes, and Check reports it). Typing a number in use onto a terminal with none swaps too: the other is left with none. Check's finding is CK-76, one per plant or module, counted. The one-line entry gives a terminal with no number by its id, or by its `~#` key where it has no id, so the line gives it back. The file format moves to 31. The rows of the list are keyed by number, so after a swap the field typed in is set from the project (the swap moves rows).
- **Step 3, PR 199:** E32: rather than fix field by field, one listener (`src/web/refused.ts`, installed by the editor view) puts back any field whose change is refused: it notes a field's value as it's entered, and if `apply` refuses the change (counted in `editor.refusals`), sets the field back to it; a tick is turned back. So it covers every typed field in the application, not only the Terminals window. Found with the same fault besides the Terminals window's fields (the §5 point): Design's *Tag* (a tag another plant has), and by the same path every field whose change goes through `apply` and can be refused (a supply's name, a sheet's number, a device's name, Properties' number boxes…); none needed a change of its own.
- **Step 4, PR 200:** E16, built as ruled, has one effect **for the user to judge**: a panel wire that comes back into the panel from a field loop (a rail → terminal → a field contact → terminal → a coil or lamp) used to take its colour through the field cable, and now has none, since the field wire passes none on. On the fixtures that's the alarm returns on CP-02's sheets 2 to 13, 20, 26, 27 and 29 (4-8 Rd, 4-30 Rd, 4-34 Rd…), CP-01's sheets 10, 13 and 15 to 20 and 25 to 29, and two on BMS-01: the number prints without its colour until one's set by hand. If the returns should keep the colour of the line that went out, it would be a widening of E16 (passing a colour *round* a field loop without colouring the field wire itself), for v0.9.
- **Step 4, PR 200:** E16 and E29 are built in the colour graph (`legcolours.ts`): a field leg is left out of it, but for a leg on an Incoming supply's arrow, and each arrow gives its conductor's colour as a rail does (an arrow is `<id>#<terminal>` among the blocks and rails `barsOn` returns, so giving a conductor a colour, and the *All of them* question, reach it too). A field leg is also out of the question asked when a leg's colour is changed (DR-28), so changing one never recolours others. An arrow's conductor is the supply's own, never a switched line.
- **Step 4, PR 201:** E35: the block is laid out line by line: on a vertical end its left edge stays where the block's always started (one unit right of the end), and its lines are centred on the widest; on a horizontal end one line is centred on the wire's line, and with two or more the wire's line runs between the first and the second, as the place and label did. A link end's own place is `own` among a part's texts (`elementTexts`). A label written at 1.8 mm wraps to its *Label width* at that size.
- **Step 4, PR 201:** E33: the wire's label alongside a vertical end is about a unit wide, not under: the 2.5 mm number on its side is one unit (its cap height). Three units apart, a row of ends still clears.
- **Step 4, PR 202:** E26: the lamp's colour starts at 1.5 units from its centre, not the 1.3 the entry suggests: the lamp's circle is 1.3 across its radius, so at 1.3 the letters touched it (seen in print). 1.5 is 0.3 nearer than the 1.8 it was and clears the circle and +V, −V.
- **Step 4, PR 202:** E36: the number and the bracketed name are two texts at each end, dragged as one (one box an end, `endNameRects`), with a small space between; the tag before them as before. A schedule or Check that names a block or rail by its name is unchanged (`L 1`): only the drawing changes.
- **Step 5, PR 203:** E1: a plate's words show where they fit inside the plate (92% of it) at the larger of their engraved height on the view and 1.8 mm; otherwise its tag, in the middle, as large as fits (down to 1.8 mm). The picture's other notes on plates (a plate keeping its colour and symbol, a detail made from a plate with one click and titled with its tag, the second line's height, the text colour) go with E4 and E23, round two: not built. The file keeps `plateTags`, the highest number given, and each plate's `plateNo`; format 32.
- **Step 5, PR 203:** E5: *Legend* is offered on a lamp, push button or selector on a door (not a handle, not a device with no schematic part). Left or right, the legend strip is 22/30 of the hole's width, so a 30 × 40 box becomes 52 × 30 (as `mockups/door-plates.png` has it) and back again; the box is moved so the hole's centre stays put. The legend's words are written across, as before, whatever the side. *The hole's centre is what dimensions use, as now*: at 0.7.19 a dimension to a door device's middle measured its box's middle, which isn't its hole's centre when the legend is below; it now measures the hole's centre for a lamp, push button or selector on a door, so a dimension stays put when the legend moves. No fixture's dimension moved for it.
- **Step 6, PR 204:** E17: the example line is built from the server's list of examples (`/api/examples`), each a link named in capitals with its few words from a small table in the project list (`Picker.svelte`); a new version's example joins by being added to `examples` in `main.ts` and that table. Checked in the browser: each added from an empty list and opened.
- **Step 6, PR 204:** the README's pictures of drawings were retaken where round one changed them: `drawing-sheet.png` (CP-01 sheet 10: the rails' names, the alarm returns' colours), `terminal-block.png` (sheet 17) and `ga.png` (the door: plates by their tags). The other editor pictures (Design, Network, Controller, Simulate, Annotate, Draft) still show the help button in the top bar, gone since E11; nothing else in them changed, and they're left for the next round of pictures.

## 7. Round two, not built here

Kept in this plan so it isn't lost. Round two gets its own plan when the user asks for one.

- **Entries:** E2, E4, E7, E12, E18, E19, E20, E21, E23. E22 and E34 (with E19's feed) went into the third fix build and E6 (Verify) to v0.9, all ruled 3 Dec 2026 (`enhancements.md`, *The order it's built in*). `test-workbench.md` and its pictures go with E6, to v0.9; the rest of the pictures in `mockups\` come with round two.
- **E19 (the wires as built) is built first,** on its own, by Fable. Whichever model is building stops before it, notifies the user and waits for the model to be switched; when E19 is merged it stops again, prints CP-02's wire check for the user to judge, and waits for the switch back.
- **E21 follows E19, also Fable.** E19's feed is built already, with E34, in the third fix build: E19's chains start from it.
- ~~**A stop in E6.**~~ Goes with E6, to v0.9 (ruled 3 Dec 2026).
- **A project drawn in the round-one build needn't open after round two.**
- **The user's two own examples** follow after round one, once drafting has little friction; they come in as build scripts from the `.ferrule` files the user sends.
