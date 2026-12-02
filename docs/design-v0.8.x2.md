# Ferrule v0.8.x2: the plan for the second fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9), and its first fix build on 2 December (`design-v0.8.x.md`, PRs 205 to 215, build 0.8.20). **This plan is the second fix build:** the eighteen entries testing 0.8.20 raised, E52 to E69, E70, a kitchen-sink project to test every build against, and E71, raised after the plan was first written, all ruled or decisive on 2 December 2026 and cross-checked against the source at 0.8.20 before this plan was written (§2a). Round two is still not started, and nothing of it is built here.

It runs straight through, with no stop inside it, and ends with a build for the user to carry on testing. Round one closes on the user's word.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 71 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read E52 to E71.
3. `docs/functional-specification.md`: what build 0.8.20 does.
4. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `review.md` points 116 to 137 (the findings behind each entry), `qa-v0.8.20.md` (the user's run), `v0.8.20 qa_pics\` (screenshots, two recordings and three test projects), and `qa-116-118.patch` (E52 to E54 and E71, applied in step 1, not kept).

**Each entry names where its code is, as read at 0.8.20.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user.
- **This build is these twenty and nothing else:** E52 to E71.
- **Round two isn't built, in whole or in part:** E2, E4, E6, E7, E12, E18, E19, E20, E21, E22, E23, E34. Nor is E3, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\ideas.md` (point 122 is there now).
- **The lock holds, with its test.** E70 passes it: a test project, adding nothing to the application. A fix or quality-of-life improvement logged while this runs (E72 on, marked for this build) is built in its step, or in step 7 if that step has merged; noted in §6.
- **Later entries win over earlier ones,** and the earlier statements are rewritten: E55 removes the rule E45's *no Incoming supply* cases test; E63 turns round E46's click off the rows; E68 finishes E47 (and E29's leg); E66 adds to NU-5 and NU-7.
- **Check gets no finding the list doesn't ask for** (E49's rule). E57 is asked for.
- **One place for each thing; plant and modules share code** wherever an entry covers both (E59, E60, E61).
- **The specification moves with the code,** in the same PR, keeping IDs; a new behaviour gets a new ID at the end of its section.
- **Standards are the user's references.** Never write that Ferrule complies with one.

## 2a. The cross-check, done before this plan

Every entry was read against the source at 0.8.20 and against the others. What was run, what it found, and what it changed.

**Run on a scratch copy of 0.8.20 (nothing pushed):**
- **E52, E53, E54** (`qa-116-118.patch`, about a dozen lines in `sim.ts` and `flow.ts`): the whole suite passes (804), E45's eight cases included. CP-02 sh. 2 with F2-14A open shows no current on S1 or S2. Three lamps fed from a rail, drawn either way, all run from the rail. The user's sensor runs from the rail. Lamps lit through LT carry current on their LT wires and returns. CP-02 and CP-01 at rest: every wire off a rail runs the right way (the ones flagged by my scan were sources feeding rails, correctly).
- **E71** (added to the same patch, about twenty lines more in `sim.ts` and `flow.ts`): the suite still passes (804). The user's case rebuilt: each input made in turn, then both, runs only the made contact's feed and return. All four examples at rest, every flowing wire listed before and after: six stop, all a valve's 24 V onto its *Open* end switch (S1), open at rest (CP-01 sh. 13 and 15, CP-02 sh. 29 four times): the same fault. Nothing else moves, DB-01's Through point included.
- **E55** (the stand-in rule switched off): **42 tests fail**, all ones that simulate rails with no source drawn. The four examples all draw an Incoming supply, so none of them is affected. The approach, set in step 1: `controlBusbars` (`testing.ts`) draws a source for its rails, which brings most of them back. The tests that test the stand-in rule itself are rewritten to its opposite (*no source, nothing live*), and E45's four *no Incoming supply* cases go with the rule.
- **The examples scanned for E65, E66 and E68:** 10 legs on Incoming supplies' arrows, none of them field wires today (CP-01 2, CP-02 2, DB-01 4, BMS-01 2): E68 changes those, and nothing else, on the print pictures. No example has a field wire between two panel parts or two boundary terminals: E65 and E66 don't move a printed sheet.
- **The user's test files** were checked conductor by conductor for E66: 1-29 to K1-31's A1 is already its own conductor (*1-29*), through the sensor; only 1-38/1-39's direct link merges two panel nets (6 terminals, number *1*).

**Changed by the cross-check:**
- **E66 narrowed** (ruled so by the user, 2 Dec 2026): only a field link with no field part on it stops the number. Stopping at *every* field wire would split each field wire from its boundary terminal. CK-21 and CK-32 (and the supply checks) read those conductors, so they'd all need rewriting to see through, for numbers that are already apart through plant. It's the case the user raised, and their note says plant works as intended.
- **E69 worked out** (marked in the entry, not ruled): the server can tell Edge and Chrome apart from the page, but not Helium or others, which say they're Chrome. Ferrule opens the app in the PC's default browser, so it uses that browser (from Windows' settings), then the one the page names, then the rest, each in turn.

**Compatibility between entries, settled:**
- **E52 to E54 before E55,** so the patch applies to the code it was tried on. E53 and E45 stay after E55: they're about a drawn source on another sheet, which E55 keeps.
- **E65 and E68 share `isFieldWire`,** and are built together. `validate.ts` works out a field wire for itself when it drops colours on reading (E47): it must use the same test, or an incoming leg's stored colour would survive a reopen. Step 5 makes it call the shared test.
- **E66 after E65 and E68,** as it reads what's a field wire.
- **E60 is modules only:** a plant view's list is ticked by terminal, so a shared common only matters for channels. **E61** changes `placePlantView`, duplicate and paste; the MCP tool `place_plant_view` (`mcp-tools.ts`) defaults the same way, and its description says so.
- **E63 with E64,** both in `Canvas.svelte`'s table handling; `labeldrag.ts`'s test of the *select* outcome turns round.
- **E67:** CP-01's screens set *Dashed* themselves, so the new default moves nothing printed.
- **E57 and E49:** the new info lines are info, so *Hide info* hides them and the Check button's count (CK-56) doesn't count them.
- **Files:** no entry adds anything to the file. E66 changes how conductors are grouped; they're worked out from the wiring and the examples are rebuilt, so no `FORMAT_VERSION` move is expected. If step 5 finds an opened file keeps an old grouping until an edit, it moves the format on and says so in §6.

**Not checkable here:** E69's read of Windows' default browser (it runs on Windows; CI's exe job only smoke-tests). The user checks it on the build.

## 3. The order of work

| Step | Entries | What it is | On a printed sheet |
|---|---|---|---|
| 0 | | Set up: the list and this plan into the repo; `CLAUDE.md` brought up to date | Nothing |
| 1 | E52 with E53, E54 and E71; then E55 | Simulate | Nothing |
| 2 | E57; then E56, E58, E62 | Check and Design | Nothing |
| 3 | E60 with E61; then E59 | A view's Properties | Nothing |
| 4 | E63 with E64; then E67 | On the sheet | Nothing |
| 5 | E65 with E68; then E66 | Field wires and numbers | E68: incoming legs only |
| 6 | E69 | Export PDF | Nothing |
| 7 | E70 | The kitchen-sink project, KS-01 | A new fixture; the others nothing |
| 8 | | The examples checked; **the build; stop** | |

Version: the build stands at `0.8.20`, so step 0 is `0.8.21`, and every PR moves it on by one.

## 4. Each step

**Step 0. Set up.** Stage `enhancements.md` from the folder and bring it in as `docs/enhancements-v0.8.md` (E52 to E69 and the head). Copy this plan in as `docs/design-v0.8.x2.md`. Bring `CLAUDE.md` up to date: the plan being built is this one; the list is 69 entries; the patch for step 1 is in the folder and never comes in. Version `0.8.21`.

**Step 1. Simulate.** Two PRs. Nothing on a sheet moves.
- **E52, E53, E54, E71:** apply `qa-116-118.patch`, or build the same. In E53, write the side test with `RETURN_COUNT` rather than the patch's literal. Tests: the transformer isolated (sh. 2 and sh. 14); three lamps fed both ways; the sensor's feed; LT lit lamps; two plant contacts on one feed, each made in turn (E71), and a Through point still passing current. Look in Simulate at CP-02 sh. 2 and a test sheet.
- **E55, its own PR:** the stand-in rule in `compile` goes, and Simulate's message when nothing supplies a project (`sim.svelte.ts` or the Simulate panel; word it as the entry has it). Tests per §2a. Look at a new project with rails and a lamp, then the four examples in Simulate.

**Step 2. Check and Design.** Two PRs. Nothing on a sheet moves.
- **E57:** an info line per confirmation, with *Show* and *Back to review* (an op that clears `confirmed`, in Check's window and in the point's Properties). Tests: confirm, the line, *Back to review*, an edit at one end.
- **E56, E58, E62, one PR:** the earth block's field; the Controller view scrolled to the picked module; *To draw*'s module lines.

**Step 3. A view's Properties.** Two PRs. Nothing on a sheet moves.
- **E60 with E61:** channels by their own pins; a further view starts empty (placed, duplicated, pasted, and by the MCP tool). Tests: CP-02's A16-7 unticked one by one to nothing; a view duplicated, empty, no CK-9.
- **E59:** the groups' table, plant and module views alike.

**Step 4. On the sheet.** Two PRs. Nothing on a sheet moves (print pictures before and after step 4's second PR).
- **E63 with E64:** `tableRelease`'s *select* outcome goes; the table's box while its coil is selected.
- **E67:** the screen's *Dashed* default; its cable line in the label block.

**Step 5. Field wires and numbers.** Two PRs. Print pictures before each and after.
- **E65 with E68:** `isFieldWire` gains the boundary terminal's field side and an Incoming supply's arrow; `validate.ts` calls it. **What may move:** the ten incoming legs (§2a) go dashed, unnumbered and uncoloured, with the panel wires beyond still coloured (E43). Nothing else.
- **E66:** `refreshConductors` and `netJoins`, per the entry. **Nothing may move** on the examples (§2a). Test on the user's case rebuilt: 1-39 to 0 V is *2*; Simulate still sees the link.

**Step 6. Export PDF.** E69, its own PR. The candidates' order as a tested list; the loop over them; the message naming each tried. Nothing moves.

**Step 7. The kitchen sink.** E70, its own PR, built last so its expected results are the fixed ones: KS-01's code, build script, tests and benchmark doc, its seven sheets as the entry lists them, each with its *What to check* note, and on the project list's example line after CP-02. `CLAUDE.md`'s fixtures gain it. Look at every sheet in print and in Simulate against its note.

**Step 8. The examples, and the build.** Rebuild CP-01, DB-01, CP-02, BMS-01 and KS-01; each opens, prints every sheet, and Check finds what its benchmark lists. Run the publish job, check the three examples and KS-01 add and open in the built exe, push-notify the user with the release's link and the report (§5, §6, each step's PRs, anything unticked and why), and stop.

## 5. Built as ruled, to be judged in testing

Calls in the entries the user hasn't ruled on. Build them as written; they're judged on the build.

- **E55:** Simulate's words when nothing supplies a project.
- **E57:** one info line per confirmation (not one for all); the button *Back to review*, in Check and in the point's Properties.
- **E62:** *Module 3 · UIO-16*, as the title row writes it.
- **E70:** KS-01's seven sheets as first chosen; later fixes add their cases to it.
- **E69:** the default browser first, then the one the page names, then the rest.

Also to try on this build, carried from 0.8.20's run: E45's live side (needs E52 and E53) and E51's ranges (need E60 and E61).

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

- **Step 1, PR 217 (E71).** Logged as point 137 after this plan was first written and before the build began; built with E52 to E54 from the same patch. On the examples at rest, six wires stop showing current, all a valve's 24 V onto its *Open* end switch, which is open at rest (CP-01 sh. 13 and 15, CP-02 sh. 29): the same fault.
- **Step 1, PR 218 (E55).** Simulate's message, *Nothing supplies this project: draw an Incoming supply.*, is a red line at the top of the Simulate panel, shown when the project has loads and no Incoming supply or plant power output (a transformer alone passes on only what its primary gets). The stand-in rule's `"rails"` source goes with it, and its special cases in the supply load and supply checks. `controlBusbars` (tests) draws an Incoming supply off the rails' right ends; `bare` leaves it out where a test counts wires. The stand-in tests are turned round (busbar, v0.4.x F2, v0.5 A57, v0.6 E49, the MCP simulate test), and E45's four *no Incoming supply* cases go.
- **Step 2, PR 219 (E57).** The line reads *Flow switch flow (FS1) to A3-23:DI1: confirmed by hand*, naming the point and channel as CK-32's warning does. The point's Properties had *Undo* beside *✓ Wired: confirmed by hand*: it's now *Back to review*, the same words as Check's.
- **Step 2, PR 220 (E56).** The field showing what's stored once an edit is done is on every number field in Properties, not only the earth block's: the same fault could show on any field the build rounds or clamps.
- **Step 3, PR 221 (E61).** Terminals a script names are shown as named (the MCP tool, the fixtures); E24's refusal stays where it was, in ticking. There's no copy-and-paste of parts besides *Duplicate* (`Ctrl+D`), so that's what *pasted* covers. A sheet duplicated (*Duplicate sheet*) still copies its views with their ticks and wires: CK-9 says so. A module view's continuation title (*DO5–8, continued from…*) reads channels by their own pins too.
- **Step 3, PR 222 (E59).** The *Groups* heading stays above the table.
- **Step 4, PR 223 (E64).** The box takes the place of the band that was drawn while a table was dragged, so there's one outline, not two.
- **Step 5, PR 225 (E68).** A wire set to *Panel wiring* takes its colour again from what it's connected to, as a wire just drawn does, so an incoming leg made a panel wire is coloured from its arrow. DB-01's incoming legs keep their size text (*120mm²*) as field wires.
- **Step 5, PR 226 (E66).** A field link counts as between panel parts when neither end is on a part below the boundary, an Incoming supply or a link end. In your three test files 1-39 goes on to a lamp, P1-43, not straight to 0 V, so there it reads *1-39*, its own potential; straight onto 0 V it reads 0 V's tag (tested, and on KS-01 sheet 4). Building a fixture is about 14% slower: the field side of a boundary terminal is found from its geometry each time conductors are worked out.
- **Step 6, PR 227 (E69).** A default browser passed over as not Chromium-based: Firefox, LibreWolf, Waterfox, Floorp, Zen, Internet Explorer, Safari, SeaMonkey, Pale Moon, Tor. Anything else is tried, and if it can't print, the next is.
- **Step 7, PR 228 (E70).** KS-01's numbers case (sheet 4) is on Spare 24V, which nothing feeds: on Controls its short stopped Simulate for the whole project, sheet 1 included. Sheet 1's TESTED lamp has its +V through a contact of FAULT, so it's dark until the lamp test is held. Sheet 7's lamps with LT are 8 units apart, so their labels don't overlap. Check's findings on KS-01, incidental ones included, are pinned in a snapshot and listed in `docs/benchmark-ks01.md`.

## 7. After this build

- **Testing carries on** on this build, with KS-01 as the first thing opened: what it finds is E71 on, for a further fix build on the user's word.
- **Round one closes on the user's word.** Then, before round two's plan is written, each round-two entry is read against the final round-one build (`qa-round-one.md` §6).
- **Round two** is as `design-v0.8.md` §7 has it. Its stops stand.
