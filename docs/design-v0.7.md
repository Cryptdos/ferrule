# Ferrule v0.7: the plan

The v0.7 sprint builds the list in `enhancements-v0.7.md`: 36 entries, E1 to E36, of which 31 are built and five were looked at and left as they are (E1, E14, E29, E30, E36). They were found testing build 0.6.27 and ruled on 30 November 2026. This plan says what to read, the rules, and the order to build in. What each entry wants is in the list, not here.

It's two halves. **Steps 1 to 4 consolidate:** fixes, one drawing for a plant view, terminals and marks, and the parts that complete a starter. **Steps 5 to 7 add:** project records, addresses and import, and new output. A build is made between the halves for the user to test the drawing changes before the new function goes on top. **Step 8 closes the sprint** with two new fixtures, drawn once everything else is built.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 rewrites it for v0.7.
2. `docs/enhancements-v0.7.md`: the list. Each entry has *What's wrong* and what's wanted, and most have *To look at once built*.
3. `docs/functional-specification.md`: what build 0.6.27 does, as numbered statements.
4. The pictures in `docs/mockups/`, each named by the entry that uses it, read with that entry. They're sketches in a stand-in font: read them for layout and sizes, not lettering.

**These entries are thinner than v0.6's.** They were ruled in one day from QA and from concepts. Each has a short *For whoever builds it* naming where its code is, as read at 0.6.27: pointers, not a design, and not checked line by line. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan. Where an entry and its picture disagree, the entry wins.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user, not into the build.
- **Struck-through entries aren't built** (E1, E14, E29, E30, E36), nor anything under *Looked at and decided against*.
- **One place for each thing.** A value set in two places, or a button doing what another does, is a fault in the step. E19 exists because this slipped.
- **A new thing is a setting on a part that exists wherever it can be, and plant wherever it's a device with terminals.** A new part is the last resort (E23 to E26).
- **No backwards compatibility.** A step that changes what a file holds moves `FORMAT_VERSION` on and rebuilds the examples.
- **The specification moves with the code,** in the same PR: each statement an entry changes is rewritten to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section.
- **Standards named in an entry are the user's reference, not a claim.** Don't add text saying Ferrule complies with one.

## 3. The order of work

Eight steps after step 0.

| Step | Entries | What it is |
|---|---|---|
| 0 | | Set up: the list, this plan and the pictures into the repo; `CLAUDE.md` rewritten for v0.7 |
| 1 | E2, E5, E10, E11, E13, E15, E16, E17, E18, E32 | Fixes and small tweaks |
| 2 | E19 (with E7 and E9), then E8 | One drawing for a plant view |
| 3 | E4, E12, E6, E3 | Terminals, group names, marks, link ends |
| 4 | E23, E24, E25, E26, E28 | Parts and plant |
| | | **A build, and the user tests** |
| 5 | E27, E31, E33, E34 | The project's records: lock, status, wire sizes, panel data |
| 6 | E22, E21 | Design: addresses, import |
| 7 | E20, E35 | Output: DXF, test sheets |
| 8 | | Two new fixtures, DB-01 and CP-02, beside CP-01 |

## 4. Each step

**Step 0. Set up.**
- Copy into the repo: `enhancements.md` as `docs/enhancements-v0.7.md`; this plan as `docs/design-v0.7.md`; the pictures in `mockups\` that the list names (the `.png` and its `.svg`), into `docs/mockups/`.
- Copy the other way: `docs/functional-specification.md` into the folder as `functional-specification.md`, so the copy synced after each PR is there from the start.
- Not into the repo: `qa.md`, `kickoff-v0.7.md`, `assessment-2026-11-30.md`, `concepts-v0.7.md`, `mockups\valve-after.*`, `mockups\test-workbench.*`, or anything from `..\v0.8.0 Notes`.
- Rewrite `CLAUDE.md` for v0.7: this plan and list, the folder `C:\Temp\eCAD\v0.7.0 Notes\`, versions `0.7.<n>`, and the settled points that still hold. Add the fixtures as they'll stand after step 8 (CP-01, DB-01, CP-02 and BMS-01; CP-01 stays the example) and the rule that a new fixture is drawn at the end of its sprint, unless a step needs it earlier.
- The version moves to `0.7.0` in this PR.

**Step 1. Fixes and small tweaks.** Each is small and none touches how a plant view is laid out. E17 is one function and its test: build the case in the entry (a breaker, a power supply and a lamp on one neutral) with and without the lamp. E16 makes Terminals a prompt in every workbench, not only Design.

**Step 2. One drawing for a plant view.** The largest step and the one everything in step 3 sits on.
- Before changing anything, take print pictures of every sheet of both fixtures. They're what E19 is judged against.
- E19: one layout and one drawing, every group with a side. The usual view and the module view must come out as they do at 0.6.27, sheet for sheet. The sides view gains its mark, its broken edge and *Power by others*, and E7's padding and overlaps and E9's padding are met by the one layout. Tick E7 and E9 with it.
- E8 after it: with nothing left for the sides view to lack, the *Flip* tick goes from plant views.
- **Stop and notify** if the usual or module view can't be kept the same.

**Step 3. Terminals, group names, marks, link ends.** Each is now built once, in step 2's one drawing.
- E4 first. It changes what a terminal's *Number* may hold (whole numbers, each its own), what *Id* is for, the boxes, and what a terminal is called in the schedules and Check. It retires the stored point-name prefix on a shared terminal, changes the one-line entry in *Terminals…* and what a point's form is guessed from, and moves the file format on. A port still needs no number (v0.6 E48). The boundary terminal block's cells don't change.
- E12, then E6: a view is shorter from E4 and narrower from E12 before the mark moves onto its edge.
- E3 is separate from the rest: it's here because it's drawing.

**Step 4. Parts and plant.** E23 and E24 are new choices on parts that exist. E25 is a setting on an unlinked contact. E26 is a new point form and touches numbering (NU-7), colour (DR-27) and Simulate: build the three together and test a supply carried through a plant view on each. E28 changes plant's default prefix from U to none: the fixtures' plant either has typed tags or needs a class picked.
- At the end of this step, **make a build** (the publish job) and notify the user with its link. This is the half-way test.

**Step 5. The project's records.** E27 sits over the per-item locks and changes none of them. E31 adds a status to a revision and prints the latest in the title block: mind the title block's room (SH-15). E33 puts a size on a supply's conductor and a table in Annotate. E34 is a table in Annotate whose rows are each ticked on or off.

**Step 6. Design.** E22 is the largest entry of the second half. A protocol is a row of data naming its network fields and its device fields; one piece of code draws, checks and schedules every protocol. A device has an address for each of its ports that's on a network. The tree stays, with a table under it. E21 reads Ferrule's own points layout only, shows what it would add, change and remove before anything happens, and is one undo step.

**Step 7. Output.** E20 writes DXF from the same shapes Print uses, one file a sheet in a zip, with no library. E35 is a *Test sheets* tab in Schedules; the Test workbench that will record results is v0.8 and isn't built here.

**Step 8. Two new fixtures.** Drawn last and once, so they're drawn with everything v0.7 adds and aren't redrawn each time the file format moves. If a step needs one earlier, stop and ask first.
- They sit beside CP-01 and BMS-01 to round out the tests: each with its code in `src/bench/`, its tests, a build script in `scripts/` and a `docs/benchmark-<name>.md`, as CP-01 has. CP-01 stays the project picker's example and the README's pictures.
- Each is redrawn from a drawing the user supplied (the kickoff names them), staged to read and never committed. Every name is invented, as CP-01's are: building, client, firm, plant, tags, makers, parts and drawing numbers.
- **DB-01, a three-phase distribution board** (14 sheets, five of them spare): a main isolator with its supply by others; a busbar for each line, neutral and earth, carried across the sheets; six three-phase ways. One way feeds plant through an energy meter in the panel (E26 *Through* for each line, E10's mark, a comms port on a network, E22); one feeds an extract fan; one is split to its lines, L1 feeding an anti-condensation heater through a panel thermostat (E25), L2 and L3 spare; the rest are spare. Spare ways are drawn with their breakers and noted *breaker not fitted*. A cover with the cable sizes and colours (E33's table), a revision list (E31), the enclosure on the GA with a rain hood and its panel data (E34), and a danger label plate.
- **CP-02, a BMS control panel** (31 sheets): a door-interlocked isolator; a UPS in the panel fed through and feeding back (E26); a panel live lamp; a transformer with breakers on both sides, CCT and FCCT rails; fire alarm and emergency stop relays (E24's head on the stop), their lamps and a lamp test; volt-free alarm monitoring for a row of lifts; heat pumps, air handling units, extract fans, a door curtain and trace heating, with hand-off-auto selectors, relays and filter pressure switches; a socket, a network switch, a 24 V DC power supply and a display; a controller with many IO modules (E22); the GA, the door and its label plates.
- What a drawing holds that v0.7 can't draw is drawn as near as the parts allow, or noted as an annotation, and listed in §6 for the user. Nothing new is built in this step.
- Tests for each: it opens, prints every sheet, Check finds only what its benchmark lists, and Simulate runs the cases its benchmark names (DB-01: the thermostat and heater, a supply through the meter; CP-02: the fire alarm and emergency stop dropping CCT, lamp test, hand-off-auto).
- One PR for DB-01; CP-02 in as many as it needs.

## 5. Built as ruled, to be judged in testing

These are ruled. Build them; the user will look at them in use.

- **E19:** that nothing has moved on a usual or module view.
- **E4:** whether 2.5 mm across a square box is comfortable for two wide characters (NO, Y1); a view that grows taller for a three-character id.
- **E6:** the mark's room under the group names on a narrow view, and sliding it round the outline.
- **E18:** the fuse and knife at one and a half times.
- **E22:** the fields each protocol has; fill down.
- **E26:** a supply carried through a plant view.
- **E28:** the class letters for a meter, a battery and a drive. The first two were checked against the standard's preview; a drive wasn't in it.
- **E34:** the rows, listed from knowledge of the standard and not from a copy.
- **E35:** whether a tester could work down the printed set with the panel in front of them.
- **Step 8:** whether DB-01 and CP-02 read as their drawings do, sheet for sheet, and what in §6 couldn't be drawn.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

- **Step 0, PR 175.** The list's `plant-marks.png` and `.svg` share a name with v0.5's picture of the marks, which three built v0.5 documents point at. v0.5's is kept as `docs/mockups/plant-marks-v0.5.*` and those three documents point there; the v0.7 picture takes the name the list gives, so it syncs with the folder as it is.
- **Step 1a, PR 176.** E13: the names are dragged with the rail or block selected, each outlined as a label block is; the buttons back are *Left name back to its place* and *Right name back to its place*. The offsets are kept on the element (`namesAt`), so `FORMAT_VERSION` is 29. E11: a field wire's *Show colour* tick shows what prints, as *Show number*'s does, and says *(field wires don't, usually)*. E10: an energy meter keeps the stored value `meter`; a usage meter is `usage-meter`.
- **Step 1b, PR 177.** E16: a prompt isn't drawn from the list of windows that dock, so Terminals is drawn on its own, as Renumber is; `docking.allowed` is off in Design, which takes `⌃` and the dock guides from every window there. E17: what's reached from a supply's return through closed links only (no load) is counted back from the return, above every count from a phase (`RETURN_COUNT`). E32: the sentence is CK-65, a statement of its own at the head of the Check section.
- **Step 2, PR 178.** E19: `viewLayout()` and `drawView()` (`symbols.ts`) replace `plantViewLayout`, `moduleViewLayout`, `sideViewLayout` and their three drawings. Checked against 0.6.27's code on the fixtures (108 views, every prim; 48 sheets, pixel for pixel: no difference) and on 520 made-up usual and module views, partial, power by others, marked, with ids and ports (no difference). Decided while building: (1) a view's origin is its own side's edge at its first terminal, as the usual view's and a module view's always were; a view with groups on chosen sides used its box's corner, so one drawn at 0.6.27 moves on its sheet and its wires follow its terminals. (2) With terminals on more than one side the box is made even about the widest row's terminals (E7); a view with one side keeps 0.6.27's ends, where a wide group name at one end can make them uneven, so that the usual view doesn't move. (3) The breaks are at the two ends of the row of the view's own terminals, so on a view with its terminals on the left or right they're across its top and bottom, *Power by others* written above the top one. (4) E9: with a width typed, the box is set round the row of boxes, as far from the first as from the last; a name wider than its box at an end is kept inside, the row spread into a little less room until it fits. Group names are still measured at 2.5 mm, as the usual view measured them, until E12. E8: *Flip* and its axis go from plant views; a flip held in a file is ignored. Help no longer mentions an `F` key (it went in v0.6).
- **Step 3a, PR 179.** E4: decided while building: (1) Anything that makes plant from names given where numbers go (code, templates, Claude's tools) makes each name an id on a number of its own, numbered on from the highest number given (`numberTerminals`, `src/core/terminals.ts`); a name kept apart by its point (`R2.C`) is the id `C`. (2) A wire, a view's shown terminals, a point's terminals and a terminal's settings can name a terminal by an id only one of the device's terminals has, so the fixtures and Claude's tools still wire to `L` or `DI1`; what's kept is the number. (3) The one-line entry matches a terminal typed again by its id to the one it had, in the same point first, so its number doesn't change (DR-67: numbers never change by themselves). (4) *Hide terminal numbers* is a tick in the Terminals window, the one place a device's terminals are set. (5) Down the left and right, the number's box is square at the edge and the id's box beside it is as wide as the longest id needs, ids always written across. (6) A port with numbers hidden shows its symbol alone. (7) A terminal with no id on a view whose ids are written up writes its number up its box too, as the ids are; on a view of short ids, across. (8) BMS-01's valve actuator was given terminals named 24, 0 and Y: 24 and 0 are whole numbers, so it's now numbered 1 to 3 with those as ids; its field row is a unit higher so a drive whose ids are written up still fits on its sheet. Checked on a sheet of the cases in *To look at once built*: the power supply, a pressure switch, a relay output with COM, NO, NC, a mixed device, and a module's channels, numbers shown and hidden.
- **Step 3b, PR 180.** E12: `PLANT.group` is the detail size, so a group is measured as well as drawn at 1.8 mm, and the rows close up; a module's heading is drawn at the tag size explicitly. E6: decided while building: (1) the mark's place round the outline is kept on the view as `markAt`, 0 to 4 round the box (each edge 0 to 1 along it), so it keeps its place on its edge when the box changes size; (2) the white behind it is a box the size of the mark: centred on the line, it hides the line exactly where the mark sits, whatever its shape; (3) the unit's extra depth is on the view's own side's band, the one whose names the mark's inside half would reach; (4) the text starts lower only while the mark is on the edge the text is on, and moves back up if the mark is slid to another edge; (5) the mark is dragged by a ring round it, shown while the view is selected.
- **Step 3c, PR 181.** E3: a link end turned by hand is marked `params.turned`, which `turnLinkEnds` leaves alone; `Rotate` and `R` are offered on a link end as on any part that turns. The README's finished sheet and terminal block pictures are retaken for E4, E12 and E6; the Draft and Simulate pictures are retaken at the end of step 4, once its parts are in.
- **Step 4a, PR 182.** E23: decided while building: (1) the overload relay's pole is drawn as its lead through a heater, a box with the thermal step in it, and struck through while tripped; (2) its *Setting* is a text setting on the part, shown only for an overload relay, printed beside it (as a fuse's *Rating*); (3) with more than one auxiliary of a kind, the second is 195-196 or 197-198; (4) a motor protection breaker's thermal mark sits beside each pole's contact; (5) every kind of breaker (breaker, RCD, overload relay, motor protection breaker) is protection a supply carries through, in one place (`isProtective`). E24: the push button's emergency stop is a mushroom (a half disc) with a latch notch on its stem; the selector's *Key operated* tick is its *Head*, Knob or Key, an old tick read as Key.
- **Step 4b, PR 183.** E25: decided while building: (1) the marks: a mechanical link to a box with *p* (pressure) or *θ* (temperature), to a float (level), to a box with a flow arrow (flow); a position switch has the cam's V on its blade and no link. The list doesn't name the symbols; these are the usual IEC 60617 ones, worth a look against your references; (2) every quantity is tagged B (the class), not BP or BT, as Ferrule uses class letters alone everywhere; the two unused sensor kinds in `designations.ts` became one; (3) linking the contact to a coil clears *Operated by*; (4) the legend and Simulate name it by what works it (*Pressure switch NO*). E26: (1) In and Out are joined on a view where both are shown, as a terminal's two sides are; in Simulate they're joined on the device's own terminals, so a pair split over two views still carries current, though its two wires keep their own numbers and colours there; (2) a plant view is never wired across itself, a *Through* point included; (3) a *Through* point is never on or off, so no condition, interlock or expectation names it and its Properties don't offer them. E28: (1) a plant view with no class shows `?` as its tag, and one with a class not yet numbered `B?`, as every other part does; (2) the Check finding is a warning naming each by its description; (3) *Prefix* reads *None: pick one or type a tag* in red until one is picked or a tag typed; (4) the class letters are the list's, in its order, with *None* first and *Other…* last.
- **Step 5a, PR 184.** E31: (1) in the title block the latest revision's status is printed large in a band along the top of the revisions, where the row of column labels (Issue, Date, Drawn) was; the four rows under it are each issue, date, drawn by and its own status, without labels, as in the mockup. The block's other cells and its width don't change; long text in a revision cell is squeezed to fit; (2) the status is printed as typed, not in capitals; (3) the Revision list's description column is narrower, to make room for Status. E34: (1) the table is drawn as *PANEL DATA* across its top and two columns, name and value, sized to the longest; (2) a ticked row with no value is drawn with its value cell empty; (3) each row's example is greyed in its empty box in Properties; (4) the rows' order is the list's.
- **Step 5b, PR 185.** E33: (1) a wire's own size is the whole wire's (as its number and cable are), not each leg's; it prints once a sheet with its number, after its colour and before a cable; (2) "a wire on that conductor" is a wire on its supply as numbering has it (NU-7): one landing on its blocks or rails or looped from them, so a wire past a breaker or contact is on no supply and has no size unless given one; (3) giving a wire its supply's size clears it; (4) sizes are written without the unit, *mm²* typed is dropped, and offered from 0.5 to 50; (5) the table's supply rows are the tag, supply name and conductor name (*1 Mains L*), every conductor including switched lines; Signals and Earth start empty, typed in its Properties; (6) the bill of materials lists no wire today, so nothing is added to it.
- **Step 5c, PR 186.** E27: (1) the lock is a setting under *Project…* → *Numbering*, with *Locked at issue C* beside it (*Locked* with no revisions); it's noted there, not printed on the sheets; (2) it keeps plant tags Renumber gave, and a contact's pole, as well as tags, terminal numbers and wire numbers; a contact added under a coil takes the lowest pole free; (3) something added takes the next free letter as two parts at one place always have, which is A first (`3-22A`), not B as in the list's example; (4) *Released from Lock numbering* is shown only while the lock is on, on what has a number and isn't locked by hand; (5) CK-10's *n items not numbered yet* gives way to *n items added since aren't numbered yet* while the lock is on; (6) Check's *Show* on a count steps through what it counts, the window staying open, reading *Next (2 of 5)*; (7) the moved-part finding reads a tag as prefix, sheet and column (a terminal's as sheet and column) and says nothing of a tag typed in another form; it's one finding naming each.
- **Step 5d, PR 187.** E33, ruled by the user on 30 Nov 2026 after PR 185: a size printed for a wire always has its unit, `1.5mm²`, with no space, as the ruling wrote it; the Wire sizes table's sizes print the same way (`2.5mm²`). Sizes are still typed without it. Recorded in E33 on the list. The README pictures that show a title block (the editor, Simulate, the drawing sheet and Annotate) are retaken for E31's status band.
