# Ferrule v0.8.x4: the plan for the fourth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Its fix builds followed: the first on 2 December (`design-v0.8.x.md`, build 0.8.20), the second on 3 December (`design-v0.8.x2.md`, build 0.8.33), and the third overnight into 4 December (`design-v0.8.x3.md`, PRs 230 to 243, build 0.8.48). **This plan is the fourth fix build:** E88 to E95, logged and ruled on 4 December 2026 from testing 0.8.48 and from reading site drawings and two panel builders' drawings against it, and E74's rework, held back from the third build by its gate.

**Testing 0.8.48 isn't finished, and doesn't need to be** (ruled 4 Dec 2026). What's left of `qa-v0.8.48.md` is merged into this build's QA list, so there's one test pass, on this build.

**Files aren't kept from build to build before release** (ruled 4 Dec 2026). Anything made on these builds is a test file. E92 moves the file format on: a 0.8.48 project doesn't open in this build, and the examples and KS-01 are rebuilt.

**How it runs is for the kickoff to say.** This plan is written to run straight through with no stop inside it, as the third did: E95 and E74 each pass a gate (steps 4 and 5) instead of a stop, and anything that would stop the build is parked and carried past (§2).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 95 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read E88 to E95, E74 (with its rework note), and the head's *Found testing build 0.8.48* line.
3. `docs/functional-specification.md`: what build 0.8.48 does.
4. `design-v0.8.x3.md` §6: what the third build decided, above all E74's note (PR 238) and E85's.
5. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `qa-v0.8.48.md` (the user's run so far), `v0.8.x3 E74\` (E74's side-by-sides and `scan counts.md`), and `mockups\part-sizes.png` (E95's sketch: every in-line part now and shortened).

**Each entry names where its code is, as read at 0.8.48.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user.
- **This build is E74's rework, E88 to E95, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E7, E12, E18, E19 beyond its feed (built in 0.8.48), E20, E21, E23. Nor is E6 (moved to v0.9), E3, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **The lock holds, with its test.** A fix logged while this runs (E96 on), marked for this build, is built in its step, or in step 6 if that step has merged; noted in §6.
- **Later entries win over earlier ones,** and the earlier statements are rewritten: E88 takes plant out of E24, E51, E60, E61 and E85; E94 replaces E60's ticking for modules; E89 turns round E25; E90 and E92 turn round E47 and settle E82's refill; E95 redraws every in-line part.
- **A point Claude flags that the user doesn't see as an issue goes on KS-01 as a case** (ruled 4 Dec 2026), to be judged in testing: E93 is the first.
- **Check gets no finding the list doesn't ask for.** E88 needs none (no file can hold plant on two views); E86's line stays, now for a module view left blank.
- **One place for each thing.** A leg's colour is *Auto* or set by hand, worked out in one place (E92), and E90 reads it. A module view's terminals are worked out from its run in one place (E94), for drawing, wiring, Check and To draw alike.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is left open and unmerged, the reason written in §6, and the build carries on with what doesn't depend on it. Nothing costly to reverse is done unasked. One push notification, at the end.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **KS-01 gains each fix's case** in the PR that builds it; its pinned findings and `docs/benchmark-ks01.md` move with the PR that moves them.
- **No professional references.** E95 was measured against other firms' drawings; nothing of theirs (names, drawings, parts) goes into the repo. The entry says *two panel builders' drawings*, and that's all.

## 2a. The cross-check, done before this plan

The eight read against each other and against 0.8.48, 4 Dec 2026:

- **The file format moves on twice,** by the rule in `CLAUDE.md` (a step that changes what a file holds moves it): in step 1 (E92, a leg's hand-set flag) and in step 2 (E94, a module view's first channel and count). E88 changes nothing a file holds.
- **E88 and E94 between them take away every tick list.** A plant view shows all its terminals and a module view a run, so `tickChannel`, both lists in `Props.svelte` and E24's refusal go. `setPlantViewTerminals` stays as the one change that sets what a view shows; `placeCommons` (E85) serves modules, where a common can still cross a split.
- **E89's breaks follow from E88 and E94.** Plant's only break is *power by others*; a module's split edge is at the ends of its run. Build E89 after them, so it's written for the views as they'll be.
- **E95 moves every sheet, so it comes before E74's rework.** E74's *before* pictures are taken once E95 has merged, so the router is judged on the new sizes. If E95's gate holds it back, E74 is judged on the old sizes, as it would have been.
- **E95 and the examples' layouts.** Parts placed 8 units apart can sit 6 apart; every build script is re-laid in E95's PR, and every sheet's print picture saved before and after.
- **E90 rests on E92.** E92 first, in the same step.
- **E93 is a KS-01 case only,** built last so its selector is drawn at E95's size and numbered by E34's rule as built.
- **E91 changes nothing printed.** Its block align goes in `align.ts` (`alignGaItems`), the GA's.
- **What else reads what these change** (checked against 0.8.48, and written into each entry's *Integration check*): `seg.colour` has readers in 19 files, so E92 keeps the stored colour and adds a hand-set flag rather than working *Auto* out at every reader; Claude's tools (`mcp-tools.ts`) set colours (E92) and place views with chosen terminals (E88, E94); To draw's buttons (`ToDrawView.svelte`) offer views with ticks (E88, E94); `controllers.ts` keeps views *showing every pin* when a module's pattern changes (E94: runs shortened at the module's end, never overlapping); a plant's mark starts opposite the view's own side (E89: on a free edge); the lamp's colour letters sit off its circle (E95); E86's line asks to tick (E94: *set its Channels*); Check's *not shown on any sheet* can't fire for plant (E88) and stays for modules.

## 3. The order of work

| Step | What | PRs | What may move on a print |
|---|---|---|---|
| 0 | Set up: the list, this plan, `CLAUDE.md` | 1 | nothing |
| 1 | Colours: E92, then E90 | 2 | a field wire's colour set by hand (KS-01's case) |
| 2 | Views: E88, then E94 | 2 | plant drawn once and module runs (KS-01 sh. 5, CP-02's split plant and modules) |
| 3 | Sides and breaks: E89 | 1 | nothing on the examples (none has a corner layout) but KS-01's new case |
| 4 | Shorter parts: E95, through its gate | 1 | every sheet |
| 5 | The router: E74's rework, through its gate | 1 | routes |
| 6 | Snap guides and Align: E91 | 1 | nothing |
| 7 | KS-01's selector case: E93 | 1 | KS-01's case |
| 8 | The examples, the build, the QA list | none | |

**Print pictures:** before each PR of steps 1 to 7, take print pictures of every sheet of CP-01, DB-01, CP-02, BMS-01 and KS-01, and compare after. If anything moves that the table doesn't allow, find out why before the PR.

## 4. Each step

**Step 0. Set up.** Stage from the folder and bring in `enhancements.md` as `docs/enhancements-v0.8.md`, this plan as `docs/design-v0.8.x4.md`, and `mockups\part-sizes.png` as `docs/mockups/part-sizes.png` (drawn from Ferrule's own parts, nothing of anyone else's). Bring `CLAUDE.md` up to date: the plan is x4; the names table gains `design-v0.8.x4.md`; `mockups\part-sizes.*` joins what comes into the repo; *Settled, and not to creep back* gains *plant is drawn once; a module view shows a run of channels* (E88, E94); the two rulings of 4 Dec 2026 (files aren't kept across builds before release; a point flagged and not seen as an issue goes on KS-01); E74's side-by-sides go in `v0.8.x4 E74\` and E95's in `v0.8.x4 E95\`. Tests' timeouts as the third build left them.

**Step 1. Colours.** Two PRs.
- *E92:* a leg holds whether its colour was set by hand; *Auto* is worked out from the colour graph (DR-27), not stored. `fillColours` and the DR-28 question work on *Auto* and hand-set legs as the entry says; `setWireKind`'s refill goes; the colour list in `ColourSelect.svelte` starts with *Auto · Rd*. `FORMAT_VERSION` moves on and the example scripts are rerun; Claude's `set_wire` tool sets a colour by hand. Tests: a rail recoloured carries its *Auto* legs and not a hand-set one; *Kind* to *Field* and back keeps a hand-set colour.
- *E90:* E47's greying, refusal and drop on reading come out for a hand-set colour; a field leg's *Auto* is none. KS-01 gains a field cable between two devices with *Bu/Wh* set by hand.

**Step 2. Views.** Two PRs.
- *E88:* *Place another view* for modules only; paste and duplicate of a plant view still drawn refused with a line; a plant view shows every terminal; no list, no other-view lines, no bracket for plant. KS-01 sh. 5's fan on one view, its note reworded; CP-02's split plant joined; every build script checked.
- *E94:* a module view holds its first channel and a count; *Channels* in Properties offers no more than are free; a new view starts blank; To draw lists what's not drawn; the title and the other-view lines read as runs; `placeCommons` on runs. KS-01 sh. 5's UIO as 3 and 5 channels, C (5) across the split; CP-02's split modules as counts. `controllers.ts` keeps runs inside a module whose channels change; Claude's place-view tool takes a count; To draw's text; E86's line reworded. `FORMAT_VERSION` moves on again. E24, E51, E60, E61, E85 and E86's statements rewritten for what's left of them.

**Step 3. Sides and breaks.** E89, one PR. All four sides in *Groups*; `validate.ts` stops moving a group off a side that meets the view's; the box's breaks only on free edges (`symbols.ts`, the view's box); a plant's mark starting on a free edge; *power by others* first, else a draggable label (a rating-like block); a module's split edge at its run's ends where free. E25's tests turned round. KS-01 gains a corner-layout case (a plant with groups on the top and right and *power by others*, and one with all four sides), its note, tests and benchmark.

**Step 4. Shorter parts.** E95, one PR. Each listed part's `draw` redone at 4 units, the three named designs done by hand (RCD ring, MCB cross and its terminal number, the emergency stop's and key switch's tags); every build script re-laid; KS-01's notes moved where they must. **Its gate:** the PR merges only if, on every sheet of every fixture, the route scan's three counts (`scripts/route-scan.ts`, from PR 238 if not yet on `main`, brought in for the measure only) don't go up, and no text touches a part's body. Every sheet is saved before and after, side by side, in `C:\Temp\eCAD\v0.8.0 Notes\v0.8.x4 E95\`, whether it merges or not. Held back, the PR is left open, the reason in §6, and step 5 runs on the old sizes.

**Step 5. The router.** E74's rework, one PR, on PR 238 brought up to date with `main` (or a new PR from its branch, PR 238 then closed with a line pointing to it). As its entry's rework note says: repairs keep clear of every part's text, the wire's own parts' included (the scan counts those too from now on); a repair that crosses a rail, adds crossings or runs much longer than the route it replaces is dropped and the old route kept; the gate is read **sheet by sheet:** it merges only if no sheet's count goes up and every moved sheet is as intended. Its *before* pictures are taken on `main` once step 4 has merged or been held. Every moved sheet is saved side by side in `C:\Temp\eCAD\v0.8.0 Notes\v0.8.x4 E74\`, with the counts. Held back, PR left open, reason in §6.

**Step 6. Snap guides and Align.** E91, one PR. In Layout and Annotate: snapping of a dragged selection's edges and centre lines to other items', with a guide drawn; Align with a label plate clicked last moves the rest as one block. Draft keeps its grid. Nothing printed moves.

**Step 7. KS-01's selector case.** E93, one PR: a selector whose pole is a column off its tag feeds a wire on to a coil, numbered from the pole's column; note, tests and benchmark.

**Step 8. The examples, and the build.** Rebuild CP-01, DB-01, CP-02, BMS-01 and KS-01; each opens, prints every sheet, and Check finds what its benchmark lists. Run the publish job; check the four examples add and open in the built exe (Linux asset). Write `qa-v0.8.<n>.md` for the user's run, KS-01 first, **with what's left unticked of `qa-v0.8.48.md` merged into it** (a section of its own, items E95 has redrawn re-pointed). Push-notify the user with the release's link and the report (§5, §6, each step's PRs, anything unticked and why, where E95's and E74's side-by-sides are), and stop.

## 5. Built as ruled, to be judged in testing

- **E95:** every part at its new size, against `part-sizes.png` and the before pictures; the RCD's ring, the MCB's cross, the emergency stop's and key switch's tags as designed; whether six parts now fit an interlock chain on a plant page.
- **E74:** every moved sheet, side by side; if a gate held it back, its open PR.
- **E92:** the *Auto · Rd* wording, and how hand-set and *Auto* legs behave when a rail's colour changes.
- **E94:** the *Channels* list, and a module started blank.
- **E88:** the line when a plant view is duplicated or pasted while its plant is drawn.
- **E89:** where *power by others* lands, and its label when all four sides are used.
- **E91:** how close a drag has to come before it snaps.
- **E93:** the selector's number against its tag.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

**Step 0, PR 244.** Set up as planned. Nothing in the user's folder changed by it (the list, this plan and the specification came in as they were), so nothing was synced back.

**Step 1, PR 245 (E92).**
- **How *Auto* follows, and one approach dropped.** The plan's way was kept: the leg keeps its colour, written on it, and gains `colourSet`. I first tried working every *Auto* leg out afresh from the whole drawing on every change. It moved 33 legs on the examples: CP-01's digital input sheets (25 to 29), where a volt-free contact's return to 0V was left uncoloured because the channel's pink was set before it was drawn, and KS-01 sh. 4's deliberate short. Treating hand-set legs as sources in the same wave also broke E4's earth tee, turning the white legs either side of it green-yellow or none. The old fill depends on the order things were drawn, and the examples rely on it. So the fill is unchanged (first come; a leg two colours reach is left without), and *Auto* follows what gave it: when a rail's, block's, conductor's or leg's colour changes, or a wire goes, the *Auto* legs that had the old colour through *Auto* legs are cleared and filled again. That happens only if nothing else of that colour still gives it to them. Blocks, rails and arrows fill first, then legs set by hand fill what's left, so an earth tee set GnYe never takes over the white legs beside it. Not one leg's colour, and nothing printed, moves on any fixture.
- ***None* set by hand** stays in the list under *Auto*: picking it sets the leg to no colour by hand, so nothing fills it. *Auto* gives it back. This turns round the v0.6 test where a leg cleared by hand filled again once something connected was given a colour: now it stays clear until it's given back to *Auto*.
- **Stripe** is greyed while *Auto* is picked: *Auto* gives the stripe along with the colour.
- **E47's refusal, greying and drop on reading** stay until E90 (the next PR), as the plan splits them. What E92 changes now: *Kind* set to *Field* no longer takes a colour set by hand off, and a file keeps a colour set by hand on a field wire.
- **Claude's `set_wire`:** a colour sets it by hand; an empty colour gives it back to *Auto*. Its answer says whether the colour is set by hand.

**Step 1, PR 246 (E90).**
- **What prints on a field wire:** a colour set by hand only. A wire that's a field wire only by where it's drawn may still hold an *Auto* colour from before (it comes back in the panel, as DR-27 had it). That colour isn't printed, isn't shown in Colour check, and isn't put on its markers: E90 says *by default it has none*.
- **Markers' *Colour* column** lists a field core's colour set by hand. The entry doesn't name markers, but they print what the wire's label prints.
- **KS-01 sh. 3:** two heat meters below the boundary, joined by an RS485 cable, A *Bu/Wh* and B *Wh/Bu*, set by hand. The two cores run a unit apart, so the A core's label is slid onto its drop (*Label at*), as a drafter would, clear of the B core's run.

**Step 2, PR 247 (E88).**
- **CP-02 had no plant on two views.** The plan's *CP-02's split plant* is its modules, which are E94's. **CP-01 and BMS-01 did draw plant twice**, so E88 forces both to be re-laid (the plan's *check every build script*):
  - **CP-01:** the supply fan, extract fan and thermal wheel had their Modbus terminals drawn on the controller sheet (23) as second views. Each is now drawn once, its comms terminals through three X2 terminals on its own sheet beside its other terminals. COM A leaves sheet 23 by link ends to the supply fan, and the bus is looped on at each device's terminals, on the panel side, by link ends to the next (extract fan, then wheel). Two other layouts were tried and dropped. Link ends in the band under the strip: three ends three units apart always overlap their own text. Ends below the fan: the wires wrap round the box. **This is a layout call for you to judge:** the bus now loops through the panel's terminals at each device rather than running fan to fan in the field. Sheets 12, 14, 16 and 23 move, and the GA backplate's X2 and X4 strips follow (sheet 5).
  - **BMS-01:** its drives were on six views each, and its dampers and valve on two or three. Each drive is now drawn once, with its fan, on a sheet of its own (sheets 3 and 4). Its enable is wired there; its run, fault and speed arrive by link ends from the modules' sheets; its bus comes in from the host and is looped on to the next drive. The dampers share sheet 5, with the extract damper's open relay (was sheet 4). The valve has one view on the analogue outputs sheet. BMS-01 has 13 sheets, one more, so every sheet moves. Rows of link ends are laid as a staircase so each end's place reads clear of the wires beside it.
- **KS-01 sh. 5:** the fan on one view; the note says so.
- **Interface:** a plant view's Properties has a line in place of the tick list (*Plant is drawn once, with all its terminals*). To draw's *Place another view* is gone for panel and field plant, and its *Drawn plant, with where* list keeps the places without buttons. `Ctrl+D` on a plant view places nothing and flashes *Plant is drawn once: U5-6 is on 5-6, with all its terminals*; in a mixed selection, the other parts are copied.
- **Check:** CK-78 is for module views only. A plant with no terminals at all, drawn, has no line (there's nothing to tick).
- **Tests turned round or moved to modules:** E24's, E51's, E61's and E85's on plant, and older ones that drew one plant twice only to measure a drawing (v0.6 brackets, typed width, E28's places; v0.7's side view). Each now uses a module, a second plant item, or one view placed and taken off between rounds. BMS-01's tests follow its new sheets (markers aren't put at link ends, so they're counted off as junctions are).

**Step 2, PR 248 (E94).**
- **The run lives in the view** as `first` (0-based) and `count`; what it shows is worked out from them in one place (`runTerminals`), for drawing, wiring, Check and To draw alike.
- **A shared common's place is worked out, not kept:** it's drawn on the view with the first drawn channel that uses it. That gives E85's behaviour (drawn once; moves on when its view stops drawing a channel on it, or goes) without `placeCommons` and `passOnCommons`, which go. The one difference: E85 had *a channel ticked on an earlier view doesn't take it from its home*. With runs, the common is always with the first channel using it. KS-01's C (5) is on the left with IO3, as the entry has it.
- **Placed from the interface, a module view starts blank** (To draw, the Plant list, a copy), as ruled. **A script** (Claude's tool, the fixtures' build scripts) gets every channel on a module's first view unless it gives a count, and a further view blank, as at 0.8.48. A script that names terminals gets a run from the first channel named to the last. I kept this so scripts that place one module view still show it whole; the interface always passes 0.
- ***Channels*' list** reads *None: blank*, then *1: IO1*, *2: IO1, IO2*, *6: IO1–IO6*: each number with what it gives, from the view's first channel (a blank view's would be the first free one). A view already over what's free (it can't be, but a file could) still lists its own number.
- **A run named inside another's** is refused with *No channels are free here: the next view starts where this one would*.
- **When a module's channels change** (Generate), a view whose run was every channel keeps every channel; for a host adding channels, a run that ran to the last channel takes the new ones if no view comes after it. Runs past the module's new end are shortened, and runs that would meet are kept apart (`tidyRuns`).
- **To draw:** a module with channels left undrawn has a red dot, *IO13–IO16 not drawn*, and *Place another view*; one fully drawn is ticked and has no button.
- **Check:** CK-78 reads *Sheet 5: A5-6A's view shows no channels: set its Channels, or delete it* (the entry's wording). CK-9 can't fire now (runs don't overlap) but is kept.
- **Claude's tools:** `place_plant_view` takes `channels`; a new `set_view_channels` sets a view's *Channels*.
- **Fixtures:** every split module was already a contiguous run (8 and 8, or 4 and 4), so CP-01, CP-02 and BMS-01 draw exactly as before. KS-01 sh. 5's UIO is IO1–IO3 and IO4–IO8; its DI's second view is blank.

**Step 3, PR 249 (E89).**
- **Sides:** a group faces any of the four sides again (*Properties*, each group's *Side*). Changing the view's own side keeps a group set to a side of its own where it is; the rest follow the view.
- **Which edge takes the breaks and the words.** A module's breaks go on the row-start and row-end edges, and only where no group faces them. The words *Plant: …* and *Module: …* go on the first free edge of: row start, row end, the edge opposite the view's side, then the view's own side. With no edge free (a terminal group on every side), the words are drawn as the part's rating is, by the top-left corner outside the box, so they're never on a terminal's leg.
- **The mark** (the tag at the box) goes on a free edge too, going round from the one opposite the view's side. A mark set by hand (*Mark at*) is kept.
- **KS-01 sh. 5:** two meters right of the fan, as the case: one with its CT terminals on the right and the rest at the top (a corner layout), one with terminals on every side (the words by the corner). The note says what to check.
- **Prints:** only KS-01 sh. 5 moved, by the new case.

**Step 4, PR 250 (E95), through its gate.**
- **The parts.** Contacts of every kind, push buttons, selectors, the isolator family (isolator, contactor main contacts, breaker, RCD, overload, motor protection breaker, with their auxiliaries), fuses, coils and lamps: terminals at ±2, fixed contacts at ±1, the blade shorter. One set of constants in `symbols.ts` for all of them, so they can't drift apart.
- **Boxes keep their size, as the entry says,** where the picture shows some shorter: the coil's box, a fuse's carrier (3.2 units) and an overload's box (2.6). Their leads take the difference, and the fuse's and the overload's terminal numbers stand beside the box, not above it. The lamp's circle is 2 across; its colour 1.2 from its centre.
- **The three designed by hand:** the RCD's ring at the foot of the blades, flatter, clear of 2 and 4 under it; the breaker's top number 0.75 out, beside its cross; the emergency stop's and the key switch's tags left of the mushroom and the key's bow.
- **The plug and socket** is 6 units from terminal to terminal too, but isn't in the entry's list of parts shortened or of parts left alone. Left at 6, and put on KS-01 sheet 9 as a case (*FLYING LEAD*): shorten it too, or leave it?
- **DR-8 isn't changed:** what turns and flips is as it was. PT-2, PT-4, PT-5 and PT-8 are rewritten; PT-24 is new.
- **The gap in a chain, and how many parts fit. For you to judge.** A wire's number and colour read up a vertical wire, so the gap holds the label's length less what runs beside the leads (about a unit at each end). The gap is 3 units for *9-9A Rd* (parts 7 apart) and 4 for *9-41A Rd* (8 apart). KS-01 sheet 9 has the chain of six at 7 apart: it fits rails 44 units apart, about 81 mm, not 74. The entry's *a third more* reads as if the numbers ran across the wire.
- **The re-lay.** The examples keep their parts' places, so each part shrinks about its middle and its wires grow a unit at each end. Where that made the router's routes worse, the layout was changed:
  - **CP-01:** sheet 8's PANEL LIVE lamp 2 lower; sheet 26's input contacts 2 higher.
  - **CP-02:** the lamps' row at 30 (was 32) and their contacts' at 23 (was 21). Five parts sit a unit or two off their row (`NUDGE`, by sheet). Sheet 8's two contact pairs are a chain 7 apart (20 and 27, was 20 and 30), clear of the cooling lamp's label; Check had found that overlap.
  - **CP-02 sheet 11:** two feeds are drawn by hand, as the router drew them at 6 units. The fault lamp's column stands over the flow switch's feed, and every other place tried for the switch, its relay or the feed put the feed through a tag. **A layout call for you.**
  - **KS-01 sheet 1:** the secondary breaker 1 higher, its wires back to none; the lamps 1 higher; the lamp test button 2 lower.
  - **BMS-01 sheet 2:** the three fire alarm coils' labels on two short lines. Before, two ran over the next coil.
- **The gate: passed.**
  - The route scan's three counts went up on no sheet. They went down on CP-02 sheets 8, 9, 10, 11, 12 and 29 and KS-01 sheet 1.
  - No part's text touches a part. Before there were 5: CP-02's emergency stop's tag and label, K8-65's tag on a lamp, and BMS-01's two coil labels.
  - A wire's number or colour on a part: 30 before, 14 after, none new. These are CP-02's module sheets 20 to 26, sheet 2 and sheet 29, each where it was.
  - Every sheet is saved side by side, with its counts, in `v0.8.x4 E95\` (and `scan counts.md`).
  - The route scan (PR 238's) and a measure of text touching parts were run for the gate only. Neither is in this PR.
- **KS-01 sheet 9, new:** the chain of six on a plant page, the hand-designed parts, the plug and socket. Its test checks the sizes, the chain's step, and that no text touches a part, wire labels included. Check's snapshot only counts 3 more loads.
- **README:** `drawing-sheet.png` (CP-01 sheet 10) retaken.

**Step 5, PR 251 (E74's rework), through its gate.**
- **Built on PR 238's change, in a new PR.** E74's commit, picked onto `main` after E95. PR 238 is closed with a line pointing here.
- **The repairs.** A wire the router runs along a rail it isn't wired to, or turns far past a stub facing away from its other end, is repaired alone. The router isn't run a second time; the repairs' own simple routes are used instead (out of each end, across and in, turning just past the stub). Each keeps clear of:
  - parts and contact tables;
  - every piece of text by its printed size: tags, labels, ratings, terminal numbers.
- **Kept only where no worse.** As the rework note says, a repair is compared with the route it would replace and dropped, keeping the old, where it:
  - runs along a rail where the old didn't, or hugs a rail or a part's outline;
  - runs through more text or other wires' numbers, or puts its own number over a tag or a part;
  - crosses more rails or wires;
  - runs much longer (half again, and 4 units).
  The tests for E74 say *no more wires along a rail than at 0.8.55*, with the named cases fixed, not *none*: a few repairs are dropped (CP-01 sh. 10 keeps 1, CP-02 1, BMS-01 2, KS-01 1).
- **Why the router isn't run again:** given a stub free to turn any way, it broke ties differently from run to run, and so did the measure of a label holding a plant's tag field (its width followed the field's random id). Both are gone: the fixtures route the same every time (the scan was rerun three times, identical).
- **The route scan** counts a wire through its own parts' text from now on. E74's *before* (0.8.55) was rescanned that way.
- **The gate: passed.** No sheet's count went up. Totals (rail, text, crossings), before → after:
  - CP-01: 11, 26, 231 → 1, 26, 231.
  - CP-02: 4, 67, 310 → 1, 63, 286.
  - BMS-01: 2, 14, 26, unchanged.
  - KS-01: 2, 4, 3 → 1, 3, 3.
  - DB-01: none either side.
- **20 sheets moved,** each looked at: CP-01 sh. 8, 10, 13, 15, 17 to 20; CP-02 sh. 4 to 7 and 9 to 13; KS-01 sh. 3, 6 and 7.
  - The returns loop just above their coils (CP-01 sh. 10, 13, 15; CP-02's alarm sheets).
  - CP-01's link-ins on sh. 17 to 20 turn by their contacts, not up at the rail.
  - KS-01 sh. 3's 3-24 turns just above FLOW PROVEN's A1, and sh. 7's fuse goes round clear of its numbers.
  - Some returns now run in the gap between the 0 V rail and the terminal block (CP-02 sh. 4, 5, 7, 9, 10, 12), clear of both.
  - **For you to judge:** KS-01 sh. 3's 3-24 runs close beside the coil's right side. CP-02 sh. 11's 11-50A now runs over the lamps, between two wires' numbers and colours rather than across them. On CP-02 sh. 9 and 10 a loop's number sits by the coil's tag as it did before.
  - Every moved sheet is saved side by side and close up, with the counts, in `v0.8.x4 E74\`.
- **DR-21** rewritten.

**Step 6, PR 252 (E91).**
- **Snap guides** in Layout and Annotate. The dragged selection's outline (its edges and centre lines) snaps to the nearest of another item's edges and centre lines within about 8 pixels on screen, so the reach is the same at any zoom. A thin magenta guide is drawn along each line that matches, from one item to the other. Layout moves by the half millimetre as before, Annotate by whole units; in Annotate a centre line on a half unit matches to the grid's nearest. Draft keeps its grid. Through a detail frame, no snapping (the frame's items move on their own sheet).
- **Align with a plate:** two or more picked on a GA with a label plate clicked last move as one block, lined up with the plate by their outline, for any of the six aligns. Picked with a box (no click order), or with something else last, it's as before. Statements: WN-27 rewritten, WN-31 new.
- **Nothing printed moves:** the prints of all five fixtures are as at step 5.
- Looked at in the browser: a note dragged across KS-01 sh. 7 draws a guide when its top meets the Wire sizes table's.

**Step 7, PR {N} (E93).**
- **KS-01 sh. 4:** MODE, a three-position selector (HAND–OFF–AUTO), left of the pressure switch's rung. Its tag is S4-20. Its first pole, in the tag's column, lights HAND (*4-20*). Its second, a column right, feeds AUTO's coil (*4-21*), numbered from the pole's column as E34 has it. The note asks whether it reads right against the tag.
- AUTO's coil has no contacts: one more incidental warning in Check's snapshot (the benchmark lists coils with no contacts as incidental), and two more loads that don't say their supply.
- **Prints:** only KS-01 sh. 4 moved, by its case. No code changes.

## 7. After this build

Round one stays at its stop until the user says it closes. Round two's plan is written on the user's word, as `design-v0.8.md` §7 has it. The user's own examples follow a solid build (ruled 4 Dec 2026): drawn then, they feed the smoke tests from there on.
