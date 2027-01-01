# v0.9's nineteenth build: the rulings of 31 Dec 2026 and the logic board (E781, E840, E843 to E901, seven PRs)

*Written 31 Dec 2026, 17:35 on, on the user's word then: "happy to integrate rulings and board into the next build. I still need to look at the board first, but it can all go into the next build". It takes in what he ruled that day of the systems check, the QA of 0.9.180 and the review of Design, and the design board he asked for at 13:14 and 15:26. **It was started at 18:03 the same day** ("feel free to start"), PRs 5 to 7 to wait till he'd been through the board. He went through it from 18:18 to 21:49, what he said going on its entries as he said it; nothing waits on him.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. **The list's sections** *The systems check's points, ruled 31 Dec 2026* (E843 to E861) and *The board of 31 Dec 2026* (E862 to E870), with E781 and E840 before them. **Ruled** is the user's word, by its time; **as on the board** means as the board does it; **as drafted** he's seen it written and left it. Where the list and this plan disagree, the list wins and the plan is corrected.
3. **The board's code,** in the notes folder as `logic-board\`: a patch against `ae161116` (0.9.181's last commit before its merge), the same as commits, and a README saying which file holds what, and what's the board's own. Ported entry by entry into Ferrule's own files with their tests; never applied or copied in.
4. **His words on what the logic is for,** in the notes folder's `design-as-is-v0.9.180.md`, §6. On or off only; nothing to set up; an accelerator.
5. `docs/functional-specification.md`: the statements each entry changes.
6. **Met here, not built:** E584 (KS-01's X21, a review and a concept first) and E586 (paused, v0.10's).

## 2. Ground rules

### How the PRs go

- **Seven PRs,** in §3's order, each entry a commit of its own with its test, its specification and its KS-01 case; merged with a merge commit. The whole test run is done once before each goes up.
- **The first makes the rest quicker** (E851): GitHub's checks are the wait in every build, so what cuts them goes first.
- **The version** goes on from `0.9.181`: PR 1 is `0.9.182`, the build `v0.9.188`.

### Rules, and entries turned round

- **No rule in `docs/rules.md` is turned round;** one is added, **R61** (PR 5): on the drawing, the standard's symbols; in a window that helps to read it, the plainest widespread word; nothing colloquial. R40 takes the new names: *Logic*, *This sheet*, *All*, *Right*, *Never on while…*, *Always on while…*, *Straight through*, *Contents*, *Symbols*, *Level* and *On end* (a link arrow's *Text*), *Every sheet…*, *Sheet after this one*. *Expectations…*, *Interlocks* and *Should be* go.
- **R31 is what settles E854:** nothing moves by itself; Check says so.
- **R32 stands:** the logic is read from the circuit Simulate is built on, not from Simulate running. Nothing it reads is written back.
- **R39:** Check's new findings are the ones E854, E864 and E865 ask for.
- **Earlier entries turned round,** each said in its own line in the list: v0.9 E340 for whole numbers (E843); v0.9 E812 for a supply that's here already (E853); v0.8 E334's click that only copies (E840); v0.8 E35 in part, an arrow with no label (E860); v0.9 E810 and E60, *Expectations* as a grid and as tabs (E863); v0.6 E19 in part, that nothing proves an interlock (E865).

### The file

**The format doesn't move** (140), so a project saved in 0.9.181 opens. What's new can be missing: the project's `logic` (what's been said of its lines, and each *never*), a link arrow's `ptext`, and parts by the names *Contents* and E781's eight. The expectations and interlocks a file has are read in as *Never on while…* (E865), and aren't written again.

**No library is added.**

## 2a. Where the entries meet

- **E843, E856 and E853 are how rows come in.** E856 gives a pasted line its tag by *Import*'s own rule, read in one place; E843 is read wherever terminals are typed, pasted or imported; both are tried on the one list.
- **E853 × E857:** a supply copied in its own grid and pasted there is another supply, with the next free numbers (E857). One that comes from anywhere else is matched by its name and reviewed (E853). In another project one that isn't there keeps its numbers.
- **E845 × E850 × E858:** all in Schedules' or on the sheets; *Sheets* is typed there (v0.9 E824), printed by *Contents* (E858) and seen as pictures (E869). One function says what the set's sheets are.
- **E852 × E855:** *Project details* is renamed in and moved to the property list in the one build: the words first.
- **E849 × E855:** the property list's foot, and three more windows that have it.
- **E840 × E781:** one window. The box is over the characters and the fields; *Symbols* has none, as nothing there is copied.
- **E854, E858, E860, E861 and E859 all redraw CP-02,** so they're one PR, the interlock last, and its sheets are looked at once. Its arrows are given room.
- **E859 × E862 to E865:** the back-feed taken out of CP-02 is KS-01's case, and what the reader, a *never* and Check are tested on.
- **E860 × E862:** both read what a wire comes to, through terminals. What a thing's called on a block and on an arrow is the same: its tag and its point.
- **E862 is read once** for the window, Check, the test sheet and Claude's tools (E863 to E867, E870).
- **E863 × E868 × E869:** a thing pressed in a window beside the sheet is shown there, never picked: one way to do it.

## 3. The order of work

| PR | Version | Entries | Moves on a print |
|---|---|---|---|
| 1. The checks | 0.9.182 | Step 0, E851 | None |
| 2. Rows and words | 0.9.183 | E843, E844, E845, E846, E847, E848, E849, E850, E852, E853, E856, E857 | None (KS-01's plant with whole numbers typed is to read as it was, E843) |
| 3. Property lists, characters and symbols | 0.9.184 | E855, E871, E872, E840, E781, E873, E874, E876, and E877 to E892 | KS-01's new cases: sheet 8 (E880), sheet 20 (E781) |
| 4. The drawing | 0.9.185 | E854, E858, E860, E861, E859, and E893 to E896 | **CP-02:** its cover (E858), sheets 2 to 14 (E854), every sheet with a link arrow, sheet 8 again (E859), its modules' sheets (16 to 30: E890, E895, E896). **CP-01:** its cover, every sheet with an arrow, its modules' sheets (25 to 37: E890, E895, E896). **DB-01:** its cover, sheets 10 to 14 (E854). **BMS-01:** every sheet with an arrow, sheets 7 to 9 (E895). **KS-01:** its arrows, sheets 7 (E854), 33 and 35 (E895), and the new cases (47, 48), so *of 48* on every sheet |
| 5. The logic | 0.9.186 | E862, E863, E864, E875, E897, E898, R61, and E865 but for what files hold already | **KS-01:** its new sheet 49, so *of 49* on every sheet and a line in its *Contents*; sheet 7 (its wire sizes table moved up to clear it); sheet 48's note. **CP-02:** sheet 8 (heat pump 2's two contacts, and E898), and 28, whose arrows say where those are |
| 6. What hangs off it | 0.9.187 | E867, E866, E870, and E865's expectations and interlocks in files | **KS-01:** the notes of sheets 5 (its expectation gone) and 49 |
| 7. Supplies drawn, sheets placed | 0.9.188 | E868, E869, and E899 to E901 | **KS-01:** sheet 48 (E900: a selector's label on two lines, and the note) |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

**PRs 1 to 4 have nothing of the board's windows in them** (E858, E860 and E861 were tried on it, and ruled from their pictures), so they went ahead of what he said of the logic, the supplies and the sheets.

## 4. Each PR

### PR 1: the checks

**Step 0:** `CLAUDE.md` names this plan, and its *Where the code is* the logic's files as they come; the list and this plan come in from the folder; the rules are read; `bun run bun:check`.

**E851.** Each example built once a run and handed to each test as a copy of its own, in two halves at once, in `ci.yml`, `publish.yml` and here. *Held to:* the same tests by name, before and after; a test that spoils its copy, and the next one's still whole; the publish job the same.

### PR 2: rows and words

1. **E852, E846, E847, E848, E849:** words, each a line or two, with every place that says them (the README, `docs/mcp.md`, the hints' tests).
2. **E844:** the two Solarized themes' *picked*, held to a contrast by a test, as the palette's others are.
3. **E843:** a whole number typed as a terminal is its box's number: `termsText` and what reads it, *Terminals* in a point's panel, the grid, *Import*, Claude's tools. A plant's file as it is stays so till it's typed again.
4. **E856,** then **E853 and E857** in `supplygrid.ts`: a supply from elsewhere reviewed by *Import*'s own review table; one copied here given the next free numbers.
5. **E845 and E850:** Schedules' *Excel* button, by E767's writer, and the mark on those that are typed.

### PR 3: property lists, characters and symbols

1. **E855:** *Project details*, *Settings*, Panel's *Rules of thumb*. Every row the forms have, a test counting them; each with its words at the foot, as E821's test asks.
2. **E840:** the box, its *Copy*, the last few built under it.
3. **E781:** the tab, eight symbols drawn as the standard's shapes, nothing to anything else: no terminal, no tag, out of Check, Simulate, the schedules, the bill and *To draw*. In the DXF as lines.

4. **E871** and **E872** with E855, in *Project details*.
5. **E876,** then **E873:** the Devices window's one bar and its page's head, as on the board, and *Used by*.
6. **E874:** Check, from the board's `sameButNamed`.
7. **E877 to E892,** found or asked for while it was being built, each a commit of its own.

### PR 4: the drawing

1. **E854:** Check, then the examples' codes slid.
2. **E858:** *Contents*, then on the covers of CP-01, CP-02 and DB-01.
3. **E860,** then **E861.** The examples' scripts lose their typed arrow labels; CP-02's arrows are moved to where their words are clear, or set *On end*.
4. **E859:** CP-02's sheet 8, then the circuit as it was on KS-01, with its *What to check*.
5. **E893 to E896,** faults found doing so, each a commit of its own; and CP-01's and CP-02's points put on the channels they're drawn to (E890).

### PR 5: the logic

1. **E862, the reader,** in two or three commits: what a wire comes to and what closes it; series, parallel and bridges; what's said of each. Its tests hold every example's lines against Simulate, state by state, as the board's checker did.
2. **E864 and E865, what's said:** the project's `logic`, read and written with the file; followed when a point's renamed, let go with its part; Check's four findings, from CK-150 on.
3. **E863, the window,** with *Expectations*, the two tabs and Controller's one gone, and every test of them rewritten to what took its place or dropped, each looked at for what it was holding.

### PR 6: what hangs off it

1. **E866:** the window in Simulate; the Simulation panel's tab and the inputs' boxes gone; a *never* that comes true still said. **E865, the rest of it:** a file's expectations and interlocks read in as *nevers*, and the old ones out of the model.
2. **E867:** the *Functions* test sheet.
3. **E870:** `read_logic` and `set_never`; `docs/mcp.md` put right.

### PR 7: supplies drawn, sheets placed

1. **E868:** the picture, the whole panel's, the grid's widths and two-line headings.
2. **E869:** every sheet as a picture, and the sheet list's `+` and `▾`.
3. **E899 to E901,** faults found on the way: *Import*'s review, a selector's label, and *Logic* in Simulate.
4. The build's last look round, and the README's pictures.

## 4a. What was checked before the build

- **Every pointer in E843 to E870** is where it says, on 0.9.181.
- **The board's logic against Simulate:** 200 random states of each of the five examples, 62,800 answers, none different. The examples' eight expectations and interlocks all hold in their wiring.
- **Its speed:** CP-02 25 to 39 ms, 279 sheets about 0.4 s.
- **The board's windows:** 735 random actions, no errors; each opened in both themes.
- **Link arrows:** on the examples, 150 linked, each on one terminal at its other end; named through a boundary terminal, they say what CP-01's typed labels said (*THERMAL WHEEL FAULT*: `AHU-01-TW FAULT`).
- **Heat pump 2's interlock,** on a copy: 24 combinations, both relays in on 4 before and none after; each relay's spare pole used; Check the same.
- **What the tests' run is made of:** the kitchen sink built 359 times over. Built once, in two halves, the same tests took about six minutes here.
- **Supplies pasted with their name on the first line only** already come in right; *Equipment*'s paste is the only one that doesn't carry it down (E856).

## 5. What's built as drafted, for the user to look at first

1. **E867, the *Functions* test sheet:** written from the wiring, a row for each way each thing comes on. Today it has a row for each expectation, so CP-02's is empty.
2. **E863 and E866, what goes with *Expectations*:** the *Interlocks* and *Expectations* tabs of a point's panel, a channel's, the Simulation panel's tab, and the green or red box round an input.
3. **E865, a project's expectations and interlocks** come in as *Never on while…*, and *Should be on when* as *Always on while…*.
4. **E870, Claude's tools** can read the logic and ask a *never*; none can mark a line *Right*.
5. **E856:** a pasted line with no tag and nothing above it is plant with no tag yet.
6. **E858, *Contents*:** its columns, and a double-click on a row.
7. **E860:** a rail by its supply; a wire that goes to more than one, the nearest and *+1*.

## 6. Changed during build

- **E871 to E876 came in while the build ran** (31 Dec 2026, 18:23 to 19:04), from his going through the board: Ferrule's own faults and tweaks, put in PR 3. What he said of the board itself is on E862 to E865.
- **PR 1, step 0:** `bun run bun:check`: fixed at Bun 1.5.0, the newest (18 Dec 2026). The rules were read; this build turns none round (§2).
- **PR 1, started before the board had been gone through:** his word (31 Dec 2026, 18:03), "feel free to start", for PRs 1 to 4. By 21:49 he'd been through it, and 5 to 7 could follow.
- **PR 1, E851, one run rather than two halves:** Bun's own `--parallel`, a worker to each processor, does what two halves by hand would, and shares the files out as each worker's free. Held to GitHub's last run before it by name: 4,971 tests in 831 files, none missing and none new, all passing; 83 minutes there, under three here.
- **PR 2, E843, calls as built:** a number that's another point's own (its NO, its signal) is flagged at its cell and kept as typed, and taken by itself once it's free; one it has as a common is shared, a volt-free contact's too, as a number can only mean the one terminal. A terminal that had a name is known by the number typed for it, unless another point has it by that name. Two points' numbers changed over, in a paste or a sheet, both land. A whole number in a terminal's *Name* is its number, and changes places with one that has it, as *No.* does; a module's and a port's stay names. *0* and *01* are numbers, as they are in the one line.
- **PR 2, E853, calls as built:** a new supply pasted beside one that's here is in the same review. A conductor's matched by its *Role*, a switched line by its name. A *System* with fewer conductors says which would go. A value it can't read is left as it was, and said at its cell. **E857:** the lowest numbers no supply has.
- **PR 2, E845:** counts and lengths go in as numbers, so they add up; all else as it's written. The markers' and *Terminal blocks*' *Export* are a supplier's, and stay as they are. Each test sheet has its own *Excel*. **E850:** the pencil's by *Terminals* too, for its *Strip*.
- **PR 2, E856:** with no tag above them, lines of points with none go on one plant with no tag yet, not one each.
- **PR 3, E877 to E892 came in while it was being built,** asked for on the board or in the app (E878 to E881, E883 to E885, E888, E890), or found doing so (E877, E882, E886, E887, E889, E891, E892). **E875 is in PR 5,** with the reader it takes a second supply from.
- **PR 3, E880, what makes a changeover of two contacts:** a normally open and a normally closed one on a pole whose commons are on one wire. Till both are wired it's an error still, *not on one wire yet*. KS-01's sheet 8 has both, so its print moves.
- **PR 3, E885 reaches Schedules:** where a schedule's first columns repeat down it (a cable's cores, a strip's terminals), the rows alike in them are one thing's.
- **PR 3, E855 takes in *Terminal blocks*' figures between blocks,** the one other set of stacked boxes in the Panel window. *Generic sizes* stays a grid.
- **PR 3, E872:** *Checks to tick* are kept as they were on the project; the window's rows are typed, dragged by their number and pasted as any grid's.
- **PR 3, E883, measured on this machine's software graphics,** CP-02: opening it, its own work about 1.0 s before, 0.35 s after and 0.06 s the second time. A graphics card's own start is on top, and differs by machine.
- **PR 3, E840:** the box is emptied by itself once what's in it has been used: a paste anywhere in Ferrule but the box, or another window gone to. It's under the box, one press to have again. Where a page mayn't copy, a click picks the box for `Ctrl+C`, and what's typed next still goes in where the cursor was.
- **PR 3, E781, calls as built:** *Length*, from the end of one lead to the end of the other (3 to start, two cores side by side), and *Legs*, its ends turned down to stand on two terminals as his mock-up of 30 Dec has it: two numbers in its Properties, where cores or terminals are further apart or it stands clear of them. The window's out of the way while one's in hand, as *To draw* is (v0.8 E280). *Find a part…* says where a resistor is (v0.9 E229's rule for what isn't on a list). With it, two small faults put right: *What's on it* in *Sheets* named every arrow and highlight on a sheet, and several arrows picked together were offered a label.
- **PR 4, E893 to E896 came in while it was being built,** each a fault found doing so: an output in a hand-off-auto said to switch everything on its rail (E893, Check and Simulate's *Power*); an enable through two contacts said to miss its signal (E894); the router's wires that doubled back under a module (E895); and a wire across through a fused terminal's fuse (E896).
- **PR 4, E858, calls as built:** *Auto* starts another column past 25 sheets; a panel's surfaces aren't in it, as they're no sheets (v0.9 E1). It's on the covers of CP-01, CP-02 and DB-01.
- **PR 4, E854:** the examples' codes are slid clear of their sections' titles together, the rails of a sheet in one column, rather than one by one.
- **PR 4, E860, calls as built:** a bus, a supply and a cable of more than two cores have the core said too, *PSU-01 24V OUT -*, as each of them has an arrow of its own; a wire that goes on to more than one thing says the nearest, and *+1*. **On the examples** an arrow's words are on end where there's no room beside it (E861), in two lines where one would run onto the next wire, and BMS-01's field devices are moved along to clear them.
- **PR 4, E859, calls as built:** the two contacts are on pole 4 of each relay, set by hand; the contact tables and the two lamps have moved to make room, the lamps fed from just over their relays, so a lamp lit is that relay in.
- **PR 4, E890, the examples' own points:** CP-01's and CP-02's were nearly all *Panel only*, as they were typed before the wiring was read for them, so their modules' sheets said *SPARE* against channels that were wired. They're on their channels now. Heat pump 2's two enables are confirmed by hand, as each is behind the other's interlock. *Place sheets* leaves a relay's room for a point by a relay: CP-02's second digital input module fits one sheet by it, where its plant would have made it two.
- **PR 4, E895, what it doesn't do:** a wire that only steps aside on its way down is left as the router has it; it's the ones that double back, and those through an arrow's words, that are routed again. Twelve channels to terminals 20 units along: 21 crossings before, 15 now; 14 apart, 59 and 33. CP-02's sheet 29 still has its four contacts looped up from the rail under them, as it's drawn.
- **Found in PR 4 and not built, for the user:** a relay's contact in the middle of a chain isn't seen as the point's own (*confirm by hand* is the way, as on heat pump 2), so an output behind an interlock isn't offered its channel by E890. (A selector's label on two lines over its positions, found with it, is E900, in PR 7.)
- **PR 5, E862, CP-02's interlock moved:** PR 4 had the two contacts before the coils, as an interlock's usually drawn. The reader found that not enough: whichever relay was in kept the other out, so with both outputs on, heat pump 2 turned from *Auto* to *Cooling* by hand left heating held in through the two outputs, and cooling never came on. Each contact's in the wire back from the other relay's output now, which is what stops the current coming back round. Sheet 8 is redrawn for it, and KS-01's 48 says so.
- **PR 5, E862 and E875, calls as built:** a second supply on a rail is looked for through a fuse too. Two supplies that can never be there at once (a changeover), or two that only come back (a neutral), say nothing. A rail joined straight to the one it's switched from is told at the wire that does it.
- **PR 5, E864, calls as built:** a line's held by what it does and not by how it's drawn, so a contact moved to another pole, or taken before another, leaves it right. A part that's gone is taken as off. What's asked of a thing that works by one thing alone, or has changed on it, brings it out of its chain to a line of its own; a chain has *+ Never on while…* too.
- **PR 5, E865, calls as built:** *never* is judged against what's there already, so of two interlocked relays only the one whose own wiring looks at the other is held, and the one with nothing in it is said; *always* is judged once everything's settled. Past a few thousand states one answer's given up, and says so. What a project already holds as expectations and interlocks still comes up in Simulate as it did; they come in as these, and go, in PR 6 with the rest of what hangs off them.
- **PR 5, E863, calls as built:** *All* draws a sheet's lines as they're come to, so a set of 279 sheets and 1,275 lines opens in under a second; it's read in 0.35 s. A long drawing's read again once the edits pause. Check has a *Logic* kind, second on its list, and its *Show* opens the window at the line. *Issues* has *Nothing brings it on* and Check doesn't: half a drawing isn't fed yet while it's being drawn. A fault's normally closed contact is said *closed*, as it is with no fault.
- **PR 5, E897 and E898 came in while it was being built:** a fault in every window that's put beside the sheet, found with *Logic* there and *Design* opened; and a wire through three tags on CP-02's sheet 8, seen on its print.
- **PR 6, E867, calls as built:** one that keeps itself in has a second row, *stays in*, once it's in. A rail joined by wire or through a fuse alone has no row, as there's nothing in it to work. Past two dozen ways on for one thing, each alternative's tried once, with the rest at their first. CP-02's is 88 rows on five pages.
- **PR 6, E866, calls as built:** a *never* is judged at once, an *always* once nothing's part-way through timing. Where a thing's as it's asked to be and its relay has no feed, its block says what's open that leaves it so (*wants Q2-7 closed*). A push button's block holds it in till it's pressed again, as `Alt`+click does on the sheet.
- **PR 6, E865, what comes in, and what doesn't:** an interlock with conditions joined by *or* is one *never* a condition. *Should be on when* is *always on while*, and no more: that it's off when they aren't is the wiring's own to say. *Never both* is asked of each of the two that the wiring works. One it can't work has nothing to be judged by, and goes: two things worked by hand or by the plant, one against a lamp, one about an analogue signal, a *never* of either of two. Six of the examples' eight came in, all held; **KS-01's two went**, as what they asked was the actuator's own travel. What was noted of one reads faint after it, in *Logic*.
- **PR 6, E865, *+ Ask for something*** lists what the wiring can work, and nothing else: a plant's own outputs were in it, which nothing's ever wired to.
- **PR 6, E870:** a thing's found by its tag alone as well (*R8-23*), where one thing has it.
- **PR 7, E868, calls as built:** a switched line made with `+` goes straight after the line it's from; those pasted or from a template stay in their own order. The picture has up to 56% of the window's height and scrolls past that, its grid under it. Every column's in sight from about 1,640 px wide, *Fed through* and *Sheets* taking the room the rest leave. A part pressed in the picture is shown on its sheet, not picked, and the window folds to be out of its way.
- **PR 7, E869, calls as built:** the window's called *Sheets*. A new sheet and the title typed for it are one undo. Opened by `+`, it shuts once the new one's titled; in a tile, or opened by *Every sheet…*, it stays. Its pictures are drawn again once the edits pause. From Panel, where no sheet's open, a new one goes after the last.
- **PR 7, E899 to E901 came in while it was being built:** a plant's own words brought in by another of its rows, found going over *Import* for E868's paste; a selector's label over its positions, found in PR 4; and a rail's second supply, not drawn in *Logic* once Simulate's on, found in the build's last look round.
- **PR 7, found and not built, E902, for the next:** a wire that goes round a coil runs just inside its box, and one from a rail under a contact to its top can go straight through it. Both are older than this build. Three ways were tried, and each moved wires on the examples where it's tight into a label or a contact table, so it's logged with what was found, to be looked at a sheet at a time.
- **The README's pictures** are retaken, with one of *Logic*, which has a section of its own.

## 7. What follows

- **E584,** a design review and a concept on a board. **E586** and v0.8's round two, with *Verify*: v0.10's.
