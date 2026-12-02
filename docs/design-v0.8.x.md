# Ferrule v0.8.x: the plan for the first fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, PRs 196 to 204, build 0.8.9) and stopped for testing. **This plan is the first fix build at that stop:** the fourteen entries the first day's testing raised, E38 to E51, ruled and cross-checked on 2 December 2026. Round two is still not started, and nothing of it is built here.

It runs straight through, with no stop inside it, and ends with a build for the user to carry on testing. More fix builds may follow: round one doesn't close until its features are significantly stable and drafting has little friction, on the user's word.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 51 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read its head (the lock, the quality-of-life test, the rounds) and E38 to E51. Each has *What's wrong*, what's wanted, the calls made and whether the user kept them, *For whoever builds it* and *To look at once built*.
3. `docs/functional-specification.md`: what build 0.8.9 does, as numbered statements.
4. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `qa_pics\Sketch 2026-12-02 lamp-test-right.png` (E44, the user's own sketch: read it for where things sit, not its lettering) and `e45-source-first.patch` (E45, a change and its test, run against PR 204).

**Each entry names where its code is, as read at PR 204.** Those were read from the source when the entry was written, and E45's was run. They're pointers, not a design: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user, not into the build.
- **This build is these fourteen and nothing else:** E38, E39, E40, E41, E42, E43, E44, E45, E46, E47, E48, E49, E50, E51.
- **Round two isn't built, in whole or in part:** E2, E4, E6, E7, E12, E18, E19, E20, E21, E22, E23, E34. Nor is the struck-through E3, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\ideas.md`.
- **The lock holds, with its test.** Nothing is added but what the user has logged in the list. A fix or a quality-of-life improvement logged while this runs (E52 on, marked for this build) is built in the step it belongs to, or in step 6 if that step has merged; note it in §6.
- **Where an entry's calls are marked *not ruled*,** build them as written. They're listed in §5 and judged on the build.
- **Several entries change an entry round one built:** E39 turns E36's order round at the left end; E42 turns round which way `Ctrl` works (E37, v0.7 E13); E43 and E47 change E16 and take away E29's coloured leg; E51 replaces E24's greyed rows; E45 follows E28. The later entry wins, and the earlier one's statements are rewritten.
- **One place for each thing.** A value set in two places, or a button doing what another does, is a fault in the step.
- **Plant and modules share code** wherever an entry covers both (E50, E51).
- **A rule for Check** (the user's, in E49): an abundance of unnecessary warnings stops users resolving the warnings. No step adds a finding the list doesn't ask for.
- **No backwards compatibility.** A step that changes what a file holds moves `FORMAT_VERSION` on and rebuilds the examples.
- **The specification moves with the code,** in the same PR: each statement an entry changes is rewritten to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section.
- **Standards named in the list are the user's references.** Never write that Ferrule complies with one.

## 3. The order of work

Seven steps after step 0. The first three move nothing on a printed sheet; the last three do, each in its own way, so what moves can be told apart.

| Step | Entries | What it is | On a printed sheet |
|---|---|---|---|
| 0 | | Set up: the list and this plan into the repo; `CLAUDE.md` brought up to date | Nothing |
| 1 | E45, E48, E49 | Simulate's current and Check's findings | Nothing |
| 2 | E50, E51 | A view's Properties: *Go to plant*, and one line a view | Nothing |
| 3 | E42 with E46; then E40 | Dragging labels, tables and ratings | Nothing |
| 4 | E43 with E47 | Colour through field wires | Colours only |
| 5 | E41; E44; E39 | Text on the sheet | Labels, lamps and rail names |
| 6 | E38 | The Wire sizes table's rows | Nothing, if the examples keep their rows |
| 7 | | The examples checked; **the build; stop** | |

## 4. Each step

**Step 0. Set up.**
- Stage `enhancements.md` from the folder and bring it into the repo as `docs/enhancements-v0.8.md`: it has E38 to E51 and a rewritten head, and E16, E29 and E36 each carry a note of what changes them. Copy this plan in as `docs/design-v0.8.x.md`.
- Not into the repo: `qa.md`, `qa-round-one.md`, `review.md`, `test-workbench.md`, either kickoff, `e45-source-first.patch` as a file (it's applied in step 1, not kept), anything in `qa_pics\`, any picture in `mockups\` that isn't there already, or anything in `..\v0.9.0 Notes\`.
- Bring `CLAUDE.md` up to date: the plan being built is this one; the list is 51 entries; round one is built and at its stop, with fix builds on the user's word; the lock's quality-of-life test, from the list's head; no stop inside this build. Round two's stops stay as they are.
- The version moves on by one in this PR, as in every PR: the build stands at `0.8.9`, so step 0 is `0.8.10`.

**Step 1. Simulate's current and Check's findings.** Three small, separate changes. No sheet moves.
- **E45:** apply `e45-source-first.patch` (`flow.ts`, and its test of eight cases), or build the same. Run the whole suite. Then look at CP-02 sh. 2 and sh. 14 in Simulate: the 0 V runs from the rail into S2 on both.
- **E48:** the earth block joins the parts whose unused terminals aren't listed (CK-6).
- **E49:** a module's unwired channels are one info line with no *Show*; plant's two findings are untouched; *Hide info* in Check's window, remembered as a setting. The benchmarks' lists of what Check finds (`docs/benchmark-*.md`) and the fixtures' tests change with it.

**Step 2. A view's Properties.** One PR: both are in the plant view's part of `Props.svelte`.
- **E50:** *Go to plant*, and the same for a module view to Design's Controller view. A test that the Terminals window stays open when the workbench changes.
- **E51:** terminals and channels on another view leave the tick list and are given one line a view, with one *Go to*. Plant and module by the one piece of code.

**Step 3. Dragging.** Nothing moves on a sheet until something is dragged.
- **E42 with E46, in one PR:** both are the pointer's handling in `Canvas.svelte`. A label block and an end name go anywhere when dragged, and `Ctrl` snaps; the contact table the same, and it's dragged only once its coil is selected. A click on a row still jumps with nothing selected; a click elsewhere on the table selects the coil. Reword every hint that names the key.
- **E40 after it, its own PR:** a part's rating is a second block, on the isolator and breaker, fuse, transformer and motor, by one piece of code. The file gains its place: move `FORMAT_VERSION` on.
- **Before the step, take print pictures of every sheet of CP-01, DB-01, CP-02 and BMS-01; after it, compare.** Nothing may differ.

**Step 4. Colour through field wires.** E43 and E47 in one PR: both are `legcolours.ts` and what a field leg is.
- A field leg joins its ends in the colour graph, takes no colour and gives none. The leg on an Incoming supply's arrow is a field leg like any other (E29's exception goes); the arrow still gives its conductor's colour.
- A field wire's *Core colour*, *Stripe* and *Show colour* are greyed, with a line saying why. Its colour is taken off when *Kind* is set to *Field wire* by hand and when a file is read; a wire that's a field wire only by where it's drawn keeps what it has, unused (§5).
- **Compare the print pictures.** What may differ: the returns E16 left uncoloured take their colours again (the list is in `design-v0.8.md` §6, step 4), and the incoming cable's legs lose theirs. Nothing else.

**Step 5. Text on the sheet.** Nearly every sheet moves here. Three PRs, so each change is seen by itself.
- **Take the print pictures again before each PR, and compare after.**
- **E41:** a part's label at 1.8 mm under its tag, closed up, both still ending against the part: `tagAndLabel` and the three parts that draw the same layout themselves (coil, earth block, cable screen). Look for a label that now sits on something.
- **E44:** the lamp's test terminal mirrored to its right, as the sketch has it; the tag and label where a lamp without one has them. CP-02's `lamp` helper taps the LT rail two units right of the lamp instead of left: every sheet with a lamp changes there.
- **E39:** a block's or rail's left end reads `(FCCT) 9`; the right end stays `9 (FCCT)`. Every power sheet changes at its left edge and nowhere else.

**Step 6. The Wire sizes table.** E38, its own PR.
- The four typed fields go and the table holds a list of rows the user adds: a name, a colour from the pickers, a size that can be empty. A part has no list among its fields yet: work out how it's kept and edited in keeping with a list that's there already, and note it in §6. Move `FORMAT_VERSION` on.
- The examples keep the rows they print today, as added rows (§5), so their sheets don't change: compare the print pictures to see it.

**Step 7. The examples, and the build.**
- Rebuild CP-01, DB-01, CP-02 and BMS-01 with everything this plan changed. Check each opens, prints every sheet, and that Check finds only what its benchmark lists.
- **Make the build** (the publish job), and check the three examples add and open in the built exe.
- **Stop, push-notify the user with the release's link, and send the report** (§5 and §6, each step's PRs, anything left unticked and why). Nothing more is built without the user's word.

## 5. Built as ruled, to be judged in testing

Calls in the entries that the user hasn't ruled on. Build them as the entry has them; they're judged on the build.

- **E45:** the live side goes by the same order as the return, turned round (the one change does both, and it was run).
- **E47:** narrowed at the cross-check. A wire that's a field wire only by where it's drawn keeps a colour set on it, unused, so a part dragged below the boundary and back loses nothing. The colour is taken off only when *Kind* is set by hand and when a file is read.
- **E38:** the examples keep the rows they print today, as added rows.
- **E49:** the row of counts in Check's window is otherwise as it is.
- **E44:** +V's name is moved only if it doesn't clear LT's line.

To judge by eye on the build: E41's labels closed up under their tags across the examples' sheets, and E44's LT at three-unit pitch.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

**Step 1 (PR 206).**
- *E45:* `e45-source-first.patch` applied as it was, with its test (`src/core/v08e45.test.ts`).
- *E49:* with *Hide info* ticked, *Info* keeps its number and is greyed, as a kind with none is, so it can't be picked; if it was the kind showing, the list goes back to *All*. The spares' line reads *Spare: 17 controller channels* (*1 controller channel* for one). It's counted from every point a module's channel would have been reported for before (an input but a supply in; a contact, powered or analogue output), on modules with at least one view.
- *E49:* with no findings at all it still says *No problems found*; with only info and info hidden, *No errors or warnings*.
- Found while looking, not this build's: CP-02's cover sheet has its *Rails* heading printed over the first line of its notes (as at 0.8.9).

**Step 2 (PR 207).**
- *E50:* a module view's button reads *Go to module*, as it goes to a module and not to plant; it's otherwise the same button and code. It picks the module as clicking it in the Controller view does (`designPick` with the module), not by its controller and slot.
- *E50:* Design's Plant table now brings the picked plant's row into view when it's picked (`DesignTable.svelte`), so *Go to plant* opens on its row; Check's *Show* on a Design finding gains the same. A row in a folded system stays folded.
- *E50:* the Terminals window's test reads the source (`src/web/terminalsopen.test.ts`): the editor's runes don't run under `bun test`. Checked in the browser as well.
- *E51:* a run written as a range is three or more that follow one another in the list (*IO1–IO8*, *1–3*); two are written with a comma (*7, 8*).

**Step 3, first PR (PR 208).**
- *E42, E46:* the drag rule and what letting go of a contact table does are in `src/web/labeldrag.ts`, so they're tested; `Canvas.svelte` calls them. A drag counts as one once the pointer has gone 0.3 units: a table dragged with its coil not selected does nothing when let go (it doesn't jump to a row or select the coil).
- *E42:* no hint in the interface named the key; the specification's keyboard and mouse table gains a line for it, and the README says it.

**Step 3, second PR (PR 209).**
- *E40:* the isolator's only rating is an overload relay's *Setting* (a breaker's or isolator's current is its label, as in the examples), so the four parts are the overload, the fuse, the transformer and the motor. One function draws the rating for all four (`ratingText`), and the place is the element's `ratingAt`, beside `labelAt`.
- *E40:* Check's *label overlaps* finding looks at a part's label block and its rating, each on its own, where it looked at the two as one box: the same finding, no new one. The examples' findings are unchanged.
- *E40:* while dragged, the rating's box moves with the pointer and the text follows when it's let go, as a label block's does.

**Step 4 (PR 210).**
- *E43:* a field leg drawn last starts a fill from its two ends, so the panel wire beyond it takes the colour whichever order the loop is drawn in.
- *E43:* the print pictures moved where `design-v0.8.md` §6 (step 4) listed: CP-02 sheets 2 to 13, 20, 26, 27 and 29, CP-01 sheets 10, 13, 15 to 20 and 25 to 29, and BMS-01 sheets 2 and 4, each a return taking its colour letters again. Nothing else moved. The incoming cables print no colour, as field wires didn't already, so no sheet changed for them. Where a return's label now has its colour, a few run across a part's label on CP-01 sheet 10 (*HEALTHY*, *OVERRIDE*); they're for E41's step, or to drag clear.
- *E47:* *Show colour* on a field wire is greyed and unticked, and shows whether it has a colour or not; *Core colour* shows *None* there, as the colour isn't used. *Show colour* ticked on a field wire in a file is kept but prints nothing.
- *E47:* Colour check draws a field wire as uncoloured (hatched grey), as E16 had it for one with none.

**Step 5, first PR (PR 211).**
- *E41:* *closed up* is worked out, not picked: the label's baseline is raised by the difference between a 2.5 mm and a 1.8 mm cap height (about 0.28 units), so the gap above its letters is what it was. The earth block's tag sits that much nearer its label. The cable screen's cable line (already 1.8 mm) follows its label at the 1.8 mm line pitch.
- *E41:* the timer coil's label goes the same way. An Incoming supply's label (free text by its arrows, with no tag to its left) and a plain box's are left as they are, as they aren't a part's label under its tag.
- *E41:* print pictures: 29 of 95 sheets moved, each only at part labels. Check's *label overlaps* findings on the four fixtures are unchanged, so no label now sits on something it didn't before. A one-line label that wrapped at 2.5 mm may now fit on one line (CP-02 sheet 2's *EMERGENCY STOP*).

**Step 5, second PR (PR 212).**
- *E44:* +V's name clears LT's line (it ends about 1.2 units right of the lamp, LT's line is at 2), so it isn't moved.
- *E44, CP-02:* five lamps sit at the control rails' right end (x 142: lifts 1–3 and 4–6, the two air handling units, extract fans), where a tap two units to their right is past the rails. **The control sheets' five rails are two units longer (to 144) and their section box one unit wider**, so every control sheet's right-hand rail names move two units right, still inside the section. The other ways tried were worse: bringing those lamps in two units ran their −V wires through their relays' contact tables and renumbered their tags; tapping LT at the rails' end put a dot on the CCT wire's crossing.
- *E44, to judge by eye:* each LT wire's label (`11 Rd`) now reads up between the lamp's contact and its LT line, beside the contact's *13*; and where a lamp's neighbour is three units away, LT's name sits close to the next lamp's +V line, as it sat close to the one before when it was on the left.

**Step 5, third PR (PR 213).**
- *E39:* print pictures: 67 of 95 sheets moved, each only at a block's or rail's left-end name (on CP-01 sheet 9 and CP-02 sheet 14 that's rails that start mid-sheet). Check's findings are unchanged.

**Step 6 (PR 214).**
- *E38, how the rows are kept:* a part's fields are text, number, select or tick only, so the rows aren't fields: they're a list on the table itself (`sizeRows`, beside `labelAt` and `namesAt`), read and written like any other part of the file, and changed by four small changes (add, edit, move, delete), each one step to undo.
- *E38, how they're edited:* in the table's Properties under its line about the supplies, a row each: its name across the top, and under it the colour and stripe pickers a wire uses, the size (typed, with the usual sizes offered), ↑, ↓ and ✕; *Add row* under them adds an empty row at the end. It follows the revision list (rows of fields, ✕ on each, *Add* under), with ↑ ↓ as the network's device list has them. The table's *Size* stays a field as before.
- *E38:* violet on the colour list is `Vt` (the code a wire's *Core colour* has), so an *External voltages* row prints `Vt`; the entry's `Vi` was the idea, not the code.
- *E38:* the examples keep their rows as added rows (CP-02: *Signals* Wh 0.5, *Earth* GnYe 2.5; DB-01: *Signals* with none, *Earth* GnYe 2.5): the print pictures are identical before and after.
- *E38, for you to decide:* Claude's tools (`mcp-tools.ts`) could set the old fields as a part's params; they have nothing for the rows, so a table placed through them starts with *Signals* and its rows are edited by hand. Giving them the rows would be a new tool option, so it's left for your word.

**Step 7 (PR 215).**
- The four fixtures rebuilt from `main` open, print all 95 sheets, and Check finds what their benchmarks list (CP-01 and CP-02 now with no warnings, their spare channels one info line each; DB-01 none; BMS-01 its one device warning, as before).
- The README's `drawing-sheet.png` (CP-01 sheet 10) retaken: the returns' colours, the labels at 1.8 mm and the rails' left ends. `terminal-block.png` isn't retaken: it doesn't match any sheet of the four fixtures as they print now, so where it was taken from couldn't be found; its screen's text is now 1.8 mm on the sheet. The editor pictures still show the help button (as round one left them) and don't show this build's Properties or Check changes.
- Found while looking, as at 0.8.9 and not this build's: CP-01's rails start so near the frame that the left-end name runs onto it (now its `(24DC)`, before its `3`); CP-02's cover sheet prints its *Rails* heading over the first line of its notes.
- `app.test.ts`'s examples test (building CP-02 and DB-01 without the router) ran close to its 5 s limit here and once went over, on `main` as well as on the branch; CI passed it every time.

## 7. After this build

- **Testing carries on** on this build, by `qa-round-one.md` in the user's folder: its entry-by-entry list for round one's 24, the examples against their drawings (point 45), and the friction pass. Most of it is still to do.
- **What it finds is E52 on,** built as the next fix build on the user's word.
- **Round one closes on the user's word.** Then, before round two's plan is written, each round-two entry is read against the final round-one build (`qa-round-one.md` §6).
- **Round two** is as `design-v0.8.md` §7 has it. Its stops stand.
