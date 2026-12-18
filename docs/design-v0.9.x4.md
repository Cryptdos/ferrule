# v0.9's fifth build: the panel in one place, its parts in 3D, and the fixes from testing 0.9.62 (80 entries, one build)

*Written 17 Dec 2026, from `main` at 0.9.62 (v0.9's fourth build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E80 to E159**, logged and ruled 17 Dec 2026: E80 and E81 in chat that afternoon, E82 to E159 from the evening's testing of 0.9.62, in chat and on the mock-ups. Where the list and this plan disagree, the list wins and this plan is corrected.*

The user tests the final build only: **one build, one release**, its steps run straight through.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E80 to E159, in full, and the entries they name. Read the section's two notes first: the entries' pointers are as read at 0.9.62, and **the mock-ups show what goes where and what it does, not the look**: built, each takes the interface's own styles and, on a drawing, the drawing's (R22, R47).
3. The pictures, brought into `docs/mockups/` at step 0 from the folder's `mockups\`. An entry names its mock-up by the board's name; the files are:

   | Board | File |
   |---|---|
   | *StripWindow2* | `e101-strip-window.png` |
   | *JumperSchematic* | `e104-jumper-schematic.png` |
   | *Compartments* | `e90-compartments.png` |
   | *Compartments2* | `e90-e150-match-merge-wall.png` |
   | *PanelViews* | `e116-panel-views.png` |
   | *SheetsBenches* | `e119-sheets-workbenches.png` |
   | *Isolators* | `e94-e151-handles-selectors-3d.png` |
   | *LeverHandle* | `e94-handles-2d.png` |
   | *PanAssembly* | `e153-pan-assembly.png` |
   | *Models3D*, *Models3D2*, *Models3D3* | `e154-models-1.png`, `-2`, `-3` |
   | *Models3D4* | `e154-e157-e158-models-4.png` |
   | *PanelShots* | `e154-e155-panel-shots.png` |

   Where an entry and its picture disagree, the entry wins (later rulings were made after some pictures: E143 drops the strip window's left *Drag onto the strip* column; E90's swing lines meet at the hinge; E116's Simulate opens where you were; E153's incomer is modular, not rotary).
4. `docs/functional-specification.md`: the statements each entry leads to.

## 2. Ground rules

- **The version** goes on from `0.9.62`: step 0 is `0.9.63`, each PR after it one more, so the build is `v0.9.88` (§3's 26 PRs).
- **Entries are named with their version** in code, tests, the specification and commits (*v0.9 E85*).
- **R40 is reworded at step 13 (E119):** the workbench *Layout* becomes *Panel*; a *Layout sheet* is what a spare sheet was (annotations, views and details), and *Spare sheet*, *Surface…* and *New surface* go; the entries' new names are added (*Panel* views *Net*, *Door*, *Backplate*, *Field*; *Match the doors*, *Add wall*; *Handle colours*; *Style* with *22 mm*, *Cam switch*, *Rotary*, *Modular*; *Illuminated*; *Show pan ways*; *Export picture…*, *Place on a sheet…*, *Retake*; *Clear*; *Door edge clearance*; *Mark-out spacing*; *Font*). **R4 is reworded in part at step 2 (E149):** it says *No font pickers*, and E149 gives the interface a *Font*; a drawing's and a print's font stays the one font (found at step 0, not in the plan as written). No other rule is turned round: **R23** holds for E156 (its lamp's X1 and X2 are the terminals' names in Properties and the lists; no marking is drawn), and **R22** for E159 (a picture placed on a sheet prints as the picture it is, as a project's pictures do; the drawing stays black on white). E116 turns round in part v0.9 E8's ruling (one canvas, no views bar): an entry's ruling, not a rule.
- **Rules that bear hardest:** R22 (one drawing, drawn one way: E94's 2D handles go to line only, no colour), R46 and R48 (a device's data governs its part: E92, E93, E142), R42 and R43 (the format moves wherever a step changes what a file must hold: steps 6, 7, 10, 11, 12, 13, 16, 18, 19, 20, 21, 25; the examples and KS-01 are rebuilt; nothing older is converted, so E119's *today's layout sheets become Layout sheets* and E85's *Plates door* moving are the build scripts' to do), R45 (every model generic: no maker's name, mark or distinctive look; the user's product pictures never come in).
- **No library is added:** E149's fonts are the system's, and E154 uses three.js, in already (v0.9 E18).
- **One build,** when step 25 is merged, as `CLAUDE.md`'s *Builds* says, with `qa-v0.9.88.md` in the v0.9 folder and the change log on its release.

## 2a. Where the entries meet

- **The panel's surfaces:** E85 (five always there, a net in a row), E150 (top, bottom, internal walls), E90 (the compartments editor that sets doors, backplates and walls), E91 (names without C/R where there's one), E86 (*Arrange as net*), E116 (presets of the one canvas), E119 (the Panel workbench is where all of it is done). Build in that order: the model (step 11), the editor (step 12), the workbench and sheets (step 13), the canvas's views (step 14).
- **Handles and selectors:** E94 (2D line only, colourways, 3D forms), E98 (*Colour* becomes *Handle colours*), E151 (selector *Style*), E158 (switch disconnector *Style*), E128 and E154 (3D). 2D at step 17; styles at step 18; 3D at steps 22 to 24.
- **Joined conductors:** E152 (a jumper joins its terminals' conductors) was to be what E153's busbar uses: turned round at step 20 (18 Dec 2026), nothing is joined that isn't drawn.
- **The 3D view:** E87, E126, E127, E129 first (step 21), then the models (22, 23), the states (24), the picture (25); E159 places E155's picture on a sheet.
- **Workbench keys and Annotate:** E77 (built) with E99 (Alt shows the keys), E100 (Annotate picked on the panel goes to a sheet), E119 (Alt+4 opens Panel).
- **The strip window:** E101 with E143 (no drag column) and E144 (amber rows); E102 and E152 (what's offered vs what's allowed).
- **Set-up marks:** E130 (count agrees, the step marked) with E131 (E68's order kept, the module cards too).

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The fifth build set up: this plan, E80 to E159 in the list, the pictures, the version, `CLAUDE.md`, the change log from v0.9.62 | None |
| 1 | E80, E81 | None |
| 2 | E145, E146, E147, E149 | None |
| 3 | E148 | The network diagrams' sheets (their border) |
| 4 | E97, E99, E100, E118, E120 | None |
| 5 | E130, E131, E134, E135, E136, E137, E138, E139, E140 | None |
| 6 | E132, E133 | None |
| 7 | E106 to E113 | None on a sheet (the pack isn't one) |
| 8 | E102, E104, E105, E141, E144, E152 | Sheets with a jumper (its mark, E104); KS-01's case for E152 |
| 9 | E101, E143, E122, E123, E124, E125 | None |
| 10 | E103 | KS-01's strip sheet (a fused-over-feed-through block, the case) |
| 11 | E85, E86, E91, E150 | Layout sheets naming a surface (*Backplate: C1 R1* to *Backplate*); KS-01's label plates sheet (its plates on its door); KS-01's case for E150 (a bottom gland plate) |
| 12 | E90 | KS-01's layout sheet with the internal wall case |
| 13 | E119 (R40) | None (a sheet's badge isn't printed) |
| 14 | E116, E89, E82, E83, E84, E88, E121 | KS-01's case for E88 (rail on a side wall) |
| 15 | E117, E114, E115 | None |
| 16 | E92, E93, E95, E96, E98, E142 | None (Check's snapshot moves) |
| 17 | E94 (2D) | Door layouts with a handle (CP-01, CP-02, KS-01) |
| 18 | E151, E157, E158 | KS-01's door and backplate layouts (the cases) |
| 19 | E156 | KS-01's case: a schematic sheet and its door |
| 20 | E153 | KS-01's case: a schematic sheet and a layout |
| 21 | E87, E126, E127, E129 | None |
| 22 | E154 a: door parts and the enclosure; E128 | None |
| 23 | E154 b: rail and screwed parts, plant's models | None |
| 24 | E154 c: states in Simulate | None |
| 25 | E155, E159 | None (KS-01 holds no 3D picture: see §5) |
| — | **Build v0.9.88** | |

## 4. The steps

- **Step 0.** The plan in (`docs/design-v0.9.x4.md`); the list level with the folder's (E80 to E159 and the section notes); the pictures from the folder's `mockups\` into `docs/mockups/` (the fourteen in §1, nothing else from there); `package.json` to `0.9.63`; `CLAUDE.md` naming this build; `scripts/changelog.ts` reading from v0.9.62. Nothing of Ferrule changes.
- **Step 1, E80 (`src/server/app.ts`, `SettingsDialog.svelte`, `EditorView.svelte`, `Picker.svelte`), E81 (`Picker.svelte`).** The server asks GitHub's releases for the latest at start and hourly, silently, nothing sent; *Tell me about beta releases too* (ticked to start). An amber dot on Settings' button, *Update available* by the version, a footer line, a project-list line, each a link to the release page. The development notice across the top of the project list while the version is under 1.0. Tests mock the request; nothing in CI reaches GitHub.
- **Step 2, E145 (`Tiles.svelte`), E146 (`Modal.svelte`), E147 (the Supplies window), E149 (Settings, the styles).** A tile's title and buttons on its bar where there's room, *···* where there isn't; a middle click on the bar closes it. A window held to the screen when dragged by an edge or corner, 500 × 300 px at least. The Supplies window's *Name* column. *Font* in Settings (§5).
- **Step 3, E148.** The network diagram's PDF takes the build pack's border.
- **Step 4, E97, E99, E100, E118, E120.** Properties reopened in Layout as in Draft; Alt held shows each workbench's key; Annotate picked on a panel surface goes to a sheet; a high-contrast drawing cursor; each sheet and the panel's canvas keep their own zoom and centre.
- **Step 5, Design: E130, E131, E134 to E140.** The set-up count agrees with its steps, each unset step marked, the tip listing them and Check's findings; E68's order on the module cards too; an IO point opens its module with it picked; a module's head coloured by its IO type; its terminals a fly-out from the bottom; *Collapse all* and *Expand all*; *Place as sheet* and *Export PDF* only where they work; Expectations naming the point and going to its IO on the schematic; the bars' order.
- **Step 6, E132, E133.** *Clear* on a set step; a digital input's wetting and reading voltages typed and checked as a voltage with AC or DC, the common ones offered, the wetting voltage ticked in *Reads*. Format.
- **Step 7, the pack: E106 to E113.** Tables in one format grouped by piece, *Length, mm*; the header's details in two columns; fields filled in the lists; *Mark-out spacing* (10 mm) in Rules of thumb, passes split by it; a row at centres joined by a dashed line; drill and screw-down steps with their dimensions from the datum, close holes in passes; like operations on one surface near each other one step; a fused terminal drawn with its fuse. Format (the setting).
- **Step 8, E102, E104, E105, E141, E144, E152.** Jumpers level to level, none offered on earths or across an end plate; the schematic's mark on the block's top edge (a dot each, dashed between); *Connection not set*'s tip; all terminal devices under *Terminals*; a terminal with no device amber; a jumper allowed on any neighbours, joining their conductors (wire numbers, Supplies and Simulate follow), Check flagging one that joins two supplies. KS-01: a case of a jumper as the only link.
- **Step 9, E101, E143, E122 to E125.** The strip window rearranged (the strip across the top, tags left to right; three columns: terminal devices, a row a terminal with what it does, ends and markers and the bill); no *Drag onto the strip*; a strip placed lying along its rail; its length from its blocks; its name heading its Properties; *Place parts* folds away while placing.
- **Step 10, E103.** A terminal device of two or three levels says each level's kind; a terminal must suit its level; drawn so in the strip window and the pack. Format. KS-01's case.
- **Step 11, E85, E86, E91, E150.** Every panel has its door, door inside, left side, backplate and right side, and its top and bottom, always; internal walls where set (two faces each); laid out as E85 says, nothing overlapping; a surface stands with its panel only (KS-01's *Plates door* goes, its plates on its door); *Backplate* and *Door* without C/R where there's one. Rail, trunking, parts, cut-outs and drill holes on the top and bottom as on any surface. Format. KS-01: a bottom gland plate case.
- **Step 12, E90.** The Panel window's first page: the enclosure's front, *Door* and *Backplate* views, each door with its swing lines (meeting at its hinge), each backplate dashed and named; picked (Shift for several): *Split across*, *Split down*, *Merge* (neighbours), *Remove*, *Match the doors*, *Add wall* (between two picked), a door's hinge side. Merging moves nothing; splitting puts each part on the plate its centre is on, Check flagging any across the line. Format (walls). KS-01: an internal wall case.
- **Step 13, E119 (R40).** The Layout workbench becomes *Panel* (Alt+4), its tools only there; layout sheets go; spare sheets become *Layout sheets*, where Annotate places views and details; the browser's *Panel* link and *Surface…* go. Every example's layout sheets are rebuilt as Layout sheets with their views and details. R40 reworded (§2). Format.
- **Step 14, E116, E89, E82, E83, E84, E88, E121.** The net the default on the one canvas, *Door*, *Backplate* and *Field* presets beside it (an edit in one is an edit on the net); Simulate opens on the view showing; the overview frames what's placed; a locked surface's padlock by its name, clicked to unlock; a surface moved leaves the view; names at a surface's top left at a fixed size, outlined round when picked; rail and trunking on side walls; a Check finding opens the canvas with its part picked and framed. KS-01: a side wall's rail.
- **Step 15, E117, E114, E115.** On the canvas a part's tag and marks at a readable size within it, its physical text true to scale; every on position of a selector shown on; every surface showing its parts' state, whichever is picked.
- **Step 16, E92, E93, E95, E96, E98, E142.** A part with a device shows its size, not edits it; a door-worked device's two sizes, the body's and the handle's; the part drawn on top picked first, a part over a handle's sweep warned at once; *Door edge clearance* (25 mm) warned; *Colour* only where it does something, an isolator's as *Handle colours*; a device's clearances its own where set, the project's until then. Format.
- **Step 17, E94 (2D).** Both handles in line only in the door devices' style (*LeverHandle*): the rotary's collar, grip and pointer; the lever's collar, outlined taper and dashed swing. No colour in 2D.
- **Step 18, E151, E157, E158.** A selector's *Style* (22 mm, Cam switch); a meter mounted on the door (96 mm front, 92 mm cut-out, its body behind), line only in 2D; a switch disconnector's *Style* (Rotary, Modular: 18 mm a pole, one toggle). Format. KS-01's cases.
- **Step 19, E156.** A push button's device *Illuminated*, with a lamp's colour and voltage: the lamp a symbol of its own on its own rung (X1, X2), one device and tag with the button's contacts; on the door its head hatched as a lens; lit in Simulate when its lamp is. Format. KS-01's case.
- **Step 20, E153.** The *Assembly* device (pan assemblies only): ways and poles and pitch, rails from the ways, the incomer's place (modular switch disconnector or terminal block), N and E bars from their holes, the outer size typed; placed as one piece, ways and slot as snap points; a device on a way wired from the pan's supply, nothing joined that isn't drawn (corrected 18 Dec 2026: §6); *Show pan ways* (off to start); the pack's one line and one step. Format. KS-01's case.
- **Step 21, E87, E126, E127, E129.** The 3D view keeps its camera; the door's front hides what's behind it, plates stand on it; a door device stands proud by its own front depth (13 mm for a 22 mm lamp, its device's), the door 2 mm thick (a setting); the 3D view tiled like any window. Format (the setting).
- **Steps 22 to 24, E154 (with E128).** The models as the list says, each from its device's size, generic, in three PRs: the door's parts and the enclosure (22); the rail and screwed parts and plant's models by class and mark (23); their states while Simulate runs, without the scene being rebuilt (24). Any other kind stays a box.
- **Step 25, E155, E159.** *Export picture…*: a PNG of the view (1920 × 1080 or twice that, white or clear behind, nothing else in it), with *Front*, *Three-quarter* and *Door open* set views; *Place on a sheet…* puts the picture on a Layout sheet in a box drawn there, kept in the project, *Retake* in its Properties. Format.

## 5. Built as drafted, to be judged in testing

1. **E80, the check's failures:** no network, a refusal or a slow answer says nothing and retries at the next hour; GitHub's rate limit (sixty an hour unauthenticated) is never near.
2. **E149, the fonts offered:** the current interface font first, then faces Windows carries for screen reading (Segoe UI, Verdana, Tahoma, Calibri, Arial); nothing downloaded, nothing bundled.
3. **E153, *Show pan ways*:** a project setting, off to start, beside the sheet's other drawing settings.
4. **E155, the clear background** is offered as well as white; the sizes are the view's shape at 1920 or 3840 wide.
5. **E159, KS-01 carries no 3D picture:** a headless browser's WebGL can't be relied on for the print pictures; a test places a stored picture instead.
6. **E132, *Clear*** asks nothing: undo brings the entries back.
7. **E117, the tags' size on the canvas:** the schematic's tag size on screen, smaller only where a part can't hold it.

## 6. Changed during build

- **Step 0, the readiness sweep (18 Dec 2026):** every entry from E80 to E159 is in one step and no other (E154 in three parts), and every file and function an entry points to was there at 0.9.62. Corrected: R4 against E149 (§2). The list's two notes that say *not yet ruled into a build*, and E153's *to rule*, were written before the kickoff, which says all are ruled: read as ruled.
- **The full suite** takes over twenty minutes where this is built: each step runs its own tests, the interface's and the fixtures' here, and CI's `check` runs the whole suite on each PR before it merges.
- **Step 1 (PR 505), E80:** the page asks its own Ferrule every ten minutes, so a page left open says so within ten minutes of the server's hourly check. The link opens in a new tab. The dot sits on the Settings button's corner, where Check's badge sits on its.
- **Step 2 (PR 506), E146:** the fault was a window moved partly off the screen: dragged by its other edge, its far edge stayed off. It now comes onto the screen that way as it's sized; moving a window by its title can still take it part way off, as before. **E149:** a face this computer doesn't have isn't in the list (a test of its width), so on Windows all five show. **R4** (*No font pickers*) is reworded in part, as §2 says.
- **Step 3 (PR 507), E148:** the *layouts'* export had the sheet's frame too, by the same code: it takes the plain border as well. §3's table said the network diagrams' *sheets*; the entry is of the export, so a diagram placed as a sheet in the set keeps the set's frame and title block, and no sheet moves.
- **Step 4 (PR 508), E97:** a part's Properties did come back on the next click of it; what nothing brought back was the surface's own (its size, scale and lock), as a surface has no row in Sheets to open them from. *Properties* on Layout's bar, on the panel, shows what's picked or the surface itself; a double-click on a part opens its Properties, unfolding the box. **E120:** kept for the session, not in the file; a new tile still opens fitted.
- **Step 5 (PR 509), E130:** the fly-out counted *Measures*, the row didn't: it's for reference, so it's no step now. **E131:** a plant's and a module's row now add up the steps their points have left, so more rows carry a mark than when it was Check's alone; the *Check* chip still filters by Check's findings. **E135:** a module with universal channels, or of more than one type, has a grey head. **E136:** the Terminals window is gone altogether, as only modules used it.
- **Step 6 (PR 510), E132:** a cleared step with a default (*Mark*, *Connects by*, *Goes to*…) has to be remembered in the file, or it would read as set at its default: `todo`. A network's steps have no *Clear* (the entry names plant, module, part and point). A plant's own cleared steps add to its row's mark (E131). **E133:** where a module says what it wets at and nothing of what it reads, it now reads that voltage alone (it wets at it, so it reads it); before, nothing ticked read everything.
- **Step 7 (PR 511), E112:** four at most a step is kept (E22's ruling: more is overwhelming); *near* is within 200 mm of another in the step, *like* is the same operation whatever the part, so KS-01's pack goes from 91 pages to 54. **E111:** a mark-out's and a drill's drawing now takes the page's width (it had the right half, beside an empty box), so its figures read. **E107:** the same head is on the label plates', the layouts' and the network's PDFs, so theirs fit too.
- **Step 8 (PR 512), E152:** on fused and disconnect terminals a jumper is on their panel side, where it's drawn, so each fuse still parts its own load from the feed; where they're already wired together on the other side only, it's there. A leg with no colour takes the one a jumper brings it, and loses it with the jumper off. One that joins two supplies is said once, of the jumper (CK-120), not again as CK-53. **E102:** by hand a jumper can still go across an end plate or on earth terminals: it's the offer that's ruled. **E141:** the kind drop-down has *Terminals* as one choice too. **KS-01:** the case is strip X6 on sheet 28, which had room. The specification had DR-107 twice: the jumpers' statement is DR-109 now.
- **Step 9 (PR 513), E122:** the fault was every strip shorter than it's tall, not only a fresh one: its pieces were laid along its longer side. So three short strips on the examples (CP-01's X1, CP-02's X4 and X5) now lie along their rail too, and their two sheets move by that (the table said none). **E123:** its height is its tallest block's as well, so it's read only too, and a strip sized by hand before is put back to its blocks'. **E101:** *Add jumper* asks which level on blocks of levels; the drawing scrolls where a strip is too long for its tags to read across. **E125:** hidden whole while placing, as *To draw* is, and the keys that place are on the status bar.
- **Step 10 (PR 514), E103:** the upper level's kind is the device's *Suits* itself, so setting one sets the other; a fuse on a lower level has the rating too. Given to a whole strip (Parts' *Set device* on a strip's row) it goes where its levels' kinds follow each other. **KS-01:** the case is X6's last two terminals on sheet 28, beside the jumper's, so X5's pins stand.
- **Step 11, PR 515 (E85, E86, E91, E150).** *One panel a project:* a project is one panel's set, so the box is held once on it. *The door stays one surface*, drawn with its doors as panes, as it was ruled in v0.9's first build; what E85 calls *a surface each* for a split door is each compartment's backplate, with the door's panes named to match.
- **Step 11, PR 515.** A new panel starts at 600 × 800 × 250 mm. A project opened with no depth takes 250. A panel made wider or taller grows at the right and the foot; nothing laid out moves. *Arrange as net* keeps the first locked surface and moves any other locked one with the rest, still locked, since leaving both could put one on the other. A handle already out of line with its body when the panel is first made is freed (*Free its handle*), not moved.
- **Step 11, PR 515.** *Glands* are devices with no schematic part and a cut-out, as a door's operator screen is: no new kind. Such a part with no tag is now named by its name in the build pack and Check (it said *A device*). The top, bottom and walls take no label plate or earth bar. Compartments' backplates sit where they are in the panel on the net, edges touching, not spaced apart.
- **Step 11, PR 515.** KS-01's panel is now 900 × 1040 × 250, holding its old 400 × 500 door's cases at its top right and the label plates' below them, so its layout sheets (12, 13, 22) are at 1:7.5, sheet 21 is a detail (H) of the door at 1:5, and sheets 15 and 24 moved with the door. The bottom's case is on sheet 22. The cut list and the pack take the surfaces in one order, backplates first. The other examples' prints don't move.
- **Step 11, PR 515.** *Export layouts…* leaves out an empty side, top, bottom or inside: always there, they'd be blank pages.
- **Step 12, PR 516 (E90).** *Doors are held as rectangles, not columns,* so *Merge* joins any doors that make one rectangle and *Split down* cuts the one door picked (it cut its whole column). Two doors the full height are held as the door's two leaves, as before, so their prints don't change. The *Leaves* and column settings went from the door's own settings to the Panel window.
- **Step 12, PR 516.** Choices where the mock-ups left them open: a backplate splits at the door's edge nearest its middle; *Remove* on a backplate leaves its place bare, as a cable way is, with *Add backplate* to fill it, and is refused with parts on it; *Remove* on a door gives its room to the one beside it; a wall carries on to the panel's edge or the first backplate or wall across it; a merge across a wall is refused. Width and height of the one picked are typed under the drawing.
- **Step 12, PR 516.** The surfaces that stood where the net puts them stay in the net as the panel is resized or its compartments change; one moved by hand stays where it was put.
- **Step 12, PR 516.** KS-01's backplate is split at 500 mm (C1 bare, C2 with every case, at the places they had on the old 400 mm enclosure) with an internal wall between, its left face on sheet 24. So the prints that moved are sheet 24 and the sheets that name or hold what changed: 13 (the backplate, now C2's), 12, 21 and 22 (the door's compartments named at its foot) and 32 (the cut list has the wall's rail and trunking).
- **Step 13, PR 517 (E119).** *What a view or a detail shows is no longer moved through it* (v0.3's working through a frame, v0.8 E225, E257): with Panel's tools only in Panel, a click on a layout sheet picks the view or the frame, and its *Go to* opens the surface. Dimensions in a frame stay.
- **Step 13, PR 517.** *Panel* is on Simulate's bar, going to the panel and back to the sheet left: the browser's *Panel* was the way there while simulating. In Annotate on a layout sheet, *Views*, *Details* and the dimension tool head the browser's lower section, over the annotations, and *Place detail…* is on the bar.
- **Step 13, PR 517.** Check's group *Layout* is *Panel*, and the words *GA sheet* and *detail sheet* on screen read *the panel* and *layout sheet*; the bill of materials' *GA sheet* column reads *Surface*. A new layout sheet is titled *Layout* to start; the examples' spare sheets keep *Spare*. Nothing printed moves.
- **Step 14, PR 518 (E116).** The presets lay their surfaces out themselves, level and 100 mm apart, and keep no places: moving a surface is the net's alone, so a drag on a name in a preset says so and *Arrange as net* is on the bar only there. *Backplate* shows the internal walls' faces beside the backplates, as they're worked with them. *Door* shows the door and its inside.
- **Step 14, PR 518 (E82, E84).** The padlock shows on every locked surface and, open, on the one worked on, so a lock can be put on there too; an unlocked surface not being worked on shows none. A name too long for its surface is cut short before the next one's (its whole name on hover).
- **Step 14, PR 518 (E88).** *Place parts…* offers a side whatever the other walls take, not only what ticks *Side*: it has rail of its own now. A part on a side's rail isn't asked for a cut-out, in Check or the pack. KS-01's left side has the case, a view of it on sheet 22: that sheet and the cut list (32) move.
- **Step 14, PR 518 (E121).** A clash across two surfaces picks both parts, the one on the other surface outlined where it is, and frames the two.
- **Step 15, PR 519 (E117).** Tags are 12 px on the canvas and marks 10 px, the schematic's at a usual zoom. A strip shows its terminals' numbers on the canvas, which it never did: the entry names them. Dimensions on a surface stay as they were, 1.8 mm true to scale: they aren't a part's, and read by zooming in.
- **Step 15, PR 519 (E114).** The schematic's outline had the same fault, from the same line, and is put right with it. OFF goes by the position's word where one says *OFF* or *0*, so a switch of four positions, which has no 0, shows on in each unless one is named OFF.
- **Step 15, PR 519 (E115).** A click on a part on a surface not being worked on now works it at once (it only went to that surface, and the next click worked it), as it's outlined as live there. *This sheet* in the Simulation panel still lists the surface worked on alone; listing every surface the view shows would suit *Field*: a thought for the list, not built.
- **Step 16, PR 520 (E142).** The project's clearance is *Room from trunking* (25 mm), the one the project has: a device shows it in *Clear above, below* until its own is typed, and its own is then used for that side in its place, not beside it. A typed 0 means none needed. On an upright rail a turned device's top is its left side.
- **Step 16, PR 520 (E92).** A part sized by hand before goes back to its device's size when the project opens; *Back to its device's size* went with it. The two touchscreens in CP-01 and CP-02 were drawn at sizes their devices didn't have: their devices have them now, so no print moves.
- **Step 16, PR 520 (E95).** The clash wasn't said because only a lever's swing was looked at: a lamp on the rest of the handle, or on a rotary's, said nothing. A lever's swing is now read between its device's own angles as well.
- **Step 16, PR 520 (E96).** It counts label plates, devices by their face or their legend plate, and handles, each by its own door's edge. KS-01's column of plates 20 mm in makes seven, left as its case: LP2, LP5, LP6, LP10, LP14, LP18 and LP25.
- **Step 16, PR 520 (E98).** *Handle colours* shows on an isolator's device now and does nothing until the 3D view's handles (steps 22 to 24); the rotary's grip on the door is drawn black until step 17 takes 2D to line only. An isolator's old *Colour* isn't carried over.
- **Step 17, PR 521 (E94, its 2D half).** The entry is ticked with its 3D half, at step 22. The table in §3 said CP-01, CP-02 and KS-01: CP-01 has no door handle and DB-01 has, so the sheets that moved are DB-01's 3, CP-02's 31 and KS-01's 12, each its handle alone. On a small print (a 65 mm handle at 1:10 or less) *0* and *I* are past the plate's edge, as before, since 1.8 mm text doesn't fit beside the collar.
- **Step 18, PR 522 (E157).** Ferrule knows an energy meter by its plant's mark, so KS-01's P18-33 is marked one now and its view on sheet 18 gains the *kWh* box: sheets 12, 18 and 22 move (§3 named the door's and the backplate's). Its cut-out isn't drawn on its front, 2 mm inside its edge: it's on the inside of the door and in the pack.
- **Step 18, PR 522 (E158).** A *Modular* device put on an isolator worked through the door in Draft is let be: its handle is drawn as a usual one's. A thing for Check to say, perhaps: not in the entry, so not built.
- **Step 18, PR 522.** KS-01's cases: SOURCE's cam switch (sheet 21's door) and MAINS's isolator, now *Modular* (sheet 13's backplate); neither's drawing moves, as ruled. The 3D halves of E151, E157 and E158 are in steps 22 and 23, where each entry is ticked.
- **Step 19, PR 523 (E156).** One *Colour* on the device is its head's and its lamp's: the head is the lens. Empty, it's the colour the lamp's drawn with. An emergency stop or a key head can be *Illuminated* too; the door shows those as they were. The lamp keeps its own label on the sheet, and has no *Legend*, as it isn't on the door.
- **Step 19, PR 523.** KS-01's case is START on sheet 23 (*Filter lamps*), beside FANS, its lamp lit by FANS ON's contact, and on the door (sheets 12 and 22). FANS ON has a contact now, so Check's *has no contacts* for it goes.
- **Step 20, PR 524 (E153).** Its ways number the left side from the top, then the right, as one drawn after the mock-up; a bar's length is 12.5 mm a hole and 20 mm of ends; both are drawing sizes, and the outer size is what's typed.
- **Step 20, PR 524 (E153). Corrected on your word, 18 Dec 2026:** first built with the busbar joining the incomer to its ways and nothing drawn; taken out. The pan is fed and wired as any supply is, its neutrals and earths off their rails, and no bar is drawn. Each way has its hole in the bars, for Verify.
- **Step 20, PR 524 (E153).** Ways are named as a board has them, *1L1*, *1L2*, *2TP*, on the sheets (*Show pan ways*), in Properties and in the build pack. A three-pole way's hole is its first pole's, so 2TP takes 4, and 5 and 6 stay empty. Neither bar's holes are numbered on the layout: which bar 13 on is, is the maker's.
- **Step 20, PR 524 (E153).** *Show pan ways* is in Project details, under a heading of its own (*On the sheets*), as there were no other drawing settings to put it beside (§5, 3).
- **Step 20, PR 524.** Found on the way: with one supply switched onto another, Check named whichever it came to first, so a motor on L2 was said to be on PAN_L2: it names the one the load's wired from. And the earth ways a job has didn't count a pan's own bars: they do.
- **Step 20, PR 524.** Found on the way: the corner square still showed on a part sized by its device (E92, step 16), though it did nothing: gone. A rail dragged with its parts said they were *pushed along*: it doesn't now. The build pack's arrow for a part's top always pointed up, on an upright rail too: it's at the edge its top is, as on the layout.
- **Step 20, PR 524.** KS-01's case is three new sheets: 36 and 37 (*Pan assembly*, the board's circuits out to the field, over two sheets) and 38 (*Board*, a detail of PAN1 on backplate C1), so every KS-01 sheet's *of n* reads 38; sheet 7's *Wire sizes* table has the pan's four conductors, and is moved up to hold them.
- **Step 21, PR 525 (E127).** *Stands proud* is on every device that goes through a door or a side, the part behind it its depth as before. With none set, a kind's usual: 13 mm for a lamp or a push button, 30 a selector or a key switch, 40 an emergency stop or a rotary handle (25 before), 50 a lever, 8 anything else, a meter or a screen. Only the lamp's 13 was given.
- **Step 21, PR 525 (E126).** What showed through the door at full was the parts with no depth set, drawn translucent after it. The walls start at 15% seen, as before.
- **Step 21, PR 525 (E129).** *3D…* opens and closes the view, as the other windows' buttons do.
- **Step 22, PR 526 (E154).** Words on plates are drawn in the drawings' own lettering. An operator's screen is any plant with a device on the door with no mark of its own, as no class says *screen*. A round hole with no schematic part is a gland in the bottom or the top and a grommet in a wall; a fan or a filter in a side stays a box.
- **Step 22, PR 526 (E94).** A lever points the way it's drawn on the door (up at *0*), where the mock-up hung it opposite its pointer: the swing Check reads is the drawing's.
- **Step 22, PR 526 (E126).** A selector, and a lamp or button through its own legend plate, stands on that plate. A legend beside its device is a plate of its own on the door.
- **Step 22, PR 526.** A part that's modelled with no depth set isn't dashed: it's drawn solid at a stand-in depth, and its hover says so. A box still is.
- **Step 23, PR 527 (E154).** Boxes left in the examples: a heater, a filter fan and a supply standing on the gland plate, none of them listed. A panel thermostat is drawn as a module with one dial, and other network equipment (a gateway, a patch point) as a network switch with its own ports, rather than left boxes.
- **Step 23, PR 527 (E154).** The examples' devices mostly have no depth, so their parts stand at a usual one for what they are. A selector stands 26 mm proud with none set, not step 21's 30.
- **Step 23, PR 527 (E154).** An earth bar is drawn 30 mm out on its insulators (15 before); Check reads no depth for it, as before.
- **Step 23, PR 527 (E154).** A socket outlet is the metal-clad one settled on (*Models3D2*) wherever it's fitted, on a rail or screwed down. It was first built as a plain white module on a rail, which nobody had drawn; corrected on your word, 18 Dec 2026.

## 7. What follows

v0.9's fix builds from testing 0.9.88: entries E160 on. Logged and left for later: other pre-built assemblies (E153's ruling), a 3D picture kept up to date on a sheet (E159 is a snapshot). v0.10: Verify, v0.8's round two and E359.
