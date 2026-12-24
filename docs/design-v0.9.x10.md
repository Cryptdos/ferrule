# v0.9's eleventh build: V2, terminal strips (17 items, six PRs, one build)

*Written 23 Dec 2026, to follow v0.9's tenth build (`design-v0.9.x9.md`, published as v0.9.132) in the same kickoff (`kickoff-v0.9.x9.md`). The list is `docs/enhancements-v0.9.md`: its section* V2: terminal strips (N17)*, **E397 to E413**, logged 23 Dec 2026 from the terminal strips review held that day, `design-terminals-v2.md`, and ruled in chat from 09:57 to 18:17. The review's drafted TS1 to TS14 are redrawn there for V32 (designer first, a loose strip) and concept B as refined. The twelfth build, N11 and N1 (`design-v0.9.x11.md`), follows straight on and takes up this build's property grid.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54).
2. The list: the section *V2: terminal strips (N17)* in full, with its two notes. **Ruled** is the user's word, cited by its time (*15:40*) or its call (*V32*, *C3*). **As drafted** is a proposal he has seen: build it as written. Search the archive (`docs/enhancements-v0.9-built.md`) for the entries these turn round (§2).
3. **`design-terminals-v2.md`,** the review, read in the folder; step 0 brings it in as `docs/design-terminals-v2.md` with its prices taken out (§2, R45). Its §0 is every ruling, newest first; §4.2 V32; §5 what a block is decided by, from the sweep (§5.6) and its sizes (§5.11); §7 the four places; §8 elsewhere in Ferrule; §10 the settled table. **Where the review's earlier sections (§6's steps, §8's Check list, §11's TS drafts) and a later ruling disagree, the later ruling wins, as the list's entries have it.** So, for one: Check says nothing of a strip's arrangement (V32), only E411's two lines.
4. `ux-review-design.md` §2 and `design-review.md` §1: R54's pattern, which the window and its grid keep.
5. `docs/functional-specification.md`: the strip window's statements, Panel's strips, the bill, the pack and the 3D view's, each rewritten for what it now does.

**Mock-ups brought into `docs/mockups/` at step 0** from the folder's `mockups\`, each looked at for R45 first (no maker's name, code, price or look; one that has any stays in the folder, read only):

| Picture | What it's for | How far it's current |
|---|---|---|
| `v2-loose-b3.png` | E400 to E405: the window, its table, numbers list, rail, jumper lanes and a block's page | **The window's structure.** Rough: its grid's look is `property-grid.png`'s; its example strip is generic |
| `property-grid.png` | E404: the property grid's look, a part's in Draft and a block's | **Current** for the look |
| `v2-anatomy.png` | E403, E413: how a block is drawn (its clamps, levels stepped, what each level does), what goes round it, jumpers in their channel, the rules of thumb's table | Rough. Current: the blocks' drawing, brackets, end plates where the profile changes, a gap measured, jumpers in their channel. Superseded: the states *the cursor in Assign* and *offered in Finish* (there's no Assign or Finish now); *partition plate, put in by hand* (partitions are generated only, E406); its 1.5 mm² row (out of scope, V22); its *Colours a block can be* panel with a meaning for each colour (colour is the designer's, beige standard, any other exotic, green/yellow deliberate: C7, 15:57). Its jumpers are now made in the window (E402) |
| `v2-stacks.png` | E399: the common stacks, push-in and screw, by size, with each one's plug-in points | Rough: the figures are the rules of thumb's, edited there; its 1.5 mm² sizes are out of scope (V22); a stack's colour (the blue neutral) is the designer's choice and exotic (C7); a jumper's side on a switchable level is V13's (16:16) where the picture differs |
| `v2-panel.png` | E410: Panel's rail with a strip picked, slid along it, its Properties as a grid | Rough: its grid's look is `property-grid.png`'s; its *Brackets* ticks and *Open side* aren't settings, as a run is always completed (C3, E406); *Terminals…* opens the window on the strip (there's no Build step now); a strip over another part is also Check's (E411) |

**Superseded, not brought in, not built from:** `v2-concepts`, `v2-walk`, `v2-build`, `v2-assign`, `v2-finish`, `v2-hierarchy`, `v2-table`, `v2-select`, `v2-loose-a`, `v2-loose-b`, `v2-loose-b2` (V32 and concept B replace them).

**Read from the folder, never brought in:** `ref-terminals-catalogue-not-for-repo.md` (the sweep's maker data: its figures are read and written generically, its names, codes and prices never), every `ref-*-not-for-repo` file and picture (the user's photographs and a maker's pages), `mockups\terminals-review\` (0.9.128's captures, c01 to c16), `qa-v0.9.128-findings.md`.

## 2. Ground rules

### How the PRs go (as the tenth build's)

- **Six PRs, by theme** (§3), in order. The biggest change to Panel in v0.9: no rush.
- **Each entry is a commit of its own in its PR,** named for it (*v0.9 E400: the Terminals window, the table first*), with its tests, its specification and its KS-01 case in the same commit. An entry too big for one reviewable commit is split into commits named for it (*v0.9 E397: the model (1 of 3)*). Each PR is merged with a **merge commit**.
- **The whole test run is done here once before each PR goes up,** with `bun run typecheck`.
- The version moves on by one a PR; the documents are synced to the v0.9 folder after each, through the mtime guard.

### Rules

- **The version** goes on from `0.9.132`: PR 1 is `0.9.133`, so the build is `v0.9.138`.
- **No rule is added.** R55, proposed at 11:34, was withdrawn at 15:40 (V32): it isn't added.
- **R12, R46 and R48** (devices govern parts) **stop applying to terminal blocks and the parts round them** (09:57; E397). Each rule's line in `docs/rules.md` says so, in E397's commit.
- **R9** stands: a project's first strip asks for its connection and size (E405). **R22:** a block's geometry is the core's (E413). **R31:** nothing on the rail moves by itself (E401). **R41:** the window's keys are listed. **R47:** the window's canvas is paper white (E403).
- **R40, the new names:** *Terminals* (the window), *Generate from numbers…*, *Add a block*, *Put in number order*, *What this rail takes*, *Field 1*, *Field 2*, *Panel 1*, *Panel 2*, *Two on*, *Linked levels*, *Add cover*, *by itself*, *suggested*, *exotic* (*usually to order*), *discouraged*, *Export as…*, *Function* (Draft's *Type* renamed). **Gone:** the strip window, *Split strip after this terminal*, *Update Draft*, Draft's jumper, the terminal and strip-part kinds of device.
- **Entries turned round,** each by the one that says so: v0.9 E103 (a switch only on the upper level) by E397; v0.9 E178 (terminal devices) by E397; v0.4.x T4 (a strip split on the layout) by E397; v0.8 E316 and v0.9 E74 (the strip window) by E400; v0.9 E75, E102, E104, E152 and E175 to E177 (jumpers on the schematic), and Check's finding on drawn jumpers, by E398; v0.9 E344's taking an end plate off by E406; v0.9 E206's bracket width, a device's, now a rule of thumb (E399); v0.9 E272 and E273's terminals in 3D by device, now by setup (E413).
- **The file format moves in PR 1,** once (E397 and E398: a rail's strips and pieces, a block's levels, connections, numbers and jumpers, a strip's settings with its default block, covers and notes; terminal devices, strip parts and Draft's jumpers gone). The examples and KS-01 are rebuilt, each strip laid on its rail as it stands at 0.9.132, its drawn jumpers as strip jumpers. **R42 stands:** a file of another format is refused, and nothing older is converted. Should a later entry need more in the file, the format moves again in its PR, once.
- **R45, hard:** no maker's name, code, price or distinctive look, anywhere: the rules of thumb's terminal table (E399) is generic, its figures read from the folder's reference file; the review comes in with its prices out (§1).
- **No library is added.**

## 2a. Where the entries meet

- **The model first** (E397), with E398 and E399 in the same PR: every reader of a strip (Panel, layouts, 3D, the pack, the bill, schedules) reads the rail from PR 1, drawing as close to 0.9.132 as the model allows, until E413 draws the four places from one geometry in PR 6. The old strip window goes in PR 1; the new one comes in PR 2.
- **The grid before the window:** E404 (the component and a block's page) is built first in PR 2, then E400 (the window) and E403 (its rail) round it, and E405's strip page on it. It's one component, the twelfth build's too (E414, E415): it takes rows, never knows of terminals.
- **On the table:** E401 (numbers) and E402 (jumpers' lanes) are the table's columns; E406's generated rows and E407's generated blocks go in as rows; E408 (covers) and E409 (the fold) read it.
- **The rules of thumb** (E399) feed widths and heights (E413, C4's tolerance), the marks (E404), the jumper slots (E402, V13) and what's generated (E407).
- **Check** (E411) after E398 (its jumper finding gone): two lines only, and nothing on the arrangement (V32).
- **Markers** (E412) read E406's markers and E405's group-marker setting.
- **With the tenth build:** the window is built on E382's shared parents and stylesheet; its numbers list on E383's parent list where it fits; the pack names a rail as the layout does (E390), which E413's fitting steps keep.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. The model | 0.9.133 | Step 0, E397, E398, E399 | Every strip on every layout, in the pack and in 3D, as the rail now holds it (widths from the rules of thumb); every schematic with a drawn jumper (E398); the bill's terminal lines, by generic name |
| 2. The window and its grid | 0.9.134 | E404, E400, E403, E405 | None |
| 3. Numbers, runs and what's generated | 0.9.135 | E401, E406, E407, E408, E409 | Layouts and the pack where end plates, brackets and partitions are now put in by themselves (E406); covers where KS-01's case adds them (E408); the bill |
| 4. Jumpers | 0.9.136 | E402 | Jumpers on layouts, in the pack and in 3D, now from the strips |
| 5. Panel, Draft, Design, Schedules, Check, markers | 0.9.137 | E410, E411, E412 | Layouts where a strip is slid in KS-01's case (E410); the *Terminals* and *Markers* schedules and the bill (E411, E412) |
| 6. One geometry, four places | 0.9.138 | E413 | Every layout's strips, the pack's strip pages and pictures, and 3D pictures, taken again |
| — | **Build v0.9.138** | | |

## 4. The work

### PR 1. The model

- **Step 0.** This plan already in (the tenth build's step 0); `docs/design-terminals-v2.md` in from the folder with its prices taken out (§5.12's table and the lines quoting them) and checked for R45; §1's mock-ups in; `package.json` to `0.9.133`; `CLAUDE.md` naming this build and its plan. Read the rules against the entries, and correct §2 if another is turned round.
- **E397.** The model, the format, the readers, the example scripts. KS-01's and CP-02's strips compared with 0.9.132's: the same blocks, numbers and order.
- **E398.** Draft's jumper and its data out; Check's finding out; the examples' jumpers onto their strips.
- **E399.** The terminal table in *Rules of thumb*, generic.
- Print pictures: every example's layouts, pack and 3D, before and after, side by side; what moved said in §6.

### PR 2. The window and its grid

- **E404** first: the component, its editors each tested, then a block's page.
- **E400, E403, E405.** Interface screenshots, dark and light, against `v2-loose-b3.png` (structure) and `property-grid.png` (look).

### PR 3. Numbers, runs and what's generated

- **E401, E406, E407, E408, E409.** KS-01's cases: a boundary number and its dashed panel end; a four-connection ring block; a run of numbers dropped; plates, brackets and a partition put in; a strip generated from its unplaced numbers; covers in each form.

### PR 4. Jumpers

- **E402.** The lanes against `v2-loose-b3.png`; each of J1 to J5 tried at its limit; V13's sides on fused and disconnect levels.

### PR 5. Panel, Draft, Design, Schedules, Check, markers

- **E410, E411, E412.** Check's two lines made to fail first on KS-01 (a fused number on a feed-through; a strip off its rail's end). The marker export of a two-level run read against E412's example.

### PR 6. One geometry, four places

- **E413.** KS-01's whole pack looked at as a PDF, every page; 3D pictures of KS-01 and CP-01, door shut and open, before and after; every example's layouts.

## 4a. Checked against 0.9.128, before the build

- **Captured for the review** (`mockups\terminals-review\`, c01 to c16, never brought in): the strip window, a strip on a layout, the pack's strip pages and 3D, as built at 0.9.128.
- **E397:** strips are items on a layout (`ga.ts`), split into parts there (v0.4.x T4); terminal and strip-part kinds are devices (`devices.ts`); `stripPieces()` (`strips.ts`) puts end plates in where the device changes (E344).
- **E398:** jumpers are drawn on a schematic and read by Check (v0.9 E75, E175 to E177).
- **E411:** a terminal's *Type* in Draft's Properties; *Split strip after this terminal* on a terminal's menu.
- **E413:** `stripModel()` draws a block by its device, levels stepped (E272, E273); E361 puts each level's number on one line; E375 draws jumpers on layouts and in 3D.

## 5. Built as drafted, to be judged in testing

1. **E400:** the window at its narrowest; the + menu's place on hover; *Put in number order* in ···.
2. **E401:** the drop feedback's wording and where it sits.
3. **E402:** a lane's width and spacing beside a long table; where a lane's reason shows.
4. **E403:** the bands' colours by potential; the arrow's size.
5. **E404:** each editor's look in dark and light; the description pane's height.
6. **E406:** a partition's look standing proud.
7. **E407:** the preview's lines.
8. **E408:** each cover's form drawn.
9. **E412:** the export's columns, to check with the two suppliers.
10. **E413:** each place's drawing against the window's.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

**Ruled during the build** (your word in chat, 24 Dec 2026, 07:29 to 07:38): **a strip's field side marked on a layout, as B, picked 22 Dec** (the board *Terminal strips: which side is field*, drawn then for v0.10's wiring pack, now in the folder as `mockups\strip-field-side.png`; read from there, not brought in). The strip's name and *field* in one tag, a chevron pointing to its field side, so a strip turned sideways still says which side is field: the tag always reads level; *field* sits next to the side it names, on top when it points up and underneath when it points down; on an upright rail the name is turned to read level (turning v0.9 E245 round for a strip, where it read up the rail). A strip with no field side (none of its terminals at the boundary, both sides panel wiring) has just its name, level, and the plain up arrow any part has (v0.8 E378). A strip's up is its field side (22 Dec), so as mounted the tag points up on a level rail. The pack's strip pictures the same. Built with E413 in PR 6, where the layouts and the pack are drawn from the one geometry. **Asked, 07:41:** whether a strip's field side can be set either way round on its rail (*P F* or *F P*, B's *still to check*); until you say, every strip is field side up, as since 22 Dec.

**Ruled during the build, 09:03** (your word in chat, with a picture of a configurator's rail view as the benchmark: read, never brought in, its maker not named; R45): **the 2D drawing of a block to that fidelity**, the level of detail and not its look. Built in PR 2 as one geometry in core (`termdraw.ts`, a block as `v2-anatomy.png`): its body and levels stepped, the lower outermost; on each level's deck at each end its number marker in its carrier and each connection's wire entry with its push-in release or screw head; in its middle a switchable level's fuse carrier or knife and each level's plug-in points in its jumper channel; end brackets with their screws and the group marker, end plates in their block's profile; the rail with its slots. The window's rail draws from it now; E413 in PR 6 draws the layouts and the pack's strip pictures from the same shapes.

**Ruled during the build, 09:14 to 09:25** (your word in chat): **three tags, only the impossible refused.** *Exotic* is a catalogued block usually to order; ***speculative*** (09:19: *exotic, no common body* renamed) is one in no catalogue we know, its figures estimated, allowed and marked as it may be in a catalogue we don't know (09:25); ***impossible*** can't physically exist, and is greyed on a block's page, with why, and refused: to start, a three-level block whose levels are all switchable (your example, three fused levels). Built in PR 2 (LA-129), turning round V24's and V26's *nothing is refused* for impossible blocks only; the stacks of E399's table are the catalogue (`TERM_STACKS`). **KS-01's X19** (feed-through / disconnect / feed-through, a middle level's knife) is speculative, and stays as it is, the case for the tag. **Ruled, 09:30:** fused / fused comes out of the table and is *impossible*: the review's sweep inferred it (fuse plugs in both levels of a disconnect / disconnect body), but there's only the one double-level disconnect body and its switch areas are too close for a fuse plug in each. So two fused levels in one block are impossible, as three switchable levels are. **Ruled, 09:33: a fuse on the upper level only** (your word, from the double-level disconnect body: its lower level's switch area is slightly inset, so a fuse plug can't fit it; *the general rule might be closer to only the top layer can support a fuse, based on the add-on's dimensions*, taken as ruled). Any block with a fuse on a level but the upper is impossible, so disconnect / fused comes out of the table too (16 push-in stacks); fused / disconnect stays, catalogued and exotic (a fuse plug in place of the upper lever). It brings back v0.9 E103's *a fuse only on the upper level* for a fuse alone; a disconnect stays on any level (E397, the body itself). Ferrule names a block's levels upper first (8.1 the upper, your 17:29), so the rule is worded by position, not number. The review (`design-terminals-v2.md`) still counts both stacks: the ruling wins. *My call:* a block impossible already (an old file's, LA-129's *kept and said so*) is tagged *impossible*, red, on its row and its page, with why, and has no other mark; it was only *speculative*. **Asked, 09:30: colours by stack.** The catalogue's ordering data lists the colours each terminal comes in; the sweep didn't read them, so colour is still C7's (beige the standard, any other exotic). With the versions, each stack in the table would carry the colours it comes in, and a colour it doesn't would be speculative (allowed, marked); waiting on them.

**Ruled during the build, 09:45** (your word in chat, after my question of 09:43): **a block's lower level takes the lower number, as a standard** (your example, a feed-through lower level for 0 V and a fused upper for 24 V: 11-6 lower, 11-9 upper). Which signal goes on which level stays the designer's, by the numbers drafted (a plant's terminal 1 at 24 V and 2 at 0 V drafted 11-6 and 11-9 puts 24 V below). It turns round, for the order alone, your 17:29 (a stacked block's sub-rows upper first), your 11:34 (V5: the walk block by block, upper level first) and v0.9 E361 (a block's numbers stacked on the layout's line, upper first). *To be built in PR 3, with E401* (where the walk is built), as said in chat: the walk and *Generate from numbers* (E407) put numbers on lower level first; the table's sub-rows and a block's page go lower first to match (8.1 the lower, its *Level 1*); E361's stacked numbers read lower first, so a stacked block's numbers move on the layouts and in the pack (PR 3's moves, §3, widened by this ruling). *My calls:* the stack names stay as makers write them, upper first (*Fused / Feed-through*), as you didn't ask for them to flip; numbers already on a strip stay where the designer put them, nothing renumbered by itself (R31); the standard becomes a rule in `docs/rules.md`, with the next number, in PR 3 (raised by you, so a rule).

**Asked in chat, 09:50 to 09:51, nothing built:** *should the PWR and COMMS chips have a colourway* (a light red, say)? Not an entry: on record they're grey (N3, ruled 21 Dec 2026, the four IO types coloured alone). Answered: avoid red (a fault, or a button that loses work, in Ferrule), and two new palette names in each theme (R47), e.g. a copper for PWR; it could ride with N1 in the twelfth build if you log it. *End plates' sizes in 3D* are E413's (PR 6: 3D drawn from the window's geometry, a plate in its block's profile, 8 mm brackets), so nothing's logged. **Ruled, 09:55: they stay as they are,** grey (after my view: PWR is on nearly every plant, so a colour there says little and dilutes the IO types'; COMMS could take a network glyph rather than a colour if it's ever hunted for).

### PR 1 (0.9.133): the model

- **Step 0.** `package.json` to `0.9.133`; `CLAUDE.md` names this build and its plan. `bun run bun:check`: *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* `docs/design-terminals-v2.md` in from the folder with its prices taken out: the price column of §5.12's table (now *What's stocked*, its stock column alone), the lines quoting a price or a price's ratio, and *cheap*; *Excel editing* is *spreadsheet editing*. Read for R45: no maker's name, code or look, and no link to a chat or a canvas. The five mock-ups of §1 in, each looked at first: generic, nothing of a maker's. **Read against the rules:** R12, R46 and R48 each say now that they stop at a terminal block and the parts round it (E397's commit); R40's names for the strip window and the terminal devices are struck. No other rule is turned round (§2 stands).
- **E397, built a little wider than its words, so the format moves once** (§2): the whole of V2's model is in the file now, each block's levels with their connections (2, 3 or 4, *Two on*), numbers by connection, cover, note, linked levels and part number, a strip's settings by its name (connection, size, colour, markers' side, group marker), and a strip's jumpers with their side and the blocks they leave out. The window that sets them is E400's, in PR 2; until then the example scripts lay them (`src/bench/strips.ts`).
- **E406's rule for brackets and end plates is built here,** as the model can't hold the old ticks: a bracket at each end of each run; an end plate where a block's width or height changes and at each run's right end, in the profile and colour of the block to its left. *My call:* **a colour alone isn't a profile,** so KS-01's grey and blue feed-throughs, alike in size, still take no plate between them, as v0.9 E344 had it.
- **What a strip on its rail does to a print** (§3): every strip is its blocks' widths now (each a rule of thumb's width and the 0.2 mm tolerance, a bracket 8 mm at each end), so most are longer than at 0.9.132. KS-01's X0 runs on to 168.9 mm, so the row of breakers after it starts at the first 5 mm past it, with 5 mm clear (the case of E195 kept); its Q14-6 is out from under the 40 mm run, so *Room from trunking*'s case (E9) is said at 30 mm now, where it names X0 too. CP-02's parts after a strip move along its rail, two of them on to the next rail where the strip took their room; BMS-01's two parts move along. **Compared with 0.9.132, strip by strip** (each example built at both and its strips dumped): the same blocks, the same numbers, in the same order, and none past its rail's end.
- **Rail fill counts a strip** (*My call*, CK-42 and CK-43): a reader of a strip as any other, so a rail's fill counts its strips at their worked-out lengths and names them apart (*4 devices and 1 strip*); a strip over a device, or off its rail's end, is said by its name and shown by its rail (*strip X0 and a device overlap*); *Room from trunking* and a device's clearances name a strip in them. At 0.9.132 a strip was an item on its rail, so all of this said it as a device.
- **E401's first rule is built with the model** (R31): a terminal deleted in Draft leaves its connection empty and its block where it is (`syncStripNumbers()`), and *my call*, so is a number moved to another strip in Draft: it comes off its block here, and is laid on the other strip's when the window does it (E400, E401).
- **PR 1's commits** (*my call*): E397 in three (the model and what reads it; Panel, Design and the windows; the examples, tests, rules and specification), then E398 and E399 a commit each. The model's files E398 and E399 share with E397 (`model.ts`, `validate.ts`, `ops.ts`, and `termrules.ts`, which a strip's blocks are laid out to) are in E397's first commit, so E398's and E399's hold only what reads them alone; the tree builds and its tests pass at the PR's last commit, and the three entries come out together if one has to.
- **Draft's *Split strip after this terminal* stays until E411 takes it,** splitting the drawing's strip; a laid strip keeps its blocks, the numbers that went taken off them. With jumpers no longer the drawing's (E398), nothing stops a split.
- **KS-01's strips are as they stood at 0.9.132,** blocks by their old devices: X5's first three grey and the next two and its double levels blue, its earths screw blocks in a push-in strip; X19 grey; X6's fused block a 4 mm² screw one; X7's two blocks 4 mm². X7 is laid now (it wasn't on a layout), beside X19 and X6 on rail 9, to carry its jumper, and its name is on its end brackets (E405's setting). Every other example's strips are push-in 2.5 mm², beige: the strip's own setting to start (E405's), where their generic terminals were before.
- **E398:** X6's and X7's links are drawn on their sheets now, as wires: the drawing says what exists, and the jumper that makes each is its strip's. KS-01's notes on sheets 25 and 28 say so.
- *My calls, E397 and E399:* an all-earth block is green and yellow by its function, whatever colour it's given (C7); the sweep's neutral stacks are its feed-through stacks, a neutral being a feed-through (E397's four functions) whose blue is its block's colour; the heights are per connection, by §5.6 (push-in's switchable bodies taller, screw's three levels estimated as push-in's); 10 mm² push-in is 10 mm wide. A block's generic name says no colour (its colour is beside it, on the bill and the pick list). E399's *discouraged where its ferruled range is smaller than its wire* takes the wire's size where it's known: the window, PR 2, gives it.
- **What reads a strip now reads its rail:** the bill (blocks by setup and generic name, alike ones on one line a colour; brackets, plates and jumpers; a fuse for each fused level, by its terminal's typed rating), the pack's strip steps and pick list, Panel's layer and 3D, and the terminal markers schedule, which lists the laid numbers in rail order and then any of the strip's numbers on no block yet, in Draft's order. Design's *Parts* has no strip row, and the Devices window's *Terminals* group holds a distribution block alone. The shared library's terminal and strip-part devices suit nothing now, a note on each saying what it was.
- **E399's names are V19's as you tested them** (14:04): *Terminal block, push-in, 2.5 mm², double-level: fuse / feed-through*, *…, 4 connections, feed-through*, *…, earth (PE)*, an earth foot *…, with PE foot*; the short form, where room is tight, is the one E413's pick list shows (*Fused / Feed-through, 2.5 mm², push-in*). *My call:* a block's line in the pack's fitting list names it by its levels, with its size and connection only where they aren't its strip's (*Earth, screw, green and yellow: marker in, click it on*), as the pick list names every block in full: so a stacked block's line stays in its column, where it ran past it.
- **The examples' strips are screw where their terminals' generic devices were at 0.9.132** (CP-01, CP-02 and DB-01), the strip's setting now, so their bills say screw as they did; BMS-01's had no devices, so it's push-in, the strip's own to start.
- **A part on a rail is put against a strip, and never pushes one along** (*My call*, LA-52): the rail's row counts its strips as fixed neighbours, as a strip's place is its rail's until E410 slides it. **KS-01's E195 case is the refusal now:** X0 being longer, the row of four after it ends 1 mm short of the rail's end, so 2A TYPE B dropped between the first two is refused (*No room on the rail: the 3 parts after it would run off its end*); with Q14-6 taken off, it goes in and the rest move along. Its moving along 25 mm puts F9-61 under the right side's fan as well, a second depth warning, incidental.
- **A group marker on a short strip stays on its first bracket** (E405's setting, drawn on the layout): a strip shorter than its name plate has the plate turned (v0.9 E245), and it was centred; it's at the bracket now.
- Seen, not built: the README's line on Draft's terminals still names a switched fuse terminal, which went with v0.9 E78.

*PR 2 (0.9.134): the window and its grid.*

- **E404, the property grid, first** (`grid.ts`, `PropGrid.svelte`): it reads nothing but its rows (a test holds it to that). Its editors, each tested by what its rows read: text, a drop-down, a number with its unit, a tick, a few choices as buttons, steps as a bar, a colour swatch, read only, a ↗ link, a collection opening in place. Several picked, one page of the rows they all have, *(mixed)* where they differ, ■ where any is set here, one change on them all as one undo. *My call:* a bar's step that isn't offered can't be greyed on a range, so it goes back where it was and the foot says why.
- **A block's page** (`termpage.ts`) as E404 lists it. *My calls:* its connections (*Field 1* to *Panel 2*) read their numbers and potentials until E401 (PR 3) drops numbers on them; *Jumpers* names the level's jumpers until E402's lanes (PR 4); *Levels linked* is a row only where its body has them (a linked stack, or a block linked already); *Split into common blocks* (as drafted) on an exotic block of levels whose levels are each a common block alone, each level's numbers going with its block, a jumper on it moved to the block of its level.
- **E400, the window** (`TerminalsWindow.svelte`), a window as the others are, moving and tiling (*Terminals* on the dock list). *Opened from* Panel's *Terminals…* (the rail picked, or a strip's rail, else the first rail with a strip on the surface in view, else its first rail: *my call*) and a rail's Properties. Its structure is `v2-loose-b3.png`'s without its left pane: the numbers list is E401's, in PR 3, and *Generate from numbers…* E407's. *My calls:* *Lay a strip here…* in its head lays a strip on the rail (E405's new strip; the window needs a way to start one now Place parts has none); a click on a level's row picks its block; *Enter*, *D* and *G* insert under the last row picked, or at the foot with none; *Del* takes the picked rows out and picks the next; ↑ ↓ move the pick, all through `keys.ts`'s rows (*strip-table*); the window's status bar counts a strip's numbers placed on every rail it's on, of all Draft gives it.
- **E400's ops** (`ops.ts`): a copy takes the block above's levels and setup, never its numbers or note; a new gap is 10 mm; *Del* takes a jumper from or to a block taken out with it; rows dragged move as pieces, so a stacked block's levels can't part; *Put in number order* sorts blocks by their first number's tag, empty ones after them in their order, gaps staying where they were. A test caught a copy taking its pattern's id: fixed before it went in.
- **E403, the rail** (`TermRail.svelte`), drawn from the anatomy (09:03, above). *My calls:* *fit* fills the pane's height (it had fitted the width as well, so a short rail of tall blocks drew a pixel or two a block, as you saw at 09:03), scrolling along a rail longer than the pane; *2:1* and *4:1* are pixels a millimetre; the pane is dragged taller by its top edge (140 to 560 px; 230 to start); a gap's length is dimensioned in it, its length typed in its row (a click on the gap picks it).
- **E403's 3D** (`TermRail3d.svelte`, `railframe.ts`, `scene3d.ts`): its own scene, so the 3D window's view stays where it was; framed on the rail and its strips, the rest of the panel and the walls faint, a box round the block picked, a click on a strip's model picking the block it lands on. The head's *3D…* frames the 3D window the same way, and *Reset view* there lets it go. *My call:* on an upright rail the field side's arrow points right, as the 22 Dec board B draws an upright strip (*field to the right*).
- **E405** (`termpage.ts`, `ops.ts`): *The strip's settings* opens its page; *Make it the strip's default* and *Default back to a plain feed-through* on the pages. *My call:* a new strip copies the last strip's settings by the order the project holds them (the last one set); the project's first strip asks its connection and size in *Lay a strip here…*.
- **The palette (R47), my calls:** the rail's 2D is a drawing, paper and ink, so `TermRail` joins the drawing components the palette's test lets write their own colours (as the strip window's drawing did); the 3D pane's ground and hint are the palette's; a potential's chip writes its name black or white, whichever reads better on its colour (`inkOn()`, `termdraw.ts`, as the pan cover's line labels do in 3D), so a white or yellow core's name reads.
- **PR 2's commits** (*my call*): E404's guardrails first (the catalogue's impossible and speculative, `termrules.ts`), then E400's table and its ops, E403's rail, E404's grid and a block's page, E405's strip ops, and E400's window last, as each reads the one before; `termpage.ts` lands whole with E404, the strip's page (E405) in it, as the two pages share their helpers. The assertions on a strip's default moved from E404's tests to E405's, with its op.
- **What moves on a print:** none, as §3 has it.
- **Fixed on the way:** LA-73's reference to the strips' statement read LA-121 (a cam switch's); it reads LA-122.

## 7. What follows

- **v0.9's twelfth build, straight on:** N11 and N1 (`design-v0.9.x11.md`), which take up E404's grid.
- The user's QA of 0.9.138.
- **v0.10:** the wiring pack lands each wire on the connection its number was dropped on, and makes the jumpers (V32); a builder note where a block is sized below a wire's ferruled figure (V23, 14:53); a disconnect worked in Simulate, its lever drawn open, could come later.
