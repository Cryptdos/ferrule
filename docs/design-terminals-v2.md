# Terminal strips, V2: a review and a reconcept

*23 Dec 2026, from your notes in chat from 09:57 to 18:17, this morning's two sweeps of a maker's catalogue, and your configurator's export. The maker's names and figures are in `ref-terminals-catalogue-not-for-repo.md` (R45); this note is generic. It supersedes this morning's drafts: `design-terminals.md` (09:57) and the first `design-terminals-v2.md` (10:30). The 10:30 draft's sketches (`t-strip-window-configured.png`, `t2-rail-editor.png`, `t3-series-workflow.png`) are history; this note's are in §13.*

*It's QA 0.9.128's **N17** (`qa-v0.9.128-findings.md`). Its entries were drafted as **TS1 to TS14** (§11) and are **logged as E397 to E413** (23 Dec 2026, `enhancements.md`, *V2: terminal strips (N17)*), redrawn for V32 and concept B; they're planned as v0.9's eleventh build, `design-v0.9.x10.md`. Where this note and an entry differ, the entry wins.*

---

## 0. Ruled so far

| When | Ruling |
|---|---|
| 09:57 | **Terminals aren't driven by devices.** A strip is configured in its editor and worked back from there. A device for every kind of terminal is a data-entry overhead. |
| 09:57 | **Width is what matters.** 2.5 mm² is 5.0, 5.1 or 5.2 mm by maker; 5.1 mm, the middle, is accurate enough. |
| 09:57 | **A disconnect or a fuse can be on any level** of a stacked block, turning v0.9 E103 round. |
| 10:11 | **Configuration is per block.** Sizes can differ within a strip: it's rare, but not to be restricted. |
| 10:11 | **Built on a rail:** blocks can be slid along it, a gap is dimensioned, each continuous run has its own end brackets, and numbers show as they would on the physical terminal. 3D isn't required. |
| 10:19 | **Markers on the field side,** with the side configurable. |
| 10:28 | **End brackets are 8 mm.** That is the figure on every real product you look at. |
| 10:28 | **Click to add comes first,** with keys alongside it. |
| 10:28 | **Build, then assign:** add the blocks and build them up, then go through left to right, or top to bottom, assigning as you go. |
| 10:28 | **A selector down the left** with base terminals by kind, then each block configured. |
| 10:55 | **Check isn't brought into the window.** Its findings stay in Check's own window, as everywhere. |
| 10:55 | **The property grid style is good.** |
| 10:57 | **Concept A, a window of its own, *Terminals*:** very strong, the best contender. |
| 10:58 | **The scope takes in** the 3D models, the strips as drawn on layouts and the build pack's pictures. |
| 11:24 | **A block's functions are the designer's intent.** V2 suggests and never decides, unless the designer asks it to fill from design rules, as an option of its own. |
| 11:32 | **The editor stays 2D:** it keeps the drafting accurate. 3D draws the result (V10). |
| 11:39 | **The sweep run** for every push-in and screw body, folded into V2, and its functions and workflow made firm (§5.6, §6.0). |
| 11:34 | **A strip's numbers are consecutive and ascending along it, never going back.** Terminals all over the place would breach one of the design's main principles. The drawing's numbers set the order; the rail sets only the place (R55). |
| 11:54 | **A screen's earth can be a PE foot:** a disconnect with an earth foot is fine for a signal and its screen. |
| 11:56 | **The selector drills down from the pick** (V20): a suggested stack first, then the rest in small groups. Jumpers drawn on the schematic need logic of their own (§5.10). |
| 12:18 | **A block's size is quoted by the ferruled wire it takes:** every class 5 conductor in the panel, every tri-rated one, is ferruled. Push-in can't take a twin ferrule out, which is one reason to discourage it (§5.11). |
| 12:20 | ~~**A jumper on the drawing joins consecutive terminals, or skips one at most,** on one-level or two-level blocks. Anything further apart isn't valid (§5.10).~~ *Struck at 12:54.* |
| 12:42 | ***Exotic* is the word,** on a pill; hovering over it says *usually to order*. |
| 12:42 | **The drawing never lands two wires on one side of a terminal:** where wires loop is the wire pack's, v0.10's. V2 only hints from the sizes (*no room to loop*), and the designer sorts it out. *The hint is struck by ruling 18 (14:45): a (?) on every push-in block instead.* |
| 12:42 | **Jumper rules aren't the window's:** one ruleset, held once, fed back to Check. The selector doesn't rank stacks by them. |
| 12:54 | **J6 struck: cutting teeth out of a jumper is fine,** and somewhat common in practice (a thread you read). How far a jumper skips is limited only by its blocks (J1 to J5), and Check judges it. |
| 18:17 | **The property grid's look, made more like WPF's** (your 18:12; *y*), drawn in `property-grid.png`: values only, each in its own editor (text, drop-down, number, tick, a few choices as buttons such as *Levels* 1 · 2 · 3, steps as a bar such as *Size* 2.5 to 35 mm², a colour swatch, read only, a ↗ link); the why in the pane at the foot, with its category; one row height, faint lines, bold folding categories, *A↓* and a search at its head, and what it's of named in a drop-down at its top, to step to another picked. Ours kept: ■ set here and □ from elsewhere, small and faint at the right; *(mixed)* where several picked differ; hints such as push-in's ⓘ. It's one component: the block page here takes it first (its structure as `v2-loose-b3.png`, its look as `property-grid.png`), then Draft's Properties and the Devices page (N11). |
| 17:29 | **A stacked block in the table, as drawn** (*y*): one row for the block (its number and kind, upper level first, *Fused / Feed-through*), with a sub-row for each level, upper first (*8.1*, *8.2*), each with its own Field and Panel connections, potential and jumper lanes. Dragging the block's row moves the whole block; its levels are one body, so they don't drag apart. A level is added, or its function changed, in the property grid (*Levels*, *Level 1, 2…*). **The concept round is ruled.** |
| 17:28 | **V1's Check flag kept under V32** (*y*): a number on a block of another function, such as a number drawn as fused on a feed-through, is flagged by Check, as ruling 5 has it. It's a mismatch between the drawing and the build (the panel would be built without the fuse the drawing shows), not a judgement of the arrangement. It stays in Check, outside the window, and never blocks anything. |
| 17:26 | **The + menu: a copy, the strip's default, or a gap** (your 17:23; *y*). Besides a copy of the block above (↵) and a gap (G), **the strip's default** (D): a plain feed-through in the strip's family and size, beige, so a run goes back to plain after a special block without copying it and changing it back. It's set in the strip's own properties, a plain feed-through until changed. The foot row's *Add a block* offers the same on its ▾. No submenu of the other common kinds: the grid makes any of them in one more step. |
| 17:23 | **Jumpers as lanes, as drawn** (your sketch of 17:13; *y*). The Jumpers column draws each jumper as a lane beside the rows it spans: a dot where it bridges, a ring where its tooth is out, and a plain line past a row on another level. Every lane is the jumper's red, as the rail draws it; a lane is reused down the strip where spans don't meet, and each jumper is named at its head (*J1 · ch 1*).<br>A jumper is edited on its lane: its end dragged to stretch or shorten it, as far as J1 to J5 allow (the reason on hover where it stops), a dot clicked to take its tooth out or put it back, *J* on picked rows to make one, *Del* to take it off. It's drawn a row at a time, so it scrolls with a long table and follows a dragged row. The chips of 16:48 go. |
| 17:08 | **Field 1, Field 2, Panel 1, Panel 2 after all** (your 17:08: more accurate than Top and Bottom), **with a small arrow on the visual** to show which side is which: *field* ↑ and *panel* ↓ at the rail's start. The window's 2D draws every strip field side up (V6), so there the arrow always points up; on the 3D it points the way the field side faces.<br>The columns name a block's two sides, so a cell holds the number alone, and a worked-out panel wire (16:33) is its number, dashed, as *panel* would only repeat the column. The property grid names the connections the same way, and the numbers list says where each sits (*5 · panel 1*). Turns round the naming of 17:06 (Top and Bottom) and 16:59 (C1 to C4). |
| 17:06 | **The connection columns named by what you see: Top 1, Top 2, Bottom 1, Bottom 2** (your 17:06: what Field 1 and the rest really meant, relative to the visual). The window draws a strip field side up (V6), so the top is the field side; each cell's chip still says its number's role (*field*, or a dashed *panel*), and the property grid names each connection the same way. *Field and Panel again at 17:08, with an arrow on the visual.*<br>**The example corrected:** 1-23 and 1-31 are switched lines, each its own potential, so no jumper joins them (*why jumper 1-23 into 1-31 if it's fed its own L?*). J1 joins only the two N. A block carrying more than one jumper is shown on the two fused blocks for TT-02 and TT-03: J2 across their fused levels, before the fuse, and J3 across their 0 V levels. |
| 17:01 | **The potentials stay on the 2D, made to fit** (your 17:01: you liked the L, N tags, but they didn't fit). Each block has a band in its potential's colour under it, its name written across where there's room and along the band where the block is narrow; on by default (*Potentials*). A label never overlaps: at a scale where it can't fit, the colour stays and the name is on hover.<br>**V8's *Finish offers to take an empty block off* is struck:** *we're a design accelerator, not a nanny.* An empty block is the designer's, taken out by *Del* on its row. |
| 16:59 | **C1 to C4 again** (your 16:59: more accurate than Field and Panel). A block's connections are numbered field side first; each cell shows its number's role (*field*, or a dashed *panel*), and the property grid names each with its side (*C3 · panel*). So a two-on-field block reads C1 and C2 on the field side, C3 on the panel side. *Top and Bottom at 17:06; Field and Panel again at 17:08.*<br>**The 2D draws only what's on the rail,** to scale: blocks, markers, jumpers, plates, brackets, covers. Text goes in only where it fits, never overlapping, and the rest is on hover. Potentials are the table's data, drawn in 2D as an overlay. *Made to fit at 17:01: bands under the blocks, on by default.*<br>**Marker text: the number alone.** Where the strip's name is wanted, on a bracket, it's exported so it gets made, as its own kind of marker, not a standard terminal marker: the export's *Kind* and its counts keep the two apart (V29). |
| 16:48 | **B, refined (your 16:48).** *We're nearly there:* a strip can be 100+ terminals, so it has to be seconds a block, efficient and accessible.<br>**The table is the one place the strip is edited;** 2D and 3D only draw from it (a click there picks the row). Rows can be dragged into a new order.<br>**Jumpers are a column, not rows:** a block can carry more than one, each a chip. *Drawn as lanes at 17:23.*<br>**Columns are the data on the rail,** the numbers on the connections and the jumpers; *Conn.* and *Note* go, as they're properties.<br>**Connections by side,** so *two on field* reads as it is (row 14 showed two on panel). *C1 to C4 at 16:59, Top and Bottom at 17:06, and Field and Panel again at 17:08, with an arrow on the visual.*<br>**A block of several levels holds several potentials:** to settle how the table shows it.<br>**Partitions are generated, never added by hand:** an end plate isn't manual, so neither is a partition (turning round part of ruling 26).<br>**Blocks are numbered, pieces aren't** (your 16:52): blocks 1 to n, left to right, so a block's number and its place match, and the property grid, the list and the pack say *block 6*; brackets, plates, partitions and gaps carry no number.<br>**Adding without going back to the top** (your 16:50): an *Add a block* row at the table's foot, and a **+** between any two rows on hover. A new block is a copy of the one before it; the + also offers a gap (and the strip's default, at 17:26). Enter on the last row adds the next; a run of numbers dropped on the foot row makes a block for each, copies of the last.<br>**2D is the whole rail:** its full length, the other items on it and the space left, as the earlier concepts drew.<br>**The property grid follows the hierarchy,** so drilling down its rows plainly narrows to the block you need.<br>**The table feeds the build guide** (your 16:49): its rows, in rail order, are the pack's fitting steps for the strip, piece by piece, with each block's markers, jumpers and covers, and the terminal changes alongside. |
| 16:33 | **Concept round: B, table first, taken** (your 16:33; *we're slowly moving a lot of systems to grid and data-driven entry, and it's working so far*). With your changes, drawn in `v2-loose-b2.png`:<br>**Every piece on the rail is a row,** in rail order: blocks, end brackets, end plates, partitions, gaps and jumpers, so anything added can be taken out again, and a gap is added, set by its length in its row (or its dimension on the rail) and removed. Rows put in by a rule (C3, V7) say *by itself* and go when what brought them goes.<br>**The terminals list is in number order,** each number's potential a chip beside it.<br>**🚫 marks a connection a block doesn't have** (C3 and C4 on a two-connection block).<br>**A worked-out *panel* is a dashed chip,** so it's plain how it got there (from a boundary number: one end field, the rest panel).<br>**The property grid is §6.5's, as a WPF grid:** categories that fold, a name and a value column, *A–Z* and a search at its head, ■ and □ marks, a collection opened in place, and a description of the picked row at its foot. |
| 16:17 | **Ruling 30 · V11: two builds, one kickoff** (your 16:17). v0.9's tenth build is the 0.9.128 QA round (F21 to F32, T29, N16, as ruled); its eleventh is V2, planned after the new concept round, with jumpers leaving Draft as the strip takes them over. Both go in one kickoff and run straight through, so you can leave the builder to it. N1 and N11 follow V2, so N11 takes up its property grid (V12). |
| 16:16 | **Ruling 29 · V13: a jumper's side on a switchable level, from your checks** (16:09 to 16:16). On a fuse level it goes before the fuse, on the hinge side, the panel side. On a disconnect level it goes after the knife, so opening the disconnect switches off everything bridged from it. The designer can move it to the other side where the body has a slot there: the window offers only sides with a slot, from the rules of thumb's plug-in points by body, set from the research. The side shows on the rail and in the pack. |
| 16:07 | **Ruling 28 · V29: marker exports, two ways** (your 16:06 and 16:07), one download from the *Markers* schedule.<br>*Export* gives Ferrule's own tables, as drafted (terminal markers, wire markers, counts), to get the data out fast.<br>*Export as…* is set up each time and not saved: the designer picks the columns from what Ferrule knows (Strip, Run, Channel, Order, Text, Pitch, Kind; Wire, End, Text, Size), puts them in order, and chooses a header row or none and comma, semicolon or tab, for whatever the supplier needs.<br>Either way, rows go out in fitted order, level by level along each run, and group markers only where the strip shows them (ruling 22). |
| 16:04 | **Ruling 27 · V28: warning covers are the designer's,** quick to add: the grid shows the mains numbers by their supply, and *Add cover* on the picked blocks covers them in one go. Nothing is offered or added by itself.<br>**Its form varies** (your picture, 16:04): on a screw block a clip-on cover over the screw; on push-in, with no screw to cover, a flash-symbol marker in the marker slot, or a cover across a group of blocks. The designer picks the form.<br>Named generically (*Warning cover, flash symbol, for 2.5 mm² terminal blocks*; *Warning marker, flash symbol*), counted on the bill and the pick list, and drawn in 3D and the pack. Nothing is printed on it, so it isn't in the marker export. |
| 16:01 | **Ruling 26 · V7: a partition plate goes in by itself wherever a run changes between mains and extra-low voltage,** in place of the end plate there, known from the supplies of the numbers either side, and counted in the run's length and on the bill. Anywhere else partitions are the designer's, never offered.<br>A partition plate stands proud of the block's outline: it closes the open side as an end plate does, and separates circuits visually and electrically, lengthening creepage and clearance (15:59).<br>It won't come up often, as a good designer separates LV distribution onto strips of its own, but it stays in (your 16:01). |
| 15:57 | **With ruling 25: green/yellow is a deliberate choice too** (your 15:55 and 15:57, from a panel you're working on: beige throughout, earths run back to the earth bars). Earth terminals everywhere are a headache: a PE block changes the profile and brings end plates. A terminal on an ordinary beige feed-through, wired back to the earth bar on the drawing by the drafter, is a completely valid way to take earths. So Ferrule never makes a block a PE block because its number carries earth: only a terminal the drafter gives the earth function gets one. |
| 15:54 | **Ruling 25 · C7: colour is the designer's choice** (your 15:54), C7 turned round. Generated blocks are always the standard beige. A colour is a deliberate choice, costlier and harder to procure, so any colour other than the standard marks the block *exotic*, its end plates with it, with the reason on hover. Ruling 20's blue on a one-level feed-through is struck. |
| 15:52 | **Ruling 24 · C5: spares are never offered or generated** (your 15:52): a spare is the designer's idea. The designer places one like any block, and it can carry a note of what it's provision for. |
| 15:52 | **Ruling 23 · C4: the 0.2 mm mounting tolerance.** A run's length counts each block's width plus 0.2 mm, as the catalogue's mounting notes ask: 20 blocks at 5.1 mm are 106 mm, not 102. It's used wherever a run's length is worked out (its place on the rail, the layouts, 3D, the rail's cut length), held as a rule of thumb, and not shown apart. |
| 15:50 | **Ruling 22 · C3: completing each run, always** (your 15:50).<br>Strips are built left to right, and a block's open side is its right, so the block to the left always dictates the end plate to its right.<br>End plates go in wherever the profile changes and at the right end of each run, in the profile and colour of the block to their left. They're always put in and counted on the bill, with no option to leave them out: a gap at a profile change is bad practice (the catalogue's mounting notes say the same).<br>End brackets go at both ends of each run and at every gap in one; a generated run has no gaps.<br>Every block gets markers. The one setting is whether the strip's name shows on its end brackets as a group marker: the project's, and a strip's where it differs. |
| 15:47 | **Ruling 20 · V18: a linked body is a block whose connections share one potential across its levels** (under V32, 15:40). Numbers at that potential are dropped on it as on any block; earth over earth is the same.<br>The designer can place one; generating never proposes one.<br>**V24 widened, by colour** (your 15:46, correcting 15:06): a colour other than a stack's common ones makes it exotic, and its end plates too. End plates take the colour of the block they're next to. The notice comes up only once the colour is changed, with its reason on hover (*blue is usually to order on this body*). ~~The rules of thumb hold each stack's common colours: grey for every stack, and blue on a one-level feed-through, as neutrals use (C7).~~ *Any colour but the standard beige is exotic (ruling 25, 15:54).* |
| 15:40 | **Ruling 21 · V32: designer first, a loose strip** (your 15:22 to 15:36). Ferrule is a force multiplier: the editor has to feel fluid, each block's properties quick to set.<br>The drawing says what exists: its numbers, their wires and potentials. Nothing of the strip is drawn on it, jumpers included.<br>The strip is built freely. Anything generated, from the pick or a whole strip, is common blocks only.<br>Numbers are dropped onto connections: the first on a level sets its potential (a boundary terminal takes one end as field, the rest as panel), and any number at that potential goes on the rest, in any order.<br>Jumpers are made in the window, only where they fit (J1 to J5), and go to v0.10's wire pack: nothing to do with Draft.<br>Nothing checks the arrangement: R55 is withdrawn, with no warnings. The grid shows what's unplaced.<br>It turns round v0.9 E75 with E102, E104, E152, E175 to E177 and Check's jumper finding (jumpers leave Draft), V21, V30's tee, V31 and R55.<br>**A new concept round follows the rulings** (your 15:40). |
| 14:58 | **Ruling 19 · V21: jumpers are shown in the window and judged by Check.**<br>One set of rules, J1 to J5, is held once in the jumper code: Draft reads it to offer only jumpers that can be made; Check reads it to report drawn jumpers the blocks can't make, with *Show* into the window.<br>J2 is worded by what it's for (your 14:58): the blocks, and any between, of one form factor so the jumper channels line up, which in practice is the same number of levels.<br>The window shows the drawing's jumpers as notices and never judges them: a *to place* chip in the grid, a notice in the selector, a hint on each stack that takes one (13:10), solid or dashed on the rail.<br>Nothing changes by itself. The bill names each jumper's positions, so a skip is a tooth out or a ready-made bridge. |
| 14:53 | **Added to ruling 17 · V23: a builder note in the wire pack.** Where the designer keeps a block sized below a wire's ferruled figure, v0.10's wire pack says so on that wire, as a builder ferrules from habit: *Don't ferrule: this block takes 25 mm² only unferruled.* It's worked out from the wire's size and the block's, so V2 holds nothing more, and v0.9 prints nothing. |
| 14:52 | **Ruling 17 · V23: a block's size is suggested from its wires,** as the smallest block that takes the largest wire landing on it, ferruled. It errs big, and a bigger block is always fine, as a 2.5 is for 0.5 mm² signal wires.<br>Sizing down is the designer's: a class 2 wire goes in unferruled, a size up, so a 25 mm² class 2 wire fits a 16 (your 14:48). Ferrule doesn't know a wire's class, so a block sized below the ferruled figure is marked *discouraged* with its reason: *takes 16 ferruled; a 25 fits only unferruled (class 2)*. The block's current stays the designer's to check.<br>The suggestion is dashed, never applied, never checked, and reads single wires only. |
| 14:45 | **Ruling 18 · V25: a (?) hint against every push-in block, succinct and size-agnostic** (your 14:44).<br>It sits in the selector's stacks, the placed block's fly-out and by the strip's push-in setting: *Push-in: twin ferrules fit far smaller wires than the block's size; a 2.5 may take only 2 × 0.5 mm².*<br>No twin figures are held, so nothing depends on maker or size.<br>No loop is assumed anywhere: Ferrule can't know where one lands without routing, as a rail is a drafting device (14:37). The *no room to loop* hint is struck.<br>The designer accounts for it: switches connection, sizes up, draws a jumper, or uses a block with two clamps on a side (V30).<br>For v0.10, the wire pack can tell the builder the same. |
| 14:16 | **Ruling 16 · V22: sizes 2.5 to 35 mm².**<br>**1.5 mm² is out of scope** (14:16): it's pointless below 2.5, as a panel's 1 mm² conductors in twin ferrules need at least 2.5 mm² terminals.<br>Each block takes its named size ferruled. Bare is usually one size up: shown, not relied on.<br>No rated current is held: it's maker data (14:09).<br>Fused levels are suggested at 4 mm² (fuse blocks rarely come at 2.5), in number order, which is Draft's. The suggestion shows the end plate a size change brings: fuse blocks don't group (14:09).<br>Above 35 mm², the wire goes straight to the breaker. |
| 14:04 | **Ruling 15 · V19: generic names, the form.** A block is named by what it is, its connection, size and levels, in plain words: no width, maker or code, colour only where it means something, a short form where room is tight. The project's own part number goes beside the name, never in its place.<br>**Tested:** your second round found the right part every time. *35 mm DIN rail* is dropped. *2.5 mm²* stays, as it gave the best results. |
| 13:46 | **Ruling 14 · V30: three- and four-connection blocks,** C1 turned round: a level's connections are 2, 3 or 4.<br>They're common on one level. A two-level 3-connection block exists in one range only (two clamps on one side of each level, one on the other, 5.1 × 114.5 mm), so it's exotic. Two-level 4-connection blocks aren't made.<br>*Two on* (*Field side* by default, or *Panel side*) says which side of a 3-connection block has the two clamps. It's shown on the rail, in 3D, in the pack and in the selector's hint.<br>The drawing is unchanged (a tee stays a tee). The extra clamps are data for v0.10's wire pack. |
| 13:39 | **Ruling 13 · V26: the three marks: suggested, exotic, discouraged,** offered in that order after the plain stacks, with *no common body* in a fold.<br>A stack is discouraged when: its ferruled range is smaller than its wire; it's a screw block in a push-in strip, or the reverse; it has three levels.<br>Hints aren't marks, and drawn jumpers are Check's.<br>Nothing is refused. The marks show in the selector and the fly-out, not on paper. |
| 13:38 | **Ruling 12 · V24: exotic blocks,** with two changes:<br>A block is *exotic* where a fused or disconnect level shares its body with another terminal, or where only one range makes its stack.<br>It shows as a pill, with *usually to order* on hover. It's offered after the common equivalent and never refused, and Finish offers to split it.<br>**Not on paper:** the bill and the pick list don't mark it. We don't present what we can't guarantee, as it might not be ordered.<br>**Not the house's to change:** even in stock, an exotic block carries its price, so it can't be made common. |
| 13:35 | **Ruling 11 · V17: the selector offers the common stacks for the strip's connection,** each with the sizes it comes in.<br>*Common* is the trade's, not one maker's range; a stack only one range makes starts exotic, and the house can raise it (V24).<br>They come in small groups by count, the strip's own profile first.<br>A stack nobody makes is allowed, in a fold, saying *no common body: figures estimated*. |
| 13:33 | **Ruling 10 · V3: suggestions, never decisions** (as 11:24).<br>The dashed functions, the suggested stack and the hints never change anything by themselves.<br>Their rules sit in Panel's Rules of thumb, to change.<br>*Fill from design rules…*, previewed and ticked line by line, is the one way to build from them in bulk. |
| 13:32 | **Ruling 9 · V31: assigning by hand.**<br>Drag a terminal, or a picked run, from the grid onto a level on the rail, or pick a level and press *A*. The rest of the run fills the following levels in number order.<br>Only the levels that keep the strip in number order take the drop (R55), spare levels included (V8).<br>A terminal on a level of another function is placed, and Check flags it.<br>**Nothing feeds back into Draft: Draft is the data driver.** *Update Draft* goes, in V1 too. *Show* takes you to the terminal in Draft, where its function is set, or to the block in the window. |
| 13:30 | **Ruling 8 · V15: after a renumber in Draft,** Check reports a strip out of number order as an error, with *Show* into the window. The window offers *Put in number order*, the blocks moving with their terminals, one undo. A stacked block whose numbers are no longer consecutive is offered unstacking. Nothing moves by itself (R31). |
| 13:28 | **Ruling 7 · V8: a terminal deleted in Draft leaves its level spare,** the block where it is: nothing on the rail moves or closes up by itself (R31). The grid's *Spare* filter counts it. ~~Finish offers to take an empty block off.~~ *Struck at 17:01: a design accelerator, not a nanny.* A spare can be kept as provision, with a note. A terminal drawn again with that number goes back onto it when built from the pick. |
| 13:28 | **Ruling 6 · V2: a new strip copies the project's last strip's settings** (connection, size, colour, markers' side, how each run is completed); a project's first strip asks (R9). Each can be changed on the strip, and on a block by exception. |
| 13:27 | **Ruling 5 · V1: the function is the drawing's, held on the terminal.**<br>Draft's *Type* is renamed *Function*. The window shows the function and suggests from it.<br>The block's stack is what's built, picked in the window, and it can differ: the suggestions allow another to be picked.<br>Where a level doesn't match its terminal's function, Check flags it, outside the window. The designer changes the function in Draft, or changes the block. *(Update Draft, ruled with it at 13:27, went at 13:32: Draft is the data driver.)*<br>The level's row in the fly-out shows both values. A spare level's function is its block's. |
| 13:25 | **Ruling 4 · V16: no bill tab in the window.** The bill's one place is Schedules (P22). The window's foot has a read-only fold, *What this rail takes*, with counts: blocks by stack and size, brackets, plates, partitions, markers, jumpers by ways and fuse plugs. |
| 13:23 | **Ruling 3 · V12: the property grid is built once, as a general component, here first.**<br>It knows nothing of terminals: it takes rows (a category, a label, a value, an editor, a mark).<br>Its editors come from an inventory of what Draft's *Properties* and *Devices* need, so the whole set is built at once: text, a number with its unit, a list, a tick, a colour, read only.<br>It handles several things picked from the start (*varies* where they differ).<br>The *Terminals* window is its first user. N11 then adds rows for *Properties* and *Devices*, not code. |
| 13:21 | **Ruling 2 · V6: an upright rail is drawn laid flat** in the window, field side up; Panel's canvas, the layouts, the pack and 3D draw it as it's mounted. |
| 13:18 | **Ruling 1 · V27: the window, table first,** as §4.1 sets it out, with V4 in it. |
| 13:18 | **Suggestions favour the strip's own profile.** Most panels are largely one level, as so many two- and three-level blocks are exotic, so the suggestion keeps the run's profile rather than alternating 1, 1, 1, 2, 1… with end plates at every change. |
| 13:10 | **A stack that takes a drawn jumper says so,** as a hint (*takes the 0 V jumper*): no mark, and the order doesn't change. The window gives the drawing's jumpers as notices (§4.1). |
| 12:42 | **One look for a block in 2D:** it's drawn the same in the tiles, on the rail and under its jumpers, for visual continuity. |
| 18 Dec | *Still standing, from the terminal scope ruled that day:* no 3- or 4-wire terminals; no four levels; three levels kept, though *hazardous at best* to work on in the field; the fuse's size and a blown-fuse light left to procurement; no diode, LED, resistor, plug-in, mini, stud, marshalling, screen clamp or CT blocks. |

---

## 1. What you asked for

**W1 to W18**, each from your words, with the rule it meets:

- **W1** (09:57). Configure the terminal and work it back; no device per kind of terminal. *Turns round R12, R46 and R48 for terminals.*
- **W2** (09:57). Width is what matters, one figure per size. *Rules of thumb.*
- **W3** (09:57). A disconnect on any level. *Turns round E103.*
- **W4** (09:57). Superior strips, made accessible: the range is huge and hard to track down. *The selector (§5.4).*
- **W5** (10:11). Configuration per block, sizes mixed in a strip if wanted.
- **W6** (10:11). Readable, and easy to set up and configure: on a rail, slid, gaps dimensioned, brackets per run, numbers as on the block.
- **W7** (10:19). Markers on the field side, configurable.
- **W8** (10:19). Concepts drawn with real numbers. *KS-01 and CP-02 throughout.*
- **W9** (10:19). A running position; placing swallows a terminal; a series workflow, not everything at once. *Assign (§6.3).*
- **W10** (10:19). Click to add basic blocks, click one to configure it: a hierarchy that shows more as you go. *The fly-out (§6.5).*
- **W11** (10:28). End brackets 8 mm.
- **W12** (10:28). Click first, keys complementary; building and assigning decoupled. *R41.*
- **W13** (10:28). A selection panel on the left, base kinds, then each block's own settings.
- **W14** (10:29). A proper review, with the design consideration a V2 needs. *This note.*
- **W15** (10:55). Check stays in its window; the property grid style. *R54's P20.*
- **W16** (10:57). Concept A.
- **W17** (10:58). Models, layout drawings and pack pictures updated with it. *R22 (one drawing drawn one way).*
- **W18** (11:04). The right order of decisions: is the first one a block's size, its function or its clamp style? *§5.*
- **W19** (11:22, 11:29). Your pictures of a stacked fused block and its circuit symbol, numbered feature by feature at 11:29. *§5.5.*
- **W20** (11:24). Your 24 V and 0 V choices are the designer's intent: suggest, don't decide, unless an *automatically populate* option fills from design rules. *R31; §5.4.*
- **W21** (11:30). Sweep every push-in and screw body, and compute the combinations from their drawings. *§5.6.*
- **W22** (11:34). Numbers consecutive and ascending along a strip; never going back. *R55.*
- **W23** (11:39). A configuration tab and a bill tab, as the configurator has? A bill in the window would only be an overview, or help imports. *V16.*
- **W24** (11:41). The configurator's UI is good, though it only itemises and doesn't build a working strip: take its cues. *§5.7.*
- **W25** (11:46). The name is the hierarchy: body, conductor size, then each level's type, as in a maker's code for a three-level push-in 2.5 mm² block, feed-through / feed-through / earth (the reference file has it). *§5.6.*
- **W26** (11:50). So the hierarchy is: choose a family, a size, a count, then the features of each of the 1 to n. And other cases, as a maker's code for a compact 4 mm² earth block with four connections (the reference file has it). *§5.8.*
- **W27** (11:52). A worked example: 11-3 24 V, 11-6 0 V, 11-9 signal, 11-12 earth. A fused over a feed-through, upper first so numbers stay consecutive; push-in; a disconnect for the signal; an earth; or the signal's disconnect over an earth. *§5.2.*
- **W28** (11:53). What the selections present: small groups, drilling down as functions of the selection. *§5.4.*
- **W29** (11:54). The earth would be a screen's, so an earth foot is fine. *§5.6.*
- **W30** (11:54). Basic, generic names, so blocks are easily sourced: no vendor codes. *§5.9; R45.*
- **W31** (11:55). The terms for the two terminals of the worked example, to see if they can be sourced easily. *§5.9.*
- **W32** (11:56). A good concept: a suggested and drilled-down list based on the selection. Logic is needed for jumpers drawn on the schematic as well. *§5.10.*
- **W33** (12:01). Sizes to 16 mm², or 25 mm² more likely, even 35 mm²:
  - a pan assembly's breaker of up to 100 A out wants boundary terminals of up to 25 mm²;
  - 35 mm² hex-head terminals are seen, still screw;
  - anything bigger goes straight to a breaker.

  And: was conductor sizing cross-checked in the sweep, to give a supported cross-reference? *§5.11.*
- **W34** (12:16). Your sourcing test of §5.9's names:
  - The double-level push-in fuse / feed-through isn't really sourceable. The maker's 4 mm² one matches, but it's to order only: *exotic*.
  - The common fuse block on site is a single-level screw 4 mm².
  - A single-level push-in disconnect is stocked, not exotic.

  Should a criterion mark some terminals *exotic*, and discourage their use? *§5.12.*
- **W35** (12:18). Quote a block's size by the ferruled figure: every class 5 conductor in the panel, every tri-rated one, is ferruled, so it's limited by that size. You couldn't double-ferrule out of push-in terminals, which is one reason to discourage them. *§5.11.*
- **W36** (12:20). Jumpers on the drawing should only be consecutive, or skip one terminal at most, on one-level or two-level blocks; otherwise they're not valid. A jumper from 11-3 to 11-15 isn't: no consecutive terminals respect it. *§5.10.*
- **W37** (12:21). So: *suggested*, *exotic* and *discouraged*, as ideas to take into account when selecting terminals? *§5.13.*
- **W38** (12:23). Going data-driven means not working on the strip directly, so a 3D model of it could be rendered. Would that discourage concept A, needing a different interface for this way of working? *§4.1.*
- **W39** (12:24, 12:25). The lever-less push-in disconnect body comes without its disconnect, so it looks ready to take a fuse. *§5.12.*
- **W40** (12:36). A yellow warning cover with a flash symbol, clipped on a block: a cute little addition, especially for PL or UL terminals at 230 V. *§8.2.*
- **W42** (12:42).
  - *Exotic* is fine wording, with *usually to order* on hovering over the pill.
  - The drawing won't land two wires on one side of a terminal: that's v0.10's wire pack logic, so V2 only suggests for the designer. For example, the circuit is 1 mm² and the terminal takes 1 mm² at most, so there's no room to loop.
  - Is the setup fed back into the wire pack?
  - The 2D mock-up should represent the terminal better: visual continuity helps with the layout and jumpers.
  - Is breaking teeth out of a jumper advised?
  - We're feeding a lot back to Check from the terminal editor, so forget any ruleset on jumpers there and feed back to Check. *§5.10, §5.11, §5.13.*
- **W43** (12:44). Your picture of the maker's software: its spreadsheet editing, a *PROJECT* column and a *MARKER* column, one marker a row. A supplier like the second also makes the wire marker sleeves with tags we liked, so one supplier could do both our terminal markers and our wire markers. *§8.1.*
- **W44** (12:54). Cutting jumper links out seems fine, and somewhat common in one person's experience (a thread on a tool for removing individual pieces of plug-in jumpers). So J6 can be struck? *§5.10.*
- **W45** (13:07). Jumpers are driven by Draft, as ruled before. How are they presented as a notice (*a jumper needs to exist here*), so the designer can put in terminals to support them? *§4.1.*
- **W46** (13:18).
  - Prioritise thematic choices: most panels will be largely single levels, as so many double and triple levels are exotic, so suggestions should favour this. Otherwise the strip is a messy 1, 1, 1, 2, 1, 1, 1, 2, 2, with end plates at every boundary between types.
  - Do we support 3- or 4-connection terminals? They'd be quite useful for the door and panel 24 V and 0 V distribution (your sketch: a 24 V and a 0 V pair, jumpered, each feeding the door and the panel).
  - Adding spare blocks is good: you're working on a panel that needs provision for spare 24 VAC and 0 V blocks.
  - Ruling 1 ruled. *§4.1, §5.13, V30.*
- **W47** (14:04). Your second naming round:
  - *35 mm DIN rail* can be dropped.
  - Search results write *2.5*, *2.5mm* or *2.5mm2*, and rarely *²*, but *2.5mm²* gave the best results, so it stays as it is.
  - Push-in is superior but dearer. It's a shame about push-in's limit for ferruled conductors.
  - The screw 4 mm² fuse block was found: the trick is 4 mm², as fused blocks are rarely made down to 2.5 mm².
  - All of them found what you wanted. *§5.9, V19, V22.*
- **W41** (12:36). The format for our terminal and wire marker exports. Two UK suppliers print them: one with a custom marking service, one with a custom print marker service that uses a maker's printer, which accepts a certain format. Should our exports align with it? *§8.1.*

---

## 2. Today's terminals, captured

KS-01 at 0.9.128, dark theme, 1920 × 1080, in `mockups\terminals-review\` (screenshots, never into the repo). Each is cited below as **c01** and so on.

| # | Surface | What it shows |
|---|---|---|
| c01 | Design, Parts | a strip's row: *Terminals…*, how many have no device |
| c02 | The strip window, X0 | the picture, the table of terminals, the device cards, the ends' ticks |
| c03 | The strip window, X5 | two-level blocks, blue neutrals, a jumper |
| c04 | The strip window, X19 | disconnects on two of three levels (your question of 09:13) |
| c05 | Draft, a terminal's Properties | *Type*, its strip, *Split strip after this terminal* |
| c06 | Panel, backplate C2 | strips as boxes on their rails |
| c07 | Panel, a strip picked | the strip item and its parts |
| c08 | Devices, a terminal device | width, levels and kinds set on a device |
| c09 | Panel, zoomed, Surface Properties | each rail's fill (*Rail 3: 313.4 of 330 mm*) |
| c10 | The Panel window's rules of thumb | the strip parts' widths |
| c11 | Schedules, Terminals | each terminal, its wire, what lands inside and out |
| c12 | Schedules, Markers | each strip's markers in the order fitted, with a CSV |
| c13 | The 3D view | strips modelled by device |
| c14 to c16 | The build pack, pages 74, 77 and 78 | *Fit these, left to right*; a strip built piece by piece |

---

## 3. What falls short, and what's worth keeping

**Shortcomings, S1 to S12:**

- **S1. A device per kind of block** (c01, c08). Every mix of function, size, connection and colour needs a device before it can be used. That is W1's overhead, and why a strip often shows *no device*.
- **S2. A flat picture** (c02 to c04). A row of equal boxes. Levels, clamps, fuses and knives are symbols, not where they sit.
- **S3. The place comes from Draft** (c05, c07). Panel cuts a strip into parts from Draft (*Split strip after this terminal*, v0.4.x T4), so the rail isn't where a terminal is. *The order is right as it is:* the drawing's numbers, ascending (v0.3 §2), which V2 keeps as R55 (11:34).
- **S4. Three places for one strip** (c02, c05, c07): Draft's terminals, the strip window and Panel's item. None reads as the strip as built.
- **S5. The ends are ticked for a whole strip** (c02). Clamps, carriers and plates are ticks on the strip, not on each continuous run, so a gap in a strip has no brackets.
- **S6. Everything at once** (c02). The picture, the table and the device cards share one window with no order of work.
- **S7. No selector** (c08). Nothing shows what kinds of block there are without opening Devices.
- **S8. A disconnect or a fuse only on the upper level** (E103; c04). This is why X19 read wrongly at 09:13.
- **S9. Jumpers are rows in a table** (c02), not things across blocks in a channel.
- **S10. On a layout, a strip is a sliver** (c06, c09). E361's numbers on one line help, but a mark doesn't sit by its own number (X19's).
- **S11. The bill counts terminals by device** (c11), so one without a device reads *no device*.
- **S12. One rail, two numbers** (c09, c14). The layout and Surface Properties call X0's rail *Rail 3* (`railNumber()`, `ga.ts`). The pack's fitting step says *On rail 13*, the cut list's piece number (`buildpack.ts`). A builder holding both looks for a 13 that isn't on the drawing. *It's a fault as it stands, logged as F28 in the findings, whatever V2 does.*

**Keepers, K1 to K4:**

- **K1. The pack already works as a builder does** (c14 to c16). It fits a rail left to right from its left end, and builds a strip piece by piece: *marker in, click it on*. V2 keeps that and draws it truer.
- **K2. The Markers schedule** (c12) lists the strips' markers in the order fitted, with its CSV. It's the one place for markers (P22), so V2 needs no *Export markers…* (the 10:30 draft's C6 drops).
- **K3. Surface Properties lists each rail's fill** (c09): the figure V2's foot shows for one rail.
- **K4. The 3D view already steps levels and colours by device** (c13). It takes its figures from V2's setup instead.

---

## 4. Four concepts, and the one taken

*Mock-up:* `v2-concepts.png`. All four draw the same rail and hold it in one place; they differ in where it's worked on.

| | Concept | Verdict |
|---|---|---|
| **A** | **A window of its own, *Terminals*.** The rail at the blocks' own scale, three steps, a selector on the left and a property grid on the right. | **Taken (10:57).** It's the configurator's shape inside Ferrule's patterns: P20 makes a job across many things a window, as Check, Schedules and Devices are. |
| B | Panel's canvas, zoomed onto a rail | Not taken. Panel's canvas is the layout at its scale (R22), and the three steps and the list of terminals would have no home. |
| C | A fifth view in Design | Not taken. Building on a rail is physical; only Assign would fit in Design. |
| D | Today's window with a table first | Not taken as the window. A table of the same rail could come later, as a view. |

### 4.1 Data first: the window reweighted (your question, 12:23)

*Your words:* going data-driven means not interacting directly with the terminal strip, so we can render a 3D model of what it would look like. Would that discourage concept A somewhat, needing a different interface to support this way of working?

**Not a different window: a different weight inside it.**
- **The deciding is data.** Which terminals go on which block, and what each block is, is decided from the terminals in number order and the selector. That's concept D's table, which §4 left for later.
- **The placing is still drawing.** Sliding blocks along the rail, dimensioned gaps, brackets for each run, plates and partitions (10:11) need the rail at its scale, in 2D, to keep the drafting accurate (11:32).
- **The look is 3D,** drawn from the same data and read only, as V10 says. Nothing is edited in it.

So the window is **A, table first** (V27). It keeps A's place (P20), with its parts reweighted:

1. **Terminals, in number order:** a data grid down the left. Each row has the number, what it carries, its function, its wires (size, and how many a side), its jumper marks, and its block and level. Picking rows drives the selector (P18).
2. **The selector** beside it: the drill-down, with its marks (§5.4, §5.13).
3. **The rail** across the foot, drawn from the data: in 2D to place and dimension, with a *3D* tab to look at it.
4. **The fly-out** property grid, as before.

Build and Assign become one step when you build from the pick: the block is made with its terminals on it. Building blocks first, with nothing picked, stays for spares and for a rail built before the drawing. A spare block can carry a note of what it's provision for (*24 VAC*, *0 V*), shown on the rail, in the pack and on the bill (13:18). Finish stays as it is.

**The workflow, in your words (13:04):** select terminals, get suggested blocks, and pick one, which places it on the rail. The placed block has data properties that can be set, to pick the right block further.

**Jumpers in it (13:04 to 13:10).** The schematic drives jumpers (v0.9 E75, ruled 17 Dec 2026): a jumper is the drawing's, held once on its terminals, and added from Draft, or from the window, which writes it to the drawing (*Add jumper*). The window gives the drawing's jumpers as notices, so the designer can build blocks that support them:

1. **In the grid:** the *Jumper* column shows each jumper on its terminals (*0 V ↔ 16-22*). A terminal whose jumper isn't made yet has a *to place* chip.
2. **In the selector:** a notice above the stacks says what the jumper needs, when the pick touches one. For example: *16-22 is jumpered to 16-11 (0 V, block 2's lower level). To take it, 16-22 goes on the same level of a block like block 2, with only blocks like it between.*
3. **On each stack that takes it,** a hint says so (*takes the 0 V jumper: a tooth out over the spare*). There's no mark, and the order doesn't change (13:10).
4. **On the rail:** the jumper is solid over the blocks that take it, and dashed where it's still wanted, out to the caret.
5. **Check judges it** (V21), outside the window, and the bill names its positions.

On the example, the suggestion (*Fused, then Disconnect / Feed-through*) puts a one-level fuse block between 16-11 and 16-22, so the 0 V jumper can't pass. *Fused / spare, then Disconnect / Feed-through* takes it: 16-17 sits on a two-level block of the same body as block 2, with its lower level spare, and the jumper crosses it with a tooth out.

**The rail isn't a preview (13:04).** It's where blocks are placed:
- a click picks a block, a bracket or a run, and its property grid shows beside;
- a drag slides it along the rail;
- typing a gap's dimension sets the gap (10:11).

Only the *3D* tab is read-only.

**End brackets and end markers (13:04)** are the run's: click a bracket, or *Run* in the breadcrumb, and the run's property grid shows:
- each end's bracket (8 mm);
- the group marker on both, which is the strip's tag;
- the end plate at an open side;
- the markers' side;
- where the run starts, and the gap after it.

Finish completes each run (C3).

*Mock-up:* `v2-table.png` (12:55, and 13:04), on CP-02's X6 as the walk-through has it, with run 1 picked by its bracket and a second strip, X7, along the rail with its jumper.
- Three terminals are picked in the grid.
- The selector suggests the blocks the device before it has, and *Build 2 blocks* puts them at the caret.
- Block 2 is picked on the rail, with its property grid beside.
- The suggestion is ghosted on the rail, drawn with the same block drawing as everywhere else.

---

### 4.2 A loose strip (your 15:22 and 15:24) · V32, to rule

*Your words:* how are we wiring up this 3-way terminal? Feed in on 1-40, 1-40 and 1-42 out of the top, 1-40 jumpered to 1-46 or 3 looped into it: very messy and hard to make work generatively with Draft the data driver. The problem comes from rigidly marrying the strip and the drawing; it's too hard to put a complex physical layout into practice. Put the terminals in as freely as the designer likes, then drag and drop numbers onto them.

**V32, as put (15:24):** the drawing and the strip meet at the numbers only.
1. **The drawing says what exists and what's joined:** its terminal numbers, their wires and its jumpers. It gives the numbers to place, not the layout.
2. **The strip is built freely:** any blocks, in any order, from the tiles or by copying; spares and distribution blocks are just blocks. *Build from the pick* (V1's suggestion, numbers on) stays as the quick route for plain runs.
3. **Numbers are dragged onto blocks** from the grid, unplaced first: onto a level, which takes its clamps, or onto one clamp. Numbers of one potential can share a block, each on its own clamps (1-40 in and leg 1, 1-42 leg 2, on one 3-connection block), and a drawn jumper between them is made inside it.
4. **Check judges; the window doesn't:** a number not placed, two potentials on one level, a drawn jumper not made (J1 to J5), and number order going back on a strip, as a warning. Nothing is refused or moved by itself.
5. **v0.10's wire pack** lands each wire on the clamp its number was dropped on.

**It changes:** V31 (any order, onto clamps), V30's tee (numbers on clamps instead), R55 (a Check warning, not a rule), V1 (the quick route, not the only one).

**Your 15:36, which sharpens it:**
- *Designer first:* Ferrule is a force multiplier, a task accelerator. It has to feel really good and fluid, with each block's properties easy to adjust.
- *Dropping numbers:* every feed-through has 2 or more connections. Drop a boundary terminal's number on one, and one end is its field end and every other end at that potential is panel. Drop a panel number such as 1-40, and every connection takes its potential, so any other number at that potential can be dropped on the rest, in any order: C1 1-40, C2 1-42, C3 1-46, C4 1-48, as dragged. The designer can do whatever they want; this is their craft, and nothing checks it.
- *Jumpers are the strip's,* fed only to the wire pack: they have nothing to do with Draft. **Remove jumpers from Draft:** it goes against what Draft is for (missed when they went in, v0.9 E75).
- *Suggestions:* anything generated, a strip or a block, is never exotic, so it's buildable and never to order.

**V32, as revised at 15:36, ruled at 15:40 (ruling 21):**
1. **The drawing says what exists:** its numbers, their wires and potentials. Nothing of the strip is drawn on it, jumpers included.
2. **The strip is built freely,** each block's properties easy to set as you go. Generating (from the pick, or a whole strip) only ever proposes common blocks.
3. **Numbers are dropped onto connections.** The first number on a level sets its potential: a boundary terminal takes one end as field and the rest as panel. Any number at that potential can then be dropped on the rest, in any order.
4. **Jumpers are made in the window,** between blocks that can take them (J1 to J5 as the editor's physics: it offers only those that fit), and go to v0.10's wire pack.
5. **Nothing checks the arrangement:** no number order (R55 withdrawn), no warnings. The grid shows what's still unplaced.
6. **v0.10's wire pack** lands each wire on the connection its number was dropped on, and makes the jumpers.

**It turns round:** v0.9 E75 (*the schematic drives jumpers*) with E102, E104, E152 and E175 to E177, and Check's jumper finding; V21 (ruling 19); V30's tee (ruling 14); V31 (ruling 9); R55 (proposed at 11:34).

### 4.3 Your scratch ideas (16:20 to 16:22) · intents for the concept round

*Your words:* scratch ideas to help present the concepts. They aren't meant to drive them: our notes come first. They're for capturing thoughts or design intents not yet considered. Four pictures of strip editors, kept in chat only.

**Taken up, as they fit our rulings:**
- **A run of numbers dropped at once:** shift-pick numbers in the tray and drag them as a ribbon; they fill the following connections in the order picked. V31 already took a picked run; under V32 it fills in the order picked, not number order.
- **A block dragged from the palette onto the rail,** inserted where it's dropped, as well as a click adding it at the caret.
- **Drop feedback by the cursor:** *1-59 onto block 7 · C3*, and only targets that take it lit (V32: an empty block, or one at that potential).
- **A picked block's connections as drop targets in its properties,** with a side view of a stacked block, so a number goes on the right level and connection; a stacked block's levels as a small table (number, wire size, function).
- **A status bar:** the rail's length used of its whole, blocks, numbers placed of all, jumpers, markers. No validation in it: Check stays in its own window (10:55), and V32 checks nothing of the arrangement.
- **Which channel a jumper takes,** where a side has two, shown on the rail and in the pack (with V13).
- **Linked levels as a toggle** on a body that has them (ruling 20).

**Considered and left, by our rulings:** numbering generators and presets (the numbers are the drawing's: Draft drives); prices and cost totals (maker data, not guaranteed: 13:38); product codes in place of names (V19); validation in the window (10:55, V32); export to other CAD formats (not in scope).

**The concept round's two concepts (16:25),** on the rings of 15:22 and the lamps of 14:37:
- `v2-loose-a.png`, **A, rail first:** a palette of blocks across the top, clicked in at the caret or dragged onto the rail; the drawing's numbers down the left by potential; numbers dropped onto a block's connections on the rail, with only the targets that take them lit; the picked block's properties on the right; end plates, brackets and the partition drawn in by themselves; a status bar.
- `v2-loose-b.png`, **B, table first:** a row a block in rail order, a cell a connection, numbers typed or dropped, with grey rows for what goes in by itself; the rail live below; the same numbers list, properties and status bar.

**Taken at 16:33: B,** with every piece a row, the numbers in number order with potential chips, 🚫 where a block has no such connection, a worked-out *panel* dashed, and the WPF grid (`v2-loose-b2.png`).

**Jumpers in B, proposed (16:33), turned round at 16:48 (a column, not rows; a block can carry several):** ~~a jumper is a row of its own,~~ made by *+ Jumper* or by picking block rows and pressing *J*. Its row says its ways, the rows it spans, any tooth out, and its side and channel: before a fuse and after a disconnect's knife unless moved (V13). Each block it bridges shows its chip (*J1*) in a Jumper column, and the rail draws it in its channel. Only jumpers that fit are offered (J1 to J5). The bill names its positions, and v0.10's wire pack lists it. Nothing of it is on the drawing.

**Jumpers as lanes, your sketch (17:13), drawn into `v2-loose-b3.png`, taken at 17:23:** the Jumpers column draws each jumper as a lane down beside the rows it spans, as a branch graph does: a dot where it bridges, a ring where its tooth is out, and a plain line past a row on another level (a stacked block's other level). The chips go, as the lane says it all. Three changes from the sketch:
- **Every lane is the jumper's red,** as the rail draws it: blue and orange read as N and +V (the sketch has J2 blue on +V rows and J3 orange on 0 V).
- **A lane is reused down the strip where spans don't meet,** so the column stays two or three lanes wide on a strip of 100+, and each jumper is named at its head (*J1 · ch 1*) rather than in the header.
- **The lane is where a jumper is edited:** its end dragged to stretch or shorten it, as far as J1 to J5 allow (where it stops, the reason on hover); a dot clicked to take its tooth out or put it back; *J* on picked rows to make one; *Del* to take it off.
- It's drawn a row at a time, so it scrolls with a long table and follows a dragged row.

**The + menu's third choice, your 17:23, taken at 17:26:** besides a copy of the block above (↵) and a gap (G), **the strip's default** (D): a plain feed-through in the strip's family and size, beige, so a run goes back to plain after a special block without copying it and changing it back. The strip's default is set in its own properties, a plain feed-through until changed. The foot row's *Add a block* offers the same on its ▾. A submenu of the other common kinds (earth, disconnect, two levels) is left out: the grid makes any of them in one more step.

**Still to settle:** nothing; the concept round is ruled. *Settled since: a marker's text is the number alone (16:59); V8's offer is struck (17:01); V1's Check flag is kept (17:28); a stacked block is a row with a sub-row a level (17:29).*

## 5. What a block is decided by

*Your question, 11:04:* what's the first thing set up for a terminal? What is the top-layer decision: its size, its function or its clamp style? Your walk-through: 11-21 is 24 V, so a regular terminal; it's ELV, so 2.5 mm²; a feed-through, push-in. The next terminal is the 0 V for the same sensor, so make it double-stacked, the 24 V on top fused and the 0 V beneath. Then the signal next to it, push-in, 2.5 mm², disconnectable to test at commissioning.

### 5.1 What the catalogue says

- **There are two ways into the range.**
  - One way is ordered by connection first (snap-in, push-in, tension clamp, screw, stud), then by function.
  - The other is ordered by the job: power feed-in, power distribution, control voltage distribution, signal wiring, signal marshalling, building installation, transformer wiring, shielding and earthing.
  - The second is how you described your choices.
- **A block's function is per level, and built into its body.**
  - One-level bodies come by function: feed-through, disconnect, fuse, earth.
  - A stacked body names each level's function, upper first: feed-through over feed-through, disconnect over feed-through, disconnect over disconnect, feed-through over earth, a neutral disconnect over a feed-through; three levels, two feed-throughs over an earth.
- **A disconnect level is a switchable area.** It takes a disconnect lever, a fuse holder (5 × 20) or a component plug. So at 2.5 mm² push-in, **a fused level is a disconnect level with a fuse holder in it**, and the body is the same: 5.1 mm wide, 115 mm tall with two levels. This is v0.9 E78's rule (a fused terminal is the one that disconnects at its fuse), now in the body.
- **Width follows size.** At 2.5 mm² push-in, every function is 5.1 mm. The exceptions are a few bodies, such as a 4 mm² fuse block at 6.1 mm, and the rules of thumb's table holds them.
- **Height follows levels, and whether one is switchable.** About 55 to 59 mm for one level, 90 for two, 116 for three. Two levels with a switchable one are 115; a one-level fuse is 77.5.
- **The job-ordered range sells a device's terminals as one block.** Its sensor-actuator blocks put a sensor's supply, its 0 V, its signal and its earth together. That's your 11-21 pattern, made a product.
- **A run is one connection system and one size.** Jumpers fit only blocks of the same type and size at their pitch, markers are by pitch, and a change of profile needs a plate.

### 5.2 Your walk-through, on a real strip

CP-02's X6 has a meter like your sensor. Ferrule already knows what each terminal carries, from the drawing and Design:

| Terminal | Carries | Lands on |
|---|---|---|
| 16-6 | +24V, wire 7 | HP-01-FM-01:+ (heat pump 1 chilled water flow meter, its supply) |
| 16-9 | its 4–20 mA signal, A16-7 IO 1 | HP-01-FM-01:S |
| 16-11 | 0VDC, wire 8 | HP-01-FM-01:0V |

The order the decisions came in:

0. **What it carries.** This is given, not chosen: the drawing says it.
1. **Each level's function.** 16-6 is a supply out to field plant, so fused. 16-9 is a signal, so disconnect, to break the loop for a meter at commissioning. 16-11 is the 0 V, so feed-through. **This is the top decision, and it's yours** (11:24). It follows from what the terminal carries, so Ferrule can suggest it, never set it.
2. **Which terminals share a block: the levels.** Only consecutive numbers can, the lower number upper (R55, 11:34). So it's the drawing that decides what can be stacked: your 11-21 (24 V) and the next number (its 0 V) stack, as they're drawn one after the other. CP-02 draws FM-01's +24 V, then its signal, then its 0 V (16-6, 16-9, 16-11), so there the signal stacks over its 0 V (*Disconnect / Feed-through*), and the +24 V is a block of its own.
3. **Size and connection.** These are the strip's, the house's: 2.5 mm², push-in. They're set once for the strip and changed on a block only by exception, for a power circuit's bigger wire, say. Changing connection within a run is all but unknown: it ends the run's jumpers and markers, and needs a plate.

*Your worked example, 11:52:* 11-3 is 24 V, 11-6 its 0 V, 11-9 the signal, 11-12 an earth, which is the signal's screen (11:54).

- A block of two levels, fused upper (11-3) and a feed-through lower (11-6). **Yes, the upper level is first in the order, so the numbers stay consecutive (R55).** The makers name stacks upper first as well.
- Push-in, the strip's family.
- Then either:
  - a disconnect for 11-9 and an earth for 11-12, as two blocks; or
  - one block, the disconnect upper and the earth lower. That is a disconnect with an earth foot, the foot a clamp of its own, made in screw 4 mm² only (6.1 × 72.5 mm). With the strip push-in it's allowed and says *no common body* (§5.6).

So **size and clamp style aren't decisions made for each terminal**: they sit at the top of the data, but they're decided once. **The decision made for each terminal is its function, level by level.** The levels come from grouping, and the body follows from both.

*Mock-up:* `v2-walk.png`, your walk-through as two clicks on X6, in number order:

1. 16-6 picked in *To support*, then *Fused*: block 1.
2. 16-9 and 16-11, the next two numbers, picked, then *Disconnect / Feed-through*: block 2, 16-9 upper.
3. Block 2's grid open beside them.

### 5.3 The data, each fact once

| Held on | What | Starts as |
|---|---|---|
| **The strip** | connection, size, colour, which side its markers are on; its terminals stand in their numbers' order (R55) | the project's last strip's; a project's first strip asks (two picks, P14), as nothing is built in (R9) |
| **A run** | its rail, where it starts, its brackets (left, right), its group marker, its open side | brackets at both ends, its strip's name as the group marker, its open side closed (C3) |
| **A block** | its levels (1, 2 or 3); its size, connection and colour only where they differ from the strip's; a width typed for an exception; a part number, typed once for every block set up alike | 1 level; the rest its strip's |
| **A level** | its **function** (*Feed-through*, *Disconnect*, *Fused* or *Earth*) and its **terminal**, the strip's next number | the tile's function, or its terminal's own; what it carries gives a suggestion, shown, never set (§5.4) |

- **A level's function is its terminal's.** It's held once, on the terminal: Draft's *Type*, renamed *Function* (P11, the trade's word; V1). The level shows it and sets it, and Draft draws the terminal's symbol from it, as now. A spare level, with no terminal, holds its own.
- **A neutral** is a feed-through or a disconnect coloured blue, offered blue (C7).
- **A fused level** is a fused level and no more. Its fuse's size and light are left to procurement (18 Dec 2026).
- **Two points a level only**, by the 18 Dec ruling, so the 10:30 draft's *clamping points* (C1) goes.
- **Width, height and depth** come from the rules of thumb's table, by connection, size, levels and whether a level is switchable (§6.7). A width can be typed for an exception.

### 5.4 The selector

*Mock-ups:* `v2-walk.png` and `v2-build.png`. The left column, top to bottom, in the order things are decided:

1. **This strip**: connection, size, colour and markers' side, on four lines with *Change…*. It's the top of the data and set once, so it's shown as settings, not as filters to pass every time.
2. **To support**: the strip's terminals in number order (R55), a plant's tag and description heading each run of its terminals, each with what it carries (*+24V 7 · its supply*).
   - A terminal's function, once you've set it, is a solid badge.
   - Until then a **suggestion** is shown dashed, its reason on hover (*a supply out to field plant*). It's guidance only and changes nothing.
   - A terminal on a block says where it is (*✓ block 1, upper*); the next to place is lit.
   - *Fill from design rules…* sits at its head (below).
3. **Add a block**, by function, a click adding it at the caret:
   - The tiles are the common stacks (§5.6) for the strip's connection, each offering the sizes it comes in (V17):
   - **One level:** *Feed-through*, *Disconnect*, *Fused*, *Earth*.
   - **Two levels, upper first:**
     - push-in: *Feed-through / Feed-through*, *Neutral / Feed-through*, *Feed-through / Earth*, *Earth / Earth*, *Disconnect / Feed-through* (a signal and its 0 V), *Fused / Feed-through* (a supply and its 0 V), *Disconnect / Disconnect*, *Fused / Disconnect*, *Disconnect / Fused*, *Fused / Fused*;
     - screw: *Feed-through / Feed-through*, *Feed-through / Neutral*, *Feed-through / Earth*, *Earth / Earth*, *Disconnect / Feed-through*, *Fused / Feed-through*.
   - **Three levels** (push-in): *Feed-through ×3*, *Feed-through / Feed-through / Earth*, *Neutral / Feed-through / Earth*, *Earth ×3*.
   - **Plates and spares:** a partition plate, an end plate and a spare block.
   - **In this project:** the setups already used, with counts, to reuse a look in one click.
   - A *Find a block…* box over them.

**What the selector presents: small groups, drilling down from what's picked** (your 11:53; *mock-up:* `v2-select.png`, your 11:52 example):

1. **Nothing picked:** a count first, *Levels 1 · 2 · 3*. Under it, that count's stacks for the strip's family, the four most used shown and the rest in folds: *more*, *with an earth foot* and *no common body*.
2. **Terminals picked in *To support*:** the pick sets the count, two numbers for two levels. Its stacks follow, the one suggested by what they carry first and marked, the rest after, and a fold for *one level each* as separate blocks.
3. **Each stack** says where it's common (*push-in 2.5, 4 · screw 4*), so a stack the strip's family doesn't make says so before it's picked.
4. **The block made:** its fly-out drills down one click deeper each time. First its stack, then family and size (the strip's to start), then its body (an earth foot, linked levels, its figures), then each level.

**There are two ways to build, with one result:**

- **Terminals first** (your walk-through): pick the next terminals in *To support*, then click a tile. The block's made with them on it, the lower number upper. A pick always runs from the next number to place, so nothing is left behind (R55).
- **Blocks first** (10:28): click tiles to lay out plain blocks, then *Assign* walks them and puts each terminal on its level.

**Suggestions, and filling from design rules** (11:24: the designer's intent, suggested, never decided). The rules are kept in Panel's Rules of thumb, yours to change (V3). As drafted:

- a supply out to field plant (a plant's supply terminal on a supply's line): *Fused*;
- an analogue signal: *Disconnect*;
- an earth: *Earth*;
- anything else, a 0 V or N among them: *Feed-through*;
- a device's supply and its 0 V: stacked, the supply upper.

A digital input's contact is suggested *Feed-through*.

- **Suggestions** are shown beside the terminals and never applied by themselves.
- **Fill from design rules…** is the one way Ferrule builds from them, and only when you ask.
  - It works on the terminals picked in *To support*, or on every one not yet on a block.
  - It shows a preview first: each block it would make, a line with its terminals and functions, each ticked to take or not, as Design's *Suggest* does (E298).
  - Nothing changes until *Take*, and taking it is one undo.

### 5.5 The block's own diagram (your pictures, 11:22 and 11:29)

Your numbered picture of 11:29 (`mockups\ref-stacked-fused-block-not-for-repo.png`) maps a block onto its circuit symbol, feature by feature. The sweep (§5.6) found which body it is: the **screw** fuse-over-feed-through, 4 mm² (6.1 × 95.5 mm), whose symbol matches yours point for point. *At 11:35 I took it for the push-in 4 mm² body, wrongly: that one has a plug-in point after the fuse as well.*

| # | On the block | In the symbol | What it is |
|---|---|---|---|
| 1 | the lower step's left | ○ | the lower level's left clamp |
| 2 | beside it, on the lower step | Y Y | the lower level's two jumper slots |
| 3 | the upper step's left | ○ | the upper level's left clamp |
| 4 | the middle of the body, under the switchable area | Y | a third slot on the lower level, in the middle |
| 5 | the upper step, left of the switchable area | Y Y | the upper level's two jumper slots |
| 6 | under the fuse holder | the two broken uprights | the switchable area: its contacts, which the insert bridges |
| 7 | the fuse holder | the fuse | the insert: a fuse here, a lever or a plug otherwise |
| 8, 9 | the holder's top corners | Y, Y | test sockets, either side of the fuse |
| 10 | the upper step's right | ○ | the upper level's right clamp |
| 11 | the lower step's right | ○ | the lower level's right clamp |

*Corrected from my reading of 11:22, which took 8 and 9 for the sockets the holder plugs into: it plugs into 6.* The symbol draws a jumper slot and a test socket with the same Y, so 4 is most likely a slot, as 2 and 5 are.

What it settles:

- **The model holds.** A level is two clamps: 1 and 11 for the lower level, 3 and 10 for the upper. The fuse (6, 7) belongs to the upper level.
- **In this body both levels' jumper slots (5, 2 and 4) are before the fuse only.** So a jumper commons the side before the fuse, never the side after it. With that side to the panel, a run of these is a distribution: +24 V and 0 V jumpered along the panel side, each block a fused feed to one field device (10 and 11). CP-02's FM-01 and FM-02 could be such a run.
- **It isn't so in every body** (§5.6): the push-in 2.5 mm² stacked disconnects have two each side; a screw 2.5 mm² disconnect has one, after its knife. So a jumper on a switchable level has a side, and **V13** says how it's set.
- **The lower level is a plain feed-through.** Its bar runs under the switchable area, and it can be jumpered at its left (2) or in its middle (4).
- **A fused level carries its own test sockets (8, 9),** so it's tested without pulling the fuse. Nothing for V2 to draw: testing is the commissioner's, not the drawing's.

### 5.6 The sweep, done (your idea of 11:30, run at 11:40)

*Your words, 11:30:* sweep the catalogue for push-in and screw terminals only; every terminal has these drawings, so from them we could assess and compute all the combinations possible. *And 11:46:* it reads as family or body, conductor size, then each level's terminal type, as in a maker's code for a three-level push-in 2.5 mm² feed-through / feed-through / earth block (the reference file has it).

**What was read:**

- 576 product columns on the push-in pages, the screw pages and the job-ordered range's push-in and screw blocks: 508 blocks with figures, in 295 bodies.
- 47 bodies are within your 18 Dec scope. Each one's circuit symbol was cut out at 300 dpi and read with your 1 to 11 key.
- The maker's table, by name, is in `ref-terminals-catalogue-not-for-repo.md`; what follows is generic (R45).

**The name is the hierarchy** (your 11:46). A block is named by its body (its connection and how many levels), its size, then each level's type, upper first. That is §5.3's data, strip, block and level. Two catches from the symbols:

- **A trailing earth is a level or a foot.** On a three-level block it's the lowest level. On some two-level blocks it's an earth clamp at the foot, the two levels still a disconnect and a feed-through.
- **A fused level is often an insert, not a body.** A push-in 2.5 mm² disconnect level takes a lever, a fuse holder or a component plug, so a fused level there is a disconnect body with a fuse holder in it.

**The common stacks,** upper first, each with its sizes in mm² and its size in mm at 2.5 mm² unless said:

| Stack | Push-in | Screw |
|---|---|---|
| Feed-through | 1.5 to 16 · 5.1 × 55 | 2.5 to 240 · 5.1 × 60 |
| Earth | 1.5 to 16 · 5.1 × 55 | 2.5 to 120 · 5.1 × 60 |
| Disconnect | 1.5 to 4 · 5.1 × 77.5 | 2.5, 4 · 5.1 × 60; 4 · 6.1 × 60 |
| Fused | 2.5 · 5.1 × 77.5; 4 · 6.1 × 74; 6 · 8 × 83 | 2.5 · 5.1 × 60 (a disconnect with a fuse); 4, 6 · 8 × 51; 4 · 6.1 × 60 |
| Feed-through / Feed-through | 1.5 to 4 · 5.1 × 90 | 2.5, 10 · 5.1 × 69.5; 4 · 6.1 × 95.5 |
| Neutral / Feed-through | 2.5, 4 · 5.1 × 90 | |
| Feed-through / Neutral | | 10 · 9.9 × 85 |
| Feed-through / Earth | 1.5 to 4 · 5.1 × 90 | 2.5, 10 · 5.1 × 69.5 |
| Earth / Earth, linked | 1.5 to 4 · 5.1 × 90 | 2.5, 10 · 5.1 × 69.5 |
| Disconnect / Feed-through | 2.5 · 5.1 × 115; 4 · 6.1 × 126.5 | 2.5 · 5.1 × 72.5; 4 · 6.1 × 95.5 |
| Fused / Feed-through | 2.5 · 5.1 × 115, a fuse holder in the disconnect level; 4 · 6.1 × 126.5 | 4 · 6.1 × 95.5 |
| Disconnect / Disconnect | 2.5 · 5.1 × 115 | |
| Fused / Disconnect, Disconnect / Fused, Fused / Fused | 2.5 · 5.1 × 115, fuse holders in a disconnect / disconnect body | |
| Feed-through / Feed-through / Feed-through | 1.5, 2.5 · 5.1 × 116 | |
| Feed-through / Feed-through / Earth | 1.5, 2.5 · 5.1 × 116 | |
| Neutral / Feed-through / Earth | 2.5 · 5.1 × 116 | |
| Earth / Earth / Earth, linked | 1.5, 2.5 · 5.1 × 116 | |
| *An earth foot* on Disconnect / Feed-through or Fused / Feed-through | 4 · 6.1 × 126.5 | 2.5 · 5.1 × 80.5; 4 · 6.1 × 106.5 |

**What's made, of the 155 stacks** (one to three levels, each of five types): 23 in all, an earth foot counted as the lowest level as it's a clamp of its own (11:54). Push-in makes 20 and screw 15. Screw alone makes *Disconnect / Earth foot*, *Fused / Earth foot* and *Feed-through / Neutral*; push-in alone makes the stacked switchables, *Neutral / Feed-through* and the three plain levels. The patterns:

- **A switchable level is the upper one,** but where both levels are switchable (push-in, 2.5 mm²). So E103's rule held for most bodies; your ruling of 09:57 is right that it isn't absolute.
- **Earth is always the lowest level,** or every level, linked.
- **Three terminals a block:** push-in's three-level bodies (1.5 and 2.5 mm², plain levels over plain or earth), and two-level bodies with an earth foot, in either family (4 mm², and screw 2.5 mm²).
- **A neutral is the upper level in push-in, the lower in screw,** and in 2.5 to 10 mm² only.
- **A fused stack is 4 mm² as a body of its own,** or push-in 2.5 mm² as an insert.

**Where jumpers go: plug-in points by side, read from the symbols.** A symbol draws a jumper slot and a test socket with the same Y, so these are places a jumper or a test plug can go:

| Bodies | Plug-in points |
|---|---|
| Plain levels | in their middle: three on a one-level block, fewer on stacked levels |
| Push-in one-level disconnect and fuse | three before the switch, one after |
| Push-in 2.5 mm² stacked disconnects | two each side, each level |
| Push-in 4 mm² stacked | two or three before, one after |
| Screw 4 mm² (your picture) | before only |
| Screw 2.5 mm² | one after a one-level disconnect, none on a stacked disconnect level |
| Screw earth and fuse blocks | none |

So **V13:** a jumper on a switchable level has a side, before or after its switch. Ferrule suggests *before* (the supply side), and hints where no common body has a slot on the side picked.

**Figures, as the rules of thumb will hold them:**

| Size | Width |
|---|---|
| 2.5 mm² | 5.1 mm |
| 4 mm² | 6.1 mm |
| 6 mm² | 8.1 mm (screw 7.9) |
| 10 mm² | 10 mm (screw 9.9) |
| 16 mm² | 12 mm |
| 35 mm² | 16 mm |

What each size takes, by kind of wire, is in §5.11. The exceptions are a few switchable and fuse bodies, which the stacks table holds.

| Levels | Height, mm |
|---|---|
| One | 55 to 60; 77.5 with a switch |
| Two | 69.5 to 90; 115 to 126.5 with a switch |
| Three | 116 |

**What V2 takes from it:**

- **The tiles** are the common stacks for the strip's connection (push-in's 20, screw's 15), each offering the sizes it comes in, in the small groups of §5.4.
- **A block set to a stack nobody makes,** a fused level under a plain one, say, says so: *no common body: its figures are estimated*. It's a suggestion only, never a refusal, as configuration per block isn't to be restricted (10:11).
- **The rules of thumb** take the figures by stack, size and connection; a width is still typed for an exception.
- **The bill** names a block by its stack and size, in plain words (§5.9), with its part number typed once for every block set up alike.
- **3D, the pack and layouts** draw each block from its stack's figures and plug-in points (TS13).

### 5.8 The hierarchy, settled (your words, 11:50)

*Your words:* choose a family of terminal, choose a size, choose a count, choose features for each of the 1 to n. *And another case,* a maker's code for a tension-clamp earth block (the reference file has it). It reads as earth, 4 mm², a compact second-generation body, and four connections, two each side. *Checked:* the catalogue gives it as 6.1 × 75 mm, against 104.5 mm for the original body, so the generation mark means the more compact body.

| | Choose | Held on | Starts as |
|---|---|---|---|
| 1 | **Family:** the connection and the range | the strip, set once | the project's |
| 2 | **Size** | the strip; a block only by exception | the strip's |
| 3 | **Count:** how many levels, 1 to 3 | the block | 1, or the tile's |
| 4 | **Features of each level:** its type (feed-through, neutral, disconnect, fused, earth) and its terminal | the level | the tile's; a suggestion from what its terminal carries |

**The body's own extras,** shown in its name but not choices of their own:

- **An earth foot** (*DT-FT-PE* on a two-level body). It's a feature of the body, not a level: offered on the stacks that have it (§5.6).
- **Linked levels** (*VL*, and earth over earth). Its levels are joined inside, one potential on both: **V18**.
  - *How common (your question, 15:00, as you've never seen one):* 14 of the 556 swept products link feed-through levels, and 9 are earth over earth. The two-level 3-connection body, linked or not, is exotic already (V30). Its end plate is common in grey, but takes 12 weeks in blue (your 15:46, correcting 15:06). The plain two-level linked body isn't exotic by the criterion, though one dealer has it on back order. A single level with 3 or 4 connections (V30), or a jumper, does the same job and is what the suggestion favours (13:18).
  - *How it's used (your 15:08):* not as two terminals, one a level, each 1 in and 1 out, but as one point of distribution, 1 in and 5 out. So it doesn't work in levels.
  - *A 3-connection level is used the same way (your 15:11):* wire 4 in on one clamp, and out on two to a door's 24 V ring, legs 1 and 2. Ruling 14 already says how that looks: one terminal, one number, three clamps; the drawing keeps its tee; the window shows *3 connections, two on field*; v0.10's wire pack lands each leg in its own clamp. What clamp a leg takes is wiring, as a loop is (14:37). A linked body fits the same model, one terminal across its levels with its clamps as its connections, so the drawing needn't learn anything for it: corrected from 15:08.
  - **To rule (ruling 20): linked feed-through bodies go out of scope,** as 1.5 mm² did, for rarity and cost only. Distribution is done with 3- and 4-connection levels and jumpers, which the drawing already shows. Earth over earth stays: each level is an earth terminal of its own, and the rail joins them anyway.
- **Connections a level** (*/4AN*, *3C*, *4C*): 2, 3 or 4 since ruling 14 (V30, 13:46), which turned round your ruling of 18 Dec 2026; a 3-connection level says which side has two (*Two on* Field or Panel).
- **Generation or profile** (*-2*, a lower line or a compact one): it changes the figures, not what the block does. The rules of thumb hold the common figures, and a width or a part number is typed for an exception.

The data nests from the top: family, size, count, features. But family and size are the strip's, set once. So the decisions made block by block are the bottom two, features first, which is your walk-through of 11:04 (§5.2).

### 5.9 Generic names, to source from any maker (your words, 11:54 and 11:55)

*Your words:* we'd need to generate basic, generic names for these components so they can be easily sourced. We won't use your example of 11:50, as it's a vendor code (the reference file has it). *Then:* generate the terms for the two terminals I've just mentioned, and I'll see if I can source them easily.

A block is named by its hierarchy (§5.8), in the trade's plain words:

1. what it is;
2. its connection;
3. its size;
4. its levels, with each level's function, upper first.

That is what a wholesaler matches in any maker's range, by its functional type, as you ruled on 18 Dec 2026.

**Width and colour are left out of the name.**
- **Width:** makers' pitches differ by a tenth at one size (5.1 or 5.2 mm at 2.5 mm²), and the layout's width is a rule of thumb (§6.7).
- **Colour:** it's named only where it means something: blue, green-yellow, or one the strip sets.

**The bill names what a block does, never how one maker builds it** (your words, 12:27). One maker makes a fused level at 2.5 mm² push-in as a disconnect body with a fuse plug in it, and at 4 mm² as a body of its own; another maker may do either. That's the maker's business, and procurement's. The bill says *fuse / feed-through*, and the fuse's rating stays procurement's (18 Dec 2026).

| Thing | Its generic name |
|---|---|
| A block | *Terminal block, push-in, 2.5 mm², double-level: fuse / feed-through* |
| The same, short, where room is tight | *PI 2.5 · FU/FT* |
| A disconnect with an earth foot | *Terminal block, push-in, 2.5 mm², disconnect, with PE foot* |
| End bracket | *End bracket, 8 mm, with group marker* |
| End plate | *End plate, for push-in 2.5 mm² double-level terminal blocks* |
| Partition plate | *Partition plate, for push-in 2.5 mm² terminal blocks* |
| Jumper | *Jumper, 10-way, for push-in 2.5 mm² terminal blocks* |
| Marker | *Marker strip, for 2.5 mm² terminal blocks* |

The short form's parts, upper level first:

| Part | Codes |
|---|---|
| Connection | *PI* push-in, *SC* screw |
| Size | in mm² |
| Each level | *FT*, *N*, *DT*, *FU*, *PE*; *+PE* an earth foot; *=* linked levels |
| Colour, where it's named | *BU*, *GNYE*, *OG*, or the strip's |

**Your test (11:55): the two blocks of the worked example** (§5.2):

| Terminals | The name | In the range swept |
|---|---|---|
| 11-3, 11-6 | *Terminal block, push-in, 2.5 mm², double-level: fuse / feed-through* | Two parts: *…double-level: disconnect / feed-through*, and the fuse plug. |
| 11-9, 11-12 | *Terminal block, push-in, 2.5 mm², disconnect, with PE foot* | Made in screw only: *Terminal block, screw, 4 mm², disconnect, with PE foot*. Push-in's nearest is a 4 mm² double-level disconnect / feed-through with PE foot, which has three terminals. |

**The trade's other words**, for a search that misses:

| In the name | Also called |
|---|---|
| double-level | *two-tier*, *double-deck* |
| disconnect | *knife disconnect*, *isolating*, *test-disconnect* |
| PE foot | *PE connection*, *earth foot* |
| push-in | *spring* |
| fuse plug | *plug-in fuse holder* |

*Your result (12:16):* the first wasn't really sourceable as one block, which led to §5.12.

**The second round (13:46), common parts only.** You tested these at 14:04, and all of them found the right part:
1. Terminal block, push-in, 2.5 mm², feed-through
2. Terminal block, push-in, 2.5 mm², feed-through, blue
3. Terminal block, push-in, 2.5 mm², earth (PE)
4. Terminal block, push-in, 2.5 mm², disconnect
5. Terminal block, screw, 4 mm², fuse, 5 × 20 mm
6. Terminal block, push-in, 2.5 mm², 4 connections, feed-through
7. Terminal block, push-in, 2.5 mm², double-level: feed-through / feed-through
8. End bracket
9. End plate, for 2.5 mm² push-in terminal blocks
10. Jumper, 10-way, for 2.5 mm² push-in terminal blocks
11. Marker strip, for 2.5 mm² terminal blocks

*35 mm DIN rail* is dropped from every name. *2.5 mm²* is kept, as it searched best. Fuse blocks are found at 4 mm²: they're rarely made down to 2.5 (V22).

No maker's name or code is in Ferrule (R45). A project's own part number, typed once for every block set up alike (TS2), is the project's data. It's shown beside the generic name, never in place of it. The fuse's rating and light stay procurement's (18 Dec 2026). **V19.**

### 5.10 Jumpers drawn on the schematic (your words, 11:56)

*Your words:* good concept. A suggested and drilled-down list based on the selection is good. Logic for if jumpers are drawn on the schematic as well, we'll need.

**One jumper, wherever it's drawn.**
- Since v0.9 E75, a jumper is held once, on the drawing's terminals it goes across (R6). E104 marks it on the schematic, on the block's panel-side edge.
- In V2 it's drawn from either side, on the schematic or in the window's channel (TS10), and it's the same jumper: neither side copies it.
- So a jumper can be on the drawing before any block is built, and the selector reads it.

**What a jumper needs of the blocks under it:** 0.9's rules, and the sweep.

| | It needs | From |
|---|---|---|
| J1 | its terminals on the same level of their blocks | v0.9 E102 |
| J2 | its blocks, and any between, of one form factor, so the jumper channels line up: in practice, the same number of levels (your 14:58) | v0.9 E175 |
| J3 | one body, size and connection along it, with no end plate between: a jumper fits one profile at one pitch | §5.1 |
| J4 | no earth level: the rail joins earths | v0.9 E102 |
| J5 | on a switchable level, the side it's drawn: the panel side, before the switch, as a rule of thumb rather than one maker's slots | V13 |
| ~~J6~~ | ~~its terminals consecutive in number order, or one between at most~~. **Struck (12:54):** teeth out are fine, so how far a jumper skips is limited only by J1 to J5, and by TS10's share of teeth out. | your words, 12:20 and 12:54 |

**What V2 does with a drawn jumper (12:42): the window shows it, and Check judges it.**

1. **To support shows it:** a bracket from each jumpered terminal to the others on its jumper.
2. **The rail draws it as drawn,** in its level's channel, with the same block drawing as everywhere else (*mock-up:* `v2-select.png`, band 5).
3. **The rules are held once,** in the jumper code: J1 to J5 below.
   - Draft reads them, to offer only jumpers that can be made, as it does today (v0.9 E102, E175).
   - Check reads them, to report any drawn jumper the blocks can't make, with *Show* into the window (§8).
   - The selector doesn't rank stacks by them, and the window doesn't judge them (10:55).
4. **Nothing is changed by itself.** The designer changes the blocks, renumbers on the drawing, or takes the jumper off and wires it.
5. **The other way round,** Finish offers a jumper where wires run between neighbours on the same level (§6.4). If it's taken, it's drawn on the schematic too.

**On an example** (*mock-up:* `v2-select.png`, band 5): a supply to TT-05 and TT-06, numbered supply first. +24 V is on 11-3 and 11-9, and 0 V on 11-6 and 11-12, jumpered on the drawing 11-3 to 11-9 and 11-6 to 11-12. Each skips one, the other level.

- The window shows both jumpers on the rail, each in its level's channel, before the fuse.
- The selector suggests by what the terminals carry, plain before exotic (V24), so for 11-3 and 11-6 it suggests *Fused, then Feed-through*.
- If that's taken, a feed-through stands between the fuse blocks, so neither jumper can be made (J3). Check reports both, and the designer chooses: the stacked block (exotic), a renumber, or wires.
- *Corrected at 12:20, and revisited at 12:54:* the draft before had TT-06's supply jumpered from TT-05's, 11-3 to 11-15, across the signal and the screen between.
  - With J6 struck, that isn't invalid on the drawing.
  - It's made if every block between is the same body as the fused ones, with teeth out over the others (J3).
  - With each device's own blocks between, as in your example, it isn't made, and Check says so.

**Breaking teeth out (your question, 12:42).** It's a supported way to skip a terminal, but not one to use freely (the reference file has the sources):
- one maker sells a tool to cut individual contact tabs off, for bridges that aren't adjacent;
- ready-made bridges with a set pin pattern exist, such as a 4-way with pins at 1 and 4 only;
- one maker's installation note for hazardous areas says manually cut cross-connections shall not be used.

*Your find (12:54):* a thread on a tool for removing individual pieces of plug-in jumpers shows it's somewhat common, so J6 is struck. The bill names each jumper with the positions it bridges (*Jumper, 3-way, positions 1 and 3*). The builder breaks out the rest, or buys the jumper ready made. The note for hazardous areas still stands where it applies.

### 5.11 Sizes, and the wires each takes (your words, 12:01)

*Your words:* I think we'd want to support up to 16 mm², or 25 mm² probably, looking at a maximum of 100 A out of a pan assembly's breaker, for example. That would then want boundary terminals, so they'd need to be supported up to 25 mm² if used in this manner. I think I've seen 35 mm² hex-head terminals which were still screw type. Anything significant would go straight to a breaker and out. *And:* did you cross-check info like conductor sizing on the sweep, to generate a supported cross-reference of options?

**What the sweep had checked, and what it hadn't.**
- **It took** each body's size from its name, its width, height and depth, and its rated current with the largest wire it takes.
- **It didn't take** the clamping ranges by kind of wire.
- **Those are now read** for all 667 products (12:05), and they change the answer.

**The cross-reference, by size.** This is the plain feed-through; earth blocks are the same widths and take the same wires. *Wire* is the largest that fits, given as solid / stranded / flexible / **ferruled**, push-in first, then screw.

| Size | Push-in | Screw | Wire, mm² | Stacks made |
|---|---|---|---|---|
| 1.5 mm² | *out of scope (ruling 16, 14:16)* | | | |
| 2.5 mm² | 5.1 mm, 24 A | 5.1 mm, 32 A | 2.5 / 4 / 4 / **2.5**; 4 / 4 / 4 / **2.5** | push-in: up to three levels, a switchable level upper or on both; screw: two levels, a disconnect over a feed-through, an earth foot |
| 4 mm² | 6.1 mm, 32 A | 6.1 mm, 41 A | 4 / 6 / 6 / **4**; 6 / 6 / 6 / **4** | two levels, a switchable upper, an earth foot; the fuse part of the body |
| 6 mm² | 8.1 mm, 41 A | 7.9 mm, 57 A | 6 / 6 / 10 / **6**; 10 / 10 / 10 / **6** | one level, and a fuse block (6.3 × 32 mm) |
| 10 mm² | 10 mm, 57 A | 9.9 mm, 76 A | 10 / 16 / 16 / **10**; 16 / 16 / 16 / **16** | push-in: one level; screw: two plain levels |
| 16 mm² | 12 mm, 76 A | 11.9 mm, 101 A | 16 / 25 / 25 / **16**; 16 / 25 / 25 / **16** | one level |
| 35 mm² | 16 mm, 125 A | 16 mm, 150 A | 16 / 35 / 35 / **35**; 16 / 50 / 35 / **35** | one level |

**What it shows:**

- **A block's size is the largest ferruled wire it takes,** at every size from 2.5 to 35 mm². Bare stranded or flexible wire goes a size up: a 2.5 takes 4, and a 16 takes 25.
- **Checked across the range at 2.5 mm² (14:19):** every block in scope takes 2.5 ferruled. Another maker's 2.5 push-in agrees: ferruled to 2.5, bare to 4 (14:20). So the marked size is the ferruled size.
- **One block in scope differs from that:** the 10 mm² screw takes 16 ferruled, which errs safe. (The 1.5 mm² push-in, which takes only 1, is out of scope: ruling 16.)
- **The smallest wire rises too:** the push-in 16 and 35 take stranded wire from 10 mm² only.
- **There's no 25 mm² block in either family.**
  - Bare, a 25 mm² wire fits a 16 block: 76 A push-in, 101 A screw.
  - Ferruled, it needs a 35 block: 125 A push-in, 150 A screw, 16 mm wide.
- **So your 100 A boundary from a pan assembly's breaker** takes 35 mm² blocks, push-in or screw, with a 35 mm² earth block: each 16 mm wide.
- **At 16 and 35 mm² there's one level only:** feed-through and earth, with a neutral being the feed-through in blue. There's no disconnect, and no fuse: the range's one 25 mm² fuse block is 32 A.
- **Above 35 mm²**, as you said, the wire goes straight to the breaker. **V22, V23.**

**Quoted by the ferruled wire (12:18).** Every class 5 conductor in the panel, every tri-rated one, is ferruled. So the ferruled column is the one that counts:
- The selector and the fly-out show a size with what it takes ferruled: *2.5 mm² · takes 2.5 ferruled*.
- V23 always reads the ferruled column, and the strip setting for bare wire ends goes.
- If a wire landing on a block is bigger ferruled than the block takes, the block is *discouraged* (§5.13), and it says so.
- **Class 2 (your 14:48).** A class 2 (stranded) wire goes into push-in unferruled and needs no end treatment, though ferruling below 6 mm² is good practice. It takes the stranded figure, a size up. Tri-rated stays class 5 at every size (makers' data sheets run class 5 from 1.5 to 95 mm²), so the ferruled reading holds for panel wiring. A bigger block is always fine, as a 2.5 is for 0.5 mm² signal wires; sizing down for a class 2 wire is the designer's (V23).
- **A builder note, in the wire pack (your 14:52):** where the designer keeps a block sized below a wire's ferruled figure, v0.10's wire pack says so on that wire, as the builder would ferrule it from habit: *don't ferrule: the block takes 25 mm² only unferruled*. It's worked out from the wire's size and the block's, so V2 holds nothing more for it. *Ruled at 14:53, with ruling 17.*

**Twin ferrules (12:18; checked against two makers' data at 14:20, the sources in the reference file).** You can't take a 1 mm² twin out of a push-in 2.5 block, which is one reason to discourage push-in:
- a 2.5 mm² push-in block takes twins to 0.75 mm² from one maker (its fuse block's sheet too, 14:24), and to 0.5 only from the other;
- a 2.5 mm² screw block takes twins to 1.5;
- a 4 mm² block, push-in or screw, takes twins to 1.5.

So a twin of 1 mm² conductors needs a 2.5 screw block or a 4 mm² block.
- **The drawing never lands two wires on one side of a terminal** (12:42). Where wires loop is the wire pack's, v0.10's.
- ~~**So V2 only hints, from the sizes.** Where a terminal's circuit is bigger than its block's twin range, the fly-out and the stack say *no room to loop*.~~ *Struck by ruling 18 (14:45): see below.*
- ~~**The setup feeds the wire pack.** Each block keeps, as data, the largest ferruled wire and the largest twin it takes.~~ *Struck by ruling 18: no twin figures are held.*
- A strip set to push-in says once, in its settings, what push-in can't take. **V25.**

**Where a loop lands isn't known (your 14:37).** Ferrule can't tell which terminal ends up with two wires without routing, and V2 doesn't route.
- A rail is a drafting device: it says which ends share a potential, not who feeds whom. Drawing the loops out instead is poor drafting, which is why rails exist.
- Where the second wire lands is the builder's call, or v0.10's wire pack's. Your sketch shows it: with the contacts between the L rail and 1-23 and 1-31, the L loop lands on the contacts' inputs. On the strip, it's the N side, 1-24 and 1-33, that shares a rail, and the loop can land on either of them or go back to the breaker.
- **So the per-terminal *no room to loop* hint goes,** and no loop is assumed anywhere.
- **In its place (your 14:44, rethinking your 14:42): a (?) hint against every push-in block,** succinct and size-agnostic. It sits in the selector's stacks, in the placed block's fly-out and by the strip's push-in setting: *Push-in: twin ferrules fit far smaller wires than the block's size; a 2.5 may take only 2 × 0.5 mm².*
  - No twin figures are held, so nothing differs by maker or size.
  - The designer accounts for it: switches connection, sizes up, draws a jumper, or uses a block with two clamps on a side (V30).
  - For v0.10: the wire pack can tell the builder the same. **Ruled at 14:45 (ruling 18).**

### 5.12 Common and exotic (your test, 12:16)

*Your words:*
- Searching the maker's catalogue, the fuse / feed-through you found was the 4 mm² one, which appears to be the right terminal. You can't find it available anywhere, unless ordered direct.
- Suppliers have it to order only, in packs of 50. That's what you'd call an *exotic* terminal.
- So the single-level screw fuse block is the only common option you've seen on site.
- A single-level push-in disconnect doesn't appear exotic: it's stocked.
- Could we find a criterion to mark certain terminals as *exotic*, and try to discourage their use?

**What's stocked.** These are your finds, and a check of a few UK and European distributors at 12:20; the codes, the sources and the prices are in the reference file.

| Block | Stock |
|---|---|
| a single-level push-in disconnect, 2.5 mm² | stocked |
| a single-level screw fuse block, 4 mm² | stocked |
| a plain double-level push-in, 2.5 mm² | stocked |
| a plain three-level push-in, 2.5 mm² | stocked |
| a double-level push-in disconnect / feed-through, 2.5 mm² | to order |
| the fuse plug that makes it fused | to order |
| a double-level push-in fuse / feed-through, 4 mm² | to order |

**The pattern.** A block isn't exotic because of its size or its number of levels. It's exotic when **a fuse or a disconnect shares its body with another terminal**.
- Single-level switchable blocks, and plain stacks of two or three levels, are stocked.
- A stacked switchable block is dearer, and to order.

**The criterion (V24):** a block is *exotic* where a fused or disconnect level shares its body with another terminal. That covers a switchable level stacked with any other, and a switchable level with an earth foot.

**Colour counts too (your 15:46, correcting 15:06; ruled with V18 at 15:47, ruling 20):** a colour other than a stack's common ones makes it *exotic*, and its end plates with it, as an end plate takes the colour of the block it's next to. The notice comes up only once the colour is changed from the standard, with its reason on hover: *blue is usually to order on this body*. ~~The rules of thumb hold each stack's common colours: the standard grey for every stack, and blue on a one-level feed-through, as neutrals use (C7).~~ *Any colour but the standard beige is exotic (ruling 25, 15:54).* The two-level 3-connection body's end plate is stocked in grey and 12 weeks in blue.
- Everything else in scope is common: single levels of every function, plain stacks, and the 16 and 35 mm² singles.
- *No common body* stays as it is: a stack that isn't made at all.

**What V2 does with it** (suggest, never decide: 11:24):

1. **The stack says so:** *exotic: usually to order*, on its tile and in the fly-out, as *no common body* is said.
2. **Suggestions prefer common blocks,** and the stacked ones are offered after, marked.
   - For 11-3 and 11-6: *Fused*, then *Feed-through*. These are two single-level blocks, still consecutive (R55).
   - For 11-9 and 11-12: *Disconnect*, then *Earth*.
3. **Nothing is refused.** An exotic block is the designer's to pick (10:11).
4. ~~**The bill and the pack's pick list mark it** *to order*, so procurement sees it first.~~ *Struck at 13:38:* we don't present what we can't guarantee.
5. **Finish offers to split** each exotic block into common single-level blocks, showing the rail it costs.
   - Each fused / feed-through becomes a fuse block and a feed-through, and the numbers are unchanged.
   - The offer is taken or left, as one undo.
6. ~~**The tier is the house's**~~. *Struck at 13:38:* even in stock, an exotic block carries its price, so the criterion alone decides.

**The lever-less body (your find, 12:24 to 12:27)** is one maker's way of making a fused level: its disconnect bodies also come without the lever, ready for a fuse plug. It's noted here for information only. *Your words:* it's quite vendor-specific, and our system needs to remain agnostic.

**One maker's breadth, and staying agnostic (your words, 12:27).** The maker is a double-edged sword. Its catalogue means we can support all manner of options, but it supports a lot more than other makers, so it's a little conflicting. V2 holds both sides like this:
- **What can exist** comes from the sweep: the stacks, their figures and the wires they take, as rules of thumb (§5.6, §5.11). It's the widest range, so a block can be drawn whatever's picked.
- **What's common** is narrower, and it's the trade's, not one maker's.
  - The tiers (V24) start from what any maker stocks as a standard line.
  - A stack that only one range makes starts as exotic, and the house can raise one it stocks.
- **What's built in is function and figure only** (R45): no maker's body, insert or code. How a maker builds a block is procurement's.
- **Per-body detail stays a rule of thumb:** a jumper on a switchable level goes on the supply side, before the switch (V13, J5), not by one maker's slot positions.

**A consequence, through the jumpers (§5.10).** A run of single-level fuse blocks can be jumpered on their supply side only where they stand together (J3). With each device's terminals kept together, the run of fuse blocks is broken by the feed-throughs between them. Where a drawn jumper is affected, the suggestion says so.

### 5.13 Three marks: suggested, exotic, discouraged (your words, 12:21)

*Your words:* so we have *suggested*, *exotic* and *discouraged*, as potential ideas to take into account when selecting terminals?

Yes. Each stack the selector offers carries up to three marks, beside one plain fact:

| Mark | What it says | Set by |
|---|---|---|
| **Suggested** | the one to start from, one at a time | what the terminals carry (V1), nothing discouraging it, the strip's own profile (13:18: most panels one level, so no end plate at every change), and plain before exotic |
| **Exotic** | the pill says *exotic*; hovering over it says *usually to order* (12:42) | a switch sharing its body with another terminal, or a stack only one range makes (V24) |
| **Discouraged** | it works against the drawing or the wiring, saying why | see the list below |
| *No common body* | not made: the figures are estimated | the sweep (§5.6) |

A stack is discouraged when it:
- takes less ferruled wire than the wire landing on it (§5.11);
- is a screw block in a push-in strip, or the other way round: a plate either side, and markers of its own;
- has three levels (*hazardous at best*, 18 Dec).

**Hints aren't marks.** The push-in (?) (§5.11, ruling 18) is said on the stack and in the fly-out, with no mark. Drawn jumpers aren't marks either: Check judges them (12:42).

**The order they're offered in:** the suggestion first, then plain stacks, then exotic, then discouraged, then the folds. A stack can be exotic and discouraged at once: *Disconnect / Earth foot* in a push-in strip is both.

**Nothing is refused** (10:11, 11:24). Every mark is said, and the pick is the designer's. The marks show:
- in the selector;
- in the block's fly-out, as *Marks*;

*Mock-up:* `v2-select.png`. **V26.**

### 5.7 Cues from the configurator (your pictures, 11:39 and 11:41)

*Your words, 11:41:* it's a good UI, though it's missing what we need: building a functioning strip, not just itemising.

**Taken:**

- **Completing each run,** from its *Verification settings*: end brackets, end plates and markings ticked, for the whole project or for one configuration. In V2 these are a strip's settings, *Complete each run with: end brackets, end plates, markers*. They're the project's to start, set for this strip where it differs, ■ and □ showing which (C3).
- ***Recently used* first, with counts:** *In this project* heads the selector, each setup with its count.
- **A count beside each group of the selector.**
- **Its project tree of configurations, each with its state:** *Another rail ▾* lists the project's rails, each with its strips and what's left to place (*Rail 3 · X0 · 28 of 32*).
- **Undo, redo and *Center* by the canvas:** Ferrule's own undo, as everywhere, and *Fit* in the zoom.
- **The picked part's settings down the right** (*Control Center*): the property grid fly-out (§6.5).

**Not taken:**

- **Connection as the first filter:** it's the strip's setting, set once (§5.2).
- **A bill tab:** V16.
- **Editing in 3D:** ruled 11:32.
- **A *Verified* badge:** Check stays in its window, and the steps' counts show what's left (10:55).
- **A message log:** what's put in by itself, an end plate where the profile changes, say, is drawn as such and says so on hover.

---

## 6. The *Terminals* window, step by step

### 6.0 The workflow, end to end

1. **Open it on a rail:** from Panel, Design's Parts, a terminal in Draft, or *Show* on a strip's finding in Check.
2. **Settle the strip,** once: connection, size, colour, which side its markers are on, and what completes each run (brackets, end plates, markers). The project's are taken; a project's first strip asks. It's the top of the data, and rarely touched again.
3. **Build** (step 1), either way, or both:
   - **Terminals first:** pick the next numbers in *To support* and click a tile. The block's made with them on it, the lower number upper.
   - **Blocks first:** click tiles to lay out plain blocks at the caret.
   - Each level's function is your decision. What a terminal carries gives a suggestion, dashed, and *Fill from design rules…* builds from the rules only when you ask, previewed and ticked line by line.
   - The tiles are the common stacks for the strip's connection; a stack nobody makes says so, and is still allowed.
   - Runs are completed as the strip says, slid along the rail, and parted with a typed gap.
4. **Assign** (step 2), for blocks built without their terminals: the walk puts the strip's terminals on in number order, block by block, upper level first. Nothing goes back.
5. **Finish** (step 3): offers for the room, partitions and jumpers (spares struck, ruling 24). Each is taken or left, each one undo.
6. ***Done*.** What's wrong is Check's, in its own window. The bill, the markers and the terminals are Schedules'. Panel, layouts, the pack and 3D draw the rail as built.

**Decided by you, never by Ferrule:** each level's function; which numbers share a block; the strip's settings; runs and gaps. **Suggested, or offered, and taken only on your word:** functions from what terminals carry, *Fill from design rules…*, the Finish offers, *Put in number order*. **Worked out, and shown as such:** widths and heights, end plates where the profile changes, brackets and markers as the strip completes its runs.

### 6.1 Opening it

- double-click a rail or a run on Panel's canvas, or use *Terminals…* on Panel's bar or in a picked run's Properties (`v2-panel.png`);
- *Terminals…* on a strip's row in Design's Parts;
- *Terminals…* in a terminal's Properties in Draft, which opens at its block;
- *Show* on a strip's finding in Check's window, which opens at the run.

**Its head** has:

- the rail and its surface (*Rail 3 · Backplate C2*), with a line of what's on it;
- the three steps, each with its count: **1 · Build**, **2 · Assign**, **3 · Finish**;
- *Another rail ▾*, *3D…* and ···.

Under the head is the rail's overview, with the part in view boxed, and the zoom (2:1, 4:1, 8:1, *Fit*). The foot says the rail's length used and free, and carries *Done*.

### 6.2 1 · Build

*Mock-ups:* `v2-build.png` (KS-01's X0, blocks first) and `v2-walk.png` (CP-02's X6, terminals first).

- **The canvas** is the rail, to scale, field side up, with its slots and a ruler from its left end. Other parts on the rail are drawn faint where they stand (Q1-5 to Q14-6), so a gap is a real one.
- **The caret** is where the next block goes, read from the rail's left end (*adds here · 84.3 mm*). A click between blocks, or in a gap, moves it.
- **A run** is blocks touching, with its own brackets and group marker. It's drawn whole, its length and the room left up to the next part dimensioned (*66.2 mm free*). A gap between runs is dimensioned, and its figure can be typed.
- **A block is drawn as it's built:**
  - its levels stepped;
  - its clamps by connection (push-in, screw or spring);
  - a fuse holder or a lever on its own level;
  - an earth's foot on the rail;
  - its markers on the field side, with the number as it's printed, turned to read along the block;
  - a block with no terminal yet, a blank marker.
- **Dragging a run** slides it along its rail. **Alt-dragging a block** parts the run there, opening a gap (R41). Nothing is dragged past its neighbours: the order is the numbers' (R55).

### 6.3 2 · Assign

*Mock-up:* `v2-assign.png` (X0 on rail 3).

- **The walk** goes left to right on a level rail, top to bottom on an upright one (laid flat in the window, V6). It goes block by block, each block's levels upper first, the only way numbers read on without going back (R55, 11:34).
- **The cursor** is the next level to fill, outlined. **The next terminal** is lit in the list on the left, with what it carries and what lands on it (*1-52 · R1-52:A1 → U1-51:2 · Fault*). *Put here* (Enter) puts it on the cursor's level, and the cursor moves on: the series of W9.
- **Swallowing:** a level takes the next terminal whose function suits it. A terminal whose function doesn't suit the level isn't forced on. The level offers to take the terminal's function (*1-68 is fused: make this level fused?*), and the block keeps its body where the two are both switchable.
- *Leave spare* (S) leaves a level with no terminal, and the next number goes on the next level. ← goes back one; Ctrl+Z undoes a placing.
- *Fill the rest* puts every remaining terminal on, in number order, for a strip whose blocks are built.
- A terminal can't be put on out of order. The next number is the only one offered (R55).

### 6.4 3 · Finish

*Mock-up:* `v2-finish.png`. **Offers, not Check** (10:55): what could make the rail better, from the rules of thumb and the drawing. Nothing changes until an offer is taken, and each is one undo.

| Kind | What's offered | KS-01, rail 3 |
|---|---|---|
| **Room** | a slide of the parts after the run, where the run goes into one | run 1 is 10.3 mm into Q1-5: slide Q1-5 to Q14-6 right 15 mm (26 mm is free at the rail's end) |
| **Partitions** | a partition plate where the voltage changes | after 1-13 (400 V AC to 24 V DC); before 10-11 (230 V AC beside 0 V) |
| **Jumpers** | a jumper in place of wires between terminals side by side | 1-51 to 1-54 on wire 3, 1-52's contact broken out; three 2-way jumpers in place of three wires |
| ~~**Spares**~~ | ~~the rules of thumb's spare blocks~~ | *struck by ruling 24: never offered* |

What's wrong with a strip stays Check's, in its own window, as everywhere, and *Show* there opens this window on the run. The bill and the markers are Schedules'. The foot says what the rail adds to them.

### 6.5 The fly-out: a property grid, rail › run › block › level

*Mock-ups:* the fly-outs of `v2-build.png`, `v2-walk.png` and `v2-assign.png`, and `v2-hierarchy.png` (X5 on rail 7: a run, a block and a level side by side).

- **One click deeper each time** (W10): the rail in the head, a run by its bracket, a block by a click, a level by its marker. A crumb at the fly-out's head goes back up (*Rail 5 › Run 1 · X6 › Block 1*).
- **The grid** (W15, your word of 10:55):
  - categories that fold, with a name column and a value column, every row the same height;
  - *A–Z* and a search at its head;
  - a collection (a run's blocks, a block's levels) opens in place.
- **A mark on each value:** ■ set here; □ from the strip, the rules of thumb or what its terminal carries. A click on ■ puts the value back.
- **A block's grid, top to bottom:**
  1. *What it carries* (from the drawing, read only);
  2. *Levels*, each level its *Function*, *Terminal* and *Marker*;
  3. *Its body*: size, connection, colour, width and height, each □ until set;
  4. *Part*;
  5. *Place*.
- **Several blocks picked** show what they share, *(mixed)* where they differ, and a change sets them all (E311).
- It's the first property grid in Ferrule, and N11 takes it up for Properties and the Devices window (V12).

### 6.6 Keys

They come alongside the clicks (W12) and follow R41.

| Key | Where | What it does |
|---|---|---|
| Click | anywhere | picks a block, a run's bracket or a level's marker |
| Ctrl / Shift and a click | the canvas, *To support* | ticks one, or a range (E325's rule) |
| Drag | a run | slides it |
| Alt and drag | a block | moves it alone |
| Arrows | a picked run | nudge 1 mm; Shift 5 mm; Ctrl 0.1 mm |
| Delete | a block, a plate | takes it off (its terminals go back to *To support*) |
| Ctrl+C, Ctrl+V | blocks | copy and paste a setup |
| Enter, S, ← | Assign | put here, leave spare, back |
| Ctrl+Z | anywhere | undoes the last change, one placing at a time |

### 6.7 The canvas's look, and the rules of thumb

- The canvas is a drawing. It's paper white in both themes, as a sheet is (R47's *the sheet isn't themed*); the window round it follows the theme.
- An upright rail is drawn laid flat, field side up, so it reads the same way (V6).
- *Mock-up:* `v2-anatomy.png`:
  - how a block shows its connection;
  - levels stepped;
  - what each level does;
  - its states (no terminal yet, the cursor, picked, offered, over a part);
  - what goes round the blocks (brackets, end plates, partitions, a gap);
  - jumpers in a channel;
  - the rules of thumb's terminal table: widths by size and connection, heights by levels, a switchable level, 8 mm brackets, 1.5 mm end plates, 2 mm partitions, the 0.2 mm tolerance (C4) and the markers' side (spares struck, ruling 24).

---

## 7. One drawing in four places (W17)

**A block is drawn from one geometry,** worked out in the core from its setup (R22):

- its width;
- each level's outline and step;
- where its markers, clamps and inserts sit.

Four places draw it:

| Where | Today | With V2 |
|---|---|---|
| **The *Terminals* window** | the strip window's flat picture | the rail to scale, as §6 |
| **Layouts** (`GaLayer.svelte`) | a strip as one box, cut into parts; numbers on one line (E361); jumpers (E375) | each run's blocks, brackets, plates and partitions at the layout's scale; each level's number on the one line as its marker reads; a fuse or a knife marked beside its own number, which settles your X19 question; jumpers as now; gaps dimensioned where Annotate places them. `v2-panel.png` |
| **The build pack** (`buildpack.ts`, `PackPrint.svelte`) | *Fit these, left to right*; piece by piece, *marker in, click it on* (K1) | the same routine, with: the pick list by setup (*12 × Fused / Feed-through, 2.5 mm², push-in, beige; 12 fuse holders*); each run from the rail's left end; brackets with their group marker; each block's markers by level (*16-6 upper, 16-11 lower*); a fuse holder or a lever *in*; partitions where taken; the rail named as the layout names it (S12) |
| **3D** (`stripModel()`, `partmodels.ts`) | by device: levels stepped, colour (E272, E273) | from the setup: levels stepped by count, clamps by connection, a fuse holder or a lever on its level, markers on the field side, 8 mm brackets carrying the group marker, plates and partitions, jumpers in their channels (E375), each run where the rail has it |

*3D* (your question, 10:19): **not in the window** (D8).

- Placing and configuring are quicker and surer in 2D: every block is seen whole, numbers read straight, a click lands on the block meant, and the figures are typed where they're shown.
- *3D…* in the window's head opens the 3D view framed on the rail, the rest of the panel faint, and a block picked in either is picked in both.
- 3D gains all of §5's setup for free, with no 3D work in the window.

---

## 8. Elsewhere in Ferrule

- **Draft:**
  - a terminal's number, its strip and its *Function* (*Type* renamed, V1) stay Draft's;
  - *Split strip after this terminal* goes: a strip's runs are its rail's;
  - a terminal's Properties gets *Terminals…*;
  - renumbering changes markers, nothing else;
  - a terminal deleted in Draft leaves its level spare (V8).
- **Design's Parts:** a strip's row says how many of its terminals are on blocks (*X0 · 28 of 32 on rail 3*), and *Terminals…* opens the window.
- **Panel:**
  - a rail's runs are drawn and slid on the canvas as in the window, one place with two views;
  - the strip item and its parts go;
  - a picked run's Properties are a property grid (its run, its ends, on its rail), with *Terminals…*;
  - *Terminals…* is on Panel's bar.
- **Schedules:**
  - *Terminals* adds each terminal's block and level;
  - *Markers* stays the one place for markers (K2);
  - the bill lists blocks by setup, with brackets, plates, partitions, markers, jumpers by ways and fuse holders, each counted.
- **Check, in its own window:**
  - a run over another part or off its rail's end, an error;
  - a terminal on no block, information, one line a strip;
  - a wire bigger than its block;
  - voltages side by side with nothing between them;
  - a run with no bracket or an open side unclosed;
  - a strip out of number order, as a renumber in Draft can leave it: an error (R55);
  - *Show* opens the window on the run, where *Put in number order* is offered (V15).
- **Devices:** the terminal kinds and the strip-part kinds go with the format's move. A project's own terminal devices aren't converted (R43).
- **Simulate:** nothing changes. A disconnect worked in Simulate, its lever drawn open, could come later.

### 8.1 Marker exports, for any marking service (your question, 12:36)

**What the two suppliers take.** Neither publishes an import format, and the reference file has both pages.
- One says only that it prints on a maker's industrial printer: you call them with your requirements.
- The other takes an Excel order form, and prints one maker's terminal markers, with a universal range for other makers' blocks.

**What the printer's software takes.** The maker's marking software opens its own project files, Excel, and delimited text. Its import asks for the data format and the field delimiter, then maps fields. Other makers' marking software imports Excel or text files the same way. So the common ground is **a plain table: one marker a row, a header row, text only.** A maker's own project file would tie Ferrule to one maker (12:27; R45).

**Where Ferrule can do better than the printer.** For blocks of several levels, the marking software re-sorts a plain list by a fixed step. Its own examples sort a two-level strip as 1, 3, 5, 7, 9, then 2, 4, 6, 8, and a three-level one as 1, 4, 7, 10, then 2, 5, 8, then 3, 6, 9.
- A strip that mixes one-level and two-level blocks would come out wrong that way.
- Ferrule knows each terminal's block and level, and each run (V2), so it sends the markers already in the runs they're fitted in: each level's channel along each run, in order.

**Your picture (12:44)** shows the maker's software editing its data in Excel: a header row, then one marker a row in a *MARKER* column, beside a *PROJECT* column. So our *Text* column maps straight in, and the other columns let a supplier split the cards.

**One supplier for both.** The supplier with the maker's printer also makes the wire marker sleeves with tags that we liked, so one supplier could do our terminal markers and our wire markers together. The *Markers* schedule gives all three files in one download for a marking service.

**The export, as proposed (V29), ruled at 16:07 (ruling 28) as two ways: *Export*, this, fast; and *Export as…*, columns, order, header and delimiter picked each time, not saved.** It's the *Markers* schedule's CSV (SC-2, K2: still the one place), reshaped:

| File | One row is | Columns |
|---|---|---|
| `<ref> terminal markers.csv` | a marker, in the order it's fitted | Strip, Run, Channel (*Upper*, *Middle*, *Lower* or *Bracket*), Order, Text, Pitch mm, Kind (*Terminal* or *Group*) |
| `<ref> wire markers.csv` | a wire end, by wire then end | Wire, End (where it lands: *X1:11-3*), Text, Size mm² (the sleeve's size) |
| `<ref> marker counts.csv` | a kind of marker | Kind, Pitch or size, Count: what to order |

On the supply example of §5.10, with two two-level blocks, the terminal markers come out as:

```
Strip,Run,Channel,Order,Text,Pitch mm,Kind
X1,1,Bracket,1,X1,8,Group
X1,1,Upper,1,11-3,5.1,Terminal
X1,1,Upper,2,11-9,5.1,Terminal
X1,1,Lower,1,11-6,5.1,Terminal
X1,1,Lower,2,11-12,5.1,Terminal
X1,1,Bracket,2,X1,8,Group
```

- **The text is the number on the block** (10:11), and the pitch is the block's width from the rules of thumb, which a supplier matches to its own cards.
- **The markers sit on the field side,** as the strip sets it (10:19). The export doesn't need to say so, because a channel has one side.
- **The format can be checked with the suppliers:** send each the export of one example and ask whether they print from it as it is.

**V29.**

### 8.2 Warning covers (your picture, 12:36)

A yellow cover with a flash symbol, clipped on a block, warns of a dangerous voltage. It's especially useful on PL or UL terminals at 230 V.
- ~~**Finish offers it** (§6.4), as it offers partitions.~~ *Ruled at 16:04 (ruling 27): the designer's, added in one go to picked blocks (the grid shows the mains numbers by supply). Its form varies: a clip-on cover over a screw; on push-in, a flash-symbol marker in the marker slot, or a cover across a group of blocks (your picture, 16:04).*
- **Named generically:** *Warning cover, flash symbol, for 2.5 mm² terminal blocks*.
- **Counted on the bill and the pick list,** and drawn in 3D and in the pack's pictures.
- **Nothing is printed on it:** the symbol comes moulded, so it isn't in the marker export.

**V28.**

---

## 9. Rules turned round, and one to add

- **R12, R46 and R48** (devices govern parts) stop applying to terminal blocks and the parts round them, which have no devices.
- **v0.9 E103** (a disconnect or a fuse only on the upper level) turns round.
- **v0.9 E178** goes with terminal devices.
- **v0.3 §2** (a strip's order is the drawing's) stands, and becomes R55.
- **v0.4.x T4** (a strip split on the layout) is replaced by runs.
- **v0.9 E206's** default bracket width stays 8 mm, now as a rule of thumb, not a device.
- **R9** stands: a project's first strip asks for its connection and size.
- ~~**New, R55 (proposed): a strip stands in number order on its rail.**~~ *Withdrawn by ruling 21 (15:40): nothing checks the arrangement.* Its terminals are consecutive and ascending along its runs, block by block, each block's levels upper first, never going back (ruled 23 Dec 2026, 11:34). The drawing's numbers set the order. The rail sets the place: which rail, where each run starts, the gaps. A terminal's place is held once, on the rail, and read by Panel, layouts, the pack, 3D and the bill. Draft holds what a terminal is: its number and its function.

---

## 10. Calls for you

**Settled since the 10:30 draft:**

| Call | Settled as |
|---|---|
| D1 | where it lives: concept A (10:57) |
| D2 | markers: field side, configurable (10:19) |
| D7 | brackets: 8 mm (10:28) |
| C1 | ~~clamping points: two a level only (18 Dec)~~ turned round by V30 (13:46): 2, 3 or 4 |
| C2 | a fuse's size and light: left to procurement (18 Dec) |
| C6 | *Export markers…*: no, the Markers schedule is the one place (K2) |
| V20 | the selector drills down from the pick, a suggested stack first (11:56) |
| V11 | two builds, one kickoff: the tenth the 0.9.128 QA round, the eleventh V2 after its concept round; N1 and N11 after (ruling 30, 16:17) |
| V13 | a jumper's side: before a fuse (hinge, panel side), after a disconnect's knife; the other side where the body has a slot (ruling 29, 16:16) |
| V29 | marker exports: *Export*, Ferrule's own tables, fast; *Export as…*, columns, order, header and delimiter picked each time, not saved (ruling 28, 16:07) |
| V28 | warning covers the designer's, added in one go to picked blocks; a cover, a flash marker in the slot, or a cover across a group; counted and drawn (ruling 27, 16:04) |
| V7 | a partition plate by itself where a run changes between mains and ELV, in place of the end plate; else the designer's (ruling 26, 16:01) |
| C7+ | green/yellow deliberate: a PE block only for a terminal drawn with the earth function; an earth carried on a beige feed-through, run back to the earth bar on the drawing, is valid (15:57) |
| C7 | colour the designer's choice: generated blocks standard beige; any other colour exotic, end plates with it (ruling 25, 15:54) |
| C5 | spares never offered or generated: the designer's own, with a provision note (ruling 24, 15:52) |
| C4 | 0.2 mm a block counted in a run's length, as a rule of thumb (ruling 23, 15:52) |
| C3 | runs completed always: end plates where the profile changes and at a run's right end, dictated by the block to their left, never optional; brackets at both ends and at gaps; markers on every block; the strip's name on its brackets a setting (ruling 22, 15:50) |
| V18 | a linked body is a block whose connections share one potential; placed by the designer, never generated (ruling 20, 15:47) |
| V24+ | colour makes exotic: a stack's uncommon colour, its end plates too, as they take the colour of the block they're next to; noticed once changed (ruling 20, 15:47) |
| V32 | designer first, a loose strip: numbers dropped onto connections, in any order; jumpers the strip's, out of Draft; nothing checks the arrangement; generated blocks common only (ruling 21, 15:40) |
| V27 | the window, table first, with V4 in it (ruling 1, 13:18) |
| V6 | an upright rail drawn laid flat in the window, field side up (ruling 2, 13:21) |
| V8 | a terminal deleted in Draft leaves its level spare (ruling 7, 13:28) |
| V15 | after a renumber, Check reports it and the window offers *Put in number order* (ruling 8, 13:30). *Turned round in part by V32 (ruling 21): nothing reports the order; Put in number order stays as a tool.* |
| V21 | jumpers shown in the window as notices, judged by Check; J1 to J5 held once, J2 worded as one form factor; positions on the bill (ruling 19, 14:58) *Turned round in part by V32 (ruling 21, 15:40).* |
| V23 | a size suggested from the largest wire, ferruled, erring big; sizing down for class 2 is the designer's, marked *discouraged* with its reason; v0.10's wire pack tells the builder not to ferrule there (ruling 17, 14:52 and 14:53) |
| V25 | a (?) hint against every push-in block, size-agnostic; no twin figures held; no loop assumed; *no room to loop* struck (ruling 18, 14:45) |
| V22 | sizes 2.5 to 35 mm² (1.5 out of scope); named size ferruled; no rated current; fused at 4 mm², in number order (ruling 16, 14:16) |
| V19 | generic names: the form ruled, tested on procurement; *35 mm DIN rail* dropped (ruling 15, 14:04) |
| V30 | 3- and 4-connection blocks, *Two on* for a 3; two-level 3s exotic, two-level 4s not made (ruling 14, 13:46) *Turned round in part by V32 (ruling 21, 15:40).* |
| V26 | the three marks, in that order, nothing refused, not on paper (ruling 13, 13:39) |
| V24 | exotic: a switch sharing its body, or one range only; a pill with its hover; after the common, never refused, split offered; not on paper, not the house's to change (ruling 12, 13:38) |
| V17 | the common stacks for the strip's connection, the trade's, in small groups, the strip's profile first (ruling 11, 13:35) |
| V3 | suggestions, never decisions; *Fill from design rules…* previewed and ticked (ruling 10, 13:33) |
| V31 | assigning by hand: drag from the grid onto a level, or *A*; in number order; a mismatch flagged by Check, nothing fed back to Draft (ruling 9, 13:32) *Turned round in part by V32 (ruling 21, 15:40).* |
| V2 | a new strip copies the last strip's settings; the first asks (ruling 6, 13:28) |
| V1 | the function is the drawing's, on the terminal (*Type* renamed *Function*); a block that differs is flagged by Check, and fixed in Draft or on the block (ruling 5, 13:27; *Update Draft* struck 13:32); the flag kept under V32 at 17:28, outside the window, never blocking |
| V16 | no bill tab; a read-only *What this rail takes* fold at the window's foot (ruling 4, 13:25) |
| V12 | the property grid built once, as a general component with the whole editor set, here first; N11 adds rows, not code (ruling 3, 13:23) |

**To rule:**

- **V1. A level's function is its terminal's.** It's held once, on the terminal, and set from Draft or from the window. Draft's *Type* is renamed *Function*. *Recommended.*
- **V2. A new strip's settings** come from the project's last strip; a project's first strip asks (R9). *Recommended.*
- **V3. Suggestions, never decisions** (your ruling of 11:24). §5.4's rules are shown as suggestions beside the terminals and kept in Panel's Rules of thumb to change. *Fill from design rules…*, previewed and ticked line by line, is the one way to build from them. *Recommended.*
- **V4. Two ways to build:** terminals first from *To support*, or blocks first then *Assign*. *Recommended*, as both are one result and your two messages (10:28, 11:04) describe one each.
- ~~**V5. The walk with stacked blocks.**~~ *Settled by your ruling of 11:34:* block by block, upper level first, only, as numbers never go back.
- **V6. An upright rail** drawn laid flat in the window, field side up. *Recommended.*
- **V7. Partitions** put in by hand and offered in *Finish* where the voltage changes, never put in by themselves (R31). *Turned round at 16:01 (ruling 26): put in by themselves where a run changes between mains and ELV, in place of the end plate; else the designer's, never offered.*
- **C3. Completing each run** (with the configurator's cue, §5.7). *Ruled at 15:50 (ruling 22): always, end plates dictated by the block to their left, never optional; brackets at gaps too; the strip's name on its brackets a setting.* As drafted: brackets at both ends with the strip's name as the group marker, end plates where the profile changes and on the open side, and markers. The project's to start; a strip sets its own where it differs. *Recommended.*
- **C4.** The 0.2 mm tolerance a block, counted in a run's length? *Ruled yes at 15:52 (ruling 23).*
- ~~**C5. Spares** offered at 10 % in *Finish*, never added by themselves.~~ *Turned round at 15:52 (ruling 24): never offered or generated; a spare is the designer's idea.*
- ~~**C7. A neutral's block** offered blue.~~ *Turned round at 15:54 (ruling 25): colour is the designer's; generated blocks are standard beige; any other colour is exotic.*
- **V8. A terminal deleted in Draft** leaves its level spare (D4 before), so the strip doesn't change by itself (R31). *Recommended.*
- ~~**V9. Out of number order.**~~ *Turned round by your ruling of 11:34:* it's an error (R55), not a choice.
- **V15. After a renumber in Draft:** Check says the strip's out of number order, and the window offers *Put in number order*. Blocks move with their terminals, and a stacked block whose numbers are no longer consecutive is offered unstacking. Nothing moves by itself (R31). *Recommended.*
- ~~**V10. 3D.**~~ *Ruled 11:32: the editor stays 2D, as it keeps the drafting accurate.* *3D…* frames the rail, picks shared (D8 before).
- **V11. Where it's built:** *Ruled at 16:17 (ruling 30): v0.9's eleventh build, after the tenth (the 0.9.128 QA round), both in one kickoff.* As drafted: v0.9's tenth build, or v0.10's first (D5 before). It's the biggest change to Panel in v0.9, about seven PRs (§12). *Recommended: v0.9's tenth build*, after this morning's fixes and before N1, so N11 can take up its property grid.
- **V12. The property grid** built first here, then taken up by N11 for Properties and Devices. *Recommended.*
- **V13. A jumper on a switchable level has a side,** before or after its switch. Ferrule suggests *before*, the supply side, and hints where no common body has a slot on the side picked (§5.6). *Recommended.*
  - *Your 16:09: follow what's physically plausible from the research, checked against another maker's.* Proposed: the rules of thumb hold each body's jumper slots by side, and where makers differ only the sides both have are offered: push-in disconnects, one-level or stacked, both; fuse levels, push-in or screw, before the fuse only (your picture, 16:11: the hinge sits on the panel side, so the jumper is before the fuse; one maker's push-in fuse has a slot after, but a jumper there would tie fused outputs together); screw 2.5 disconnect, after only; screw 4 disconnect, before only; screw earth blocks, none. A jumper goes before the switch where both sides are offered. *Ruled at 16:16 (ruling 29), turned round for disconnects: before a fuse, after a disconnect's knife, the other side where the body has a slot.*
- ~~**V14. The sweep.**~~ *Run at 11:40 on your word (11:39); its results are §5.6.*
- **V16. No bill tab in the window** (your question of 11:39). The bill's one place is Schedules (P22), and a window doesn't take nested tabs. The window's foot has a fold, ***What this rail takes***: blocks by stack and size, brackets, plates, partitions, markers, jumpers by ways and fuse holders, each counted, read only, with *Bill →* to open Schedules on it. A configurator's own export can't be imported to build a strip: it's item numbers and quantities, with no places, order or terminal numbers. *Recommended.*
- **V17. The tiles are the common stacks** for the strip's connection, each with the sizes it comes in. A stack nobody makes is still allowed, and says so (§5.6). *Recommended.*
- **V19. Generic names** (§5.9). *Ruled at 14:04, after the second round tested well.* the bill, the pack and Schedules name every block and part by its hierarchy, in plain words, with the short form where room is tight. No vendor code, and a project's typed part number beside it, never in its place. *Recommended.*
- **V25. Push-in's limits, as a hint** (§5.11). *Ruled at 14:45 (ruling 18):* a size-agnostic (?) against every push-in block, in the stacks, the fly-out and by the strip's push-in setting; no twin figures held; no loop assumed; *no room to loop* struck.
- **V26. Three marks: suggested, exotic, discouraged** (§5.13), offered in that order, with *no common body* in a fold.
  - *Exotic* is a pill, with *usually to order* on hover (12:42).
  - Hints such as the push-in (?) aren't marks.
  - Nothing is refused, and the marks are shown in the selector and the fly-out, not on paper (13:38).

  *Recommended.*
- **V27. A, table first** (§4.1).
  - The window keeps A's place, with the terminals in number order as a grid, the selector beside it, the rail across the foot (2D to place, with a *3D* tab to look), and the fly-out.
  - Build and Assign become one step when you build from the pick.

  *Recommended; the mock-ups follow your ruling.*
- **V28. Warning covers** (§8.2): offered by Finish on blocks carrying mains voltage, by their supply. They're named generically, counted on the bill, and drawn in 3D and the pack. *Recommended.*
- **V29. Marker exports as plain tables** (§8.1): one marker a row, with a header row and text only, so any maker's marking software or a supplier's form takes them.
  - The terminal markers come already in their fitted runs, by channel and order, which mixed strips need.
  - The wire markers come by wire then end, with the sleeve's size.
  - A count of markers comes by kind and pitch.
  - No maker's project format.
  - One download from the *Markers* schedule gives all three files, for a marking service that prints terminal markers and wire sleeves alike (12:44).

  *Recommended, to check with the two suppliers.*
- **V31. Assigning by hand** (your question, 13:30).
  - An experienced designer builds the whole strip first, then drags a terminal, or a picked run of them, from the grid onto a level on the rail. Or they pick a level and press *A*.
  - The following picked terminals fill the next levels in number order, as the series of W9.
  - While dragging, only the levels where the drop keeps the strip in number order light up (R55, 11:34), spare levels included (V8).
  - A terminal dropped on a level of another function is placed: it's the designer's call, and Check flags it, with *Update Draft* (V1).

  *Recommended.*
- **V30. Three- and four-connection blocks** (your sketch, 13:18), turning C1 round (two a level, 18 Dec).
  - A level's connections become 2, 3 or 4, as a block setting. A side with two gives each wire its own clamp, as for a door and a panel fed from one 24 V block and one 0 V block, each pair jumpered.
  - The drawing is unchanged: a tee stays a tee (12:42). The extra clamps are data for v0.10's wire pack.
  - The selector hints where a terminal's wire tees to several: *room for two on its field side*.
  - The bill names them (*…, 4 connections*).

  *Recommended.*
- **V24. Exotic blocks** (§5.12): a block is *exotic* where a fused or disconnect level shares its body with another terminal, or where only one range makes its stack. The tiers start from what any maker stocks (12:27). It's marked *usually to order*, suggested after the common equivalent, never refused, marked on the bill and the pick list, and Finish offers to split it. The tier is the house's, held with the rules of thumb. *Recommended.*
- **V21. Jumpers: shown in the window, judged by Check** (§5.10, 12:42). *Ruled at 14:58 (ruling 19), J2 worded as one form factor so the channels line up.*
  - One ruleset, J1 to J5, is held once in the jumper code (J6 struck, 12:54).
  - Draft offers only jumpers that can be made, and Check reports drawn ones the blocks can't make.
  - The window shows them as drawn, as notices: a *to place* chip in the grid, a notice in the selector, and solid or dashed on the rail. A stack that takes one says so as a hint, without a mark or a change of order (13:10).
  - The bill names each jumper's positions, so a skip is a tooth out or a ready-made bridge.

  *Recommended.*
- **V22. Sizes 2.5 to 35 mm²,** push-in and screw (your 12:01, §5.11). *Ruled at 14:16, with 1.5 mm² out of scope.*
  - Stacks as they're made: up to three levels at 1.5 and 2.5, two at 4 and at 10 in screw, and one level at 6, 16 and 35.
  - Above 35, the wire goes straight to the breaker.
  - The rules of thumb's table holds each size's width, rated current and largest wire by kind.

  *Recommended.*
- **V23. A block's size suggested from its wires** (§5.11): the smallest size whose ferruled range takes the largest wire landing on it, from v0.7 E33's sizes. *Ruled at 14:52 (ruling 17), with sizing down for class 2 left to the designer and marked discouraged with its reason.*
  - It's shown dashed, as any suggestion is, and never applied.
  - It's never checked: a wire's size stays the designer's, and Ferrule works none out (v0.7 E33).
  - It always reads the ferruled column: every class 5 conductor in the panel is ferruled (12:18).

  *Recommended.*
- **V18. *Levels linked*,** a block's setting where its body has it (§5.8): its levels are one potential, drawn and counted as a jumper inside the block, so Check and Simulate read it as joined. *Recommended*, as the common stacks have it (feed-through over feed-through, earth over earth, three of either).

---

## 11. Entries, drafted

*History: logged as E397 to E413 on 23 Dec 2026, redrawn for V32 and concept B. Build from the list's entries, not from these drafts.*

*Numbered when logged, after this morning's QA round. Each names where its code is today; the build decides the rest and notes it in §6.*

*To redraw after the new concept round (your 15:40): V32 (ruling 21) turns round TS1's number order, TS10's jumpers drawn on the schematic, and the assigning in TS4; a new entry takes jumpers out of Draft.*

- [ ] **TS1. Terminals are built on their rail, in number order.** *Feature; keeps v0.3 §2 as R55 (proposed); turns round v0.4.x T4, v0.8 E316, v0.9 E103 and E178. `model.ts` (a rail's runs, a block's levels, the format moves), `strips.ts` (pieces from the rail), `ga.ts` (strip items and their parts go), `devices.ts` (terminal and strip-part kinds go), every reader of a strip.* §3 to §5.3, §9. *To look at once built:* KS-01 and CP-02 rebuilt, each strip placed in number order on its rail.
- [ ] **TS2. A strip's own settings, and what a block is decided by.** *Feature.* §5.3: connection, size, colour, markers' side and what completes each run (C3) on the strip, a block's overrides marked ■; the rules of thumb's terminal table from the sweep (§5.6) for each stack's sizes and figures; *Function* on a level, held on its terminal (V1). Sizes 1.5 to 35 mm², each with the wires it takes by kind (V22, §5.11).
- [ ] **TS3. The *Terminals* window and its Build step.** *Feature, replacing the strip window (v0.8 E316, v0.9 E74). A new window, its canvas drawn from TS13's geometry.* §6.0 to §6.2: the head, *Another rail ▾* as the project's rails with what's left on each (§5.7), the overview and zoom, the caret, runs and gaps, sliding; the foot's *What this rail takes* (V16).
- [ ] **TS4. The selector: the strip, *To support*, blocks by function.** *Feature.* §5.4: small groups drilling down from the pick (V20, ruled 11:56); the drawn jumpers shown, not judged (V21, §5.10); a size suggested from the wires (V23); common blocks suggested before exotic ones (V24); the three marks (V26); the window table first, with a 3D tab on the rail (V27); the two ways to build (V4); suggestions shown and never applied, and *Fill from design rules…* previewed (V3, your ruling of 11:24); the stacks common to the strip's connection, a stack nobody makes said so (V17).
- [ ] **TS5. Assign: the walk and the cursor, in number order.** *Feature.* §6.3: block by block, upper first (R55), upright rails laid flat (V6), *Put here*, *Leave spare* and back, suits and offers, *Fill the rest*; Check's out-of-order error and *Put in number order* (V15).
- [ ] **TS6. Finish: offers for the rail.** *Feature, with no Check in it (10:55).* §6.4: room, partitions (V7), jumpers, spares (C5), splitting exotic blocks into common ones (V24), and warning covers on mains terminals (V28).
- [ ] **TS7. A property grid, rail › run › block › level.** *Feature, the first property grid (V12).* §6.5.
- [ ] **TS8. Levels: stack, unstack, a spare level; any level any function.** *Feature, turning v0.9 E103 round.* *To look at once built:* X19's disconnect over a disconnect, and CP-02's fused over a feed-through.
- [ ] **TS9. Runs: brackets, group markers, partitions and spares.** *Feature, over v0.9 E206 and E344.* C3, C4; end plates where the profile changes, as E344 does now.
- [ ] **TS10. Jumpers in a channel.** *Tweak, over v0.9 E75, E152, E175 to E177.* One jumper, drawn on the schematic or here; J1 to J5 held once, read by Draft and Check (V21, §5.10; J6 struck, 12:54); each jumper's positions on the bill; drawn across their blocks; same size and type only; up to 60 % broken out; two channels a level; on a switchable level, before or after its switch, *before* suggested, with a hint where no common body has a slot (V13); on the bill by ways.
- [ ] **TS11. Panel draws a rail's runs and slides them.** *Feature, replacing the strip item (v0.4.x T4, v0.9 E122).* §8's Panel, and a run's Properties as a grid (`v2-panel.png`).
- [ ] **TS12. Draft, Design's Parts, Schedules and Check read the rail.** *Feature.* §8: *Function* renamed, *Split strip* gone, *Terminals…* in each place; *Terminals* and the bill by setup, every block and part by its generic name (V19); the marker exports as plain tables, terminal markers in their fitted runs (V29); Check's findings with *Show* into the window (V8, V9).
- [ ] **TS13. One geometry for a block, drawn in four places.** *Feature, with your scope of 10:58.* §7: the window, layouts (marks beside their own numbers), the build pack (pick list by setup, fit steps, markers by level, the rail named as the layout names it) and 3D (`stripModel()` from the setup, 8 mm brackets, markers on the field side).
- [ ] **TS14. *3D…* framed on the rail, picks shared.** *Tweak (V10).*

---

## 12. The build, outlined

*History: planned as `design-v0.9.x10.md`, six PRs, v0.9.133 to v0.9.138. Build from that plan, not from this outline.*

Seven PRs, each ending with the full test run and print pictures. Only what each says may move on a print.

1. **TS1, TS2.** The model and the format; terminal devices go; the fixtures and examples are rebuilt, their strips placed in number order. *Moves:* every strip on every layout and in the pack.
2. **TS13's geometry, and TS3.** The window and its Build step, drawn from the shared geometry. *Moves:* nothing printed.
3. **TS4, TS7.** The selector, *To support*, and the property grid. *Moves:* nothing printed.
4. **TS5, TS8.** Assign and levels. *Moves:* nothing printed but X19's knife marks.
5. **TS6, TS9, TS10.** Finish, runs and jumpers. *Moves:* brackets, plates and jumpers where taken.
6. **TS11, TS12.** Panel, Draft, Parts, Schedules and Check. *Moves:* layouts' strips.
7. **TS13's other three places, and TS14.** Layouts, the pack and 3D. *Moves:* the pack's strip pages and pictures.

---

## 13. Mock-ups and captures

- `v2-loose-a.png` and `v2-loose-b.png` (16:25): the concept round for V32 (ruling 21), A rail first and B table first (§4.3).
- `v2-loose-b2.png` (16:33): B as taken: every piece a row, the numbers in number order with their potentials as chips, 🚫 and a dashed *panel*, a jumper J1 with its middle tooth out, and the property grid as the WPF grid of §6.5.
- `v2-loose-b3.png` (16:50, redrawn to 17:23): B refined: the table the one place of edit; Field 1, Field 2, Panel 1, Panel 2 as columns (17:08), a worked-out panel wire its number, dashed, and the arrow on the 2D, field up and panel down; the jumpers as lanes (your 17:13 sketch, taken at 17:23): J1 across the two N blocks with its tooth out over 1-31, its end hovered, and J2 and J3 on the two fused blocks, each block carrying two; two-level blocks as a row with a sub-row a level; partitions generated only; *Add a block* at the foot and a + between rows, its menu a copy of the block above, the strip's default (17:26) or a gap; the whole rail in 2D with X2, Q1, the space left and the potentials as bands; and the property grid by the hierarchy.
- `property-grid.png` (18:17): the property grid's look, made more like WPF's: a part's grid in Draft and a block's here, side by side, with a key to its editors. It sets the look; `v2-loose-b3.png` sets the block page's structure.

**Mock-ups** in `mockups\`, in Ferrule's dark theme, its palette, badges and marks (your ruling of 21 Dec 2026); each canvas is a white drawing:

| File | What it shows |
|---|---|
| `v2-concepts.png` | the four concepts, A taken |
| `v2-walk.png` | your 11:04 walk-through on CP-02's X6: the selector in the order of decisions, the three clicks, block 1's grid |
| `v2-build.png` | Build on KS-01's rail 3: blocks first, the caret, the room left, a fused block's grid |
| `v2-assign.png` | Assign on rail 3: the walk, the cursor, the next terminal, a level's grid |
| `v2-finish.png` | Finish on rail 3: offers by kind, no Check |
| `v2-hierarchy.png` | X5 on rail 7: rail, run, block and level, each one click deeper |
| `v2-anatomy.png` | how a block is drawn, its states, what goes round it, jumpers, and the rules of thumb's terminal table |
| `v2-panel.png` | Panel: rail 3 with run 1 picked, its Properties as a grid |
| `v2-stacks.png` | the common stacks from the sweep, push-in and screw, each drawn with its sizes and figures: the tiles' source |
| `v2-table.png` | the window table first (V27; at 13:18 the suggestion keeps the strip's one-level profile): the terminals as a grid in number order, three picked; the selector for the pick, suggesting the blocks of the device before; the property grid for block 2; the rail across the foot in 2D, with the suggestion ghosted at the caret, and a 3D tab. If V27 is ruled, it supersedes the layout of `v2-build.png`, `v2-assign.png` and `v2-walk.png`; their details (the anatomy, Finish's offers) still stand |
| `v2-select.png` | the selector drilling down from the pick, on your 11:52 example: nothing picked, 11-3 and 11-6, 11-9 and 11-12, and the block's fly-out; and band 5, with jumpers drawn on the schematic on a valid example (12:20): what they need of the blocks, and the suggestion turning on them; each stack marked suggested, exotic (its hover shown) or discouraged; band 5 draws the rail with the anatomy's block drawing (12:42) |

**Captures** of 0.9.128 in `mockups\terminals-review\`: c01 to c16, as §2 lists. These are screenshots, never into the repo.
