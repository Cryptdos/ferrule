# v0.8.x12: the twelfth fix build of round one (E294, E295, E23, E4, E296)

*Written 11 Dec 2026, from build 0.8.169. The list is `docs/enhancements-v0.8.md` (`enhancements.md` in the folder); where it and this plan disagree, the list wins and this plan is corrected.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R49).
2. The list: **E294, E295, E23 and E4**, in full, before step 1, with E1, E5, E192 and E243 (built), which they stand on. E294 and E295 were raised and ruled on 10 Dec 2026, while the eleventh build ran; the user meant them for that build, and they were left for this one because the list said so. **E23 and E4, the label plates, come in from round two** (ruled 11 Dec 2026, by voice): they're Layout's, and nothing of Verify or E19 is under them (§2a). Step 0 writes that ruling into the list. The rest of round two stays as it is.
2a. **E296, written here for step 0 to log in the list** (ruled 11 Dec 2026, by voice; the list has no entry for it yet):

   > **E296. A lamp's or push button's legend on a plate it goes through.** *Tweak. LA-41, E5, E192, E4. Raised and ruled 11 Dec 2026, by voice, preparing build 12.*
   >
   > - *Your ruling:* a lamp's own legend plate can have the lamp through it, as a selector's has (E192). It's held by the lamp through its hole, so it's adhesive, with no fixing holes. The legend is still above, below, left or right of the hole, as now. So a legend is either a separate plate beside the device (as now) or one plate the device goes through, on whichever side.
   > - **A lamp's or push button's legend gains a tick, *Through its plate*** (off unless ticked), beside *Legend* (*Above*, *Below*, *Left*, *Right*, as now). Off: as now, the legend a plate of its own beside the device. Ticked: one plate the device goes through, its hole in the plate and the legend on the side *Legend* says, sized from the hole and the words as a selector's plate is (E192).
   > - **Drawn** on the door, in a detail and in print; **exported** as a plate to make (E4) under the device's tag (*H1 legend*), adhesive, its cut-out dimensioned.
   > - **On a label plate it has no plate of its own,** as a selector's hasn't: its legend is a caption engraved on the label plate.
   > - **Check** says where it runs onto a neighbour (CK-87), as a selector's plate does.
   >
   > **To look at once built.** KS-01's plates sheet: a lamp with its legend through its plate, on each side, beside one without; its detail; its row in the export.
3. `docs/design-v0.8.x11.md` §6, steps 7c (E293, which drew a LAN as it's wired) and 6a (E291), which this build stands on.
4. `docs/functional-specification.md`: DE-59 to DE-66 (networks), DE-99 and DE-100 (addresses), DE-117 (a switch), DE-68 to DE-70 (*To draw*), SC-8 (the bill of materials), AN-1 (*Place as sheet*); for the plates LA-9, LA-10, LA-16, LA-26, LA-45, AN-4 and WN-2.
5. The canvas *Ferrule mock-ups: 0.8.157 QA*: boards *Network diagram B*, *A run: added on its network* and *A run on a sheet*. Their links never come into the repo. Where a board and its entry disagree, the entry wins (§2a).
6. `mockups\label-plates.png` (E4, with E23's LP1 and LP3; ruled good 1 Dec 2026) and `mockups\door-plates.png` (in the repo, E1, E5, E23). Step 0 brings `label-plates.svg` and `.png` into `docs/mockups/` (looked at 11 Dec 2026: generic, the fixture's names only).

## 2. Ground rules

- R6 (one place for each thing), R8, R9 (but its one turn, below), R17 (**no Generate tool**: a run isn't generated plant, as ruled in E295), R31 (nothing moves by itself), R39, R40 (names: *Run*, *Set*, *Add set*, *OUT*, *RETURN*, *Its return leg ends in the panel*, *Export PDF*; *Colour*, *Symbol* and the sixteen symbols' names, *Fixing*, *2 holes*, *4 holes*, *Adhesive*, *Hole Ø*, *Through its plate*, *Export label plates…*), R42 and R43 (the format moves; the fixtures are rebuilt), R45 (generic: no real maker or model in a run's devices; the plates' symbols drawn in the usual form of each, and nothing says a plate meets a standard for safety signs), R47 (palette), R49 (Design edited in place).
- **A run is never plant.** Nothing in Equipment, no points, no Parts row, no bill of materials line. Its devices exist on its network only: the address table, the diagram, the network schedule, Check's address checks.
- **A run on a sheet is one block** with terminals; nothing else of it is drawn.
- **One rule is turned round, by the user's ruling: R9** (*new settings start empty or as today*). A new label plate starts with **2 holes**, not as today (adhesive, nothing drawn): ruled 11 Dec 2026, *a securer fixing on each plate*. Step 0 adds that to R9 as its one exception and says so in §6; step 5 builds it. Nothing else of R9 moves: the sixteen symbols are drawing, as a selector's shape is, not built-in parts. R40 gains the names above in the steps that bring them (1, 5, 7b, 8).
- **The Export PDF of the whole set is unchanged** (*Export PDF* in the title bar). E294's is the network diagram's own, E4's the label plates': both print a page that isn't a sheet of the set, the same way (step 4 makes it, step 8 uses it).
- **A label plate stays a rectangle,** and nothing a plate gains moves what's under it: a white plate with no symbol and no holes draws as now.

## 2a. What was read against 0.8.169 (11 Dec 2026)

Every entry's pointers were checked; where one has moved, it's said below, and nothing since has done any of them in part.

- **E294.** `networkDiagram` (`networkdraw.ts`) draws, since E293, the controller top left with each LAN a trunk to its right and each bus a chain along the bottom. E294 replaces that layout with one read down. `NetworkRun` already carries `switches` and `via` (E293), what a LAN's fan-out needs. **Not there yet:** where a bus comes back into the panel (the trace stops at the last device; the dashed box needs the boundary terminals its last leg lands on, worked out from the wires), and a PDF of anything but the whole set (`/api/projects/:id/pdf` prints `/print/:id`). *Place as sheet* is `placeNetworkSheet` (`network.ts`), a spare sheet holding one `netmap`; CP-01's and BMS-01's network sheets are buses only, KS-01's (sheet 19) two LANs.
- **E295.** A network has `port`, `settings`, `byOthers`, `usedElsewhere`; no runs. Addresses are kept a plant and a network at a time (`setAddress(project, plantId, netId, key, value)`), the fields each protocol's (`PROTOCOL_FIELDS`): a run's devices have no plant, so a run keeps its own. *Fill down* (`fillDown`) counts on from a first row. *To draw* (`ToDrawView.svelte`) has *Panel*, *Field plant*, *On the network* and *Modules*: a run's block is a new group. `networkChain` traces wires from the port to plant pins: a run's block is a new kind of end.
- **Where the board and the entry disagree:** *Network diagram B* draws a run of two sets as one stacked box; E294 and E295 both say a stacked box **for each set**. The entry wins.
- **E23 and E4.** Neither has been built in part; nothing of round two is in the code. **Neither stands on Verify or E19:** E23's only tie to E19 was that the format would move with it, and Verify's handover pack leaves the plate export out (ruled 1 Dec 2026). **E7's serial plate waits on E23** (a plate's text taking fields, a plate inside the door), so E23 finishes it. What has moved under them since 0.7.19:
  - **What's on a plate is E243's, not E4's** (9 Dec 2026, later): a door device is on a plate when its outline and its legend are wholly inside it (`plateUnder`), not when its hole's centre is. E4's cut-outs and captions use `plateUnder`; the list's E4 is noted to say so at step 0.
  - **A selector's words** (E192) are engraved onto the plate it's on, round its cut-out; they're captions too. **A selector on no plate draws a legend plate of its own** (E192), and **a lamp's or push button's legend on no plate is a plate of its own too** (LA-41: drawn outside the device, in its own box).
  - **A plate's symbols are a library, not four** (ruled 11 Dec 2026, by voice: *a library of symbols so that out of the box you can do danger, earth, warning…*). E23 named four to start with; the plate takes **sixteen**, in four groups (step 5). They're drawn by Ferrule in the usual form of each, as line art in the plate's text colour; nothing says a plate meets a standard for safety signs, and no standard's code is written in the interface or the docs.
- **A label plate is fixed with holes unless set otherwise** (ruled 11 Dec 2026, by voice: *a securer fixing on each plate*). E23 had *Adhesive* as the plate's start; a new plate starts *2 holes*, and *Adhesive* is the option. A plate on a door back stays adhesive only (E23). **A legend's own plate** (a selector's, or E296's) is held by its device through its hole: adhesive, no holes.
- **Every plate that exists is exported** (ruled 11 Dec 2026, by voice): *every single plate that would exist, even if it's for a switch or a lamp that's not on a larger label plate, because you'd have to send it to the manufacturer to get it built.* So the export is every label plate, every selector's own plate, and every door device's legend that isn't on a label plate. Step 0 writes the ruling into the list under E4.
  - **Those legends are sized by the sheet's scale today** (`legendText`, `legendTextMm`: the text is drawn no smaller than 1.8 mm on paper, so its box grows on a small-scale door). That's right for the drawing and wrong for a plate to make, which needs a real size: §5 point 11.
  - **The draw order E4 asks for is there:** plates are drawn first (`ga.ts`, `rank`). **A detail by one click** is E185's (`detailAround`, 5 mm clear); what E4 adds is its title, the plate's tag (*A · LP2*).
  - **Pointers moved:** `setGaItem` is `updateGaItem`; the Layout bar is WN-2's, with *Place parts…* (*Place detail…* on a detail); a plate's text is drawn in `GaLayer.svelte` (E252: its words over what's on it) at one height for both lines, and **doesn't take fields yet** (`resolveFields` isn't called on it).
  - **LA-10:** plates go on a door front only; E23 opens the door back and the backplate.
- **What the entries leave open, decided in keeping with what's there** (§5 lists each for testing): which address a set counts on; a run on a LAN; a run's block's terminals; wire numbers through a run; which devices a set may pick; where a symbol leaves room for text; a legend plate's size to make; the scale steps a plate is drawn at; E296's plate's size.

## 3. The order of work

Ten PRs, then the build. **No stop inside it.** The networks first, then the plates.

| Step | PR | Entries | Format | Prints that may move |
|---|---|---|---|---|
| 0 | the list, this plan, `CLAUDE.md`, R9's exception, the plates' picture | none | no | none |
| 1 | E295a: a run on its network, in the Network view and the address table | E295 | moves (60) | none |
| 2 | E295b: a run on a sheet, its block, *To draw*, its trace | E295 | moves (61) | KS-01: a new sheet 20, sheet 19 (its diagram draws sheet 20's bus) and the sheet count on every KS-01 title block |
| 3 | E294a: the diagram read down | E294 | no | the network sheets: CP-01's, BMS-01's, KS-01's 19 (and 20 if its run is drawn there) |
| 4 | E294b: *Export PDF* of the diagram | E294 | no | none |
| 5 | E23a: a plate's colours, symbol, fixing holes, a height a line, fields in its text | E23 | moves (62) | **every example's door front and the details that show its plates:** their plates gain their 2 holes (ruled default); KS-01: a new sheet, *Label plates* (its door), and the sheet count on every KS-01 title block |
| 6 | E23b: plates inside the door and on the backplate; Check | E23 | no | KS-01: a new sheet 22, *Inside the door*, and the sheet count on every KS-01 title block |
| 7 | E4a: what's on a plate (cut-outs, captions), a detail titled with its plate | E4 | no | KS-01: sheet 21 (its door widened, the FILTERS plate), new sheets 23 and 24, and the sheet count on every KS-01 title block |
| 7b | E296: a legend through its plate | E296 | moves (63) | KS-01: sheet 21 (taller, five lamps), new sheet 25, and the sheet count on every KS-01 title block |
| 8 | E4b: *Export label plates…*, the PDF | E4 | no | none |
| 9 | the build | | | |

**Found at the sweep, and ruled.** E291 said *Take the device's* leaves a wire on a terminal that goes loose; 0.8.169 takes the wire with the terminal (`updateElement`, DR-100), as the documents didn't say. **Ruled 11 Dec 2026: right as built** (*if a wire has no end point we don't keep it drawn; dropping a way, you lose its wires*). Step 0 rewrites E291's line, DE-116, R48 and x11's §6 to say so; the code doesn't change. Step 0 also adds R9's exception (§2) to `docs/rules.md`, and writes into the list the ruling that brings E23 and E4 in, E23's note that its symbols are the library of sixteen, E4's note that *on a plate* is E243's and that every plate that exists is exported, E23's note that a plate starts with 2 holes, and E296 (§1, 2a).

## 4. The steps

### Step 1: E295a, a run on its network

- **The model** (`model.ts`, format 60): a network's `runs`, each with an id, a name (*Run 1*), *Its return leg ends in the panel* (a tick, off unless set), and its **sets, in wiring order**. A set: its device (a project device's id), *How many*, *Tags from* (the first tag, counted on: *VAV-S-001* to *VAV-S-017*, the last group of digits keeping its width), *First address*, *Step* (1 unless typed), *Description*; and what's typed over a device of it (address, name) by its place in the set. `validate.ts` keeps them; a set with no device, a count under 1 or no first tag is dropped on reading.
- **The Network view:** under the picked network's settings, each run as a block as on the board: its name, its count and addresses, *Its return leg ends in the panel*, its sets as rows (drag to reorder, ✕ to remove), *Add set*, *Delete run*. *Add run* is among the network's own buttons. A set's device is picked from the project's devices that suit plant or anything; with none to pick, the hint says to make one in Devices, with *Devices →*.
- **The address table:** after the plant rows, each set a group that folds (*Run 1 · VAV-S-001 to VAV-S-017 · 17 × VAV controller · addresses 10 to 26*), with *Change…* to its block and *Delete run* on its first set's row; a row a device with its tag, the set's description, its address and name, each typed over where it differs. *Fill down* works on picked rows as elsewhere.
- **Which address a set counts on:** the protocol's own address field, the first of its device fields that's unique on the network (an IP, a MAC, a unit id, *Address*). An IP counts on in its last part. The rest (a BACnet instance, a name) start empty and are typed or filled down.
- **Check:** a run's addresses are in the network's checks as any device's: a clash with a plant's, a run's or another set's, one out of range, one in *Addresses used elsewhere*. *No address yet* counts a run's devices with none. Nothing else of a run is checked here.
- **Schedules:** the network schedule has a line a set: first tag to last, how many, the device, the addresses.
- **Spec:** DE-118 on; DE-59, DE-99, DE-100 rewritten where they change. R40 gains *Run*, *Set*, *Add set*.
- **Tests:** counting tags and addresses (an IP's last part; a unit id over its range is Check's), typing over one device, a set reordered renumbers nothing typed by hand, a run read and written, no plant made.

### Step 2: E295b, a run on a sheet

- **The run's block** (`symbols.ts`, a new symbol): its tags (first to last), *Run 1 on Bus 1 · 32 × VAV controller*, its protocol and addresses; **OUT** terminals, and **RETURN** only where the run's tick is set. **Its terminals are the bus's cores:** for RS-485, *+*, *−*, *GND*; for a LAN, one Ethernet port and no RETURN (a LAN has no return leg). Placed from *To draw*, a new group *Runs* (*Place on sheet*, red until placed); one block a run, placed once.
- **Wires into OUT put the run on that port,** as wires to plant do: `networkChain` treats the block's OUT terminals as an end, and the run's devices take its place in the chain's order. Drawn but not wired to the network's port, the run is in Design's order, after the plant.
- **RETURN** is wired to boundary terminals with nothing on their far side (the board). **A wire keeps its number through the block:** OUT's + and RETURN's + are one conductor, as a *Through* point carries one (the board's caption).
- **Not on the bill of materials;** the terminals it's wired to are, as they're in the panel. It has no Parts row and no device of its own: its sets' devices are its.
- **KS-01, sheet 20, *Run*:** a bus from the gateway (sheet 18 gains an RS-485 port, or a plant of its own on sheet 20: decided reading sheet 18, said in §6) with one plant device and a run of two sets after it, its return leg ending in the panel. Its *What to check* note says what to see on sheet 20, the Network view and the network schedule.
- **Spec, tests:** the block's terminals by protocol, OUT and RETURN, the trace, no BOM line, no Parts row.

### Step 3: E294a, the diagram read down

- **Read down** (board B): the controller at the top, each network a column under the port it leaves from, the port's name on its line. The whole keeps to the sheet's width: columns are laid out across it, and a long bus wraps onto rows.
- **A LAN** fans out on lines: from the controller, or from a switch's box where the wires reach one (E293, kept), a line down to each device.
- **A bus** is one line with a drop to each device, in wiring order, wrapping onto rows. **Where it comes back into the panel** (its last leg to boundary terminals with nothing past them, or a run's RETURN wired), it ends at a dashed box naming the terminals (*X3 : 4 5 6*, *end of the run, back in the panel*).
- **Each box:** tag, description, address. **A run** is a stacked box **for each set** (§2a): first tag to last, how many of which device, its addresses.
- **A network's heading** (port, name, protocol, settings, how many devices, a run's counted) sits clear of every line and box. Past sixteen boxes under one LAN or switch, or past a bus's rows, the rest are counted as now.
- **Theme:** the view in the theme's colours (E275), a placed sheet black on paper.
- **Prints:** the network sheets of CP-01, BMS-01 and KS-01 move, and only they. Their *What to check* notes and `docs/benchmark-ks01.md` move with them.

### Step 4: E294b, *Export PDF* of the diagram

- ***Export PDF*** beside *Place as sheet* in the Network view: the diagram alone, on the set's sheet size, with the set's title block, titled *Network diagram*. It's printed by the server as the set's PDF is (`pdf.ts`), from a print page that draws one sheet that isn't in the set (`/print/:id?network=1`); nothing is added to the project. *Place as sheet* stays.
- **Named** for the set's drawing number with *network* after it. A failure says so as the set's export does (E140).
- **Tests:** the route, the one sheet, its title block; the smoke test exports it.

### Step 5: E23a, a plate's look

- **The model** (format moves): a plate's *Colour* (White, Yellow, Red, Green, Blue; a new plate White), *Symbol* (None, or one of the library below), *Fixing* (**2 holes**, what a new plate starts as, ruled 11 Dec 2026; 4 holes; Adhesive) and *Hole Ø* (4 mm unless typed), and the second line's *Engraved text height* (the first's unless typed). The text colour is worked out: black on White and Yellow, white on the rest; Properties shows it beside *Colour*, not set.
- **Drawn** on the door, in a detail and in print in its colours: the symbol at the left, two thirds of the plate's height, in the text's colour; the text laid out in what's left, by *Text at*; holes at mid height at each end, or one a corner, centres twice their diameter in from the edges. **Where the words give way to the tag** (E1), the plate keeps its colour and its symbol. The symbols are drawn once, in `symbols.ts`, in the usual form of each.
- **The library** (ruled 11 Dec 2026), sixteen, picked in Properties from a list of small pictures in four groups:
  - **Warning** (a triangle): *Electricity*, *General warning*, *Hot surface*, *Automatic start-up*, *Battery*.
  - **Do this** (a circle): *Read the instructions*, *Isolate before working*.
  - **Electrical**: *Protective earth*, *Functional earth*, *Earth*, *Equipotential bonding*, *Dangerous voltage* (the flash alone), *On*, *Off*, *On/Off*.
  - **Arrow**: one, turned up, down, left or right (E23).
  Each is line art in the text's colour, on the plate's back colour: a warning's triangle isn't filled yellow by Ferrule; the plate's colour is the user's (a yellow plate for a warning). A symbol is a plate's only picture: no pasted artwork (E23).
- **A plate's text takes fields** (AN-4): `{project:serialNo}` (E7), a project detail, a plant's tag, through `resolveFields`, on screen, in print and in the export.
- **Properties** (`GaProps.svelte`): the new settings under the plate's; the second line's height beside the first's (`door-plates.png`).
- **KS-01, a new sheet, *Label plates*:** a door with a yellow warning plate with the *Electricity* symbol and 2 holes; one plate with each of the sixteen symbols, in a block, for the print to be judged; a blue plate with white text; one with a field for the serial number; one too small for its words on the sheet's scale. Its *What to check* note says what to see.
- **Spec, tests:** LA-16 rewritten; the text colour by back colour; the holes' places; a field resolved; the format.

### Step 6: E23b, plates inside the door and on the backplate

- **LA-10 turned:** the label plate tool on a door back and a backplate as well as a door front. Drawn, tagged and exported as any other.
- **On a door back, *Adhesive* only:** a plate placed there starts *Adhesive*, the holes aren't offered, and Properties says why. A plate moved onto a door back that has holes keeps them set and Check says so.
- **Check:** a device's cut-out running off its plate's edge, or over a fixing hole or the symbol; **a plate inside the door over a lamp's or another door device's cut-out**, with *Show* to the plate. Ferrule doesn't stop either being placed.
- **KS-01's plates sheet** gains its door back: a rating plate with the serial number field (E7's plate), and one over a lamp's cut-out for Check. Its pinned findings move.
- **Spec, tests:** LA-10, the Check findings, the holes refused on a door back.

### Step 7: E4a, what's on a plate

- **What's a plate to make** (worked out, nothing stored): **every plate that exists** (ruled 11 Dec 2026): every label plate; every selector's own legend plate (E192); every lamp's or push button's legend on no label plate (LA-41). On a label plate: a door device wholly on a plate (E243, `plateUnder`) is a cut-out in it (its hole's diameter and centre) and its legend a caption on it where the legend sits (E5); a selector's words and ticks are on it round its cut-out (E192). A legend on a plate isn't a plate of its own. Moving the device moves its cut-out and caption.
- **A legend plate's real size** (§5 point 11): its words at its engraved height, with a margin; a selector's, round its switch's cut-out as E192 lays it out, at that height. The drawing on the door is unchanged.
- **A detail made with one click on a plate** (E185) is titled with its tag (*A · LP2*). Dragging still draws a box.
- **KS-01's plates sheet:** a plate behind a triangle of three lamps, captions above the top two and below the bottom one (E4's *To look at*), a selector on it, and its detail.
- **Spec, tests:** what's on a plate, the cut-outs' centres from the plate's top left corner, the detail's title.

### Step 7b: E296, a legend on a plate the device goes through

- As E296 (§1, 2a): a lamp's or push button's *Through its plate* tick beside *Legend* (LA-41). Ticked, one plate round the hole with the legend on its side (*Above*, *Below*, *Left*, *Right*), sized from the hole and the words as a selector's plate is (`selectorPlate`), held by the device: no fixing holes. The format moves (the tick).
- In the export (step 8) as a legend plate under the device's tag. Check's CK-87 takes it as a selector's plate.
- **KS-01's plates sheet:** four lamps with *Through its plate*, one each side, and one without beside them. **Spec, tests:** LA-41, the plate's size from the hole and words, none drawn on a label plate.

### Step 8: E4b, *Export label plates…*

- ***Export label plates…*** on Layout's row two, after *Place parts…* (WN-2; ruled 1 Dec 2026). It makes one PDF of every plate in the project, by the print page step 4 made, A4 landscape.
- **Each page:** the head and foot of the set's (project, panel, drawing ref., issue, serial number); the schedule on the first (tag, size, colours, engraving with its symbol, text heights, cut-outs, fixing, and *Where*: door front, inside the door, backplate); then each plate, the LP plates first, then the legend plates under their device's tag (*S3 legend*, *H1 legend*), several to a page, at the largest scale that fits and never over 1:1, stated beside its tag; its outline, cut-outs (diameter and centre) and fixing holes dimensioned from its top left corner; each line of text where it's engraved, with its height. **Every plate its own row and its own drawing,** never merged.
- **Named** for the set's drawing number with *label plates* after it. A project with no plates: the button says there are none, and makes nothing.
- **Spec, tests:** the route; each plate once; scales never over 1:1; the schedule's columns; the smoke test exports KS-01's.

### Step 9: the build

As `CLAUDE.md` says: rebuild the five fixtures, one sweep of interface screenshots in Dark and Light (the Network view with a run, its address table folded and open, KS-01 sheet 20, the diagram, a plate's Properties with the symbol picker open, a lamp's *Through its plate*, KS-01's plates sheet), publish, check the four examples add and open in the built exe, export the network PDF and the label plates from it, write `qa-v0.8.<n>.md` (below), push-notify, report, stop.

**The QA list merges 0.8.169's** (ruled 11 Dec 2026, by voice): the user hasn't run 0.8.169's yet. `qa-v0.8.<n>.md` is one list: this build's lines, then 0.8.169's still to try (every line of it, as corrected 11 Dec, less any this build changes, which take its line), its *Calls for you* together, and *After the QA: tidy the three examples* last, as written. Three pages at most. `qa-v0.8.169.md` stays in the folder as it is.

## 5. Built as drafted, to be judged in testing

1. **The address a set counts on:** the protocol's own (IP, MAC, unit id), an IP in its last part; the instance and name typed or filled down.
2. **A run on a LAN:** OUT is one Ethernet port, no RETURN; its sets hang where its wires reach (off the controller or a switch).
3. **A run's block's terminals:** *+*, *−*, *GND* for RS-485.
4. **A wire's number through the run:** OUT's and RETURN's are one conductor.
5. **A set's device:** any project device that suits plant or anything.
6. **Tags counted on** in their last group of digits, keeping its width (*VAV-S-009* then *VAV-S-010*).
7. **The diagram's layout:** columns across the sheet's width, a bus wrapping onto rows; where a bus comes back into the panel.
8. **The network PDF:** one sheet, the set's size and title block.
9. **A symbol's room:** the text is laid out in the plate to the right of the symbol, by *Text at*, as if the plate began there.
10. **The scales a plate is drawn at in the export:** 1:1, 1:2, 1:5, 1:10, the largest that fits.
11. **A legend plate's size to make:** every plate that exists is exported (ruled), and a legend's box is sized on the door by the sheet's scale. In the export it's made at 4 mm engraved text (its words at that height, 3 mm clear each side); a selector's at the same height round its switch's cut-out. White, black text, adhesive, held by its device (ruled 11 Dec 2026: the 4 mm, to be judged on the printout at full size). Listed under its device's tag (*H1 legend*, *S3 legend*) after the LP plates.
12. **The plates' cases are on KS-01 only;** CP-02's door, named in E4's and E23's *To look at*, is left for the user's tidy after the QA.
13. **A new plate's holes:** *2 holes* (ruled: holes unless set), one at each end at mid height; *4 holes* is picked.
14. **E296's plate:** the hole and the legend's words with 3 mm clear round each, the legend on its side; the device's hole kept where it is, so ticking it doesn't move the lamp.
15. **The symbols' drawing:** line art in the text colour, each in a square two thirds of the plate's height; the sixteen and their groups as listed in step 5.

## 6. Changed during build

- **Step 0 (PR 366):** the list gains the rulings of 11 Dec 2026 (E4 and E23 into this build; on a plate is E243's; every plate that exists is exported, legend plates at 4 mm; sixteen symbols; a new plate's 2 holes) and E296, after E23. R9 gains its one exception. `label-plates.svg` comes in with one line reworded (a device on a plate is E243's, not its hole's centre) and its PNG redrawn; the folder's copy is left as it is. CLAUDE.md names this build.
- **Step 0:** found at the sweep, E291's *Take the device's* takes a wire on a terminal that goes, where the entry said it's left loose (§3). Ruled right as built; E291's line, DE-116, R48 and x11's §6 now say so.
- **Step 1 (PR 367):** E295's run in the Network view and the address table, as §4. Decided in building: *Add run* makes a first set where the project has a device that suits plant (none: the run waits for one, with *Devices →*); a new set goes on from the last set's last tag and address; the counted field typed back to what it counts to is no longer typed over; a set's count cut drops what was typed past it; a device a set uses can't be deleted (*… is used by Run 1 on Drives bus*), and renaming a device (into the library) carries its sets; the networks table counts a run's devices with the plant. *Change…* brings the run's block into view in the side panel.
- **Step 2 (PR 368):** E295's block, as §4. Decided in building: its terminals are along its top (OUT at its left, RETURN at its right) so the cores drop straight from the boundary terminals above, each core named under its terminal, *OUT* and *RETURN* under them, then its three lines; its terminals kept in its params (`lan`, `ret`) and brought into step when the run's tick or the network's kind changes, a wire on a terminal that goes taken with it; the trace carries on past a block as past a device. **KS-01's sheet 20** gives the run a bus of its own (a bus master and a meter on sheet 20), not a port on sheet 18's gateway, so sheet 18 doesn't move; its panel wires are coloured (white, blue, black) so Check says nothing new of them. **Sheet 19 moves too** (not in §3's table at first): its network diagram draws every network, and sheet 20's bus is one; corrected in §3. Check's field-plant finding leaves a run's block out.
- **Step 3 (PR 369):** E294's diagram read down, as §4. Decided in building: the feed comes down the controller's left and across to each column, the column's heading right of the line coming down to it; **a LAN fans out in rows**, each row a line off its trunk with a line down to each device (one box a line ran a 19-device LAN off the sheet); a bus wraps in a serpentine, each row back the way the last came, joined down its far end; a description is cut short with *…* past 28 units; a stacked box is two outlines, the back one up and right; past sixteen entries under a LAN or switch, or twenty-four on a bus, the rest are counted. **Where a bus comes back into the panel is drawn from a run's RETURN wires only** (the terminals they land on): a plain bus's last leg back to terminals isn't traced (no fixture has one; the entry's case is the run's), for the user to judge. The README's Network view picture retaken.
- **Step 4 (PR 370):** E294's *Export PDF*, as §4. Decided in building: the copy printed keeps the set's sheets (the diagram traces their wiring) and prints only the diagram's sheet, *1 of 1*; it's A4, as every sheet is. The smoke test checks the diagram's print page (the CI machines have no browser to make a PDF with); a PDF made here from KS-01 was looked at.
- **Step 5 (PR 371):** E23's plate look, as §4. Decided in building: the symbol moves right just past the left holes (1 mm clear) rather than sit on them, the holes staying where E23 puts them; a plate's words are haloed in its own colour; a hole is drawn white, in the text's colour. **Functional earth** is drawn as the earth sign with a short bar across its stem's top, **Equipotential bonding** as a downward triangle on a stem, **Isolate before working** as an open switch in a circle, **Automatic start-up** as a turning arrow: each for the user to judge on KS-01's sheet 21. The colours are fixed fills (White, a strong yellow, red, green, blue), printed as they are. **KS-01's sheet 21, *Label plates***, is a door-front GA at 1:3 with no *What to check* note (a GA sheet takes none); the benchmark doc says what to see. Every example's door front moved: its plates gained their 2 holes.
- **Step 6 (PR 372):** E23's plates inside the door and on the backplate, as §4. Decided in building: **a door device's cut-out** is the one typed on it, else **22.3 mm round** for a lamp, push button or selector (a 22 mm modular device), else its outline: Check (CK-91, CK-92) and the export (step 8) read it so. CK-91 says one thing a device on a plate (off its edge, else over a hole, else over its symbol); CK-93, a door back's plate set to 4 holes, is info. **KS-01's door back** is a sheet of its own inside the main door (sheet 22, *Inside the door*), not the plates sheet's: the plates sheet has no door devices to back onto, and the main door does (RUNNING's cut-out). Its finding is pinned. The front case for CK-91 is in the tests, not on KS-01 (step 7's plate of lamps is built clear of its holes).
- **Step 7 (PR 373):** E4's plates to make, as §4. Decided in building: captions on a plate are at the legend's engraved 5 mm (`LEGEND_TEXT_MM`), where its legend sits at that size; a selector on a plate is engraved at the same; the schedule's *Engraving* is the symbol, the plate's lines (a line break as */*) and its captions, its *Text height* the lines' then the captions'. **KS-01** gains two sheets after the plates: 23, *Filter lamps* (the three lamps and a FANS selector, on their own schematic sheet so no other moves), and 24, *Plate details* (detail F round the FILTERS plate, *LP24*, at 1:1.5); sheet 21's door is widened to 900 mm at 1:3.5 to give the FILTERS plate room. Check's incidental findings grow by sheet 23's (its coil with no contacts, its parts with no device), pinned.
- **Step 7b (PR 374):** E296, as §1 2a. Decided in building: the plate round the lamp and its words is past both by the legend's own clear on the door (its pad) and by 3 mm in the plate to make, at 4 mm text; it's drawn in place of the legend's box. **KS-01** gains sheet 25, *Legend plates*: five lamps for sheet 21's door (ABOVE, BELOW, LEFT, RIGHT through their plates, NOT THROUGH not); sheet 21's door is made taller (540 mm) to hold them. Check's counts of things with no device and loads that don't say grow by the five, pinned.
- **Step 8 (PR 375):** E4b, as §4. Decided in building: the PDF's head is *Label plates* with the project and panel and how many plates, its foot the drawing ref., issue, serial number and page; a plate's cell is as wide as its notes so no note runs into the next; ordinates' figures that would touch are pushed apart with a short leader to their mark; under each plate its size, colours and where, then its text heights, symbol and fixing. A selector's blank position words aren't captions (they'd have shown as *, ,* in the schedule): fixed in `platemake.ts` here. KS-01's 35 plates come to 14 pages. LP5 (40 × 12, MAIN CONTROL PANEL) is drawn as it's engraved, its words over its holes: that's KS-01's E1 case, a plate too small for its words. **For you:** nothing says a plate's words are wider than the plate itself (E1 only swaps in its tag where they won't fit *at the sheet's scale*); a Check warning for it would be a new entry, not built here.
- **Step 9 (PR to come):** the sweep found *Through its plate*'s tick stretched across the Properties column, its words pushed to the far side: it sits beside its words now. One small PR before the build, past the ten §3 lists, for a fault the build would otherwise ship.

## 7. What follows

The user's QA of the build (and 0.8.169's, merged), then tidying DB-01, CP-01 and CP-02 by hand (*After the QA* in the QA list). What's left of round two (E2, E12, E18, E19 beyond its feed, E20, E21) is next only on the user's word and with a plan of its own: its entries were last read against the code at 0.7.19; the folder's `round-two-check.md` says what's moved since.
