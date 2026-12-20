# v0.9's seventh build: the fresh-eyes review's faults, and parts sorted from plant (48 entries, six PRs, one build)

*Written 19 Dec 2026, from `main` at 0.9.110 (v0.9's sixth build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E210 to E263** but E218, E237, E240, E255 and (during the build) E258, which are struck through: logged and ruled 19 Dec 2026 in chat. E210 to E212 are from the morning after the sixth build, E213 to E215 from the user's `qa_notes`, E216 to E231 from the fresh-eyes review, in which a small plant panel was drawn from scratch through the app, E232 and E233 from ruling on E227, E234 to E242 from the user's QA of 0.9.110's build pack, E243 to E250 from his look at the panel drawn in the review, E251 to E254 from checking the build pack against what's published, and E255 to E258 from his remarks on those. Where the list and this plan disagree, the list wins and this plan is corrected.*

**Started 19 Dec 2026, on the user's word.** Nothing was logged from E259 when it began.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E210 to E262, in full, with the section's note, and the entries they name. **Ruled** is the user's word. **As drafted** is a proposal he has seen: build it as written. Pointers are as read at 0.9.110. The entries were swept for consistency three times on 19 Dec 2026, most by running 0.9.110's own code and the rest by reading it: lines marked **From the sweep** are what that changed, and are built as the rest are.
3. `docs/functional-specification.md`: the statements each entry leads to.

Nine sketches, eight of the build pack's pages and one of before and after, brought into `docs/mockups/` at step 0 from the folder's `mockups\`: `e235-build-inventory.png`, `e238-on-a-rail-page.png`, `e238-e241-whole-rail-page.png`, `e242-mark-out-page.png` (E236's and E239's too), `e242-rail-and-trunking-page.png`, `e242-large-panel-pages.png`, those two on a 1000 × 1800 panel, `e244-e248-before-and-after.png`, `e254-put-together-page.png` and `e256-finish-page.png`. Four more in the folder aren't brought in: `e236-e239-mark-out-page.png`, `e237-rail-and-trunking-page.png` and `e237-e240-large-panel-trunking.png`, superseded by E242's, and `e255-gland-plates.png`, whose entry is struck through. They show what goes where, not the look; where an entry and its sketch disagree, the entry wins. Each entry's *To look at once built* says what to look at.

## 2. Ground rules

### How the PRs go (ruled 19 Dec 2026; in place of *one step, one PR*)

- **Six PRs, by theme** (§3), in order, the build pack one of its own.
- **Each entry is a commit of its own in its PR,** named for it (*v0.9 E216: a motor is plant*), with its tests, its specification and its KS-01 case in the same commit. Each PR is merged with a **merge commit**, not squashed, so the entries stay apart on `main` and one can be taken out on its own.
- **The whole test run is done here once before each PR goes up,** with `bun run typecheck`. While an entry is being built, only its own tests and those near it.
- The version moves on by one a PR. The documents are synced to the v0.9 folder after each PR.
- No waiting is needed for the sake of usage.

### Rules

- **The version** goes on from `0.9.110`: PR 1 is `0.9.111`, so the build is `v0.9.116`.
- **Two rules are added,** in the commits that build them: **R51,** *anything outside the panel that draws power or is used by it is plant*, sockets and transformers staying parts as they never have controls on them (E216); and **R52,** *what's purely physical, such as a grommet, a tray or a bracket, is Panel's generic part, with its size and its cut-out; it's never a part or a device of its own* (E226).
- **R6 gives way in one place,** by E225: a part's device is picked in its Properties in Draft as well as in Design's *Parts*. It's one value, held once. Add it to R6 as an exception.
- **R9 gives way in one place,** by E219: a new 13 A socket starts with *Built in: RCD*, as most in a panel have one. Add it to R9's exceptions.
- **R48's words are put right,** by E232: a wire on a part's terminal that goes is left with a free end, as v0.8 E366 made it, not taken with it.
- **R41** stands, with *Ctrl+C* a new row of `keys.ts` beside *Ctrl+V* (E230), and dragging a wire's end another (E233).
- **Entries turned round,** each by the one that says so: v0.5 A70 in part (E225), v0.8 E61 for modules and E94 in part (E227), v0.8 E76 for modules and plant (E232), v0.8 E106 (E216), v0.8 E111 in part (E217, E219), v0.9 E120 in part (E215), v0.9 E196 (E226), v0.5 A60 in part (E231), v0.9 E22 for rail and trunking (E242) and for what's on a rail (E241), v0.9 E10, E166, E167 and E168 in part, for rail's and trunking's pilots and studs (E242), v0.9 E10's order of steps (E251) and where the pack ends (E254, E256), v0.9 E153 in part, for a pan assembly's fixings (E242), v0.8 E89 and E137 in part (E246), v0.9 E85 in part, for the order pieces are numbered in (E242), v0.9 E19 and E106 in part (E235), v0.9 E172 in part (E239), and v0.9 E194 in part (E219).
- **R39:** Check gains only E220's and E230's for main contacts on no coil, and E232's two: its line for terminals gone, in place of CK-78, and one of information where plant's terminals aren't its device's. And E243's, for an RCD or an RCBO whose load's neutral doesn't come through it, and E249's, for a digital point with one wire of its two. Its line for plant not drawn covers a half that isn't (E221). It's the same list that Design's *No device* chip counts (E213). It loses what E213, E214, E217, E219 and E222 take away.
- **R40, the new names:** *Opening…* and *Making…*; *Motor* (a plant's mark); *Type* with *13 A* and *Commando*, *Phases*, *Rating*, *Gangs*, *Built in* and *Allow for (A)* on a socket; *Generic part* and its *Depth*; *Device* with *New…* in Draft's Properties; *Take them off* on a view with terminals gone; *Legend*, *Abbreviations*, *Got*, *Done*, *Centre line*, *From and to*, *Butts up to*, *Device labels*, *Second label*, *Put together*, *Bonding*, *Bonded to*, *N/A*, *Finish and sign off*, *Built otherwise than this pack says*, *Built by*, *Checked by*, *Finishing checks* with its four parts, *Tick when done* and *From the rail's left end* in the build pack, where *What the marks mean*, *Key*, *Short forms* and *Checklist* go. *Metal shelf* goes.
- **The file format moves three times,** in PR 2 (E216, E217, E219, E226), PR 4 (E242, *Pilot (mm)* gone from *Rules of thumb*; E253, *Second label*; E256, the finishing list) and PR 5 (E232, a view holding its terminals that have gone). The examples and KS-01 are rebuilt; nothing older is converted (R43).
- **R45, hard:** the user sent pictures of sockets in chat. None is in the folder, and no maker's name, number, mark or distinctive look goes into the repo.
- **No library is added.**

## 2a. Where the entries meet

- **What's a part and what's plant:** E216 takes the Motor part out, and E229's search then has to say where *motor* is. E217 and E219 are one part, built together: E219 settles that it has no device, E217 gives it *Commando*.
- **What has a device:** E213 (an earth bar may), E214 (a strip doesn't, its terminals do), E219 (a socket never), E226 (what's physical never). E225's *Device* box is shown on what still takes one, so it comes after them.
- **An RCBO:** E220 says which of its poles is on the pan, and E243 that its neutral comes through it. Built one after the other, on the same cases.
- **The bill's words:** E213, E219, E224 and E226 each change a line with *(no device picked)*. One function words them all.
- **Gland plates** aren't modelled (E255, struck through): what's drilled in them is the site's. E254 has one line, always there, to bond them. It says what's bonded to what and never how: no size, crimp or stud anywhere in the pack.
- **What's screwed down where:** one rule, written for E222 and read by E219 (a socket), E226 (a generic part) and v0.9 E209 (a door switch, a light): by where a part is, not what its device is ticked for, and through only where it has a cut-out. E226 is built in PR 2 and looked at on a side only once E222 is in.
- **Kinds of device that go:** *Motor* (E216), *Socket outlet* (E219) and *Metal shelf* (E226) go from *Suits*, *Generic sizes* and the shared library's list together, and nothing is lost from the library.
- **The pack's order:** E242 is the frame and its order, and E251 puts it first. E254's and E256's pages end it. E252's lines are E256's list, with the label line worded by E253, so both come before it; and all of them are ticked as E236's boxes are. One go at the steps, not four.
- **The pack's pages:** E224 names what's on the list E235 makes one of. E242 comes first: it sets the order pieces are numbered in, which E235's cut list ticks off, and takes most of the rows E236 gives a box to. E238's figures use the room the fitting steps have at their left. E236's boxes take a column from every list.
- **To draw:** E221 (a plant's section not drawn) and E227 (a module's channels not drawn) are one count. Both place what isn't drawn yet, and refuse when nothing's left.
- **No blank views:** E227 takes away every way to one but a module made smaller, and E232 is what that shows instead. Built one after the other.
- **An input's return:** E249 looks for it and E250 keeps the sheet readable when it's drawn the usual way, on a 0 V rail under the controller.
- **Loose wires:** E233 is how a wire left by E232, or by a breaker losing a pole (v0.8 E366), is put back to use.
- **Copies:** there are three ways of copying today, and none does as another does. E230 makes them one, with pasting the fourth: a copy keeps what it is, and never what it was joined to outside the copy. A template alone keeps a contact on a coil outside it, and lists it. E221 (a Power view), E227 (a module's view) and E225 (a copy keeps its device) are what it must hold to.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. The build set up, Bun and the checks | 0.9.111 | Step 0, E211, E212 | None |
| 2. What's a part, what's plant, what has a device | 0.9.112 | E216, E257, E219, E217, E213, E214, E226, E224 | KS-01's motors and its shelf; every sheet with a socket on it, schematic or layout (CP-01, CP-02, BMS-01, KS-01); bills of materials and symbol legends on sheets |
| 3. The panel | 0.9.113 | E222, E220, E243, E231, E245, E247 | KS-01's new cases (E220, E222); its views at their surface's own scale, if that scale was one worked out (E231); every layout sheet's tags, a fraction lower, and its strips' names (E245). A 3D picture on a sheet moves only when it's taken again (E247) |
| 4. The build pack | 0.9.114 | E260, E242, E251, E238, E241, E235, E253, E254, E256, E252, E236, E239, E234 | KS-01's cut list, its pieces numbered in fitting order (E242); every layout sheet's backplate, its corners cut off (E260) |
| 5. Plant, controllers and their wires | 0.9.115 | E221, E246, E250, E249, E227, E233, E232 | KS-01, sheet 5 (E232); plant with terminals top and bottom whose name hasn't been dragged, of CP-02's two, DB-01's one and KS-01's one (E246); wires crossing a channel's name with a rail under its module (E250); CP-02's UPS fault, its second wire drawn (E249) |
| 6. Quicker drafting, and the app | 0.9.116 | E223, E230, E228, E229, E225, E248, E244, E215, E210, E259, E261, E262, E263 | Any rating a wire runs through (E244); in the build pack, the picture of what bonds to what, its gland plate where the panel's are (E259) |
| — | **Build v0.9.116** | | |

## 4. The work

### PR 1. The build set up, Bun and the checks

- **Step 0.** This plan in as `docs/design-v0.9.x6.md`; the list level with the folder's; `package.json` to `0.9.111`; `CLAUDE.md` naming this build and its plan, with `kickoff-v0.9.x6.md` among what never comes in and §2's *How the PRs go* in place of *One step, one PR*. Read the rules against the entries, and correct §2 if another is turned round.
- **E211.** Bun's version in one place, read by CI, the publish job and anyone building. `bun run bun:check`. Run it, and put what it says in the report.
- **E212.** The download tried again; an older run on the same PR stopped; a test stopped at 30 s; `main`'s run looked at after each merge. **The change log finds a PR only by a squash's *(#n)*** (`prsInLog()` in `scripts/changelog-lib.ts`): it's to read a merge commit's *Merge pull request #n* as well, with a test, or this build's release says nothing was built.

### PR 2. What's a part, what's plant, what has a device

- **E216.** *Motor* among plant's marks; the Motor part, its group in *Parts* and its device kind gone; R51. Make the drive fail first: a plant's power output of three Lines and no Neutral feeds nothing today. KS-01's five motors become plant and its motor device a plant's, each case keeping its finding.
- **E257.** After E216, which makes the motor plant and gives a drive's output its three phases: the band then follows from what feeds it. Seen failing on the review's drive, its U, V and W in an extra-low voltage cable.
- **E219, then E217 (one part, two commits).** The socket with no device: *Gangs*, *Built in*, *Allow for (A)*, its size from its gangs. Then *Type*, *Phases*, *Rating* and the isolator. The service sockets in CP-01, CP-02, BMS-01 and KS-01 at their new size, their layouts moved so nothing clashes. KS-01 gains a five-pin socket below the boundary.
- **E213, E214.** An earth bar never counted as left to do. A strip's page with its terminals' devices in place of its *Device* box, and Check's line of information.
- **E226.** The *Metal shelf* tool, device and model gone; *Generic part* with a *Depth*; *Stands on* listing generic parts; R52. KS-01's shelf becomes one, with what stands on it still not marked out as screwed down.
- **E224.** A breaker listed by its function, poles and rating, with one function naming everything that has no device: lamps, buttons, selectors, isolators, fuses and terminals as well as breakers.

### PR 3. The panel

- **E222.** Make it fail first with parts that **have a device**: the sixth build's tests used parts with none, which is how it was missed. A light and a door switch on the top, each device ticked *Side* only and with no cut-out: marked out, fitted, and no warning. Then the table the sweep made, as a test: nine kinds of mounting on each surface, each marked once. KS-01 gains the case. Look at its whole pack as a PDF.
- **E220.** Each pole's line compared with the way it's on. KS-01's five breakers are all right today, so its case is a new one. A one-module RCBO with its neutral drawn is tried first, as it must have a way to be right. Then the drop near a way.
- **E243.** Make it fail first with the review's circuit: a one-pole RCBO, its socket's neutral straight off the rail, and Check silent. Then with the neutral through it, and through the wrong one of two. CP-01's and KS-01's two-pole ones mustn't be said.
- **E231.** The scale worked out again only where it equals what was worked out for the old size. CP-01, DB-01, CP-02 and BMS-01 are at their fitted scales now and mustn't move. KS-01's surfaces are at 1:7.5 where 1:8 is the fit: find out whether its script sets that before changing anything. Backplates split from one keep one scale.
- **E245, E247.** The tags on a layout, measured on their capitals at each scale; the controller's model, from its ports, its terminals and its channels. Look at CP-01's host (two Ethernet, two USB) and CP-02's (two Ethernet, one USB).

### PR 4. The build pack

- **E242** first of the pack's. The order is a function of its own, tested before any page is drawn: a long upright each side with cross runs between; the review's, uprights between a top run and a cross run; two lengths end to end; four in a ring; runs that stop 15 mm short (CP-01's). `cutPieces()` numbers by it, so the cut list, the marking-out page and the step can't differ. Then the marks: no pilot or stud left on any example, and corners for what's screwed down alone, a pan among it.
- **E251.** The order of the steps: look at each surface's in a row on KS-01, as a builder would meet them.
- **E238.** A rail drawn with figures along it for its parts, staggered as `dimLevels()` does. A test on every example: each part's place along the rail plus the rail's start is its place on the plate.
- **E241.** Its page is E238's, so they're built together.
- **E235.** The checklist's tables gone, its tags into the inventory. A test on every example: nothing on two lines, every part on it in a step, and every step's parts on it.
- **E253.** After E235, which makes the inventory it's counted in. The labels are one list, read by their tab and the pack. A test on every example: a row for each device on a plate, a side or inside a door, and none twice.
- **E254, E256, then E252.** The last two pages, then each step's *Tick when done*. *Finishing checks* comes with E256 and is the one list: the last page prints it all, and a step (E252) its part of it. A test changes a line and finds it in both. Print E256's and fill it in by hand: is there room to write?
- **E236, E239, E234.** The box on every row of every step, the piece's name on *Where you are* and in the title, and the *Legend*. Last, as they touch every page: KS-01's and CP-02's packs, and a full 1000 × 1800 one made in a scratch project, looked at whole, as PDFs, as a builder who has never seen one, with the pages counted against 88, 69 and 62 today.

### PR 5. Plant, controllers and their wires

- **E221, E227.** *To draw* counts what isn't on a sheet, a plant's section or a module's channels, and places it. A module's view lands with every channel not drawn yet, and is refused when there's none.
- **E246.** The break's side, and the name of plant with terminals both ways. A test of every mix of sides: left never says *controls* and right never says *power*.
- **E250, E249.** E250 first: seen failing with the review's controller sheet, its 0 V rail made as long as the sheet under the controller, and the controller nudged up one and back. Then E249, with a wire off each kind of point in turn: an input's signal, its common, each side of an output. Only the first is said today. Tried on the examples already: CP-02's UPS-01 fault has one wire and is mended with it, and nothing else should be said.
- **E233.** Before E232, which needs it. Make it fail first with the mouse, not only in code: a loose end dropped on a terminal looks joined and isn't.
- **E232.** Make it fail first: CP-02's A16-7 cut from 16 channels to 8 loses 9 wires, and a plant cut from 8 terminals to 2 loses six. The view keeps what has gone and draws it crossed; `syncPlantViews()` keeps its wires. Every way a module or a plant loses a terminal goes through there (*Generate*, its terminals' table, a device given or *Take the device's*): a test for each. KS-01's blank view becomes the case. Then the line of information for plant whose terminals aren't its device's, seen failing too: a plant's device cut from four terminals to two adds no finding. It goes by numbers alone, not by `plantDiffersFromDevice()`, which counts a reworded id.

### PR 6. Quicker drafting, and the app

- **E223.** One box does this, the one for a part's number settings (`Props.svelte`, its `oninput`). Every other number box already waits until it's left.
- **E230.** First the one way of copying, taken from `stampTemplate()` and read by `Ctrl+D`, a sheet duplicated and a template, with the sweep's seven parts as its test. Then pasting, on the page's own copy and paste events, so whichever was copied last is pasted, and it works over plain http too.
- **E228.** Two wires or more set together.
- **E229.** Parts found by what they're used as, and where to look for what isn't a part.
- **E225.** The *Device* box in Draft, offering what Design's *Device* step offers, *New…* from the part as drawn wherever it's pressed, and *Devices* on Draft's bar. Last of the drawing entries, as it's the largest and leans on PR 2.
- **E248, E244.** *N* on a new supply, then the numbers and ratings that run into what's next to them: a row of terminals 3 apart at four, five and six characters.
- **E215, E210.** One zoom and place for every sheet; the *Opening…* notice, looked at with CP-02, which takes about six seconds to make.

## 4a. Checked against 0.9.110 before the build

- Every entry but E218, E237, E240, E255 and E258 is in one PR and no other, and every file, function, rule and statement of the specification named is there. The folder's list, rules and specification are the repo's up to E209.
- **E231 seen failing:** a new panel, 600 × 800, made 800 × 1000 × 300 keeps its backplate at 1:6.1 (it needs 1:7.6) and its top at 1:2.5 (it needs 1:3.4).
- **E216 seen failing:** a drive's output run in code feeds none of its motor's supplies.
- **E222 seen failing:** the review project's pack lists the light and the door switch and has neither in any of its 16 steps.
- **E230:** `Ctrl+D` copies parts and not the wires between them.
- **The sweep's:** a coil, its contact, another coil's contact, a lit button, its lamp, a terminal with a fixed tag and a jumper, copied three ways, come out three ways (E230). CP-02's sheet 16 duplicated draws its controller's view and eight plant a second time. On the top, a part ticked *Side*, *Door* or *DIN rail* alone isn't in the pack (E222). KS-01's bill has 13 *Door device (22 mm)* (E224). Six kinds of wiring and parts in the field are told they aren't plant (E216).
- **E242:** its order tried in code on the review's panel, CP-01, KS-01 and four made up (uprights with cross runs, a frame, two end to end, a ring): each piece comes after what it butts up to, but the one a ring has to start with.
- **E249** was tried in 0.9.110, a wire off at a time, and its rule on all five examples; **E250** by hand in the app.
- **E257 seen failing** on the review's project, in its *Cables*. **E251 to E254 and E256** are new pages and lines: what they name is checked and their pages are sketched, but none of them has been tried.
- **E243 to E248** were tried on the review's panel: E243 and E248 in 0.9.110 itself, E244, E245 and E246's foot in a scratch copy of the code, thrown away, which is what the sketch shows. E247 was read, and seen in the 3D picture.
- **E227:** tried on CP-02's A16-7: placed full it's 88 units wide, dialled back to 8 it's 44 and hasn't moved, and the next takes IO9–IO16. `Ctrl+D` with all 16 drawn makes a blank view today.

## 5. Built as drafted, to be judged in testing

1. **E217:** an isolator, an RCD or both built into a commando socket; the four-pin one.
2. **E219:** 50 mm deep; 13 A allowed for; a new one starting at two gang with an RCD.
3. **E220:** an error, not a warning; a wired breaker dropped near the pan going to its own line; an RCBO with no device taken as one module a line.
4. **E225:** the Devices window showing the device of the part picked on the sheet; *New…* starting from the device it has already.
5. **E226:** *Generic part* as the tool's name; *Stands on* kept.
6. **E230:** pasted where it stood on its own sheet; no *Cut*; not between projects; main contacts on no coil said by Check, as information; a template keeping a contact on a coil outside it.
7. **E229:** a part found by a use is placed as that use.
8. **E227:** as many channels as fit, where what's left is wider than the sheet.
9. **E214:** a strip's terminals with no device as one line of information.
10. **E215:** each tile keeping its own zoom.
11. **E216:** a motor drawn as the usual plant box with the mark on it.
12. **E233:** a square at each end of a picked wire; a loose end dropped on a wire making a tee.
13. **E234, E235, E236, E238 and E239:** *Legend*; the checklist gone; a box on each row; parts measured from the rail's one end; the piece's name in the title.
14. **E242:** the longest piece of those free to go on first; *Butts up to*; all of a surface's rail and trunking on a page; the same line for studs and bolts. One check figure a line, none for its ends.
15. **E243:** an error, not a warning; an RCBO's one module in 3D.
16. **E244:** ratings as well as terminal numbers.
17. **E246:** a break along the foot where its side is taken.
18. **E247:** its plugs coloured by channel; two rows where one doesn't fit.
19. **E251:** what's screwed down after the trunking.
20. **E252:** which step has which lines; the trunking's line only where it's within 60 mm of the edge.
21. **E253:** that where the second label goes is a choice, and its line leaving the builder to judge what can be seen.
22. **E254:** lines for the top and the back; the enclosure bonded to the backplate.
23. **E256:** *Finishing checks* in four parts, and what's in each; *Built to its build pack, and the pack signed* among the inspection checks.
24. **E249:** a point reading as wired only with both.
25. *E258: struck through during the build.*
26. **E210, E213 and E221:** the notice on every way a project opens; an earth bar on the bill by its size alone; *Place…* beside *Controls: not drawn yet*.
27. **E232:** the X printing; plant whose terminals aren't its device's being information, not a warning.
28. **E259, E261 and E262:** a gland plate for each 600 of width; which leads there are, and where; the heights a door's locks change at.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

- **Step 0.** The list, the rules and the specification in the folder were the repo's up to E209; the rules read against the entries turn round nothing that §2 doesn't name. `bun run bun:check`, run here on 19 Dec 2026: fixed at 1.5.0, and 1.5.0 is the newest (out 18 Dec 2026).
- **E211 (PR 1).** The version is `packageManager` in `package.json`. The README and `docs/BUILDING.md` give no number: they say where it's written, and a test holds them to it. `BUILDING.md`'s size of a Windows download is put right with it (about 80 MB zipped, on 1.5.0).
- **E212 (PR 1).** A refused download is tried twice more, after 30 s and after 90 s.

- **E216 (PR 2).** The mark is 5.5 mm across, not 4 as the others are: at 4 its *M* and *3~* would be under 1.8 mm (R30). A motor whose power input has one Line reads *1~*, as the part's *Phases* had it. KS-01's PUMP has the *Pump* mark, which its part was set to; WIDE NUMBERS' wires are set as panel wires by hand, as a field core prints no number and the numbers are its case; sheet 7's motor has lost its *Rating*, which plant hasn't: its case for a dragged rating stands on the fuse and the transformer.
- **E219 (PR 2).** The RCD is drawn as contacts with the residual current core round them and no cross, as there's no breaker in it. The examples' rails are laid out again only where the socket was: CP-01's and BMS-01's third rail stops short of it, and CP-02's is under its rails, its old room on the rail left spare. KS-01's has 1 A allowed for, so the RCD over it isn't over its rating at rest, as it wasn't.
- **Print pictures (PR 2).** CP-02's sheets 11 and 12 differ from one build of the example to the next by a wire or two at a selector's feed, on 0.9.110 too: the router's, not this build's. They're passed over in the diffs.
- **E217 (PR 2).** *Isolator and RCD* is one set of contacts with an isolator's bars and handle and an RCD's core, worked by one click, as off or tripped the socket's as dead. A commando one prints its rating and pins under its tag (*32A 3P+N+E*), as nothing else on the sheet says which it is. KS-01 has a sheet for this build's cases, 39, *Sockets and RCBOs*, on a supply of its own so sheet 1's loads are as they were: its *of 39* is on every sheet's title block, and sheet 7's wire sizes table starts higher for four more rows.
- **E213 and E214 (PR 2)** are one commit, as they're one function (`rowNeedsDevice`) and the same two pages. A strip's row in *Parts* has no tick any more, and its page no *Set up*: *Set device* on it gave every terminal the one device, over those they had, as its *Device* box did. KS-01 says six strips' terminals have no device, as information.
- **E226 (PR 2).** A part with something standing on it can't stand on another itself, so there's no pile to follow. The generic part's *Door cut-out* box is *Cut-out* now, as it's on any surface. *Against the enclosure's depth* is where a device's depth is read against it, behind the door: Check has no line for a part deeper than its enclosure, and none's added. KS-01 has the entry's bracket too, *BR1*, on the left side.
- **E224 (PR 2).** In *Place parts…* and Design's *Parts* a part is called by its kind alone (*RCD / RCBO*), and on the bill and the pick list with its poles, rating and the like: the lists have its tag and its label beside it. *Connector block* in *Place parts…* is *Earth block*, its name everywhere else. A door handle isn't *(no device picked)* once its isolator has a device, as it's that device's and there's nothing to pick.
- **E222 (PR 3).** A part on a rail inside the door is read as on that rail, so one ticked *DIN rail* has no finding there: it was said to be on a door. A part ticked *Backplate* alone that sits over a rail is fitted on that rail in the pack, as the pack goes by where it is, and Check says the two don't agree, as before.
- **E220 (PR 3).** Lines are compared as sets, not in order: a three-pole breaker on the right of a pan has its poles the other way up from one on the left. A two-pole one on two lines goes to a pair of its own lines too, where a way has them side by side.
- **E243 (PR 3).** *An RCBO* is said where its rating or its device gives a breaker's curve (*C32A 30mA*), else *an RCD or RCBO*: the part is one, and nothing else on it says which. The loads one feeds are said together, one finding a breaker.
- **E231 (PR 3).** KS-01's surfaces are at 1:7.5 because its script sets them, after the panel's made its full size, so nothing there changes. A view that would run past the border is moved in, but never past where a layout starts on a sheet, as its title and size are outside its outline.
- **E245 (PR 3).** A device on an upright rail whose name is too long to read up it reads across, where that's inside its box (KS-01's K8-8 and K8-54). A strip of a terminal or two, shorter than its plate, has the plate turned, so it covers less of what's beside it (CP-02's X4 and X5). The pack writes no tags on its drawings, only numbers: they're centred the same way.
- **E247 (PR 3).** With ports, a controller's terminals are all along its foot, as its ports have its top. A universal module's plugs are one colour, as it's one kind of module whatever its channels are set to.
- **Found, not built (PR 3).** In *Export layouts…* a narrow view at a page's right can have its heading run on past the border, as room is kept for the view and not for its words: KS-01's wall, now the top is on that page. It isn't an entry: for you to log or leave.
- **E258 taken out (PR 3).** Ruled during the build, 19 Dec 2026: it's gland plates that are typically rounded, not backplates. It was built and taken out again before the PR merged, so a backplate's corners are square everywhere, as they were, and its DATUM is said as every other piece's is.
- **E259 to E262 added during the build,** ruled by the user on 19 Dec 2026 from makers' sheets and models he sent (none of them in the repo: the shapes are the common ones). E260 is built in PR 4, as the pack draws the plate; E259, E261 and E262 in PR 6, the last. E259's plates are on the top, not the bottom as first drafted, with a setting for the bottom (his ruling, the same evening). **E263, a rain canopy, added the same evening** on his word, in PR 6 too.
- **E260 (PR 4).** CP-01's and BMS-01's upright trunking ran the plate's whole height, so over its corners: it's 25 mm in at each end now, 1100 long, and their sheets, cut lists and packs move for it. Check's warning is CK-44's, beside *is off the backplate*. A door isolator's body isn't moved onto a cut corner by its handle, as it isn't moved off the plate.
- **E242 (PR 4).** KS-01 has a case of its own for it, trunking that butts up under PAN1 on backplate C1 (sheet 38), as no example had any: sheet 38, the layouts and the cut list's numbers move for it. Holes a surface has are on the same page as its lines where they fit under them. The numbers on the page are the cut list's, so a surface after the first starts where the last left off. A short piece's number stands off it.
- **E238, E241 (PR 4).** A terminal strip alone on its rail has the rail's page too, so where it starts is said; its own pages follow. The first part on a page carried on has its figure though it touches the last, which is on the page before. An upright rail is drawn turned, its top at the left.
- **E235 (PR 4).** Label plates are on the inventory by their numbers, not their words, as their steps have both. A hole's size and count are in its drill step alone, and *cut-out not set* on its marking-out page, where it's asked for.
- **E253 (PR 4).** Their rows are in the order they're fitted, so the tape comes off in the order it's used, and *Where* gives a rail by its cut list number, as the pack does. A pan assembly has labels too, by its tag. A part with no tag has none: there's nothing to print. CP-02 has 79 devices off the door with two each, and 61 on it with one on their backs.
- **E254 (PR 4).** With more than one backplate the enclosure is bonded to each, a line each, and *The backplate the supply comes to* to the incoming earth, as Ferrule isn't told which that is. An internal wall has a line too, *if it comes off*. The picture has a door open at each side the panel has hinges, however many doors there are.
- **E256 (PR 4).** The pack's last page isn't numbered as a step, as nothing's built on it. *This pack* names the project where the panel has no name.
- **E252 (PR 4).** A step over several pages is taken as one job on one piece, however its pages are numbered: the door's label plates, eight pages on KS-01, are ticked once at the last. A line of the project's about trunking isn't printed where a surface has none, nor one about device labels where nothing fitted has a tag. Rail and trunking goes on over the page past 20 pieces, not 24, so there's room for its list.
- **E236 (PR 4).** The box is the row's first column on every list, a strip's too, where it was last. A strip takes 26 lines a page, not 34; CP-02's X1 and KS-01's X0 go on to a page more. A mark over two lines (a cut-out's two corners) has one box.
- **E239 (PR 4).** Where a panel has more than one door or plate, each keeps its short name on it (*C1*) and the piece's whole name goes under the picture. A step that cuts out is titled *Cut-outs in the door*, as *Cut out the door* read as cutting the door.
- **E234 (PR 4).** The mark for a pan assembly's fixing said *where it was marked*; since E242 it's marked through its own hole, so it says that.
- **E221 (PR 5).** Check did say something of a plant with half of it drawn: a warning naming its terminals by number (CK-8). It's the one line of information now, as for plant on no sheet, and not both. Plant on the network sheet alone is no longer *not drawn* in Design's list.
- **E227 (PR 5).** A sheet duplicated and a template placed leave out a module that's all drawn with E230, in PR 6, which makes the four ways of copying one.
- **E246 (PR 5).** CP-02's network switch has its power at the foot, so its name is beside it now and met a note on the sheet, which ran into its box already: the note is on two lines, under it. No plant of DB-01's or KS-01's moves: KS-01's one with terminals both ways has them on every side, so there's no side for its name.
- **E250 (PR 5).** Seen failing in a scratch sheet: with the rail where the wires turn, they were laid again at the first place there was room, close under the module and through the names. Looking at the examples, wires ran through names with no such turn as well, so every wire through a channel's name, or through *SPARE*, is laid again, rail or no rail. Moved by it, all for the better: CP-01's sheets 23, 26, 29, 30, 32 and 34 to 37, CP-02's 16 to 19, 23, 25, 26 and 28, BMS-01's 8 and 9 and KS-01's 33 to 35. CP-02's 26, 29 and 30 keep five wires through a name between them, where its parts leave no other way.
- **E249 (PR 5).** A point with one wire can be confirmed by hand, as one to review can, for a return the drawing doesn't show. With the common wired to the contact and the signal left off, a point read as wired straight to its channel too; it's said now. In the IO schedule its *Wired* column says *one wire*. CP-02's UPS fault has its common on a feed from 0 V on its own sheet, as its DI common is on 0 V on the controller's. KS-01 has a sheet 40, *Plant, controllers and their wires*, with the cases of E221, E246 and E249.
- **E233 (PR 5).** The number goes with the wire moved, but two cases weren't in the entry: a leg dragged off a larger wire leaves the number there, and one joined to a larger wire takes that one's, as a drawn one does. *Renumber* numbers what's left with none. A loose end's arrow is dragged as it was, and now joins; a linked one moves and says why it doesn't. A press on a square picks the part under it, so a small part at a picked wire's end can still be picked.
- **E232 (PR 5).** Three calls not in the entry. *Take them off* on a module's view with nothing else on it takes the view too, as E227 has none blank. Swapping a module back gives its channels their forms and labels again and the points that were on them, as well as its wires, or Check would have said six inputs were wired wrong and six points had no channel. A terminal given the number of one that's gone (the device's first two are 3 and 4) isn't taken for it. DR-100 said what v0.8 E76 did for parts, which E366 changed; it's put right.
- **E230 (PR 6).** What's copied is kept in the page it was copied in, so a paste in another window, or after the page is loaded again, says to copy it again. Pasted again on one sheet, each lands 4 units further on. A view copied and then deleted is pasted as it was, its wires with it, as its plant is free again. Parts pasted with Annotate open take you to Draft, where they're picked.
- **E228 (PR 6).** *Auto* in the list of colours has no colour beside it for several wires, unless they all have the same one by it, as what it gives can differ from wire to wire.
- **E229 (PR 6).** Two things added that the entry hadn't: *float*, for a contact worked by level, and a part on the other workbench's list says so (*Call-out is in Annotate*).
- **PR 6, E225 (a part's device picked, or made, as it's drawn):** what takes a device is read from Design's *Parts* rows, so Draft's box is never on something Design doesn't list. **A terminal has no box:** a strip's terminals are given theirs in its window, as ruled in v0.8 (E316). *C20A* is read as 20 A with *type C* in *Prints*, so its part then prints *20 A type C*. A part picked that has no device leaves the window on the device it showed. ***New device* in the Devices window goes to the part picked only where that part has no device;** with one that has, it's a plain device, and *New…* in its box is the one that copies. Two small things found by using it: the Devices window in half the screen squeezed its page to a letter a line, so there its list is over its page; and `Esc` on an open list dropped what was picked on the sheet as well, so it closes the list alone, in every list of Ferrule's own.
- **PR 6, E244 (a number and a rating with no room):** worked out as a part's drawn (`crowding.ts`) and kept nowhere, so moving the next terminal away puts the numbers back across; the file holds nothing new. A row is terminals no more than 6 apart along and 4 up or down, as one moved up a step ran into its neighbour's. **A rating moves for an isolator's or breaker's, a fuse's and a transformer's alike,** the three drawn with it on the right, and only where under the label is clear. A wire's own number keeps off it there by a line. KS-01: sheet 39's RCBO had BENCH's neutral through its rating already, so it's the case; sheet 40 has the five terminals. On the prints nothing else moved.
- **Found, not built:** two wires off one terminal that turn the same way at the same place (CP-02's K3-50/1 and K3-50/3) fan out in an order that's chance, set by their ids, so each time CP-02 is made its sheets 11 and 12 are drawn one way or the other, one of them with a small crossing under the contact. It's been so since v0.6; a project once made doesn't change. Putting them in the order of their next turns would settle it.
- **PR 6, E210 (*Opening…*):** a project opened by its address alone says *Opening…* until its file's read and its name known. A copy and a restored one aren't opened as they're made (they go on the list, as before), so they have it when they're opened from there. The browser's own function keys (`F5`) still work under it. From inside a project, or as the page starts on one, the project list no longer shows for a moment behind.
- **PR 6, E259 (gland plates in 3D):** the setting reads *Auto (top)* or *Auto (bottom)* until it's set, saying which it's worked out to. A gland is a round cut-out with nothing in it, as it was. A panel under about 95 deep or 94 wide has none, as there's no room. Each is at most 136 front to back and leaves 45 in front, as the sheets looked at have it. **The format moves to 116** with this setting and E230's fields on a template.
- **PR 6, E263 (a rain canopy):** 30 mm out past each side and 70 past the door, its lip 6 mm clear of the door's top. *Walls* sees through it, as it's of the enclosure. DB-01 isn't ticked: its *Weather protection* row and the box on its door sheet are as they were, the example's to change or not.
- **PR 6, E261 (earth bonds in 3D):** each backplate and each gland plate has its own lead, as the pack has a line for each. A backplate's is put by a side of it at the lowest place with nothing laid out there; where trunking runs up both its sides, along its foot, or its top; only where neither has room is it behind something. The 3D view's door is shut or open, with nothing between, so the half-open door the entry asks to look at is held by the tests (its lead worked out at every 25 degrees), not seen in the app. A door hinged between two others, with no wall there, has its lead to the enclosure's foot or top.
- **PR 6, the sweep of screenshots:** a word typed in *Find a part…* leaves a line or two, and on a project with many sheets the browser gave what was left to the sheets, so what was found was cut off at the window's foot (E229). *Parts* now keeps room for a few lines.

## 7. What follows

- The user's QA of this build, and whatever it finds.
- The review's smaller points, in its own file, not logged: each is the user's to raise.
- A *Contact* operated by pressure, temperature, level or flow is a field switch drawn as a part, so by R51 it would be plant too (E216 asks for it to be looked at, not changed).
- **Verify asks one thing of the build:** the pack built to, and its last page signed (E256).
- v0.10: Verify, v0.8's round two and the rest, as the list says.
