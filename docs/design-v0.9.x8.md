# v0.9's ninth build: the QA of 0.9.123 (45 items, five PRs, one build)

*Written 22 Dec 2026, from `main` at 0.9.123 (v0.9's eighth build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`): its section* From the QA of 0.9.123*, **E347 to E379**, logged and ruled 22 Dec 2026 in chat from the user's QA of 0.9.123 (looked into in `qa-v0.9.123-findings.md`, read in the folder, never brought in); **E35**, carried in as a fix; **E345 and E346**, from* For the next build*; and the user's rulings of 22 Dec on **nine built entries**, each a line under its entry marked* on 0.9.123*: E269, E276, E279, E284, E292, E301, E304, E321 and E336. N1's review (E320, with E296) and N11 aren't this build's.*

**Started on the user's word, once his QA of 0.9.123 was ruled.** Anything more he wants in it is logged from E380 and marked for it; an entry so marked is brought in at the next PR.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54).
2. The list: the section *From the QA of 0.9.123* in full, with its note; E35, E345 and E346; and the lines ruled *on 0.9.123* under E269, E276, E279, E284, E292, E301, E304, E321 and E336. **Ruled** is the user's word. **As drafted** is a proposal he has seen: build it as written. Pointers are as read at 0.9.123; most were checked against its code in chat (§4a).
3. `ux-review-design.md` §2 and `design-review.md` §1: R54's pattern, P1 to P23, which E363, E364 and E367 keep.
4. `docs/functional-specification.md`: the statements each entry leads to.

**Sketches brought into `docs/mockups/` at step 0** from the folder's `mockups\`: `t15-stacked-terminals.png`, `t15-long-numbers.png` and `t15-knife-as-a-blade.png` (E361), `n9-jumpers.png` (E375), `n12-status-dots.png` (E377), `t18-several-picked.png` (E364) and `x8-needs-line.png` (E359).

**Read from the folder, never brought in:** every `ref-*-not-for-repo` file and folder (R45). For this build: the pan's benchmark, `mockups\ref-pan-benchmark-not-for-repo\` (a maker's CAD, with `views.png` and `views-larger-variant.png` drawn from it: E379); the pan's bars, `ref-pan-*-not-for-repo.png` (E371); the cam switch's datasheet, back and catalogue, `ref-cam-switch-*-not-for-repo.*` (E378); the door loom, `ref-door-loom-not-for-repo.jpg` (E269). Their sizes are read; nothing of their look, names, numbers or marks goes in. `qa-v0.9.123-findings.md` and `qa-v0.9.123.md` stay the folder's.

## 2. Ground rules

### How the PRs go (as the eighth build's)

- **Five PRs, by theme** (§3), in order.
- **Each entry is a commit of its own in its PR,** named for it (*v0.9 E347: the 3D view's lights built once*), with its tests, its specification and its KS-01 case in the same commit. A built entry's ruling of 22 Dec is a commit named for that entry (*v0.9 E292: a one-line edit that would delete a point asks first*). Each PR is merged with a **merge commit**, not squashed.
- **The whole test run is done here once before each PR goes up,** with `bun run typecheck`. While an entry is being built, only its own tests and those near it.
- The version moves on by one a PR. The documents are synced to the v0.9 folder after each PR, through the mtime guard, never forced.

### Rules

- **The version** goes on from `0.9.123`: PR 1 is `0.9.124`, so the build is `v0.9.128`.
- **No rule is added.** **R52 stands** over E358 and E373: a louvre is one of the generic part's shapes, with a line on the inventory and the bill by its size, as a grommet (E279) and a way cover (E284) have, and never a device. R52's note in `docs/rules.md` says so.
- **R39, Check:** it gains E351's warning (a part crossing an internal wall's sheet), E376's (a device wired to one network and put on another in Design) and E377's (a revision's description cut in the title block); E276's added contact block is counted in the depth test at its size.
- **R40, the new names:** *Louvre* (E358); *Import…* on Design's bar (E366); *Go to network* (E368); *Picked* (E364); a range's *Put in* (E365); *from the drawing* and *in Design only* (E376); *Provisional*, *For approval*, *Issued for construction*, *As built* and *As fitted*, and the revision table's *Issue*, *Date*, *Drawn* and *Description* (E377); the 3D view's footer words (E372); *Every wire and cable rated for the highest voltage in its trunking, or kept apart* (E374); *Keep*, the default of E292's question. **Gone:** *By Renumber* for plant (E355), *Its size* (E370), *Second label* (E345), and *Wired on it, not on it in Design* with its **+** (E376).
- **R41** stands. If `keys.ts` lists a contact table's double click, its row changes with E362.
- **R44:** E374 names BS 7671 and EN 60204-1 as references only.
- **Entries turned round,** each by the one that says so: v0.8 E156 (E362); v0.7 E31's free-text status (E377); v0.9 E187's *Its size* (E370); v0.9 E281's round body and stretched stages (E378); v0.9 E300's *Import* on Equipment's heading (E366); v0.9 E302's one *Put copies in* (E365); v0.9 E321's note and **+** (E376); v0.9 E153 and E185's pan, in part (E379).
- **The file format moves where an entry needs it,** once at most in a PR: E377 in PR 3 (a revision's status one of five); E345 and E370 in PR 4 (*Second label* and *Its size* gone); E276 and E358 in PR 5 (an added contact block's size and part on a contactor's device; *Louvre*). The examples and KS-01 are rebuilt. **R42 stands:** a file of another format is refused, and nothing older is converted. E377's mapping of old text is the example scripts' to do; a file of the new format with a status that isn't one of the five (written by hand or over MCP) is mapped as E377 drafts, on opening.
- **The user's Level 4 file** (`QA 0.9.116 with Level 4\L4-01_20261221.ferrule`, as he last saved it on 0.9.123) is read with 0.9.123's code, before PR 1, to find E347's freeze, E353's missing settings and E376's display on the door. It's never brought in or opened in the new build; its to-look-ats are tried on KS-01 and in scratch projects.
- **R45, hard:** none of the user's photographs, files or a maker's data, and no maker's name, number, mark or distinctive look. The pan (E379) and the cam switch (E378) are generic, to the sizes read.
- **No library is added.**

## 2a. Where the entries meet

- **The 3D view:** E354 (the picture drawn again in the step its size changes; a new box after a fold) before E372 (the footer and the balloon, the line under the view gone), then E356, F19's flicker, which those two fix: its test fails first on the view's height changing as the pointer goes onto a part. E347's light kept in the scene at no brightness, and E348's and E349's glows, go together in `scene3d.ts`, `partmodels.ts` and `states3d.ts`: only what really gives light glows.
- **Design's lists:** E363 (*Compact* on to start), then E367 (Parts as the plant list, and what the controller's and networks' lists take, said in §6), then E364 (the *Picked* card under *What they share*, for plant and for parts), all to R54's pattern. E336's *Show* clearing a filter works in each list.
- **Networks:** E376 first (Design follows Draft; X9's note and **+** gone), then E321's ruling (a network whose kind changes taken off a port it can't be on) and E368 (*Go to network*). E291's switch then shows its network on its page wherever it's wired on one.
- **Buttons:** E304's ruling is last in PR 2, over what PR 1 and 2 add: blue for the start screen's *Create project*, red for Draft's *Reset route* and *Reset wire routes*, the rest plain, as its line says. Buttons added later in the build follow it.
- **Terminals:** E361's line of numbers first, then E375's jumpers against it; both on layouts, in 3D, in the strip's window and in the pack's strip pictures, to the mock-ups.
- **The pan:** E370 (*Its size* gone, the incomer's place its device's size) and E371 (the bars) before E379 (the pan after the benchmark: the busbar, the shroud, the incomer between its legs, the neutral bars under them, the earth bars at the edges); E284's way covers on the bill after it. F18's clash goes with E379, so no Check line is added for it.
- **The cam switch:** E378 (its body and stages) before E369 (the layout following it, its body alone inside). N14's ruling changes no code: a cut-out stays one hole, centred on the shaft.
- **The pack, the inventory and the bill:** E279 (every cut-out marked, *Grommet* with its size, one line a size, counted), E284 (way covers on the bill), E269 (the *Choosing a door loom* box gone, *Put together*'s tick kept), E346 (an *Initials* box beside each step's *Tick when done*), E345 (one label a device), then in PR 5 E276's added blocks and E358's louvres. The generic lines read alike: *Grommet, Ø25*, *Louvre, 150 × 150 × 20*, *Door loom, type and size to suit*.
- **The generic part:** E373's hint and E358's shape together, in `partkeys.ts`, `stands.ts` and `ops.ts`.
- **Tags:** E355 (*By Renumber* gone for plant) and E301's ruling (MCP refuses a part's tag with the editor's reason) both finish E288.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Step 0 and the fixes | 0.9.124 | Step 0, E347, E348, E349, E350, E351, E352, E353, E354, E372, E356, E355, E357, E35 | Draft's sheets where a wire into a lamp's test terminal now comes from above or below (E352); routes that tied, CP-02's sheet 11 among them (E357) |
| 2. Design | 0.9.125 | E292, E301, E336, E321, E376, E368, E359, E363, E367, E364, E365, E366, E304 | The network sheets, where a device wired on a network wasn't on it in Design (E376) |
| 3. The title block and the drawing | 0.9.126 | E377, E374, E362 | Every sheet's title block, in every example (E377); the *Inspection* sheets' line (E374) |
| 4. Terminals, labels, the pan and the pack | 0.9.127 | E361, E375, E345, E370, E371, E379, E284, E279, E269, E346 | Every layout with a terminal strip (E361, E375); device labels on layouts, one a device (E345); the pans' layouts (E379); the build pack: its strip pictures, cut-outs and grommets, way covers, the door loom's box, initials and labels (E361, E375, E279, E284, E269, E346, E345); 3D pictures on sheets and the pack's front page, taken again |
| 5. The door's parts and the devices' bodies | 0.9.128 | E360, E378, E369, E276, E373, E358 | Door layouts with a cam switch (E369); the bill (E276's added blocks, E358's louvres); 3D pictures, taken again |
| — | **Build v0.9.128** | | |

## 4. The work

### PR 1. Step 0 and the fixes

- **Step 0.** This plan in as `docs/design-v0.9.x8.md`; the list level with the folder's (to E379, E35 marked, and any from E380 marked for this build); `package.json` to `0.9.124`; `CLAUDE.md` naming this build and its plan, with `kickoff-v0.9.x8.md`, `qa-v0.9.123-findings.md` and every `ref-*-not-for-repo` file and folder among what never comes in; §1's sketches into `docs/mockups/`. The user's file read with 0.9.123's code for E347, E353 and E376 (§2). Read the rules against the entries, and correct §2 if another is turned round.
- **E347.** Fail first: an enclosure light turned on changes the number of lights in the scene (`scene3d.ts`). Then the breaker's freeze, with the user's file: if it isn't the light, it's found and fixed here, or parked with what was tried.
- **E348, E349.** Fail first: a breaker's window glows; a flagged relay's LED is lit and its lever hasn't moved.
- **E350.** *Names* on Simulate's bar.
- **E351.** Fail first: KS-01's enclosure light through an internal wall gives no Check finding today.
- **E352.** Fail first: a two-point wire laid by hand into a lamp's *LT* is handed back to the router (`refitManual()`).
- **E353.** Found with the user's file; made to fail first once found, else parked with what was tried.
- **E354.** Fail first: a size change leaves the picture blank until the next frame; a 3D window folded and opened again draws into its old box.
- **E372, then E356.** Fail first for E356: with the window narrow, the view's height changes as the pointer goes onto a part.
- **E355.** Fail first: a plant tagged under *By Renumber* is kept with no tag, its text a prefix.
- **E357.** Fail first: one drawing, its wires' ids swapped, fans a terminal's wires the other way.
- **E35.** Made to fail in Chrome, else in the built app's web view; else parked again, with what was tried.

### PR 2. Design

- **E292, E301, E336, E321:** the built entries' rulings, a commit each.
- **E376** (Design follows Draft on networks), then **E368**.
- **E359**, the Needs line, as `x8-needs-line.png`.
- **E363, E367, E364** on the lists and the page, to R54; E364 as `t18-several-picked.png`. §6 says what the controller's and networks' lists took (E367).
- **E365, E366.**
- **E304**'s ruling last.
- Interface screenshots, dark and light, of every Design view, before and after this PR.

### PR 3. The title block and the drawing

- **E377**, as `n12-status-dots.png`, at its real size, in Ferrule's lettering. The format moves; the examples' scripts map their statuses. Every example's title block looked at before and after, side by side.
- **E374**, the examples' lists changed with it.
- **E362.**

### PR 4. Terminals, labels, the pan and the pack

- **E361, E375** to their mock-ups, on layouts, in 3D, in the strip's window and in the pack.
- **E345**, then **E370, E371, E379** (the pan's sizes read from the benchmark's files where they are), then **E284**.
- **E279, E269, E346** in the pack.
- KS-01's whole pack looked at as a PDF, every page. 3D pictures of KS-01 and CP-01, door shut and open, before and after.

### PR 5. The door's parts and the devices' bodies

- **E360, E378, E369, E276, E373, E358.**
- 3D pictures of KS-01 and CP-01, door shut and open, before and after; KS-01's bill and inventory.

## 4a. Checked against 0.9.123 in chat, before the build

- **E352 (F14):** `refitManual()` keeps a route made by hand only while it has three points or more; the test terminal's `dir` faces right.
- **E354 (F16):** `Modal.svelte` drops a folded window's body (`{#if !min}`); the scene is started once, `onMount`; `size()` calls `renderer.setSize()`, drawn again on the next frame.
- **E356 (F19):** the line under the view holds the hint, two lines while narrow, or the part's name, one line.
- **E357 (F20):** an id breaks one tie, in one place: the fan's sort in `wires.ts`.
- **E358 (X7):** `stands.ts`: a generic part is never a part or a device of its own; its shapes are *Box*, *Drawing pocket* and *UPS sled*.
- **E361 (T15):** `stripModel()` draws only the upper level's number and two screws, both on the upper step; `panel3d.ts` takes the block's colour and its fuse or knife from the upper level.
- **E362 (T16):** `labeldrag.ts`: a click picks the coil, a double click on a row goes to its contact (v0.8 E156), with its test.
- **E366 (T20):** *Import* is on Equipment's heading (`PlantList.svelte`, E300).
- **E370 (T24):** *Its size* is `DeviceProps.svelte`'s, for a block switch incomer only.
- **E373 (T27):** `partkeys.ts`'s hint names an operator screen, as `stands.ts`'s and `addGaDevice()`'s notes do.
- **E374 (T28):** the line is one of `DEFAULT_INSPECTION_CHECKS` (`model.ts`).
- **E376 (N10):** `NetworkView.svelte` offers one wired on a network but not on it in Design with a **+** (E321).
- **E377 (N12):** `titleblock.ts` has `REVISION_ROWS` 4 and a band printing the latest status; *For construction* is among the statuses offered.
- **E378 (N13):** `selectorPoles()` (`symbols.ts`) gives 1 to 4 poles, so 1 or 2 stages at two contacts a stage.
- **E346:** `PackPrint.svelte`'s last page has *Built by* and *Checked by* (a name, a signature, a date), with tick boxes on its rows and steps, and no initials.

## 5. Built as drafted, to be judged in testing

1. **E359:** amber at three quarters of what can be used before the spare wanted; the bar's spare % the same way.
2. **E364:** the *Picked* card's rows: tag and description edited in place, the device picked there, the badges and Check's mark, a click on a row.
3. **E367:** what the controller's and networks' lists took.
4. **E370:** the incomer's place its device's size, 140 × 136 until something feeds it; *Size from its parts* kept.
5. **E371:** the earth bar screwed down, with its yellow disc.
6. **E372:** the footer's words and the balloon's.
7. **E373:** a drawing pocket and a louvre named in the generic part's hint.
8. **E374:** a project with the old line keeps its own list.
9. **E377:** old text's mapping; *Issue*, *Date* and *Drawn* at 2.5 mm.
10. **E379:** how many ways take a second earth bar.
11. **E276:** an added block's maker's part beside its size, listed under its contactor on the bill.
12. **E279:** cut-outs of one size on one line, counted.
13. **E346:** one *Initials* box beside each step's *Tick when done*.
14. **E361:** the knife drawn as a blade in the strip's window and the pack too; each level in its own colour.
15. **The fixes,** E347 to E356, built as the findings suggest them, as the user didn't rule on them one by one.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

### PR 1 (0.9.124)

- **Step 0:** Bun 1.5.0, as fixed (`bun run bun:check`: the newest, out 18 Dec 2026). The list brought level with the folder's: E345 to E379, E35 marked, the rulings on the nine built entries; *Carried from v0.8, to rule* is now *Carried from v0.8: dropped*, as the folder has it. No other rule is turned round.
- **The user's file** (`L4-01_20261221.ferrule`) is format 116, saved by 0.9.116, not 0.9.123: 0.9.123 refuses it (R42). It was read through a scratch copy outside the repo marked as 0.9.123's format, which opened as it was, and nothing of it came in.
- **E347:** the user's file has no enclosure light, so its breaker's freeze wasn't the light's. What a breaker turns off shows parts drawn only while lit and lamps' halos, each built the first time it's seen; `warm()` builds those too, as the view opens. Not measured here: there's no graphics card to time a driver on.
- **E348:** a new colour-only state, `shows`, beside `glow`: a breaker's and a switch disconnector's window, a fused terminal's window and a socket RCD's flag. A fuse holder has no window in its model.
- **E349:** the relay's red lever moves 3 mm down its case while it's flagged; a contactor flagged keeps its plunger in, as before.
- **E351 (CK-143):** a wall runs from the enclosure's back to its front, as the 3D view draws it, so a door part over its line crosses it too. KS-01 has three: the enclosure light on the top (the user's case), a push button on the door at the wall's line and the drawing pocket inside the door, each said; its snapshot and benchmark have them. **To judge:** whether a door part should count, as a wall may stop short of the door.
- **E352:** in the prints, KS-01's TESTED and CP-02's lamps (sheets 3 to 13) now take their test wire straight down from the LT rail into the dot; the dog-legs round their right are gone. A wire into the dot from its left is never offered.
- **E353, found:** in a window too short for the modules' cards, the page's column squeezed the settings' card (its overflow hidden) to nothing, whatever was picked. Seen at 1100 × 800 with the user's file; nothing on the page shrinks now.
- **E372:** the balloon follows the pointer, 14 px right of and below it; a part with no tag of its own (a rail, a generic part) shows its name alone, *Generic part* for a generic part. Its words in the footer are four rows, as the footer's keys are.
- **Parked: E35** (the *Mounting* list closing on a click beside it). Tried in Chrome with puppeteer: KS-01's backplate unlocked and its part clicked, but the pick couldn't be made from a script, so the list was never opened; the built app's web view (Windows) can't be run here. Nothing in the canvas's pointer handling holds the click from it (no `preventDefault` but with Alt). To try again with the user, in the built app.

### PR 2 (0.9.125)

- **E292:** the one line asks *This line leaves out the point Alarm: keep it, with no terminals, or delete it?*, *Keep* first and bold (the ask's lead). Where the line can't be read, nothing is asked and its error shows as before.
- **E301:** MCP's `update_element` refuses any tag given to it; its description no longer offers one. The fixtures set their typed tags through `updateElement()`, not MCP.
- **E336:** each list says *Filter cleared to show …* in the flash line. The controller's and Network's lists have only *Check* to clear.
- **E321:** read by the ruling's example both ways: a LAN goes on Ethernet ports and a bus on a serial port, so a kind changed takes it off a port of the other sort. **To judge:** a LAN can still be put on a serial port's group by hand, as before (*Pick a group of Ethernet ports, or of terminals marked as a serial port*); the kind change doesn't allow that.
- **E376:** worked out, never stored: `wiredOn()` follows every wired port, and a plant's network is the one the wiring puts it on, else Design's. Nothing is written to the plant, so nothing goes stale. A plant's *Network* step still counts as to set where it was left so, though the wiring has put it on one: the step's test can't see the drawing (`plantStepHolds()`), to tidy later. **With the user's file:** its LAN's port (A? ETH1) has no wire on the drawing, so nothing on the LAN is followed from it and the display on the door isn't put on; its four devices read *in Design only*. Once that port is wired, Design follows.
- **E368:** *Go to network* lights its row on the network's table and scrolls to it; it stays lit until another is gone to.
- **E359:** the bar's spare % is the least share of the kinds there are, as the mock-up's one figure.
- **E367:** Parts' *Sort by* is *Tag*, *What it is* or *Device*, within its kinds. The controller's and Network's lists took *Compact* and keep their headings that fold; **neither took *Sort by*** (a controller's modules keep their order on the rail, a network's devices theirs) **nor tick boxes**, as nothing is done to several modules or networks at once. *Compact* there puts a row on one line: its name, what it is, its count and its mark.
- **E364:** *···* on a *Picked* row opens that one's own page, where its ··· is: a menu in each row was more than the page could carry. Several ticked parts get the same page (*N picked*, a row each), their tags read, as R53 has a part's tag Renumber's.
- **E365:** each range's *Put in* starts as the original's system; *Put copies in* stays only for blank copies, which have no ranges.
- **E366:** *Import…* toggles its window, as *Check* does.
- **E304:** the fly-out's *Done* goes plain while any point's rule is being built in it.

### PR 3 (0.9.126)

- **E377:** a run of two at one status is written as the mock-up writes it, *A, B*; three or more as a run, *C–E*. A status that isn't one of the five, in a file or over MCP, is mapped as it opens (*For construction* to *Issued for construction*, anything else *Provisional*, its words put at the end of that revision's description). The revision list on a sheet (AN-14) now shows *Provisional* where its status was empty, as every revision has one of the five: CP-01's and DB-01's cover sheets moved for it. The *Description* row's text is at 1.8 mm; a status's name squeezes, by *textLength*, where its issues leave it too little room. KS-01's case is a new sheet, *Title block* (its last), revisions A to H across the five, H cut: the fields sheets' latest revision reads H, so sheets 27 and 28 moved too.
- **E362:** Simulate's click on a row goes too, as Draft's does; the key list's row is *Click a row of its table*.
- **A `node_modules` link** went into PR 2's E292 commit by mistake (the worktree's link, which `node_modules/` in `.gitignore` didn't match); PR 2 takes it out and `.gitignore` matches a link too.

### PR 4 (0.9.127)

- **E361:** a block's numbers turn to read along it when it's half as long again as it's wide, once each number's size is worked out (uncapped), so all of a strip's turn together or none do. The one line is the canvas's; a printed layout keeps its strip as before, with its fuses, knives and jumpers as E375 draws them.
- **E375 with E361:** a block's fuse, knife and jumper marks are held inside the block, in the pack's pictures as on the canvas: X19's lone disconnect's mark had run off its block's top in the pack.
- **E345:** a door device's label is drawn on the door's inside view, above the device's back, and not on the door's front; where a device has no trunking above it, the line says *on the backplate above it*.
- **E379:** a six-way pan is 350 × 421 mm, a new one's place 350 × 475 as before; the shroud is a band over the busbar and two legs; the neutral bars sit under the legs, the earth bars right, then left.
- **E279:** a round cut-out on a side, the top or the bottom is a gland's, and isn't given a grommet; on a backplate every bare one is, one size a line.
- **E284:** a pan's way covers are a line of the bill (*Way cover*, by pan), and the inventory's own line goes.
- **E269:** with the loom's box gone, a generic part's hint loses *operator screen*; nothing else of it moves.
- **E346:** the *Initials* box is 28 × 9 mm at the foot of each step's *Tick when done*, its label 4 mm.
- **Looked at once built:** KS-01's whole pack as a PDF, every page (83), and the 3D window for KS-01 and CP-01, door shut and open, before (0.9.123) and after: nothing out of place but the mark above, fixed.

### PR 5 (0.9.128)

- **E360:** a cam switch or rotary on the door, in 3D, gets its coupling behind the door and its pointer and *I*/*O* marks on the front; the pointer is what Simulate turns.
- **E378:** a cam switch's body is square, 43 mm a side unless its device gives its size; its depth 33.5 mm and 9.5 mm a stage after the first, unless given. Its front plate is its device's *Handle width*, else 48 mm (the device's field shows 48); KS-01's cam switch is given 64 × 64.
- **E369:** on the door's layouts the cam switch is its square front plate and its lever, its square body dashed behind on the inside view. The lever is kept to the hub's height, so the plate's words under it (KS-01's *SOURCE*) still show.
- **E276:** the device's fields are *Contact block, proud (mm)* (empty, 34) and *Contact block's part*; the bill's line is *<device>: contact block, 2 way* or *4 way*, by the contacts drawn past those built in. The format moves (125), with E358's *Louvre*.
- **E373:** the hint and the notes name *a drawing pocket, a louvre* among the generic parts.
- **E358:** *Louvre* is a generic part's shape: drawn with its slats in 3D, a bill line *Louvre, W × H × D*; KS-01 has one on its right side, 150 × 150, its cut-out 112 × 112, under the fan and in line with it so the side still marks out in one pass: a KS-01 case, so its right side's layouts move with it.

## 7. What follows

- The user's QA of 0.9.128.
- **N1's review (E320):** the grid, the import's review engine, how *sets* come in, and E296's look, with mock-ups, as R54 has them. Then E296 and the rest of E320 are built.
- **N11:** a UX review of the rest of the app, after N1's, as Design's was (E319).
- **v0.10:** Verify and the wiring pack (`..\v0.10.0 Notes\`).
