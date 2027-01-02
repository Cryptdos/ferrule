# v0.9's twentieth build: the build pack's review and the sweep before v0.10 (E584, E902 to E954, E957 to E959 and E964, ten PRs)

*Written 1 Jan 2027, 13:56 on, on the user's word then: "Great work. All looks good. Happy for it to go in". It takes in what he ruled that day, from 06:49: what the last build left (E584, E902), the review of the build pack, and the sweep before v0.10. **It was started at 14:53 the same day** ("you can do everything here please").*

*Two PRs were added on 2 Jan 2027, from the packs he'd printed and read: what he ruled on them that morning (05:56 to 07:15), most of it in PR 7, and the last six, which were to be a small build of their own, in PR 8. His words (07:13): "Build first, get everything wrapped that we've got on the docket -- sweep very last thing".*

*PR 9 is the one plain fault that sweep found in the packs (E957), put right before the release, on his standing word for a plain fault (31 Dec 2026, 11:38). What else it found is in its note, for him.*

*PR 10 is a little update after v0.9.197 was published, on his word of 2 Jan 2027, 11:40: "build that in a little update now? then we start the week fresh with just the build pack check out". Two things found checking the published build (E958, E959), and one of the calls in the note, which he ruled at 11:42 (E964).*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. **The list's sections** *From the build pack's review, 1 Jan 2027* (E903 to E914) and *From the sweep before v0.10, 1 Jan 2027* (E915 to E929), with E584 and E902, each where it was logged; and, for PRs 7 and 8, *From the build pack on paper, 2 Jan 2027* (E935 to E954). **Ruled** is the user's word, by its time; **as drafted** he's seen it, in words or a picture, and left it. Where the list and this plan disagree, the list wins and the plan is corrected.
3. **The draft's code,** in the notes folder as `pack-draft\`: a patch against `ec6d69a4` (0.9.188), the same as commits, the bench (E927), and a README saying which file holds what and what's only there for a picture. Ported entry by entry into Ferrule's own files with their tests; never applied or copied in.
4. **The pictures he ruled on,** in `mockups\qa188\`, named by their entries: seventeen, brought in at step 0 as `docs/mockups/qa188-<name>.png`. CP-02's whole pack and KS-01's door as drafted are beside them as PDFs, and stay in the folder.
5. `docs/functional-specification.md`: the statements each entry changes, named in it.
6. **Struck, not built:** E586, E908, E920, E922 and E925.

## 2. Ground rules

### How the PRs go

- **Six PRs, then two more, one for the sweep's fix, and a little update after the release,** in §3's order, each entry a commit of its own with its test, its specification and its KS-01 case; merged with a merge commit. The whole test run is done once before each goes up.
- **The version** goes on from `0.9.188`: PR 1 is `0.9.189`, the build `v0.9.197`, and with the little update `v0.9.198`.

### Rules, and entries turned round

- **R62, new** (E929, PR 6), his words of 1 Jan 2027, 10:26 and 10:28: **Check's warnings and errors are what's left to define; with none, a draft is fully defined.** A warning says something's still open, an error that two things can't both be right. Each names what, and goes once it's put right. An info is decided, and worth a look. None is ever false: what Ferrule can't be sure of isn't told as wrong.
- **R9 takes two more exceptions:** a strip's *Connection* starts at *Screw*, by its cost (E918; it was push-in), and *Supplies* has three rows built in, *Signals*, *External ELV* and *External LV*, empty to start (E921, E952).
- **R56 takes a choice** (E947, PR 8): a block's lower level has the lower number, or its upper where the panel's *Terminal levels* says so.
- **R22 is reworded:** a label plate is drawn in its colour on a schematic sheet too, where one's shown there (E926).
- **R39 stands:** Check's new findings are the ones E924, E927, E928 and E929 ask for.
- **R31 stands:** E902 is the router's, on a wire it's routing; nothing that's been moved by hand moves.
- **R40** takes the new names: *Signals*, *External ELV* and *External LV*; *Field side*, *Panel side*; *Strip*, *Where*, *Blocks*, *Terminals on them*, *Still to do*; *Label plate…*; *Swap with…*, *Put it on…*; *Terminal strips*, the inventory's; *Spare fuses*, *Terminal levels* and *Device labels*, *Panel data*'s. *Field 1* to *Panel 2* go, and *to review*.
- **Earlier entries turned round,** each said in its own line in the list: v0.9 E549's scale buttons (E903); E401's numbers of their own on a block's connections and E492's at a ring's ends (E904); E22's four a step (E905, E907); E10's and E111's page a bit size and its figures (E906); E486, E492, E554, E576 and E483 in part (E909, E910); E224's one name widened (E914); E400's and E401's four columns (E917); LA-122's push-in (E918); E544's rail first (E919); v0.7 E33 and DR-27 in part (E921); AN-21's typed *Signals* (E921); v0.9 E890 widened, DE-21's *to review* (E927); E230's *not a warning*, E687's line and E377's level (E929).

### The file

**The format moves four times:** 141 in PR 1, a block's level holding one number (E904, E917); 142 in PR 3, a size held by each length of wire, and *Supplies*' *Signals* and *External voltages* (E928, E921); 143 in PR 4, a shelf (E931); 144 in PR 8, *External ELV* and *External LV* (E952). **So a project saved in 0.9.188 won't open in v0.9.197** (R42); the examples are rebuilt.

**No library is added.**

## 2a. Where the entries meet

- **E904, E917, E909 and E584** are one thing: a terminal is a block with one number and one marker. E584's X21 is the only block on the examples with more, so it's redrawn in the same PR.
- **E916, E917 and the numbers list** say what's at the far end of a terminal's wires in the same words, by one function.
- **E917 × E918 × E919:** a strip pressed in the list that isn't on a rail opens *Lay a strip here…*; laid, it's open with its blocks on.
- **E903** and the Network view have one zoom and one drag.
- **E921 × E928:** a size is held by a length of wire, from one termination to the next, so that comes first. **E924** and **E928**'s checks read E921's sizes.
- **E907 × E914 × E924:** *rating not set* in the pack and Check's line for it go by one test of a part. What a relay's for is *Logic*'s words (v0.9 E862), held once.
- **E927 × E929 × E864 × CK-6 and CK-130:** one line for one thing (v0.9 E808). A wire left off is said as that; only what's wired, and still can't come on, is told so.
- **E913 is last:** it finishes the four examples by what Check says once all of it is in.

## 3. The order of work

| PR | Version | Entries | Moves on a print |
|---|---|---|---|
| 1. Terminals | 0.9.189 | Step 0; E904 with E584, E916, E917, E915, E918, E919, E903 | **KS-01:** 41, its ring both ways, with 13 and 32, its door plate and cut list (E584); 13, 15 and 24, strips with nothing set, screw now (E918). **BMS-01:** 12, the same. **CP-01:** 5, its strips 10 mm apart as its script says (§6) |
| 2. The drawing | 0.9.190 | E902, E926 | **CP-02:** 29 (E902). **KS-01:** its new sheet 50, so *of 50* on every sheet and a line in its *Contents* |
| 3. Colour and size | 0.9.191 | E928's lengths, E921, E928's check | **CP-01:** 16 to 20, 26, 28 and 29 (ten white legs of its signals', pink; its extract fans' enables, violet). **CP-02:** 1 (the two rows in its *Wire sizes*), 7 to 12 (its plant's enables, violet), 14 and 20 to 27 (its digital inputs, black before). **KS-01:** 3, 5 to 7, 40 and 48 (its two rows), 50 (its cases) |
| 4. The build pack | 0.9.192 | E914, E911, E907, E905, E906, E909, E910, E912; with E930 to E934, ruled while it was being built | **KS-01:** the notes of 41 and 43, where they say how the pack reads; 13, its tray a shelf (E931); 32, its cut list (E934), and 38, a line of its note (§6) |
| 5. A point's channel | 0.9.193 | E923, E927 | **CP-01:** 36 (its two fans' *Enable* named on their channels). **KS-01:** 6 (its note, on the door switch), 49 (its case; §6) |
| 6. A finished draft | 0.9.194 | R62 with E929, E924, E913 | What E913 puts right. **CP-01:** 5, 8, 9, 13, 15 and 36. **CP-02:** 1, 2, 8, 11, 14 to 20, 23, 29, 33 and 34. **DB-01:** 3, 4 and 10 to 14. **BMS-01:** 1, 3, 4, 6, 8 to 10, 12 and 13. **KS-01:** 35 (§6) |
| 7. The pack, on paper | 0.9.195 | E935 to E946, E948, E951 | No drawing of any example but what reads the cut list's order (E936): **KS-01:** 32, and the note on 38. The packs, all of them |
| 8. The last of it | 0.9.196 | E947, E949, E950, E952 to E954 | **CP-02:** 1 (its *Wire sizes*, two rows for one, E952; its note by codes, E953). **KS-01:** 7 (its *Wire sizes*), 12, 13, 22, 24 and 38 (a label on each device, E950; on 13 its build notes too), 27 (the codes, E953, E954), 48 (a wire of each, E952) |
| 9. The sweep's fix | 0.9.197 | E957 | None |
| 10. A little update | 0.9.198 | E958, E959, E964 | None |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

## 4. Each PR

### PR 1: terminals

**Step 0:** `CLAUDE.md` names this plan, and its folder table takes it and `mockups\qa188\`; the list, this plan and the pictures come in from the folder, each picture looked at for R45; the rules are read; `bun run bun:check`.

1. **E904, with E584.** A level's `on` is its terminal's id, where it was one for each connection: `model.ts`, `validate.ts`, `strips.ts`, `termnums.ts`, `termtable.ts`, `termpage.ts`, `schedules.ts`, `buildpack.ts`, `ops.ts`, `TermTable.svelte`, `TerminalsWindow.svelte`. With it go the *Terminals* schedule's *Connection*, a block's page's four rows, and *5 · field 1* in the numbers list (*5*). KS-01's ring both ways, X21 and X25, as the draft's script draws it.
2. **E916,** then **E917,** the table and the cell that wraps: the grid's own, for any column that says it holds several. Copied, sorted, filtered and searched as its words on one line.
3. **E915.**
4. **E918,** by `generatedBlocks`, so a strip laid and *Generate from numbers…* make the same blocks; one undo.
5. **E919,** on `ShortGrid` or `GridShell`; then **E903,** the Network view's `zoomAbout`, `wheelZoom` and `dragPan` taken out of it for both.

*Held to:* every strip on the examples taken off and laid again by E918 leaves no number without a block (CP-01's 175, CP-02's 199, DB-01's 10, BMS-01's 55, KS-01's 93); a fused or disconnect terminal's block is one; the table's two sides and the schedule's are the same words on every terminal.

### PR 2: the drawing

1. **E902, the contact:** a wire that goes through a part it's wired to, in at one terminal and out at another, is routed again round it, and no other wire is.
2. **E902, the coil's box:** a straight run just inside it is moved to the first grid line clear, staying straight, its contact table with it, where there's room; else left.
3. **E926.** An annotation that names its plate by id and holds how wide it's drawn, any size by its corner, its shape the plate's own (ruled 1 Jan 2027, 17:09, while it was being built: a layout scale, 1:2 to start, as planned); drawn by what draws it on its layout; out of the bill, the pack, the plates' export and Check's counts; in the DXF as a layout's plates are. Gone with its plate. Its *Go to* opens it on the panel.

*Held to:* on the examples, E902 moves the wires it names and no others; drawing and editing by hand, a wire set by hand never moves.

### PR 3: a wire's colour and size

1. **E928, the lengths** (format 142): a size set by hand is held by each length of wire, from one termination to the next, in place of the whole conductor's: on its legs, set and cleared together, where an earth wire's and a field core's are already (`ownSize`, v0.9 E680, E687).
2. **E921, the size from what feeds it;** then **one set by hand, carried on:** past it, on its breaker's other poles, and back along the neutral to the rail. By the draft's `wiresizes.ts`, read length by length.
3. **E921, *Signals* and *External voltages*:** their rows in *Supplies*, and with them what copies, pastes, exports and reads the supplies; colours with them, in place of a common's carried through a contact. Empty, colours are as they are now. The examples' pink and violet set by hand come off for them: 0.75 mm², pink and violet, on CP-01, CP-02, BMS-01 and KS-01.
4. **E921, where it's from,** in a wire's Properties; *Wire sizes* reading the two rows.
5. **E928, the check.**

*Held to:* CP-02's panel wires with no size from 301 to 17; no wire's printed size changes but where one was set; nothing's drawn thicker; a label asks only for the size it prints, so nothing's slower where nothing's kept (a script, Claude's tools).

### PR 4: the build pack

1. **E914 and E911:** what a part's picked by, in one function for the pack, the inventory and the bill (the draft's `picksaid.ts`); what it's for in *Logic*'s words (`logicsaid.ts`); what it's fed with read once with Check's (`supplies.ts`).
2. **E907, E905, E906,** then **E909** and **E910,** then **E912.**
3. About sixty tests say how the pack was. Each is turned round for what it was holding, never only for what it says now; where nothing's left of that, it goes, named in its entry's commit.

*Held to:* each example's pack against its panel by script, as the draft was: every part, plate, rail, length of trunking, earth bar and strip fitted once, every hole drilled, every cut-out cut, the pick lists as the inventory. Every page looked at. Pages, with the front one, near the draft's: CP-02 27, CP-01 26, DB-01 14, BMS-01 17, KS-01 72 (52, 38, 16, 21 and 106 before).

### PR 5: a point's channel

1. **E923:** a finding says its group as it's made, whatever it's about is called.
2. **E927, what works what** (the draft's `worked.ts`, with what it asks of `logic.ts`), **with its bench** in `src/bench/`: its panels drawn by Ferrule's own operations, its two judges, and a slice of each kind in the test run, of some seconds. The whole of it is a script, run before the PR goes up, its figures in §6.
3. **E927, what's said,** and its presses; the channel offered first; *to review* gone from Design, Controller, the schedule and the specification. `v04.test.ts`'s eight that say it are turned round.

*Held to:* the whole bench right, every answer, before the PR goes up: 56,316 wirings, and 15,000 panels at random or more, from seeds the draft wasn't run on. One wrong is a fault, whatever it's in. **And as quick as 0.9.188 on a job of six CP-02s:** a point's held against the channels its wiring reaches, not every channel, and what works what is read once for an operation.

### PR 6: a finished draft

1. **R62 and E929,** its twelve, each with a test that it's told and one that it goes.
2. **E924.**
3. **E913,** an example at a time, until Check has no warning and no error on it, and a test holds it there: CP-01, CP-02, DB-01, BMS-01. Its benchmark doc with it.
4. The build's last look round, and the README's pictures.

*Held to:* the bench's finished panels with nothing said, and each with one wire left off told, once.

### PR 7: the pack, on paper

What he found reading the packs printed, page by page, as he'd build from them. Ruled on two test sheets with every way it was done side by side: the drawing with figures round its edge and nothing by them, the table with every figure.

1. **E936 and E943,** the order rail and trunking go on, and spare fuses: each by itself.
2. **E935,** the one table and the one drawing, and what's a line or a place on them: E937 to E942, E944 to E946, E948 and E951. One commit a layer: the core, the inventory and the last pages, the print.

*Held to:* every figure in a table being so, and its check; every thing on a panel marked out, cut, fitted and labelled by one number, once; nothing under 1:12 on the largest panel; and every page looked at.

### PR 8: the last of it

1. **E949,** rail and trunking with what's screwed down, on one page.
2. **E950,** a second label, on the equipment, if it's wanted; **E947,** which way a strip's levels are numbered. Both in *Panel data*.
3. **E952,** *External ELV* and *External LV*.
4. **E953 and E954,** the short codes, a supply's colour first.

### PR 9: the sweep's fix

1. **E957,** a distribution block's ways counted with its line's rails.

*Held to:* CP-01's and BMS-01's blocks, with every wire drawn onto them, asked for as they were; no sheet moved.

### PR 10: a little update

1. **E959,** what Simulate counts as having no draw set, and CP-02's own draws.
2. **E958,** the pack's front page, its head and its title.
3. **E964,** a backplate's label plates with its equipment.

*Held to:* on every example, whatever's counted going once it's given a draw; every plate in the six packs fitted once; no sheet moved.

## 4a. What was checked before the build

- **Every file, name and line the entries point at** is there on 0.9.188.
- **The draft's sheets against 0.9.188's,** all 147: four moved, CP-01's 36 (E927) and KS-01's 13, 32 and 41 (E584). E918 tried on them as well: BMS-01's 12 and KS-01's 13, 15 and 24. No size or colour of E921's prints by itself.
- **Ferrule's own tests, run on the draft:** 5,159 of 5,263 pass. Of the 104 that don't, about sixty hold the pack's pages as they were; most of the rest a strip's numbers, KS-01's ring, the bill's words, and `v04.test.ts`'s *to review*; and six ran out of time, asking on a project nothing's kept for.
- **What they found in it, put right since:** a line marked *Right* (v0.9 E864) whose contact came off its rail was told twice, as nothing bringing it on and as never able to come on. A contact with one side still to wire is still to do, and CK-6 says so. CP-02's script took 30 s, not 10, each label on a sheet working every wire's size out again; the script asks once now.
- **The bench, run again after that:** every wiring, 56,316, with 225,264 answers, and 15,751 panels at random, with 61,434, all right; the whole of Check on 2,307 finished panels, nothing said of any, and on 230 with one wire left off, each told, and told once.
- **Two numbers on one level:** only KS-01's X21, on any example (E584).
- **How long it takes.** CP-02: every wire's size 6 to 20 ms, what works what 70, the whole of Check as before. **On a job of six CP-02s** (246 sheets, 1,356 points, 60 modules) the draft's slower than it should be: Check 6.2 s for 3.9, in the background, and with Controller open 190 ms an edit for 15, as each point's held against every channel. To put right as it's ported (PR 5).

## 5. What's built as drafted, for the user to look at first

1. **E917:** *Potential* and *Connections* gone from the strip's table, and a number put on a block that has one taking its place.
2. **E918:** a new strip starting as screw, 2.5 mm², or as the last one was.
3. **E905 to E907:** CP-02's door and a rail, and KS-01's door.
4. **E914:** a part's voltage, with none set, said as the one it's wired to, and its poles as what it needs.
5. **E926:** how big a plate starts: its words the size a part's tag is. Then any size, by its corner.
6. **E913's colours:** everything live off CP-02's UPS in orange, as its plate says; *Signals* pink and *External ELV* violet, both 0.75 mm², and *External LV* yellow, 1.0; plates over the isolators reading *ORANGE AND VIOLET WIRES STAY LIVE WITH THIS ISOLATOR OFF*; a distribution block on each of DB-01's four lines.
7. **The words** of E924's, E927's, E928's and E929's findings.

## 6. Changed during build

- **E921's *External voltages* came in as the build started** (1 Jan 2027, 14:52), his own addition on the picture of the *Signals* row; it's in PR 3 with it.
- **PR 1, step 0:** `bun run bun:check`: fixed at Bun 1.5.0, the newest (18 Dec 2026). The rules were read; those this build adds to or rewords are in §2. The seventeen pictures were looked at for R45: all are of the examples.
- **PR 1, E904, calls as built:** of a run of numbers put on from one block, the first takes the place of one that's there, and the rest go on free blocks after it, those the run frees among them. What it took off says so (*…, in place of 1-57*). KS-01's X21 is four standard blocks with a 4-way jumper, its ring both ways round on paper as it was; rail 9 is 210 mm long for it, and its pack's numbers under a strip's picture (E492) are gone with what they said. PR 4's pictures number the blocks.
- **PR 1, E916 and E917, calls as built:** a supply's said once, last, by its line in its colour; a wire's number that's another terminal's isn't said again beside it. A column dragged wide puts its rows back on one line; a strip gone to is fitted afresh. The numbers list is there only while some are unplaced.
- **PR 1, E918, calls as built:** it starts at the first stretch of the rail it fits. Longer than the rail, or over what's there for want of a stretch, it's laid all the same and the window says so. KS-01's X5, X21, X22 and X25 are set push-in, for what each is there to show, and its X0 starts 2 mm sooner, a screw fused block being the wider; its other strips, and BMS-01's, are screw. **Tests written on push-in blocks** ask for them (`pushin.testkit.ts`).
- **PR 1, E918, CP-01's sheet 5 moved as well,** which §3 hadn't: its script measured each strip before setting it to screw, so as push-in, and the gaps between them came out uneven. Measured as they're built, they're 10 mm apart, as it says.
- **PR 1, E919, calls as built:** a strip on no rail opens with *Lay a strip here…* on a rail with room: one with strips on it first, then an empty one, a backplate's before a door's; changed at the head as ever. From the *Terminals* schedule, *Terminals…* asked for a rail to lay a strip on that was already laid: put right with it.
- **PR 1, E903, calls as built:** *Fit* is the whole rail, along as well as up; it was its height alone, so a long rail opened part shown. Zoomed, the picture has no scroll bars and a pane's room round it. *Fit* is on the 2D picture only, as it did nothing on the 3D.
- **Found in PR 1 and not built, for the user:** the *Terminals* schedule's *Internal* and *External*, and the bill's *Tags*, could wrap as the strip's table does, by one word on each column. A block picked in the table could be brought into view in the picture while it's zoomed in. Check can say *20% spare, less than 20%*, where it's 19.6 and rounded.
- **PR 2, E902, calls as built:** the wire that went through its part is routed again by itself, so nothing else moves; where it has no way alone, with the others wired to that part. A coil's contact table goes over with its wire by a mark of the router's own (`xrefOver`), so it's back beside its coil once the wire's gone, and one put by hand stays put. CP-02's sheet 29 is the only one of the examples' with a wire just inside a coil's box (five), and none has one through a part: its *G* rail's colour is slid along, clear of one that moved. The cases are on a sheet of their own, KS-01's 50, *Wires*.
- **PR 2, E926, ruled while it was being built** (1 Jan 2027, 17:09): a plate shown is any size, by its corner, its shape kept, in place of a layout scale.
- **PR 2, E926, calls as built:** the plates are listed in a window, *Label plates*, which docks as the others do and folds away once one's picked; a box over them finds one by its words. By itself on a sheet a plate has the legends engraved on it for what goes through it, and the holes those go through, which on the panel are drawn with each part. Its corner goes along its own diagonal, to where the pointer's nearest it, the plate drawn at its new size as it goes. A double-click and its right-click menu go to it on the panel, as *Go to ↗* does. In the DXF it's on the annotations' layer.
- **PR 2, two tests were at the mercy of GitHub's runner,** and failed there on a busy minute with nothing wrong: one built four examples, which took 50 s where a test has 30, and is a test an example now; one times a long drawing against a short one, and takes each at its quickest of three.
- **Found in PR 2 and not built, for the user:** a picture's corner follows the pointer across and not down, where a plate's follows both.
- **PR 3, E921 and E928 are one commit:** a size's length and what feeds it are one reading of the drawing (`wiresizes.ts`), so neither can come out by itself. E928's check is its own.
- **PR 3, E921, calls as built:** a neutral shared with something that isn't known to be taken down, a module's common or a sensor's 0 V, keeps the line's size. Above a part the live goes through too, it's as the live above it: a double-pole breaker with 2.5 into it and 1.0 set further on has 2.5 into it on both. One size set on any of a wire that nothing feeds, and that's no signal, is the rest of it's. A wire cut in two by a part keeps its own on the supply's side, and prints there; the far side has it from that.
- **PR 3, E921, a relay output whose common isn't wired yet** is on *Signals* till it's fed, as the words have it (*one on any other IO point that no supply feeds*), so it's pink as it's drawn and its supply's colour once its common's on a rail.
- **PR 3, E921, a new *Wire sizes* table starts with no row of its own** (it started with *Signals*, empty); one typed on an older sheet as *Signals* or *External voltages* gives way to *Supplies*' row while that has anything.
- **PR 3, three ways a size was lost were put right with it:** a tee into an earth wire or a field core with its own size and cable, one cut in two by a part, and two joined back where a part was deleted, each dropped them.
- **PR 3, KS-01:** *Mains* is 2.5 and *Controls* 1.0, which it had none of, so its sizes say something. Its external voltages are on sheet 48 alone, so 40 hasn't moved; its sheet 35's signals were white by hand, as 48's were, and are the rows' now, so **35 moved as well**, which §3 hadn't. Its *Wire sizes* (sheet 7) has one row typed, *Earth*.
- **PR 3, E928, calls as built:** a line on a pan assembly has its busbars to step down on, so it isn't asked. Breakers are named where they've one pole, or three (*four pole*); more than three are counted. DB-01 has four of these to put right (PR 6).
- **PR 3, the long drawing's test timed the wait as well as the work,** and failed once on GitHub, 16 times for 12 times the sheets where it's 8 to 9 here, before and now alike. It times its own thread's work.
- **PR 3, how long it takes:** reading every wire's size is 3 ms on CP-02, and an edit there 5 to 8 ms longer with the rows' colours set; on a job of six CP-02s, 25 ms on 145.
- **PR 4, five entries came in while it was being built,** each on his word on a page printed from it (1 Jan 2027, 19:14 to 22:22), with the rest of what he ruled on the pages as drafted, which is in the list under each: **E930** (*TOP* written on the steel first, and arrows on *Across* and *Down*), **E931** (a shelf), **E932** (no piece under 1:12, and the one head), **E933** (a label plate by its picture, and tags only where there's something to ask) and **E934** (trunking's depth).
- **PR 4, what moved that §3 hadn't:** KS-01's sheet 13 (its tray, drawn as a UPS sled before, is a shelf, E931), its cut list on 32 and a line on 38 (E934). No sheet of another example.
- **PR 4, pages, with the front one:** CP-02 32 (52 before), CP-01 27 (38), DB-01 15 (16), BMS-01 17 (21), KS-01 73 (106). A few over the draft's: a strip part way along a rail has the rail's page either side of it (E907), and the plates have a list with pictures (E933). The largest panel's 54, its smallest drawing 1:11.99.
- **PR 4, E907 and E905, calls as built:** what's written by a part isn't said again where its line says it already; a grommet is named by its size and then what its hole's for. A lamp on a door's page is in its colour, lit, as he'd look for it; its plate's words are its line's. A list is as long as its page holds, by its rows' heights, not by a number of rows.
- **PR 4, E909, calls as built:** the figures' sizes are one set for every page, 2.4 mm (ruled 20:07, 2 mm being hard to read off a 300 dpi printer); a strip's numbers, over their blocks, are 3 mm.
- **PR 4, E931, calls as built:** a shelf is 200 deep to start where its part has no depth set, as a UPS sled is, its floor 2 mm thick and its lip 15 mm. KS-01's is 120 deep, as the tray was: at 150 it met a push button through the door, and Check said so. A device label for what stands on it goes on its back; a strip counts as between a run of trunking and the device past it, so two labels don't land on one spot. Format 143.
- **PR 4, tests:** those of the pack's dimension lines to the nearest thing fitted (`v09xstep27.test.ts`) went with the last of the code for them; the rest say what they held of it, turned to how it is.
- **PR 4, for the user to see:** *Mark-out spacing*, 15 mm as ruled (E171), takes a second page for one hole on CP-01's leaf 1 and on BMS-01's door, 5 mm across from another. In *Rules of thumb* it can be less.
- **Found in PR 4 and not built, for the user:** on Panel a click on a part that's on another surface only goes to that surface, and a second picks the part (LA-83); in Simulate one click does both (SM-60). The cut list has its trunking apart where there are two depths, with the rails between, as it goes by the pieces' numbers.
- **PR 5, E927's bench is stricter than the draft's was,** and most of this PR was putting right what it found. The draft's had one wire left off; this one has up to four things still to do, others unfinished beside them, universal channels, and plants whose terminals say nothing. On the draft's rules a point with one of its contacts not placed yet was told it was on the wrong channel, and it was an interlock's that it was offered. So the logic's read twice, as it's wired and as it's meant, and the wiring's walked for what's still to do before anything's told (`worked.ts`, and `left()` in `logic.ts`).
- **PR 5, E927, calls as built:** *Back to review* is *Take it off*. Where there's a press that puts it right the point's own line has that, and *Confirm by hand* where there's none; Check has both. An input that only watches a rail its contact switches isn't its own where it has one nearer. While what's on the way is still to wire, the *Wired* line says *Not wired right through yet*, and Check nothing, as that's said of itself. One whose wire comes straight to a channel that makes no odds to it is still offered that one, and Check says so once it's there.
- **PR 5, KS-01's case is on sheet 49, not 50,** which had no room left for it: a heat pump's two enables on each other's outputs. Its door switch stays confirmed by hand, E57's case: with that off, its input's common has nothing on it, which it hasn't.
- **PR 5, E927's whole bench,** run on the code as it went up, from seeds 300000 on, which nothing had been run on: 56,316 wirings, 225,264 answers of 225,264; 15,696 panels at random, 57,373 of 57,373; 13,717 part done, 50,179 of 50,179. Every one right, and both judges agreeing on every panel, in 27 million states.
- **PR 5, what it costs,** on six CP-02s in one project, which is bigger than any job yet: Check, 3.1 s to 3.3, in the background; Design's checks, 0.47 s to 0.53; a point's offered channels, quicker than they were. After an edit, the first reading of a point wired through a relay takes a tenth of a second, where it was a fiftieth; on one panel it's still about a fiftieth.
- **PR 5, a fault of 0.9.187's put right:** a supply that comes in through a switch of its own, an emergency stop between its cable and its rail, was no supply to *Logic*, which said nothing on that rail could ever come on.
- **PR 6, E929, calls as built:** the line for parts with no device is there with no device in the project at all. Parts not placed, and terminals on no block, are asked for once a panel's set up, not before. A line that counts is known by its kind, so it's under *New* once and not again as its count changes, and it starts with its sheet where all of it's on one. Each break is told once: an arrow with no wire, a supply's terminal with no cable, and CK-63 are the one that's said, and a point's own line is quiet while what's on its way is told. A plant's point and an overload's auxiliary wired on one side only are told, as any contact's is. CK-24 names its points.
- **PR 6, what the bench found, all put right** (its own panels, seeds from 400000 on): two relays that lock each other out, both out and both asked for at once, were taken to settle one way; what's straight on a switched rail was looked for from another supply that comes back to the same 0 V; an input on a rail fed by a contact on no relay was told of; an arrow cut was told once more than it should be. And four of its judge's own: universal channels, inputs that only watch a rail, and contacts that follow something (twice).
- **PR 6, E913, calls as built:** **CP-01:** *24VDC* stays orange, as it's live off its batteries; their leads and its *0VDC* ring's note moved clear; its damper sheets' 0 V rail runs past the relay. **CP-02:** *G0* and *0VDC* are joined at one place, on sheet 14, where five signals' returns were on one and their modules on the other; EF-01's return is on *0VDC*; its supply's 60 W, so a 1 A fuse opens; *ES-01* is plant with the one point, *Healthy*, and no stop's head is drawn, as it's in the field; its supply and its display are wired from their feet; its valves are a unit further apart; its cables' drains come from their right end; a sixth rail. **DB-01:** its spare breakers are taken as fitted, as its layout has them, so *BREAKER NOT FITTED* has gone; way 1 is 20 A. **BMS-01:** its drives' terminals are in another order, for a screen's earth.
- **PR 6, sheets that moved that §3 hadn't** as it was drafted, each a reference or a word that follows one that had: BMS-01's 6 (two wires' numbers) and 10 (a name under DO1); CP-01's 9 (its ring's size, 1.0 mm²) and 36 (cross-references); CP-02's 8 and 20 (*ES-01 HEALTHY*), 23 (relays' tags) and 34 (six rails); DB-01's 11 (*20 A type C*) and 14 (*SPARE 16 A type C*). §3 has them now, and not the few it had that didn't move.
- **PR 6, what it costs:** Check on one CP-02, 0.25 s to 0.27; on six in one project, 3.5 s to 3.9, in the background as ever. Nothing an edit waits for reads any of it.
- **Found in PR 6 and not built, for the user:** the Supplies window's *Fed through* and its picture name a part by its label and not its rating. Check says nothing of a transformer whose device doesn't say what it gives; of a breaker's pole, or a terminal on a strip, wired on one side; of a plant's input that can never come on, but through its channel; of a channel that's wired with no point on it; or of a panel wire on no supply with no size (a bus's cores). A module that isn't drawn (CK-28) and a wire with no colour are a line each, not one that counts.
- **PR 7, how it was committed:** E935 and the eleven with it are one page, drawn once, in files that are new with it, so none can come out by itself; they're three commits by layer, and E936 and E943 one each.
- **PR 7, E935, calls as built:** the drawing has figures wherever its table has *Across* and *Down*; a drilled piece has its cut-outs' alone, as he'd asked (1 Jan, 20:52). On a pan, a frame or a shelf things are numbered from 1, as on a rail. *No size set* is said in the table, the drawing a cross. A strip's rows stay 3.9 mm apart, closer than the table's 4.8, as its list is the longest; what to do with each stays blue and its jumpers red (E576). The last two pages' boxes are the table's.
- **PR 7, E937, calls as built:** what's screwed down is numbered on from the last cut piece over the whole panel, a plate at a time, so nothing on the panel has another's number.
- **PR 7, E943, calls as built:** the spares are on the bill as well, each with no sheet; a fuse with no rating has *NO RATING* spares, as it has in its strip's list; *Spare fuses in* is a line where the panel's put together.
- **PR 7, E944, calls as built:** a long pick list closes up, so *Where it goes* keeps its room under it: KS-01's X31, nine kinds of block, ran its pictures off the page. Past that its numbers are left to the list beside it.
- **PR 7, E948, calls as built:** a row's split only where keeping it whole would take a page more, or where two of its marks are nearer than *Mark-out spacing*: KS-01's *Door* at 286. **Pages, with the front one:** CP-02 35 (32 in PR 4, before its sensors' cables and its sixth rail), CP-01 27, DB-01 14, BMS-01 16, KS-01 73, and the largest panel 62 (54 in PR 4), as its doors' lists are one column wide like every other's now.
- **PR 7, put right while it was looked at:** DIN rail's slots were drawn half a slot to the right, and a rail shorter than it's wide was taken as upright; a number's ring could go over the figures; a length of rail left for the next page wasn't drawn at all; a part with no label had one drawn on its rail; a door leaf's name was behind its handle in *Where you are*; the largest panel's trunking ran 10 mm past its plate.
- **PR 7, for the user to see:** *Mark-out spacing*, 15 mm as ruled (E171), gives CP-01's leaf 1 a second page for one plate's two holes, and BMS-01's door one for two lamps, each 5 mm or less from another. In *Rules of thumb* it can be less.
- **PR 8, E949, calls as built:** where both lists go on a page it's one step, initialled once, whatever the piece (a side, a shelf's wall); where they don't they're a step each, as they were. **Pages, with the front one:** CP-02 34 (35 in PR 7), CP-01 26 (27), DB-01 13 (14), BMS-01 15 (16), KS-01 69 (73), and the largest panel 61 (62).
- **PR 8, E950, calls as built:** it's a row of *Panel data*, *Device labels*, as E947's is, so what the panel has is said on the drawing. The device's own tag on a layout goes in what its label leaves of its face. KS-01 has it on.
- **PR 8, E952, calls as built:** a voltage from elsewhere is extra-low unless something says it's low, as that's nearly all of them. So a digital point takes *Relay, 230 V AC* and *Voltage, 230 V AC* as its *Signal*, which turns round a bit of v0.9 E797 (a digital point's *Signal* was a contact and no more); read only for what's over a contact, it says nothing else of the point. A power output of plant outside the panel is a voltage from elsewhere too, on *External ELV* or *External LV* by its own voltage. Low wins where a wire's on both.
- **PR 8, E952, left as it is, ruled 09:11:** the wires from the terminals to the isolator are coloured by hand. *External LV* is for another's mains that the panel only switches.
- **PR 8, E954, calls as built:** a part's found by its tag, typed by hand, or held by its id, as the lists put it in. Names alone are read as the list opens, 2 to 3 ms on CP-02, and what one gives as it's shown. The code list is one thing for every box, and *Table*'s cells have it too. Nothing says *what it's for* of a part, as *Logic* does: that's worked out from the whole drawing, and a label would wait for it.
- **PR 8, put right while it was looked at:** the pack's key had trunking white and rail grey, the other way round from its drawings. At a small scale a device's label on its face was drawn over its tag: the tag's there alone. A note's box and a detail's title, where codes are used most, were the last to offer them.
- **PR 8, what it costs:** nothing of its own. Measured on 0.9.196 against 0.9.188 for the whole build: an edit on CP-02 waits 5 ms longer, its sizes read (PR 3), Check there takes 0.27 s where it took 0.25 (PR 6), and Design's checks the 50 ms they did. On six CP-02s in one project, bigger than any job yet, Design's checks take 0.9 s where 0.9.193 took 0.6, and the *Points* schedule 0.8 where it took 0.5, since PR 6: two relays that lock each other out are followed both ways.
- **PR 8, for the user to see:** *Terminal levels* and *Device labels* are printed with the rest of the panel's data once they're ticked there. CP-02's UPS conductors, *UL* and *UN*, still go by name, v0.8 E232's case, where he leaves *Mark with name* off himself (1 Jan 2027). A voltage from elsewhere is violet till its point's *Signal* says it is 230 V.
- **Found in PR 8 and not built, for the user** (each on the list, under *To rule on*): a shroud over what stays live, for v0.10's wiring pack (E955, raised 2 Jan 2027, 09:22); Check saying where somebody else's mains is brought into the panel (E956, offered 09:05).
- **PR 9, E957, as built:** counted wherever a block's picked from: the bill, the inventory, the pack, its Properties and its 3D model. Check's CK-54 isn't changed: a rail's places may be looped on from one to the next, so that a device has fewer ways than its line has places isn't certain (R62).
- **PR 10, E959, calls as built:** the count leaves out, with what the entry names, what a device says draws nothing, and what every plant that's the device has by others, as *Draw* isn't asked of either (E718). Those loads stay on the *Power* tab, with no figure and nothing said. A powered sensor still reads *live · max* there once it has a draw, as what it feeds is on it.
- **PR 10, E958, calls as built:** the name has the page's width, clear of the logo, so it's on one line where the picture he ruled on had it on two; any page of the pack with no initials on it has the same. The line of details under it still names the panel, as on every page.
- **PR 10, E964, calls as built:** the door's inside and the walls as a backplate. The page keeps its title, *Rail, trunking and what's screwed down*. **Pages, with the front one:** CP-02 33, CP-01 25, DB-01 13, BMS-01 15, KS-01 68, the largest 60.
- **Found after the release and not built, for the user** (each on the list, under *To rule on*): Check saying a network's cable is still to wire (E960), an earth wire's size (E961), a bus's cores (E962), and the ticks that belong after the wiring (E963).

## 7. What follows

- **v0.10's plan,** with the wiring pack: what it needs of this build is in the pack's review and the sweep (notes folder). The sweep is run again before v0.11.
