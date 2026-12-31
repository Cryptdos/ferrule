# v0.9's seventeenth build: Design in rows and columns, the QA of 0.9.172 (E680 to E824, eight PRs, one build)

*Written 30 Dec 2026, 22:5x, on the user's word that evening: sweep, validate and verify what's going in, write it up, and build it in the same session (22:45 to 22:49). The entries were ruled through the day on a design board, Ferrule's own code run out of band, each one built there, tried by him and corrected before the next. This build brings that code into Ferrule with its tests and its specification, then builds what was left for after it.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R59, R55 withdrawn, and R54's pattern P1 to P24).
2. **The list's section *From the QA of 0.9.172*,** E680 to E823, with every ruling by its time. **Ruled** is the user's word; **as on the board** means as the board does it; **as drafted** he's seen and left. Where the list and this plan disagree, the list wins and the plan is corrected.
3. **`docs/design-qa172.md`:** the same entries by what they're about, brought in at step 0.
4. **The board's code,** in the notes folder as `design-board\`: a patch against v0.9.172 and a README saying which files hold each entry, what's the board's own, and its history, a step at a time. Kept there to refer to; never itself in the repo.
5. `docs/functional-specification.md`: the statements each entry changes.
6. **Met here, not built here:**
   - **E781,** the *Symbols* tab, not ruled;
   - **E690,** what a copy asks for, not ruled: E759 and E706 took most of it;
   - **E741,** struck;
   - **the consistency sweep,** a list for him to pick from, given with the QA document;
   - **E586,** paused after its call 2.

## 2. Ground rules

### How the PRs go

- **Eight PRs.** The first is the board's code, whole; the rest are small, as any build's. The last three were added on 31 Dec 2026, before the release: PRs 6 and 8 for faults found testing the build, PR 7 for E824, asked for that morning (08:26).
- **Two of `CLAUDE.md`'s rules are turned round for the first PR alone,** on his word (30 Dec 2026, 22:49):
  - *A board's code is read, never brought in.* This board was Ferrule's own source with its changes in it, so its source comes in as Ferrule's. What was the board's own never does: its shell, its stand-in for the server, its projects, its build file.
  - *Each entry is a commit of its own.* Its later rounds rewrote its earlier ones, so its entries can't be taken apart: the PR's commits go **by area**, each with its tests. A fault is traced through the board's own history, kept in the folder. The trade, said to him at 22:52: one area can't be taken out on its own afterwards; it's put right in the next build.
- **From PR 2 on** an entry is a commit of its own again, named for it, with its tests, its specification and its KS-01 case.
- PRs are merged with a **merge commit**. The whole test run is done once before each PR goes up.
- **The version** goes on from `0.9.172`: PR 1 is `0.9.173`, the build `v0.9.180`.
- **An entry another took in** has no code of its own: it's ticked with its PR, its line saying which took it in.

### Rules

- **Turned round,** each with the entry's number and the date, the old line struck, as the list has it:
  - **R28** (*Plant is drawn once*), by E743;
  - **R48** for plant, by E732 with E719: plant follows its device, and a device carries points;
  - **R49**, by E705, E730, E792 and E811: every Design view is a grid, or a page, with a panel at its right;
  - **R54**'s P1, P2, P3, P4, P9, P14, P15, P17, P18, P20, P21 and P24, where a list, a page or a fly-out was what they said;
  - **R59**, by E792: one table, not four;
  - **R10**, for a controller's modules alone, by E747;
  - **R40**'s names: *What kind*, *Connects by*, *Measures*, *Sensor type*, *Draft* and *Annotate* as workbenches, *Suggest…* as a window.
- **Added:** R60, E703's: what Ferrule works out or greys says why, and what would change it.
- **R17 stands** (E741): *Place sheets…* draws the modules, never the IO on them.
- **R58 stands:** no address, no setting, anywhere on the network side.
- **R45, hard.** The board's code was read for it before it came in: no maker, no job's tag, no project of his.
- **No library is added:** the Excel file is read and written by Ferrule's own code (E767).

### The file

**The format moves once, in PR 1** (139 to 140), and nothing older is opened (R42), his board project among them (22:48). The board read an older project's points as it went, since it couldn't refuse the one being tried; that reading goes. `docs/design-qa172.md` §12 says what the file holds.

## 2a. Where the entries meet

- **What a later entry took in,** ticked with it and with no code of its own: E685, E698, E699, E702 and E713 by E731; E686, E688, E689, E692, E693, E695, E700, E708, E709 and E712 by E705; E691 by E745; E697 by E730.
- **What a later entry turned round:** *Connects by* (E718's column) by E724; E719's *nothing syncs by itself* by E732; E733's *What kind* and *Signal* by E797; E771's fixed order by E805; E655's four tables by E792; E774's *+* between rows by its own menu.
- **E797 × the rest of Ferrule:** Check, Simulate, the schedules, the import, a channel's capabilities, *Suggest* and the examples all read a point's *Signal* through `iotype.ts`.
- **E815 × every grid:** each owner gives its grid one way to set cells. A cell that doesn't apply is never set, by a fill, a paste or a replace.
- **E804 × E584:** both sides of a terminal on a supply keep the terminal's own number, so KS-01's sheet 41 is drafted so.
- **E743 × E744, E780:** plant in pieces is what lets *To draw* go by IO module, and a module's sheet be drawn before its plant.
- **E773 × E771, E772:** what's drawn for a network, its bus's block and the site's box, is what the concept is compared with.

## 3. The order of work

| PR | Version | Entries | Moves on a print |
|---|---|---|---|
| 1. Design in rows and columns | 0.9.173 | Step 0, E680 to E817 (less those in §1's 6, and what's PR 2's), by area (§4) | **Every sheet:** the title block's top row (E775). **A sheet with plant or modules:** its numbered terminals' boxes (E757), every module of a controller one height (E752), a port or a lone side of ports with no heading (E779), a patch point's two ports top and bottom (E764), a break's words up the page (E785, E795). **An earth wire:** its dash (E681). **A terminal on a supply:** its own number, its wires saying the supply's (E804), a number too long for its place turned. **A data cable:** no number (E768). **A bus's block:** its port's names, as wide as what it says, its tags as runs (E771, E805). **A size or a cable on a wire:** the colour's side (E684). **A layout or a detail with terminals on it:** a screw disconnect's slot, a third and fourth clamp (E760, E798). **KS-01:** its notes where they say what's changed, sheet 41's rings fed in and out (E804), sheet 19's count, *1 of 3*, as the patch point between a port and a meter is a box now (E773), and its new cases |
| 2. What the board hadn't got to | 0.9.174 | E687's cable schedule and offered marks (with E680's), E694, E823 | None on the examples but KS-01's new case |
| 3. The last tables on the grid | 0.9.175 | E818, E819, E820 | None |
| 4. Every setting says what it's for | 0.9.176 | E821 | None |
| 5. What nothing uses goes | 0.9.177 | E822 | None |
| 6. Rows from one project to another | 0.9.178 | E815 and E812 put right, with E714 and E654 | None |
| 7. The set as a schedule | 0.9.179 | E824 | None |
| 8. A long grid as quick as a short one | 0.9.180 | E705 and E735 put right | None |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

## 4. Each PR

### PR 1: Design in rows and columns

**Step 0:** `CLAUDE.md` names this plan and says the two rules it turns round for this PR; the list, this plan and `design-qa172.md` come in; the rules are read; `bun run bun:check`.

**By area,** a commit each (two or three where one is too big), its tests with it:

1. **The file and what a point is:** E797, E724, E733, E747, E748, E746, E729, E701, E696; format 140; the examples and KS-01.
2. **Wires, earths and cables:** E680, E681, E683, E684, E687, E750, E768, E803, E804, E782.
3. **What's drawn:** E743, E752, E757, E771, E772, E775, E779, E785, E795, E805, E742, E770, E764.
4. **The grid and the property list:** E711, E715, E727, E735, E736, E738, E758, E761, E765, E778, E784, E807, E815, E817.
5. **Equipment, its panel, its patterns and its import:** E704 to E707, E710, E714, E716 to E723, E725, E728, E732, E745, E753 to E755, E759, E767, E786.
6. **Parts, the Devices window, Supplies, Renumber, Templates, revisions, dates:** E718, E719, E721, E732, E776, E777, E811 to E814, E816.
7. **Controller:** E730, E731, E739, E751, E780, E787 to E789, E793.
8. **Network:** E734, E762, E773, E792, E796, E799, E800.
9. **The Terminals table and its models:** E774, E760, E783, E798, E806.
10. **Rules, Simulate and Check:** E808 to E810, E801, E802, E726.
11. **The workbenches and windows:** E794, E744, E756, E763, E766, E769, E790, E791, E737.
12. **The specification, the rules, the README and the record.**

**The board's old tests:** those of a component that has gone are dropped or rewritten to what took its place, each looked at for what it was holding; those of the rules it changed are rewritten to the entry.

**Tests to add** where the board had none: E680, E681, E683, E684, E687, E696, E701, E704, E710, E711, E714, E718, E720, E742, E744, E746 to E748, E757, E768, E770, E772, E802.

*To look at:* every *To look at once built* of its entries, dark and light, on KS-01.

### PR 2: what the board hadn't got to (E687, E694, E823)

Found in the sweep (§4a): ruled, and not on the board.

- **E687, the cable schedule:** its rows follow the marks: a mark's cores one cable, by its words, whichever plant they're of; cores with no mark grouped as before, headed *assumed*, with no size. A cable marked is listed once, not under *Named* too. A core's size is its own wire's (E680).
- **E687, a mark offered:** on a plant picked in Draft, a line for each group of its cores with no mark, saying why (*All of HTR-01's low-voltage cores*), and *Mark them*, which puts the mark across them, picked, to change or delete. Never placed by itself.
- **E694:** a box being typed in, in a grid or a property list, isn't finished by the window losing focus.
- **E823:** plant saved as a template and made from one, from the grid.

### PR 3: the last tables on the grid (E818, E819, E820)

- **E818, *To draw*:** its list on the grid by its groupings, *Place* a cell's button, a row dragged on to the sheet as now; its page's points, channels and sets short grids.
- **E819, Import's matching step:** what each column is, what a word means and the first rows, each a short grid.
- **E820, Panel's size tables:** *Generic sizes* and a terminal's widths and heights short grids, a figure of the project's own bold, emptied Ferrule's again.

### PR 4: every setting says what it's for (E821)

Every property list's row has its words under it. A test reads every list and fails where one has none.

### PR 5: what nothing uses goes (E822)

Components, operations, styles and tests nothing reads any more; every key through `keys.ts` (v0.8 E207).

## 4a. What was checked before the build

The sweep, 30 Dec 2026, 22:4x to 23:1x, on the board's last step (`cda4d97`):

- **It starts from exactly what's on `main`:** its first step's source is v0.9.172's, file for file, and its patch applies there cleanly.
- **Every entry was read against its code.** Three things ruled weren't on the board, and are PR 2's: E687's schedule and offered marks, E694 for the grid's own boxes, and plant from a template (E823).
- **Print pictures** of the five examples' 143 sheets against v0.9.172's, the 40 that moved most looked at: what moved is §3's list. One fault: an example's bus block isn't brought up to its wires as it's built, so its third terminal has a wire and no name (KS-01's sheet 20, CP-01's 25); opening it in Ferrule puts it right. The build scripts are to do it.
- **KS-01's notes** that say what's changed are to be put right (a patch point *never a box on the diagram*).
- **The examples:** none has an error it didn't have; *Renumber* would change nothing on any; CP-01 and CP-02 reopen as they were saved.
- **The workbenches,** each opened on CP-02, KS-01 and BMS-01 with nothing in the browser's console.
- **The whole test run:** its failures are old tests: of components that have gone, or of a rule an entry turned round. Each is read as it's put right (§6). Two are the code's to put right: a colour written in place in the property list and in Controller's page (R47).
- **R45:** no maker's name or job's tag in the code, the scripts or the tests that come in.

## 5. What's built as drafted, and calls for the user

As drafted, to look at in QA (the list has each in full):

- **E774's keys on whole rows** (*D*, *G*, *J*), and the *+* between rows gone.
- **E751:** with terminal numbers hidden, a socket shows its name alone.
- **E733:** a screen's terminal is named *SCN*, not drawn as a screen's symbol.
- **E729:** an import doesn't share commons by name.
- **E706:** *Fill them* takes back a plant dropped from its pattern on purpose.
- **E732:** *Parts*' devices don't govern as plant's do: a drawn part still takes its device's by hand.
- **E718:** only a plant's device has the three ticks.
- **The new words** of R48, R49, R54 and R59, and R60's.

Calls: none that stop the build.

## 6. Changed during build

### PR 1

- **Step 0.** `bun run bun:check`: fixed at Bun 1.5.0, the newest (out 18 Dec 2026).
- **Put right on the way in.** Ferrule's own page and its tests found what the board's page hid, each with a test now:
  - **The window's height.** The board gave its page a height of its own; in Ferrule itself Design ran on past the window's foot, so a grid's foot and the Needs line were off the screen.
  - **An import's description.** New plant whose words its tag's pattern worked out was taken as typed over (*M*), so it stopped following. It's *I*, and follows.
  - ***Schedules* over Claude's tools:** the IO points came back in pieces, now that a row has a *type* of its own.
  - **Lost by the board and put back:** *Delete* on a jumper picked in the Terminals table, *Duplicate ×n* on the network table, a filter cleared by *Show*, find and replace's own place, and every grid's keys through the one table of keys (v0.8 E207).
  - **In the examples:** a bus's block is brought up to its wires as they're built (§4a's fault). A block's *RETURN* side printed *SCN* with nothing on it.
  - **Export DXF** draws an earth's dash as its own (E681).
  - **The Draft's speed.** Reading what the cables reach (E773) again for every row, a job the kitchen sink's size took over 8 seconds to draw its network sheet outside the editor; it's worked out once now, under a tenth of one.
- **The file is strict about a *Signal*** (E797): only the words a point is asked for in are kept; a range or a curve in a file made by hand is left out, never read as something near it. The import is where words are read for what they mean.
- **Decided:**
  - *IO points* and *Plant points*, in Schedules, have *IO type* and *Signal* where they had *Form*, as the points schedule does (E788, E797).
  - Network equipment isn't on Equipment's grid (E705, E792): it's Network's, where E676 had put a group for it in Design's list.
  - A grid grouped under headings folded shut doesn't say *Nothing shown*.
- **KS-01** has a sheet 46, *Cables and pieces* (E687, E743, E750, E772), and its cases on sheets 18, 20, 33, 41 and 45 say what's changed. The controller map's IO (E742) and a jumper across a disconnect (E783) are held by tests, with no case on it.
- **Old tests.** Every one that failed was read for what it held: those of a component that's gone, or of a rule turned round, dropped or rewritten to the entry; the rest put right in the code (above).
- **Prints:** every sheet of the five examples moved, by §3's list: the 40 that moved most looked at, then every one compared again after the last change.
- **Seen, not built** (no entry; for you to pick):
  - CP-02's cover sheet: its *Wire sizes* table runs over the notes under it (as in v0.9.172).
  - The 3D window's keys stay on the bar at the foot when it's shut with `Esc` and the pointer over it (as in v0.9.172).
  - **The whole test run is an hour and more, most of it building the kitchen sink** (8 to 14 seconds, in 359 of the 806 files). Built once a run and handed out as copies, the same tests take under four minutes: tried here, outside the repo. It'd bring a PR's checks down from an hour to about ten minutes.

### PR 2

- **E687, a core is followed on to its other sheet,** through a pair of link ends, so a mark on either sheet is its mark: a cable's marked once, where it reads best.
- **A mark goes by the plant's sheet:** it's offered for the cores on that sheet, on the piece they're on, clear of any mark there by 2 units, as far as it can be from their ends. Where no straight line crosses them all (a level run and an upright one) the line says so, and offers none.
- **An earth left off its low-voltage cores' mark** is a cable of its own in the schedule, not put with the extra-low ones: *an earth's run on its own* is the case in the entry's words.
- **A field core's markers** have its cable's size, or none: they had the panel wire's.
- **KS-01's sheet 46** has the fan's Fault wired to a relay, its two cores with no mark, and its note moved right to make room.
- **E694 is for every box,** the set-up's steps it was found on having gone: one rule on the window, ahead of a box's own. Made to fail first in Ferrule itself: a cell typed in lost the keyboard as another window came to the front, and what was typed on coming back went to another cell; a property's box was changed as it went.
- **Two tests build each example once** (E611's, E249's). E611's built the kitchen sink twice, and took 31 of a test's 30 seconds on a slow machine of GitHub's, so this PR's first check failed on it. Nothing in Ferrule was wrong.
- **E823, one window does both:** *Plant templates* keeps the plant picked and puts one's in, the library listed either way. *Delete* there is asked about in the window, as a template is a file with no undo. The empty row has a right-click of its own, with *From a template…* alone.

### PR 3

- **E818:** the list's ● and ✓ are in its *Drawn* column, with what's left; the page's *Needs placing* and *Placed*, each with two things in a cell, are *View*, *Placed* and *Its module*, one each. Where a thing is reads *5-6*, as it does everywhere else. The plan had a row dragged on to the sheet *as now*: there's no such drag, so there's none.
- **Two faults of every grid's, found on these and put right:** a group's heading was drawn over the columns' names as it scrolled under them; and a drop-down opened on a faint cell was see-through, and under the heads of a grid below it.
- **E820:** a generic size emptied was held as 0 and drawn nothing wide. It's Ferrule's again now, and a figure that isn't more than 0 is refused. The rules of thumb over them stay boxes: they're on the consistency sweep's list, for you to pick.

### PR 4

- **E821, how it was swept:** the test reads every row written in the source; then every part, wire, panel item, plant, device and window of the kitchen sink was picked in turn in Ferrule itself, noting any row shown with no words. Ninety-seven settings of parts, the ways back to a thing's place, its sizes read from its device and the network's readings had none.
- **A channel's row on Controller** has no pane under it, so its words are on its name's hover.
- **A fault that sweep found, put right (E440, in v0.9.172 too):** with two or more things picked on a panel, Properties stayed on the first one picked, so nothing could be set on them all. *Rotation* was in the list twice, which the list can't draw.

### PR 5

- **E822, how it was done:** every name in the source no longer read since v0.9.172 was found by a scan, then what it did was looked for in what replaced it, before it was taken out. What was unread in v0.9.172 already is left (54 names, and the network drawing before the Draft): it isn't this QA's.
- **Two things had been lost with Design's lists, and are back:**
  - **A module's terminals** (E395): its list on Controller gave only how many. It says again how they stand with its device's, in amber where they differ or a point has none.
  - **Network equipment gone to** from its view on a sheet, from Panel or from Check (E676): it went to Equipment, whose grid hasn't got it, and nothing was picked. It's picked in Network.
- **A module kept as a device lost its ports once its file was opened again** (E751, in v0.9.172 too): its Ethernet and USB sockets came back as terminals, its serial ports and commons unmarked, so one added from it had none. They're read as a plant's are. Found as E395's line said *not as its device's* of one just kept.
- **To draw's one line never deletes a point** (E292's rule, for the one line there is now): one it leaves out keeps what's set on it, with no terminals. It deleted it, as in v0.9.172.
- **A set-up step's *Clear*** (E132) went with the steps, by E705; what the file kept of it goes too. A cell emptied is still to set, by its dot.
- **A system's *Delete its plant too*** (E310) went by E723, as drafted: a system's ✕ leaves its plant with none, and plant is deleted by its rows.
- **Every key was read through `keys.ts` already,** put back in PR 1; the rows for the lists and fly-outs that have gone are out of it.
- **The last look,** every view and window of KS-01, CP-02 and BMS-01, light and dark, with nothing in the browser's console:
  - **Put right (E715):** the frozen columns' line ran through the words of a group's heading, in Parts and the Devices window.
  - **Seen, as in v0.9.172, not built:** the key at the foot of the *Simulation* panel, and *Put in* on a range in *Duplicate*, start at their box's very edge.
- **A project started from nothing,** in the built app: plant pasted in, the controller and its modules, channels, sheets, networks, supplies, devices, out to Excel and back. The examples, all finished projects, had hidden these:
  - ***Place sheets* with a host that has nothing set up on it (E780) made a project that couldn't be saved:** the view was given a width with no terminals to spread, and its place came out as no number at all. **The same fault is in v0.9.172:** a *Width* typed on plant with its terminals all down its sides took its box off the sheet. The box grows by itself now.
  - **Its box ran up over the sheet's frame** (E752 with E780), placed before the tallest module had made it taller. Every module's top is on one line.
  - **A row gone to in a folded group** (a new device's, in the Devices window) opened the group, but the empty row was the one picked.
  - **Small looks:** the end of a dot beside the *+* of a short grid; *3 of 3 points* cut short in *To draw*; *Drawn 3 of 3* said of plant that's only on a network and on no sheet.
- **Clicks and typing at random in the real app,** on copies of the examples and of that project, found one more, and a bad one: **a point's *Terminals* list could stop Equipment's grid** (E705, since a common one of another point is offered first). A valve's command set the usual way (*Sig=Signal Ret=Return*), then its feedback's list opened: the shared set and the usual one read the same, and a list with two alike threw, the grid answering nothing till the page was loaded again. The shared one is there once. *Mark*'s list did it too where someone's own letters are a mark's (*ΔP*, on BMS-01). Every list, the grids' and the properties', has each of its choices once now.
- **Made-up projects,** some 60,000 random steps of plant, devices, channels, modules and networks, each saved, read back and gone through by Check: nothing else found.
- **Seen, not built, for you to pick:** rows pasted on Equipment's empty row with a tag on a plant's first line alone are plant of their own with no tag; *Import* has them as that plant's next points. And the *Needs* line says *No controller yet* till it has a module (as in v0.9.172).

### PR 6

*Found 31 Dec 2026, testing the build for the as-is review asked for that morning (07:56): "one being the casual import and export from any project now". Copying rows from one project into another was tried grid by grid, and half of them didn't do it. The publish job was stopped for it, before anything was released.*

- **What was wrong,** each made to fail first in the built app:
  - **Pasted on the empty row** (Supplies, Devices, a device's interfaces, Expectations, the revisions), the first line was lost and the rest written over the rows at the top. Three devices pasted into a project renamed two in use there.
  - **Supplies' conductors by their place,** so a switched line took the neutral's, and *Mains* or a 0 V was gone.
  - **Whole rows, or anything pasted over a pick,** started from its end: eight of Panel data's rows were unticked by a paste of eight more. A whole device's row pasted on another's renamed it.
  - **Sorted or filtered,** Parts, the Table, a device's points and terminals, interfaces and Panel data went by their own order, not the rows on the screen: two labels of three went to the wrong breakers.
  - **What isn't a value was copied as one:** Panel data's greyed examples (63 A, 10 kA 1 s, IP54: ratings nobody had set), Parts' dash for no label, a plant's *?* for no tag.
  - **A column with gaps** closed up; a label on several lines lost them; a table's headings, copied in one project, were the first row in the next; plant in the panel came out as plant with no system.
- **One reading and one landing,** in place of nine. `pastecells.ts` reads a paste and says where it goes, and every window takes that; a test holds that none works it out for itself again. Then each grid's cells were copied and pasted back on themselves, on CP-02 and the kitchen sink: nothing changes. And each grid's rows taken to an empty project and to one with some: what was there is untouched.
- **As drafted, for you to say otherwise:**
  - A supply that's here already is left as it is and said, not updated: there's no review for Supplies as Equipment has.
  - A copy of whole rows is a row wherever it's pasted, as you ruled for the network (E654); on Equipment a whole row pasted on one cell of another set its cells before.
  - Whole rows cut where rows have no order of their own (Supplies, Devices, Parts) are copied, and it says so.
  - `Delete` clears a cell whose list is only offered (a size, a colour), as typing it empty does.
- **A device doesn't go by its row:** a row has its name, kind, maker and part number, and the message says the rest hasn't come. The library is what brings one whole, as you said (31 Dec 2026, 08:32).
- **`Ctrl+Z` in a library device's points or terminals** (E719) took back the drawing's last change, out of sight behind the window. It's the project's undo on a project's device alone now; and a device's interfaces, which had none, have it (E817).
- **A test that failed one run in twenty** (E477's, since v0.9.145): it picked two wires as they came, and one off an incoming supply is a field core always.

### PR 7

- **E824,** asked for at 08:26 on 31 Dec 2026, after PR 5 had merged and before the release: *not sure if I'm too late for this*. A schedule and not a view of Design's, on his word (08:28). Its details are as drafted, for the QA.
- **Nothing in the file is new:** a sheet's title, type, boundary and place were all there. So a set laid out here opens in the same Ferrule as any other.
- **A new project's one sheet,** *Sheet 1* with nothing on it, is the first of a set pasted on the empty row, so 35 titles are 35 sheets, not 36. A title typed on its own adds one, as it says.
- **No column of numbers:** the grid's own down the side are the sheets', filtered or not. The CSV has them.
- **Not built, for you to pick:** what a sheet's *meant* for, a plant or a module typed against it before it's drawn, for *To draw* to follow; and the set printed as a list on the cover sheet, as there's no table for it among *Tables*. The schedule imported from a file or another project is in v0.11's notes, on his word (08:33).
- **One undo for a paste that sets cells and adds rows** (E815), in this and in Supplies, Devices, Expectations and the revisions: it was two.
- **The *Network* schedule's line** still spoke of the address fields that went with R58 (E678). It doesn't now.

### PR 8

*Found 31 Dec 2026, timing the grids against v0.9.172's for the as-is review. The release waited for it, as it had for PR 6.*

- **What was wrong:** Equipment has every row open as it starts, and every cell of every row was on the page. Timed here, in the built app, a cell typed and Enter pressed, till it's painted:

  | Rows in Equipment | v0.9.172 (its *Grid*, all open) | PR 7 | PR 8 |
  |---|---|---|---|
  | 112 (CP-02) | 0.07 s | 0.14 s | 0.08 s |
  | 560 | 0.23 s | 0.57 s | 0.11 s |
  | 2,350 | 1.3 s | 3.2 s | 0.3 s |
  | 4,065 (the FCU test set) | 2.4 s | 12.9 s | 0.25 s |

  Opening it on the FCU set took 12 s, and takes 0.4 s. Schedules, *To draw*, Parts, Network's grid and the Table are the same grid, and gain by it: the points schedule at 2,200 rows opened in 2.8 s, and does in 0.15 s.
- **How it was checked:** the same picks, drags, scrolls, sorts, fills, copies, pastes and words, by a seed, in PR 7's build and this one on the same projects, Equipment's grid and a strip of 130 terminals: the same cell picked, the same copied, the same kept, after every one, and the same picture part way down. Then every grid's cells copied and pasted back on themselves, and its rows taken to another project, as for PR 6.
- **A hundred lines** and not more: at two hundred it's already half the time. CP-02's and the kitchen sink's Equipment are over it, so QA has it in front of it.
- **A column picked by its heading, then typed in** (E467 with E505, in v0.9.172's grids too): the pick ends on the empty row, so *By others* typed over *Power* made another plant at the foot, out of sight, and set none. It sets every row that takes it now, the box on the first of them; the same for a tick with `Space`.
- **A word that isn't one of *Power*'s** (E705) was said to be no *system* of the project's. It says what *Power* takes.
- **Still slow, not this build's, for you to pick:** pasting all 4,065 at once takes 12 to 15 s, each plant's views, power and tags being tidied after every cell set (`updatePlant`, as in v0.9.172). Five hundred take under a second.

## 7. What follows

- **The consistency sweep:** *Project details* and *Settings* on the property list; Panel's rules of thumb; *Duplicate*; a template's *New sheet title*.
- **E781,** the *Symbols* tab, once it's ruled.
- **E690,** what a copy asks for.
- **v0.10's wiring pack** leans on E680 (an earth a wire of its own) and E804 (a terminal its own number).
