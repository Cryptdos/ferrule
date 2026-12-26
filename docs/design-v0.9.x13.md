# v0.9's fourteenth build: the QA of 0.9.145 (57 items, eight PRs, one build)

*Written 25 Dec 2026, 23:10, on the user's word (23:02: get wrapped so the next build is kicked off), to build the list's section* From the QA of 0.9.145*: **E430 to E487**, E460 struck through (57 items). Each was logged from the user's QA of v0.9.145 in chat on 25 Dec, 14:46 to 23:02, ruled one at a time on mock-ups 01 to 21, or left as drafted. It follows the thirteenth build (`design-v0.9.x12.md`, published as v0.9.145); nothing else comes into it.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R56, R55 withdrawn, and R54's pattern P1 to P23; *corrected at step 0: R1 to R54 before*).
2. **The list, its section *From the QA of 0.9.145*,** E430 to E487 in full, with their rulings and notes. **Ruled** is the user's word; **as drafted** he's seen and left, so build it as written. Where the list and this plan disagree, the list wins and the plan is corrected. Search the archive with it for what each meets, among them **E404** (the property grid), **E383** (the parent list), **E397 to E413** (terminal strips, V2), **E414** and **E415** (Properties and Devices as the grid), **E288** (part letters), **E412** and v0.8 **E317** (the marker schedules), **E408** (covers).
3. **`design-terminals-v2.md`:** its §0 rulings, **V13** (a jumper's side: before a fuse, after a disconnect's knife) and the rules of thumb (§2's *a screw 2.5 disconnect, after only*), which the screw disconnect's model follows (E453, 22:19).
4. **`design-table-grid.md`,** the draft E477 builds from (brought in at step 0).
5. `docs/functional-specification.md`: the statements each entry names (DR-, GA-, DV-, LA-, SC-, NU-, DE-).
6. **`terminals-prototype.patch`** in `mockups\qa145\` (read from the folder, never brought in): the prototype of **E453, E454, E455, E481 and E485** the mock-ups 19a to 21 were shot from, against `main` at 86e0f42f. It applies cleanly there. Build each entry from it in its own commit, with its tests, its specification and its KS-01 case: it isn't a commit to apply as it stands, and it was never run against the tests.

**Mock-ups,** rough concepts (what goes where, not the look; the entry wins where they differ), in `mockups\qa145\`, brought in at step 0, each looked at for R45 first:

- **01 to 14,** the interface changes as ruled 16:43 to 17:02: 01 to 04 Properties (E430 to E441), 05 the Terminals window (E443, E444, E447, E449, E450, E462), 06 Panel's bar (E456), 07 Panel data (E457), 08 Devices (E468 to E470, E475), 09 Parts (E468, E473, E474), 10 Check (E463), 11 Supplies (E464), 12 the Table (E465 to E467, E477), 13 *Place parts…* (E458), 14 the plant grid and a point's terminals (E471, E472).
- **19a to 19k, as of 22:40,** every terminal block, one board a family, 3D beside 2D (E453 to E455, E485), before PR 5's setup entries: their earth blocks still carry markers, which E449 takes off unless one is given, and their covers are the old forms, which E476 makes one *Flash cover*: push-in single (19a, 19b), three and four wires (19c), two and three levels (19d, 19e); screw single (19f, 19g), two levels (19h, 19i); jumpers (19j, 19k). **20,** the benchmark strip (two-level push-in, from a panel photograph), Ferrule's alone. **21,** the build pack's strip steps drawn from the same shapes (E413), before E486 and E487: no callouts yet, and the screw bracket's line as E487 found it. E486's form is the entry's (the user's markup of it, 22:31, is in the folder as `ref-22-pack-callouts-markup-not-for-repo.png`). **15b** and **15c,** the sensor row and its pack (E478's case), their blocks as they were at 18:38.
- **Superseded, not brought in:** 15, 15a, 15d, 16, 17 and 18 (the terminals before 21:05; 19a to 21 redraw them). **Never brought in:** `ref-15-photo-strip-close-not-for-repo.png`, `ref-15-photo-strip-whole-not-for-repo.png` and `ref-20-photo-two-level-strip-not-for-repo.png` (the user's photographs).

## 2. Ground rules

### How the PRs go (as the thirteenth build's)

- **Eight PRs, by theme** (§3), in order; each entry a commit of its own, named for it, a big one split into commits named for it (*v0.9 E453: the screw blocks (2 of 5)*); PRs merged with a **merge commit**; the whole test run once before each PR goes up.
- **The version** goes on from `0.9.145`: PR 1 is `0.9.146`, the build `v0.9.153`.

### Rules

- **P24 is added** to R54's pattern (E469): every list grouped under headings opens with its groups folded, their counts showing, *Expand all* at its head; what's unfolded stays so while it's open. Properties' groups aren't a list and stay open.
- **Turned round,** each in the commit that builds it, `rules.md` and the specification saying so: **E442,** E288's letter for a timer (*T*); **E476,** part of E408's ruling 27 (one *Flash cover*, no cover across a group); **E479,** E413's B (an upright strip's field side always at its right); **E482,** v0.8 E317's terminal markers on Markers and E412's one download of all three tables; **E483,** NU-5's *the terminal keeps its own number either way* for a plain terminal on a supply; **E453 (21:13 to 22:10),** E413's bracket shapes (a screw at each end on a screw strip, a release slot at each end on a push-in one). Step 0 reads the rules and names here any other an entry turns round. **Named at step 0:** **E473** turns round R49 and P1 for Parts (a data grid alone, the picked part's device at its right: no list, page or fly-out; Equipment keeps its list beside its grid); **E470** narrows P17 (Devices has no *Sort by*: its kinds alphabetical, each kind's rows by name); **E481** turns round part of C7 (a fused block is black by its function, as an earth's green and yellow is by its, and neither colour is *exotic*; generated blocks are otherwise beige). **E442** also changes `docs/designations.md`, Ferrule's one set of letters (R53), where a timer relay is *R*.
- **One property grid** (E404, as E414 and E415 left it): every grid change in PR 1 is the grid's, so Properties, Devices, the Terminals window's block page and the Table's cells take it alike. Its rules of 25 Dec (05:58 to 08:24: the selectors, combos, WPF's look, what's impossible not offered, a setting shown once what it needs is set) stand.
- **One geometry, one anatomy** (E413, and the prototype): a block's 3D model and its 2D face come from one anatomy (`termmodels3d.ts`'s), so the Terminals window, the layouts, the pack's strip pictures and the 3D all draw the same blocks (21: *are these changes also slated to make it into the build pack*: yes, by this).
- **The file format moves** where an entry needs it, once at most in a PR, rerunning the example scripts: PR 4 (E479's field side on a strip; E457's Panel data rows, where they become settings), PR 5 (E476's one cover; E449's marker setting), PR 7 (E484's note on a terminal). R42 stands: nothing older is converted or opened.
- **R45, hard:** no maker's name, code, price, mark or distinctive look, in code, tests, docs, commits or PRs. The makers' models and pictures the shapes were measured from stay in the folder as `ref-*-not-for-repo` or chat; the shapes are generic. **No library is added.**

## 2a. Where the entries meet

- **The property grid:** E430 to E441 and E443 change Properties and the grid; E468's warning dot is the grid's, in Devices, Properties and the Terminals window; E439 gives a wire the grid, so E477's Table can take wires and cables as kinds.
- **E468's dot** is the grid's in PR 1; on a row of Parts' grid it comes with E473, in PR 3.
- **The parent list** (`DesignList`, E383): E469 (folded groups, P24), E475 (its headings stay), E470 (Devices' chips), E473 (Parts a grid alone), E463 (Check's left list) and E458 (*Place parts…*) are one pattern; PR 3 builds them together.
- **The terminals:** E476's one cover, E481's black fused block and E485's catalogued sizes change what a block is (PR 5) before E453 to E455 draw it (PR 6); E449's marker setting and E482's *Terminal markers* count the same markers as the pack's pick list.
- **The pack's strip step:** E478 (each block named as picked, in order), E480 (its fuse), E484 (the note), E486 (the callouts) and E487 (the bracket's line) are one step's lines and picture (PR 7), drawn from PR 6's shapes.
- **Numbers:** E483 changes what a plain terminal on a supply is numbered (PR 8, last), so the schedules (E482), the pack (PR 7) and the markers read it once it's built.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Properties and the grid | 0.9.146 | Step 0, E430, E431, E432, E433, E434, E435, E436, E437, E438, E440, E441, E442, E443, E468 | A timer's tag, where a fixture has one and Renumber gives it *T* (E442); else none |
| 2. A wire's grid and the Table | 0.9.147 | E439, E465, E466, E467, E477 | None |
| 3. Design's lists | 0.9.148 | E469, E475, E470, E463, E464, E473, E474, E471, E472, E458 | None |
| 4. Panel | 0.9.149 | E456, E457, E459, E461, E479 | KS-01's upright strip turned to its left: its layout and 3D (E479's case) |
| 5. The Terminals window and a block's setup | 0.9.150 | E444, E445, E446, E447, E448, E449, E450, E451, E452, E462, E476, E481, E485 | Strips' layouts and the pack's strip steps where a cover, a fused block, an earth's marker or a block's length changes |
| 6. The terminals' models and faces | 0.9.151 | E453, E454, E455 | Every strip in every layout and pack step; the 3D; KS-01's new sheet of every block family, added at its end (*added at step 0*) |
| 7. The pack and the marker schedules | 0.9.152 | E478, E480, E484, E486, E487, E482 | The pack's strip steps (lines, pick lists, callouts); KS-01's sensor row, a sheet added at its end (E478; *corrected at step 0: "no sheet" before*), its layout and pack step; no other sheet |
| 8. A supply's terminals | 0.9.153 | E483 | Sheets, layouts and pack steps where a plain terminal is on a supply (KS-01's X21 and X0 among them) |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

## 4. Each PR

### PR 1: step 0; Properties and the grid

- **Step 0:** `CLAUDE.md` names this plan as the one being built; `bun run bun:check` (its line in §6); the list, its archive, this plan, `design-table-grid.md` and the mock-ups §1 names brought in from the folder (each picture looked at for R45); the rules read, and any an entry turns round named in §2.
- **E430** the head says what it is, where and its zone under it; no *Part* group. **E431** every value cut short whole on hover. **E432** *New…* in the *Device* heading, *Delete* an icon by the head. **E433** *Terminals on* a drop-down, every hand-written choices row checked against the 08:24 rule. **E434** the *Groups* table's *Side* in the grid's style. **E435** swatches on a lamp's colour and the Terminals window's block colour. **E436** the supply picker as the grid's drop-downs, its list kept on the screen. **E437** the squares go: a setting from elsewhere reads faint, the pane says where from, with *Reset*. **E438** several picked: the device and every shared setting in the grid, *(mixed)* where they differ. **E440** *Rotation* a drop-down of the turns a thing takes, no row where it doesn't turn. **E441** a sweep of every grid for rows that can't apply (*Cut-out* on a relay). **E442** a timer's letter *T* (E288's turned round). **E443** a steps bar shows its value while dragged. **E468** a little warning dot by a row Check warns of, its why in the pane.
- *To look at once built:* mock-ups 01 to 05 and 08 against Draft's and Panel's Properties, one picked and several; a device's page in Devices with *Draw* not set.

### PR 2: a wire's grid and the Table

- **E439** a wire's Properties as the grid, one wire or several. **E465** no plant drop-down in the Table's head. **E466** no *Sheet* and *Col* columns. **E467** a drag from a cell picks cells, a value set in one going to all. **E477** the Table as the project's data grid: its columns by the kind picked in its left list, wires and cables among them, *Fill down* and series, a ↗ on each row, no import or export, what's generated never typed (R53).
- *To look at once built:* mock-ups 04 and 12; KS-01's Table: a kind's columns, several rows set at once, a wire's row.

### PR 3: Design's lists

- **E469** every grouped list opens folded (P24), its kinds alphabetical. **E475** a list's headings stay while folded. **E470** Devices' *With a warning* chip in one row with *All*, *Used*, *Not used*; *Something not set* and *Differs from the library* stay for now (16:58); *Sort by* goes. **E463** Check's findings by kind or by sheet in a left list. **E464** a supply's lines in columns. **E473** Parts a data grid alone, the picked part's device at its right, no fly-out. **E474** *Go to it on the drawing* an ↗ button. **E471** a plant's terminal taken off from its point's *Terminals*. **E472** a grid row's tag a link to its plant's page. **E458** *Place parts…* on N1's list.
- *To look at once built:* mock-ups 08 to 11, 13 and 14 against each window, folded and opened.

### PR 4: Panel

- **E456** the views' menu an icon by *Names*, with *Guides*; no *Select*. **E457** the enclosure set from Panel data, the gland plate's row its location only. **E459** a strip picked in Panel shows its Properties. **E461** a strip dragged to another rail, or off one. **E479** a strip's *Field side* set on it, its blocks, markers and FIELD arrow turning with it (E413's B turned round).
- *To look at once built:* mock-ups 06 and 07; KS-01's upright strip turned to its left, in the layout and the 3D.

### PR 5: the Terminals window and a block's setup

- **E444** no *Add cover* button. **E445** the window's sections fill it. **E446** a strip's connection reaches its blocks. **E447** *Jumper* on the window's bar. **E448** a jumper across another potential takes its tooth out. **E449** an earth block has no marker unless given one. **E450** Shift-click picks a range. **E451** Ctrl+Z undoes the window's keys. **E452** an earth's panel end worked out as a potential's. **E462** the rails grouped by where they are. **E476** one *Flash cover*, fitted or not, listed by its block's size; KS-01's group cover goes. **E481** a fused block black unless its own colour is set (the patch's `blockSetup` hunk). **E485** each block at its catalogued size, with the catalogue's corrections (the patch's `strips.ts` and `termrules.ts` hunks).
- *To look at once built:* mock-up 05; KS-01's strips in the layout and the pack, before and after (covers, fused blocks, earths, lengths).

### PR 6: the terminals' models and faces

- **E453, E454, E455,** from the prototype patch, each family a commit: the anatomy and the push-in blocks; three and four wires; two and three levels; the screw single blocks (round wells, a 3.5 mm screwdriver's heads, the valley's thin wall, the disconnect to V13 and the user's cutaway, the fuse block); the compact and long two-level screw blocks; recessed jumper slots and the jumper drawn down in its slot, over the screw valley's wall; both end brackets and their markers along their whole top; end plates without their block's cutouts; the flash at its own shape. The 2D from the same anatomy. **E413's tests are rewritten to the rulings** (a screw bracket's one screw in its middle; a push-in bracket's openings, no release slots).
- **KS-01 gets a sheet of every block family on strips,** as 19a to 19k's scratch strips, so the QA can see each in the app, the layouts and the pack.
- *To look at once built:* 19a to 19k against KS-01's new sheet in the Terminals window, its layout and its 3D; 21 against KS-01's pack.

### PR 7: the pack and the marker schedules

- **E478** each strip step names every block as picked, in fitting order, its picture the same blocks as the 3D; **KS-01 gets the sensor row** (24 V fused, 0 V, Sig on a disconnect, three sensors, the conductors looping, no jumper; 15b and 15c). **E480** a fused block's line names its fuse from Draft's rating, *NO RATING* where none. **E484** *Note for the builder* on a terminal, shown on its block's line and in the Terminals window. **E486** a callout above each block in a strip's picture, its number on a dashed leader, staggered where they'd touch, a bracket's the strip's name. **E487** a screw strip's bracket line: *clip it on tight against the first piece, tighten its screw*. **E482** Markers split into *Wire markers* (in *Wiring*) and *Terminal markers* (in *Panel*, after *Device labels*), each its own export and counts.
- *To look at once built:* mock-up 21; KS-01's pack: the sensor row's step, a fused block with a rating and one without, X21's note, callouts on a narrow strip; KS-01's two marker schedules, their counts adding up to Markers' today.

### PR 8: a supply's terminals

- **E483** a plain terminal passing a supply's potential through is numbered by the supply (*3*), on the drawing, in Terminals, on its marker, in the schedules and on the field cores into it; a fused or disconnect terminal keeps its own; *Number by terminal* the opt-out; a ring not on a supply one marker, its first number. NU-3, NU-5, NU-7 and SC-19 rewritten. KS-01's X21 is the case.
- *To look at once built:* KS-01's X21 reading *3* on its four connections, its marker *3*; X0's mains terminals; a conductor ticked *Number by terminal*.

## 4a. What was checked before the build

- **The prototype patch** applies cleanly to `main` at 86e0f42f, holds no maker's name, code or link, and typechecks. *Found at step 0:* it holds one scratch session's line, a comment in `panel3d.ts` (*SCRATCH ONLY … Never in a patch or a build*) over code it leaves as it is; it isn't built (E479 builds the field side). The mock-ups 19a to 21 were shot from it on scratch strips of every block family and on a benchmark strip (28 two-level push-in blocks from a panel photograph), never in the repo.
- **V13 and LA-136's J5** were read for the screw disconnect's slot (after its knife, panel to field); the rules of thumb have a screw 2.5 disconnect's slot after only.
- **The pack's strip step** was read from the prototype on four strips: its picture draws the prototype's shapes (E413), and its bracket line says *click it on* for a screw strip (E487).

## 5. What's built as drafted, and calls for the user

1. **E453: the screw valley's thin wall** is 0.4 mm thick and 1.6 mm high; the height is a guess.
2. **E453: a screw bracket's marker** runs tower to tower over the valley, so its screw is covered from above.
3. **A two-level push-in block's jumper slots:** the benchmark's photograph has its jumpers lying just field-ward of the two marker rows; Ferrule puts them in the field side's slots, near the field end. Put to the user at 21:58 with the benchmark, unanswered: built as Ferrule has it.
4. **Jumper colour:** red, as the rail draws it; the photograph's are yellow.
5. **Plates between a strip's groups:** the photograph has them; Ferrule puts a plate in by itself only where the profile changes, at a run's end, or a partition where mains meets extra-low voltage (E406). Left as Ferrule has it.
6. **E485:** the catalogue's corrections and the fused and three- and four-wire lengths, as measured from the makers' models.
7. **E486:** the callout is the block's number (two levels lower first), not the routine's #; staggered onto a second row where neighbours' would touch.
8. **A bracket's marker along its whole top** (E453, 22:10): the pick list and *Terminal markers* name a group marker by the bracket's width today (*Group marker, 8 mm*), not its new length. Named by its length too, or left?
9. **E487's wording;** **E480's fuse words** (*Fuse, 5×20 mm, NO RATING*); **E484's note** on the block's line.
10. **E445, E446, E451, E459, E461** as drafted.
11. **E483's Renumber** changes every plain terminal on a supply not ticked *Number by terminal*, KS-01's X0 among them: the fixtures' numbers move.

## 6. Changed during build

*Step 0 (PR 1).*

- **Bun:** `bun run bun:check` says *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* Nothing to take up. This session's own Bun was 1.4.5; 1.5.0 was put in before the build.
- **The consistency sweep** (the kickoff's ask, 23:16): the folder's archive, the thirteenth build's plan, `rules.md` and the specification match the repo's; the list differs by its new section and its head's line of builds; the kickoff, this plan and the list name the same 57 entries in the same eight PRs; the patch applies cleanly at 86e0f42f; the 29 pictures §1 names hold no maker's name (read by OCR) or mark (looked at), so they're in, as `docs/mockups/qa145-<name>` (the folder's `qa145\` kept in the name, as earlier reviews' pictures came in flat).
- **Corrected here:** §1's rules (R1 to R56, R55 withdrawn); §2's rules turned round (E473, E470 and E481 added, and `designations.md` for E442); §3's prints for PR 6 and PR 7 (KS-01's two new sheets, each added at its end so no other sheet's number moves); §4a's patch (its one scratch line).
- **E477's *Fill down* and *Looked at and left: Fill down in the grid*** (23 Dec, 18:38, on N1's board 1: Equipment's plant grid, where Ctrl+D is Duplicate ×n, E419). Read together: the Table takes *Fill down* and series, as ruled at 17:00; Equipment's grid stays without it; Ctrl+D keeps meaning Duplicate ×n there, so the Table's *Fill down* is a button on its bar and takes no key of its own.
- **E439's pointer:** a wire's Properties are drawn in `Props.svelte` (its wire branch, *Reset route* at l.1191), not a `WireProps.svelte`.
- **CLAUDE.md** names this plan, adds `design-table-grid.md` and the `qa145-` pictures to the folder's table, and keeps the patch and `qa145\`'s superseded pictures out.

*PR 1 (0.9.146): Properties and the grid.*

- **E430: where a part's own settings go,** the *Part* group gone: its kind's settings first, under no heading (the grid draws a category named `""` with no heading, never folded), as mock-up 03 has a lamp's *Colour*; **the setting that decides its letters heads *Tag and text*** (a coil's *Type*, as mock-up 01 has it, a push button's head, an isolator's function, what works a contact: `letterKey`). An isolator's *Worked by* and a drawn shape's *To change it* come under no heading too. **Panel's head** says what an item is with a part's or a generic part's name after its kind (*Device: R1-30*, as a fly-out's title is, P9), and under it *On Backplate C2*, *· edited there* where that's another sheet (the *Part* group's *Edited on*); its refs, module and label are under no heading.
- **E431:** every editor of the grid carries its whole value as its hover (`whole()`), and so do the editors held in rows: a part's device, a swatch list's words, a label's box.
- **E432:** a category's own action is a small button at its heading's right (`actions`); the heading is now a `role="button"` so the button inside it does only its own job (P16). *New…* left `DeviceBox` where it's held in the grid (`noNew`). *Delete* is a red icon beside the head for one picked and several, in Draft and Panel, its hover naming what goes (the wires picked with them too); the buttons at the foot went. A section's, a cloud's and a wire's forms keep theirs (a wire's goes with E439).
- **E433:** every choices row written by hand in Draft's, Panel's and the Terminals window's grids goes by `chooserFor`: *Terminals on*, a picture's *Shows* and the strip's *Markers* (*Field side*, *Panel side*) are drop-downs; *Under · Down*, *Chain · Baseline*, *Levels* and *Connections* still fit, so stay selection rows. The Devices window's boxed rows stay boxed (07:20).
- **E434:** a plant view's groups are the grid's own rows, indented under *Groups* (*2: each one's side*), each a drop-down of the four sides, the view's side first as the table had it; the table and its plain drop-downs went.
- **E435: the grid's colour editor is a list of its own** (a browser's drop-down can't draw a swatch beside each choice): its swatch at rest, a swatch beside each choice, under headings where it has them, on the page's body and kept in the window; swatches are round, as a wire's are. A part's colour setting uses it (a lamp's, a rail's core colour, a highlight's), and a colour its device sets shows its swatch at rest, read only; a label plate's, a device's and the Terminals window's block colour take it as the grid's.
- **E436:** a rail's or block's *Supply* and a lamp's *Test feed* are the grid's colour list (*None (local…)* and *Earth (E)*, or *Wired*, first; then each supply's conductors under its name). **`keepIn`** moves any list Ferrule draws left as far as it must to keep its right edge in the window; `popAt` already put it up or down and scrolled it. It's on the grid's colour and combo lists and on `SwatchPick`'s, so every swatch list keeps on the screen. Several lamps' test feeds are set together, *(mixed)* where they differ.
- **E437: *Reset*** is in Draft's Properties (a part's setting back to its kind's default, its label emptied, a width to its least, a group to the view's side, a pole back to Renumber's, a supply unset) and on the Terminals window's block page (its size, connection or colour back to its strip's). Panel and Devices say where a setting's from, or *Set here*, without *Reset*: what they set has no default of its own to go back to. **`clearParams`** (ops) sets a setting to its default first, so what follows a change follows (a terminal taken off with its wires), then unsets it. **A part's setting is *set here* where it's held and isn't its kind's default** (`setHere`): a part starts with all its settings held at their defaults, so every one read as set here before.
- **E438:** several picked show, beside their kind's settings, *Tag fixed* (where all have a tag), *Released from Lock numbering* (while numbering's locked), *Label*, *Legend* (lamps, push buttons, selectors), *Label width*, their ***Device*** (a held row, *New…* in its heading making one from the first as it's drawn, given to them all), and plant views' *Text width* and *Terminals on*, whatever their kinds where each has it. Fifty-one parts of every kind picked on KS-01's sheet 1 share none of these, so the grid says *Nothing matches*, as it did.
- **E440:** a part's turns are `turnsOf` (four, or a text's level and up the page); `setRotation` sets each picked to the nearest it takes, a link end then staying as turned. **Panel's items take two turns, 0° and 90°** (R turns one a quarter and back, swapping its width and height): `gaTurn` reads a rail's or trunking's way, a frame's showing, a part against its device's size, and else counts an item taller than it's wide as turned. Decided here, as a generic part keeps no turn of its own.
- **E441:** a setting that doesn't apply isn't a row, but one whose fixed reading says where it comes from (*From its device*, a transformer's rating its device rates) is, read only; one set before that no longer applies (held, not its default, not its fixed reading) stays in amber, *kept from before*. KS-01 and CP-02 have none. A plant view's *Width* takes *Fit to sheet* beside it (`GridRow.after`, an action in place by a value). A device's *Cut-out* is offered on plant, an isolator, a socket, a panel switch, a device of any kind or one offered for a door, never a relay's; one set before elsewhere stays, warned.
- **E442:** `designations.ts`, the coil's *Type*, `docs/designations.md` (a row of its own for a timer relay) and the parts table say T. **KS-01's sheets 8, 13, 17 and 30 print T** on their timers, contacts and a layout's device label: §3's move for PR 1, and the only pictures that moved. KS-01's Check snapshot reads *coil T# has no contacts* twice.
- **E443:** the bar's step is held while it's dragged (`sliding`) and shown beside it and to a screen reader; set when let go, as before.
- **E468:** a finding names the setting it's about by its row's id (`Finding.field`): a *Pan way* (three findings), a *Device* worked through the door with no shaft, a contact's *Pole* beyond its device's, an item's cut-out on a door or a side (`genCutout`, `cutout` or `doorCutout`). `withChecks` marks those rows from the editor's findings, an error over a warning; information marks nothing. In Devices a setting Simulate reads and isn't set (its head's amber chip) marks its row. The Terminals window's grid takes the same as soon as a finding names one of its rows.

## 7. What follows

The user's QA of v0.9.153; then v0.10 (Verify, v0.8's round two with E19 by Fable), on the user's word.
