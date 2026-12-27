# v0.9's fifteenth build: the QA of 0.9.153 (73 items, seven PRs, one build)

*Written 26 Dec 2026, 23:40, on the user's word (23:15: set the build off), to build the list's section* From the QA of 0.9.153*: **E493 to E565** (73 items). Each was logged from the user's QA of v0.9.153 in chat on 26 Dec, 20:21 to 23:39, ruled one at a time on mock-ups 01 to 06b, or left as drafted. It follows the fourteenth build (`design-v0.9.x13.md`, published as v0.9.153); nothing else comes into it.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R56, R55 withdrawn, and R54's pattern P1 to P24).
2. **The list, its section *From the QA of 0.9.153*,** E493 to E565 in full, with their rulings and notes. **Ruled** is the user's word; **as drafted** he's seen and left, so build it as written. Where the list and this plan disagree, the list wins and the plan is corrected. Search the archive with it for what each meets, among them **E404**, **E414** and **E415** (the property grid), **E477** and `design-table-grid.md` (the Table as the data grid), **E473** (Parts' device card), **E470** (Devices' chips), **E383** and P24 (the parent list), **E397 to E413** (terminal strips), **E361**, **E413** and **E455** (a strip's numbers' line, its geometry, its anatomy), **E457** and **E488** (Panel data), **E481** (a fused block black), **E484** (a note for the builder), **E486** and **E492** (the pack's callouts), **E97**, **E12** and **E119** (a surface's own settings, its scale, a layout's views), v0.8 **E193** (Place detail), v0.8 **E348** (a plant's set-up steps).
3. **`design-terminals-v2.md`:** its §0 rulings, among them **ruling 22 · C3** (runs completed: end plates where the profile changes), **ruling 24 · C5** (a spare's provision note) and the jumper rules **J1 to J5** (J4: no earth level).
4. **`design-table-grid.md`,** the draft E477 built from: E500 to E512 and E528 carry it on.
5. `docs/functional-specification.md`: the statements each entry names.
6. **The reference model of E561,** `ref-fused-feedthrough-not-for-repo.stp` and `.png` in the v0.9 folder (a maker's model of a two-level fused / feed-through screw block, and its catalogue picture): read, never brought in (R45). E561 gives its generic figures; take the model's shape from it, not its look.

**Mock-ups,** rough concepts (what goes where, not the look; the entry wins where they differ), in `mockups\qa153\`, brought in at step 0 as `docs/mockups/qa153-<name>`, each looked at for R45 first:

- **01** and **02,** Devices with several ticked (E514): ruled **B (02)**, with **A's (01)** *What uses each*.
- **03,** a device that gives power (E516).
- **04,** a plant's page with its device card (E531), ruled with the card folding once a device is set (23:43: no picture; the list has it).
- **05,** Panel's Properties button gone, a backplate's plate size in the Panel window (E534).
- **06,** *Place views and details…*, a view's scale chosen as it's placed, Annotate's browser without Views and Details (E535, E534, E536). **06b,** that window laid out as the Panel and Devices windows, a list at its left and the picked one at its right with a preview (E535, ruled 23:43).

## 2. Ground rules

### How the PRs go (as the fourteenth build's)

- **Seven PRs, by theme** (§3), in order; each entry a commit of its own, named for it, a big one split into commits named for it (*v0.9 E506: sort and filter (1 of 3)*); PRs merged with a **merge commit**; the whole test run once before each PR goes up.
- **The version** goes on from `0.9.153`: PR 1 is `0.9.154`, the build `v0.9.160`.

### Rules

- **R57 is added** (E562, ruled 23:18), at step 0: a part's setup isn't held to what one maker makes; a finish, a cover or a colour a maker's range lacks stays offered, so the bill can be right for another's, drawn as set. Nothing in this build refuses a setting on that ground: an earth block keeps its *Colour* and *Flash cover*, a fused block its flash cover.
- **Turned round,** each in the commit that builds it, `rules.md`, the specification and the design notes saying so: **E534,** v0.9 E97 (a surface's own settings from Panel's *Properties*) and E12's *a surface's scale is its notes' and the views' of it*; **E535,** E119's *a layout's views from the browser's Views*; **E537,** Panel data and Build notes as two pages, each its own values; **E531,** v0.8 E348's set-up steps (its Device step goes); **E553,** part of C5 (ruling 24: a spare's provision is said in its note for the builder); **E552,** J4 (v0.9 E102) narrowed to an earth picked; **E561,** part of E481 (a fused block black by its function) for a block of two or three levels, its fuse an add-on; **E506,** E470's *Devices has no Sort by* (the column heads sort every grid). **E516** drops a giving device's own *Draw* (its losses are its efficiency; the efficiencies' defaults as now, a transformer's 100%, v0.8 E100). **E560** reads C3's *profile* as the side outline, not a width; the user's note of 25 Dec, 18:38 (*one wherever the next block's profile differs*, erring on caution) stands. Step 0 reads the rules and names here any other an entry turns round. **Named at step 0** (27 Dec 2026): **E497** turns round R41's *Right-click: Panel's align and distribute menu, the only right-click menu*, with **E528**'s menu in the grids and **E557**'s on a property: a right-click opens a menu for what's under it in Draft and Annotate, in every grid and on a property, Panel's staying its align and distribute; **E506**'s turning round of E470 is **P17**'s *Devices has no Sort by* (R54), reworded there; and **R40**'s names are reworded where an entry renames or takes one away (E494's *Test terminal (T)*, E534's *Scale on paper* and *Locked in place*, E535's *Place view* and *Place views and details…*, E537's *Panel data and build notes*, E540's *Terminal blocks*, E548's *Strip Settings*, E556's *Both sides*, E564's *Terminal blocks* schedule and the rest), each in the commit that builds it.
- **One grid** (E512, ruled with E506): every grid change in PR 2 is DataGrid's, so the Table, Devices, Parts, Equipment's plant grid, the network's and Schedules' grids take it alike; the property grid (PropGrid) takes E528's menu by E557.
- **One geometry, one anatomy** (E413, E455): a block's face and its 3D come from one anatomy, so E558's marks, E559's group marker, E561's fuse add-on and E556's markers show the same in the Terminals window, on Panel's canvas, on the layouts, in the pack and in 3D.
- **The file format moves** where an entry needs it, once at most in a PR, rerunning the example scripts: PR 5 (E537's one value a row and its two ticks; E534's surface scale), PR 6 (E553's block note gone; E556's *Both sides*). R42 stands: nothing older is converted or opened.
- **R45, hard:** no maker's name, code, price, mark or distinctive look in code, tests, docs, commits or PRs. E561's reference model stays in the folder; its shape is generic. **No library is added.**

## 2a. Where the entries meet

- **The grid:** E512 sets the standard first; E501 to E511 and E528 build on it, E504's *Fill series* on E528's menu; E557 gives the property grid the same menu. E506's sort and filter reach Devices (E470 turned round) and Schedules (read only: sort and filter, nothing typed).
- **Windows that go to a part** (E527) fold to their bar: the Table's ↗, Check's ↗ (E519), Devices' *Used by* (E514), Parts' ↗ (E521) and the plant card's *Used by* (E531) all go through it.
- **The device card:** E522 to E526 change Parts' card (`PartDevice.svelte`) before E531 puts the same card on a plant's page, so the plant's card has them all.
- **A surface's scale:** E534 takes *Scale on paper* away and E535's window gives a view its scale as it's placed; they're built together in PR 5, E534 first.
- **Strips on the canvas:** E545 (Lay a strip here: a strip that exists) and E546 (dragged onto another rail) move a strip the same way; E539 clears the 3D's focus that E544's *Open the panel in 3D* sets.
- **The faces:** E558's marks, E559's group marker, E560's plates and E561's fused block change what every layout, pack step and 3D draws (PR 7, after PR 6's setup entries, E556's markers among them); E554's note in the pack is drawn with E492's callouts under the strip.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Properties and the sheet | 0.9.154 | Step 0 with E562, E493, E494, E495, E496, E497, E498, E499 | None |
| 2. The grid and the Table | 0.9.155 | E512, E500, E501, E502, E503, E504, E505, E506, E507, E508, E509, E510, E511, E528, E557 | None |
| 3. Windows, Devices and Check | 0.9.156 | E527, E513, E514, E515, E516, E517, E518, E519, E520 | Where a sheet or a schedule prints a supply's load, its figures (E516); else none |
| 4. Parts, a plant's device, a point's terminals, To draw, the network | 0.9.157 | E521, E522, E523, E524, E525, E526, E531, E529, E530, E533, E532 | The Networked Devices blocks on a LAN (E532): KS-01's sheet 20, and any example's with one |
| 5. Panel and Annotate | 0.9.158 | E534, E535, E536, E537, E538, E539, E546 | The Panel data and Build notes tables where a row's value differed between the two (E537: DB-01's sheet 3, CP-02's sheet 31, KS-01's sheet 13); a surface's labels where its first view's scale isn't its own (E534); else none |
| 6. The Panel window's terminal blocks, the Terminals window, a block's setup | 0.9.159 | E540, E541, E542, E543, E544, E545, E547, E548, E549, E550, E563, E551, E552, E553, E555, E556 | KS-01's cases: a jumper over an earth (E552) and a strip marked on both sides (E556), their layouts, pack steps and marker schedules; else none |
| 7. The faces, the models, the pack and the schedules | 0.9.160 | E558, E559, E560, E561, E554, E565, E564 | Every layout and pack step with a knife or a fuse (E558); push-in brackets on a strip marked on the panel side (E559); every strip where a plate stood between two widths alone (E560): its length, what's after it on its rail, Check's fill lines, the bill's plates; every two- or three-level fused block, its width, its colour and code in the bill and the pack (E561); the pack's strip steps with a builder's note (E554); the bill's block lines wherever a sheet prints the bill (E565); the 3D |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

## 4. Each PR

### PR 1: step 0; Properties and the sheet

- **Step 0:** name this plan in `CLAUDE.md` as the plan being built; bring in the list and its archive, this plan, and mock-ups 01 to 06 (`qa153-<name>`), each looked at for R45; run `bun run bun:check` and put what it says in §6; read the rules and name in §2 any other an entry turns round. **E562** adds R57 to `rules.md` (its own commit).
- **E493** sweeps every *several picked* (Properties, Panel's, several plant): a setting a device sets is shown *(mixed)* where they differ, never dropped. **E494, E495, E496, E497** (Draft and Annotate only; Panel's right-click stays), **E498, E499** as the list has them.

### PR 2: the grid and the Table

- **E512 first:** DataGrid as the one standard; then the keys and marks (E501 to E505, E507, E508), sort and filter (E506), find and replace (E509, E510), paste into the Device column (E511), the right-click menu with *Fill series* (E528, E504), and the property grid's menu (E557).
- E500's width is the Table's opening size (`Modal`'s `store`/`vw`), kept where the user's resized it.

### PR 3: windows, Devices and Check

- **E527** (a window that goes to a part folds to its bar) first, as Devices' *Used by* (E514) and Check's ↗ (E519) use it.
- **E513** wasn't reproduced at 0.9.153 (twice: from Draft's Devices button; from a part's *Go to device*, closed, then Enter). Find it first; where it can't be made to fail, park it with what was tried and ask the user for his project.
- **E514** as ruled on mock-ups 01 and 02; **E516** as ruled on mock-up 03 (a device that gives draws what it gives ÷ its efficiency; no Draw box).

### PR 4: Parts, a plant's device, a point's terminals, To draw, the network

- **E521 to E526** change Parts' card; **E531** puts the same card on a plant's page (its keys `plant:<id>`), Set up's Device step going, and folds it once a device is set, Parts' card with it (*Change device ▸*; open while it has none, or several picked differ).
- **E529, E530** (a point's terminals ordered and named in its card), **E533** (To draw's chips and *Sort by*; not a rule), **E532** (a LAN block's Ethernet port).

### PR 5: Panel and Annotate

- **E534 then E535** (§2a), on mock-ups 05, 06 and 06b (E534's picked rows in line, as ruled on 05); **E536** (Dimension on Annotate's hotbar); **E537** (one grid, two ticks; the format moves); **E538, E539, E546**.

### PR 6: the Panel window's terminal blocks, the Terminals window, a block's setup

- **E540 to E543** (Terminal blocks a page of its own, its hint, its stacks folding with their faces, the plug points said plainly); **E544 to E551** and **E563** (the Terminals window: the rail's select reads *Backplate C1, Rail 1 • 20 mm free* and the foot keeps the strip's tally, E550; its body's padding, E563); **E552** (J4 narrowed; a KS-01 case); **E553** (the block's Note goes; the format moves), **E555**, **E556** (*Both sides*; a KS-01 case).

### PR 7: the faces, the models, the pack and the schedules

- **E558** (the knife and fuse drawn as the face has them; E361's marks go), **E559**, **E560** (plates where the side profile changes; every example's strips side by side, before and after), **E561** (from the reference model; generic), **E554** (the builder's note under its block, blue); **E565** (the bill names a block in full, its colour said, no code) then **E564** (a *Terminal blocks* schedule of its own, code and full name in columns, for procurement).

## 4a. What was checked before the build

- Every entry's pointers were read at the `v0.9.153` tag (PR 594); mock-ups 01 to 06 were drawn on 0.9.153's KS-01.
- **E558's three rings** were reproduced on Panel's canvas: E361's knife marks land on screws, and where they land moves with the zoom; X33's fuse mark sits over its flash cover the same way.
- **E561's figures** were read from the reference model's vertices: 6.1 × 95.3 mm, its fuse add-on standing to about 98 mm off the rail.
- **E552's case** is the user's own strip (two 24 V feed-throughs with a feed-through and an earth between): rebuild it on KS-01 with generic tags.
- **E513** wasn't reproduced (§4, PR 3).
- **Swept 26 Dec, 23:55,** before the build: every entry's pointers checked against the `v0.9.153` tag (files, lines and the names beside them, corrected where they'd moved); every entry has its kind, the user's words, a ruling or *as drafted*, and *To look at once built*; E493 to E565 each in one PR, once; no entry left to rule; R45 clean in the list, this plan and the kickoff. Cross-checked: E504 with E528 (*Fill series*), E514 with E527, E531 with E522 to E526 and E516, E534 with E535 and E540, E537's one page with E534's and E540's, E544 with E549, E550 and E563, E553 with E484 and C5 (a spare keeps its note for the builder on itself), E556 with E559 and E490, E558 with E561, E560 with C3 and J3, E562 with the section's *Looked at and left as they are*, E564 and E565 with E490 and E491.

## 5. What's built as drafted, and calls for the user

As drafted, to look at in QA (the list has each in full):

- **E533:** To draw's chips *Power*, *Controls*, *Power and controls* and the IO types, with *Sort by* *As listed* | *Power first*.
- **E542:** each stack's face drawn small at its tile's left, at its smallest size, in its default colour.
- **E553:** a spare's provision said in its note for the builder (C5 turned round in part).
- **E556:** *Both sides* counts a level's markers twice in the schedules and the bill.
- **E557:** the property grid's menu: *Copy*, *Paste*, *Reset*.
- **E558:** the numbers' line keeps its words, where they show, over the face.
- **E560:** a jumper across two sizes still refused (*one size along it*).
- **E561:** a two- or three-level fused block's code says its body's colour (*-BE*); a single-level fused block stays black all over, 8 mm wide.

## 6. Changed during build

- **Step 0, Bun** (`bun run bun:check`): *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* The session started on 1.4.5; 1.5.0 was installed from npm (`npm install -g bun@1.5.0`) and the build runs on it.
- **Step 0, the sweep** (27 Dec 2026, from 23:52): E493 to E565, 73 entries, each in one PR of §3, once; none struck, none ticked. Every entry's pointers read again against `main` at 0.9.153 (2daaec4): each file, line and name where the list has it but one, **E543**'s `PlugPoints`, which is `termrules.ts` l.91, not `jumpers.ts` (the list's pointer corrected). Mock-ups 01 to 06b looked at for R45 before they came in: each is KS-01's (*Maker A*, *Example Client*), with no maker's name, code or look. E561's reference model read in the folder (its picture and its figures), never brought in. osifont checked for E499: it has № • ⌀ (and Ø), and not ℃ ✓ ✕ ↯ ⊛ or ① to ⑨, as the entry says. Rules: §2 names three more an entry turns round (R41's right-click line, P17's *no Sort by*, R40's names).
- **E493 (PR 1):** *To look at* has KS-01's P1-23, P1-28 and P1-33 reading *(mixed)* on *Colour* and *Test terminal*. *Colour* does (P1-28's device makes it red, the others are white); their test terminals all agree, none (P1-28's device says none, the others have none), so *Test terminal* is shown, unticked, not *(mixed)*: the fault was its row hidden. A relay's coil has no *Poles* in Draft (a relay device's poles are Parts' narrowing, E524, not a setting a device gives the part), so the sweep's test for poles is two breakers, one with a device. Panel's several picked take the same rule in `gridMerged`: a row one of them takes from its device (read, *from its device*: a part's size) is kept where the rest have it as their own, and a change goes to each whose own it is. Several plant in Design (`ManyPlantProps.svelte`) have no setting a device sets (a plant's device gives its terminals, its page's card): nothing was dropped there.
- **E495 (PR 1):** the dot is a small button at the head, beside *Delete*, amber or red with how many; clicked, its findings drop down under it, the errors first, each with ↗, which opens Check with that finding's heading open and the finding lit and scrolled to. Information isn't counted, as E468's marks don't count it. Several picked count their parts' and wires' findings together.
- **E496 (PR 1):** the help's most is worked out from the grid's height as it's resized (a third of it, never under 48 px), not a CSS percentage, which comes to nothing where a grid's height isn't set (Properties grows with its rows); the picked row is scrolled back into view whenever the pane's words or its value change.
- **E497 (PR 1):** *Copy* goes through the page's own copy, as `Ctrl+C` does (`document.execCommand("copy")` from the menu's click), so what's copied pastes with `Ctrl+V` anywhere; *Paste* pastes what was copied on a drawing here last (`pasteHeld`), as a menu can't read the clipboard, so a picture copied outside Ferrule is still `Ctrl+V`'s. Several picked: *Align*'s six as items under an *Align* heading, not a submenu. *Properties* opens out Properties where it's folded away. *Go to its other end* on a wire is a linked link end's partner at either of its ends, shown only where there is one. Its keys are rows of their own in `keys.ts` (`menu-rotate`, `menu-copy`, `menu-paste`, `menu-delete`, `menu-all`, on a new context, *menu*, never in the hint bar), so the menu reads them from the one table (R41). Not while Simulate runs.
- **Found driving PR 1's interface, each fixed in a second commit of its entry:** the sheet's menu (E497) let `Esc` through to the editor, which let the selection go and left the menu open, and a click outside the sheet left it open too (now `dismiss`'s, as every menu of Ferrule's own, and kept in the window by an edge); the Check dot's list (E495) was drawn inside Properties, whose narrow panel cut its words off at the left (now on the page's body, its right edge at the dot's, kept in the window, closed by a click off it or `Esc`); a plant's fold (E498) read *U1-51•Lift alarms*, Svelte trimming the spaces typed round the dot (now an expression's).
- **E499 (PR 1):** the characters print in the system's symbol font where osifont hasn't them; their check on a printed sheet is the build's end (the PDF checks), as the entry asks for the Windows build's PDF, which you'll see in QA.
- **E562, a call for you (PR 1):** R57 is in `rules.md` at the end of section C (*What Ferrule doesn't do*), after R27, and nothing in the code refused a setting on a maker's ground, so its commit is the rule and its test. But an earth block's *Colour*, offered, does nothing: C7 keeps an earth green and yellow whatever's set (`blockSetup`, `strips.ts` l.106), so a colour set on one isn't drawn or billed. The entry leaves it *as it is*, so it's left; say if R57 is to reach it, a colour set on an earth then drawn and billed as set.
- **E512 (PR 2):** two commits, the one foot list first and the cross-grid test last. Every grid's foot ends with *Right-click more* (a call: E504's *I didn't even know we could do that* asks for the menu to be seen). Of the lists that aren't grids, only the Devices window's takes something, its column heads sorting it within its kinds (E506); the Terminals window's rows are the strip's order on the rail and Check's list is errors first, each with its own keys and search, so a sort, a filter or the menu would fight what they are: neither takes them.
- **E500 (PR 2):** `Modal` takes a width in the window's hundredths (`vw`); the Table opens at 90%, never under 1100 px nor past 96%, and a size the user's dragged it to is kept as before.
- **E503 (PR 2):** a cell is dead where its column is the kind's but not its row's: a part with no label (its *Label*, *Legend*, *Label width*), a wire's *Label*, a *Device* on a part that takes none, a view's text where it isn't a view, a lamp's *Test feed* where it has no test terminal, a *Rotation* where it can't turn. A click doesn't pick it, and a range over it leaves it unlit and unset.
- **E506 (PR 2):** a sort and a filter last while the grid is open, not in the file (a view of it, as the Table's side list is). Found in the interface sweep, a second commit: Schedules' narrow heads read *St…*, *Ter…* with ▲▼ ▾ beside each, so a head's buttons show on it hovered (or focused), and where they're in use, its name keeping the room otherwise. Parts keeps its *Sort by* on its list's head as well as its heads' ▲▼ (both sort within its kinds; a call, as E506 asks for the heads and says nothing of *Sort by*).
- **E507 (PR 2):** a wire's *Lock number* column went too (its second commit): the entry flags *a fixed tag (or wire number)* on its tag, so a column for it would be the one it takes away; *Fix tags* and *Unfix* set a wire's lock as before.
- **E509, E510 (PR 2):** built in one commit, as they're one bar; a second puts E288's test on the grid's replace. *Find* lights every cell it's in as it's typed; *Replace* changes the Table's labels alone (E288, R53), so a find in another column is lit faint, found but not changed. The Table's bar keeps a *Find… Ctrl+F* button where its boxes were, so it can still be found by eye.
- **E504 (PR 2):** built after E528, as *Fill series* is an item of E528's menu. It counts on in a cell typed in only: a drop-down's choice ending in a figure (a wire size, *1.5*) isn't a series. The Table's bar reads *n cells picked: Fix tags, Unfix | Find…* with *Fill down* gone.
- **E528 (PR 2):** *Clear* has no key: `Del` in a grid isn't one (nothing clears on `Del` today), so the item doesn't claim it. *Paste* reads the clipboard where the page may; where it may not, it pastes what was copied in Ferrule last (`heldcopy.ts`, shared with the property grid's menu), with a toast if nothing was. The menu is one component (`ContextMenu.svelte`) with E557's.
- **Found in PR 2's test run and typecheck, each fixed in a further commit of its entry:** the Table's one-value paste lost its picked columns with *Fill down* (E504: the typecheck found `settable` gone); the copied ring's custom properties weren't the one palette's names (E502: named `--ant-*` and listed, as the grid's own sizes are); two tests that read the property grid's imports, and one that read E511's tag, followed the menu (E557, E511). Two slow tests (v0.8 E80's CP-02 run, v0.9 E477's wires) ran over their time once each with everything else running, and passed alone.
- **E557 (PR 2):** its items have no keys, as no key does them in a property grid. *Paste* reaches a choice by its words (a lamp's colour pasted onto another's, as *To look at* has it), not only where a value is typed; what doesn't fit is said in the grid's foot, as a refused choice is. A right-click in a box with words picked keeps the box's own menu, for copying part of what's typed.
- **E527 (PR 3):** the windows that go to a part on the drawing, each folding: the Table's ↗ and its menu's *Go to it ↗*, Check's ↗, Devices' *Used by* and *What uses each*, Expectations' *Go to it on the schematic* and *Place parts*' *Show*. The Terminals window's numbers don't go to a part on the drawing (they're dropped onto blocks), so there was nothing there to fold. A single click on a folded window's bar opens it again (a drag only moves it); a double-click whose first click opened it leaves it open. Check's ↗ on a finding that opens another window (Expectations, a strip in Terminals) or Design still closes Check, as it goes elsewhere than the drawing.
- **E513 (PR 3):** made to fail by driving it: E1-53's *Go to device ↗* in Properties opened Devices but kept the keyboard, so `Esc` closed the window and `Enter` pressed the link again; closed with ×, the keyboard went with the window, which is why it wasn't reproduced at 0.9.153. Fixed by the window taking the keyboard as it opens (not where something in it has it already: a new device's name). Other windows opened from a link elsewhere could do the same: only Devices was asked for; a case for KS-01 if you see it elsewhere.
- **E514 (PR 3):** each ticked device's rows and what a row sets come from its own page (`DeviceProps`, headless), so the shared page needs no rules of its own; what's one device's alone (its pictures, its terminals, a selector's positions, *Used by*) isn't on it, and what it suits is read only (a kind changes a page's rows). A choice row several differ on now says *(mixed)* after its choices, as a bar's steps did (Properties' several picked too). The shared page shows from two ticked; one ticked shows the picked device's page as before.
- **E515 (PR 3):** Ctrl and a click with nothing ticked yet ticks the picked device as well, as a grid's rows take it, so picking one and Ctrl-clicking four ticks five.
- **E516 (PR 3):** a device gives power where its *Gives* is set. Its draw row reads *Worked out: what it gives ÷ 85%* (a transformer's 100%), its chip the same, never *not set*; a draw typed on one before isn't read (left in the file, R42). A controller's power supply module whose device gives carries its modules' draws ÷ its efficiency; one whose device doesn't give is as before. Efficiency's empty box now says the default in effect (*100* for a transformer, *85* otherwise), as its why said. Its figures move with it: KS-01's UPS gives power, so its own 4 VA isn't added to what it gives ÷ 90%, and its incomer reads *1.19 A · max 7.24 A of 20 A* where its figures are shown, sheet 14's power supply carrying the lamp's 6 VA with the mains on, not 10 (KS-01's tests and E174's hold them). No printed sheet moved: the print pictures, all five fixtures, are as 0.9.153's.
- **Found in PR 3's test run, each fixed in a further commit of its entry:** KS-01's incomer figures and E174's (sheet 14's UPS) still counted the UPS's own draw (E516, two commits); two earlier tests read Devices' page buttons where E514 made them one snippet shared with the shared page (E514). Two tests that build every example (E247, E249) ran past 30 s while the print pictures were being taken alongside; alone they pass in time. The typecheck's warnings found the Table bar's style for its find and replace boxes left after E510 took them away (a third commit of E509, E510's).
- **E517 (PR 3):** `Modal` takes a height in the screen's hundredths (`vh`), as E500 gave it a width; Check's list and its side list scroll inside it.
- **E518 (PR 3):** under each level, each kind (or sheet) is a name with its count, not a fold: the levels fold, so one click shows every error under its kinds. Errors and Warnings headings are in their colours.
- **E519 (PR 3):** a finding about several shows *1 of 3* beside its ↗, the one it goes to next.

## 7. What follows

The user QAs v0.9.160 from `qa-v0.9.160.md`. v0.8's round two, its E359 and Verify stay v0.10's; nothing of them is touched in v0.9.
