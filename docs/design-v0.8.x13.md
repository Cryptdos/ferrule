# v0.8.x13: the thirteenth fix build of round one (E297 to E324)

*Written 11 Dec 2026, from build 0.8.180. The list is `docs/enhancements-v0.8.md` (`enhancements.md` in the folder); where it and this plan disagree, the list wins and this plan is corrected.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R49).
2. The list: **E297 to E323**, twenty-seven entries, in full, before step 1. E297 was logged as the QA of 0.8.180 opened; E298 to E323 came out of that QA and were ruled the same evening, 11 Dec 2026. **E324** (network equipment made in the Network view, turning round E293's *Network switch* tick) was raised and ruled at 18:36 as the build started, and is built after E323 (steps 15 and 16). With them, the built entries they stand on or turn round: E21 (not built: jumper bars, round two), E176 (the *+ field* picker), E189 (a door device's size is its device's), E192 (a selector's plate), E222 (a window docked beside a sheet), E277 and E292 (Design edited in place), E286 (a rail's slots), E290 (the Devices window), E291 (a device drives its part), E293 to E296 (networks, runs, plates).
3. `docs/design-v0.8.x12.md` §6: what the twelfth build decided in building, which several entries here read.
4. `docs/functional-specification.md`: ST-2, ST-3 (starting); DE-12 (a plant's settings), DE-89 (a device), DE-99 to DE-101 and DE-117, DE-118 (networks, runs); AN-4, DR-72 (fields); LA-11, LA-22, LA-33, LA-41, LA-44, LA-50, LA-51, LA-68, LA-71, LA-72 (Layout, plates); SC-8 (the bill of materials); WN-18.
5. The pictures, in the folder's `mockups\x13` with a README that says which entry each is for. They're looked at and never brought into the repo. Where a picture and its entry disagree, the entry wins (§2a lists where).

## 2. Ground rules

- R6 (one place for each thing), R9 (new settings start empty or as today), R17 (no Generate tool: a set isn't plant), R31 (nothing moves by itself), R39, R40 (names, below), R42 and R43 (the format moves; the fixtures are rebuilt), R45 (generic), R47 (palette), R48.
- **One rule is reworded, by the user's ruling: R49** (*Design is edited in place and has no Properties column*). It stays true. What moves is where a picked point's settings are: **a panel at the right, over the page** (E321), not a strip at the foot; and **a plant's terminals fold away at the foot of its page** (E320), not a table always open under its points. A module's strip under the rail stays. Step 0 rewords R49 and says so in §6; step 17 builds it.
- **One line of the twelfth build's kickoff is turned round, by the user's ruling:** a legend's own plate was *adhesive, no holes*. It still starts so (R9), and its fixing can now be picked (E307).
- **R9 holds everywhere else:** a strip's end clamps, end plates and marker carrier are ticks that start off; a new terminal has no device; a LAN's *Subnet* starts empty; a legend plate starts as today; a timer device's *Function* starts at *Set in the field (multifunction)*, which is today's empty.
- **A set is never plant** (R17, as a run wasn't): nothing in Equipment, no points, no Parts row, no bill of materials line.
- **What a terminal is stays Draft's** (R6): plain, fused, disconnect or earth is how it's drawn. Its device must suit that. Only *Levels* and its size are the device's.
- **The terminal strip window never adds a terminal.** Draft owns which exist, their numbers and their order.
- **R40 gains,** in the steps that bring them: *Add set*; *Subnet*; *by others*; *The controller sits on this*; *Legend plate* (the block); *Set in the field (multifunction)*; *Levels*, *Conductor size*; *End plate*, *End clamp*, *Marker carrier*; *Change device to…*; *Terminal markers*; *Left to place*; *Fields*, *Characters*; ***Networked Devices*** (E299: the block on a sheet, in *To draw*'s group and on KS-01's sheet 20). **It loses** *Run*, *Add run*, *Delete run*, *Runs* and *Change…* (a run's): the word *run* goes from Ferrule (ruled 11 Dec 2026, evening).
- **E324 turns round E293's *Network switch* tick** (a plant's and a plant device's). It isn't a numbered rule. R40 gains E324's names and loses *Network switch*. R17 stands: network equipment is made by hand, one item at a time.
- **The set's own Export PDF, the network diagram's and the label plates' stay three separate things.**

## 2a. Read against each other and against 0.8.180 (11 Dec 2026)

Each entry's ground was looked up in the source at `92d2e30` (0.8.180). Where that changed an entry, the entry was rewritten the same evening and says so.

**What the source said**

- **E298.** `src/server/main.ts`: on `EADDRINUSE`, `ferruleAt(there)` gives the running version; it logs *Ferrule v is already running at …*, opens the browser and exits after 4 s. `POST /api/quit` is there (`app.ts`). The question goes in where that log line is. `--mcp` relays as now and never asks.
- **E299, E302.** `NetRun { id, name, returnInPanel, sets }` on `Network.runs`; `RunSet.device` is a project device's id (`model.ts`); everything of a run is `src/core/runs.ts` and the run's part of `NetworkView.svelte`. `runDeviceChoices` goes with E302. **The order of a network's devices is the drawing's once its port is wired** (`networkOrder`), else Design's row order (`moveOnNetwork`). E299 was rewritten to say a set follows the same rule: moved as a row where nothing's wired, placed by its block where it is.
- **E300.** A run on a LAN is built: its block is one Ethernet port, OUT, no RETURN (`runTerminals(lan, ret)`, x12 §5.2). E300 had said a LAN's set has no block; rewritten: as built. *Subnet* is there already for BACnet/IP and Modbus TCP (v0.7 E22, `parseSubnet`), and Check warns of an address outside it. What's new is *Subnet* on a LAN of any other protocol, the carry past .254 (`addressAt` counts in the last part only), and Check's one new finding (a set past the subnet's end). *Corrected at step 0.*
- **E301.** `runBlockLines` gives the block's three lines.
- **E303.** A set is `draggable="true"` as a whole (`NetworkView.svelte`); a terminal row is already dragged by its grip only (`TerminalsBody.svelte`). The sweep is of every other `draggable`.
- **E304.** `AddNetworkMenu.svelte` and `AddModuleMenu.svelte` close on Escape only.
- **E305.** Built as DE-101 says: `checkAddresses` skips a network that's `byOthers`, and the table's hint line changes. E305's *What's wrong* was corrected; its two bullets stand.
- **E306.** `FieldInput.svelte` is the *+ field* picker, used in `Props.svelte` and `SheetProps.svelte` only. `GaProps.svelte` (a plate's lines, a legend) and Design's boxes don't use it. The font shipped is `src/web/fonts/osifont-lgpl3fe.ttf`: of the user's thirteen characters it has Ω, µ and °.
- **E307 to E312.** `platemake.ts` (`platesToMake`, `LEGEND_PLATE_TEXT_MM`, `cutoutName`), `platesheet.ts`, `plates.ts`, `PlatesPrint.svelte`. A selector's words lie along their tangent (`ga.ts`, about line 1819).
- **E313.** `railSlots` (`ga.ts`): a rail too short for one whole slot draws one shortened to its length less 6 mm, which is the round hole in the user's picture. It goes by length. E313 was rewritten: no slot is ever shortened; none at all under 26 mm long or 12.3 mm wide.
- **E314.** The typed distance is in `Canvas.svelte`; a part on a rail is put against its neighbour by E195 and E196's placing (`ga.ts`, *Placing on a rail*). Find which runs after the typed figure.
- **E315, E318.** `PlacePartsDialog.svelte` (339 lines) and `DevicesWindow.svelte` (672) each have their own list. The group heading in Devices is `position: sticky` with nothing behind the gap above it.
- **E316.** `SUITS` (`ga.ts`) already has *Terminal*, *Fused terminal*, *Disconnect terminal* and *Earth terminal*. A strip has **one** device (`project.stripDevices[strip]`), and `stripSize` is that device's width times its terminals, or a built-in width a kind with none. E316 was rewritten: a device a terminal; what a terminal is stays Draft's (`params.function`).
- **E317.** `wireMarkers` and `groupMarkers` (`schedules.ts`).
- **E319.** A device's `timing` (`devices.ts`, `TIMINGS`); unset already leaves the drawing's.
- **E322.** `editor.svelte.ts`: `mode`, and where going to a sheet sets it.
- **E323.** `networkDiagram` (`networkdraw.ts`), `backInPanel` (`network.ts`).
- **E324** (read at step 0). E293's tick is `netSwitch` on a plant item (`model.ts`) and on a device (`devices.ts`), read by `isSwitch` (`network.ts`) and set in `DesignProps.svelte` and `DeviceProps.svelte`. CP-02 and KS-01 each have one switch, ticked (`cp02.ts`, `ks01.ts`). A network's port is `{ plant, group }`, a plant item and its port group, so a bus leaving a gateway's port needs network equipment to be something a port can name. `PROTOCOLS` already has *M-Bus*.

**Where two entries meet**

- **E299, E300, E301, E302, E303, E305 and E323 are one piece of the Network view.** Steps 12 to 14 build them in that order: the model first (sets on the network, named freely), then what a LAN adds and what's written, then the diagram.
- **E303's fix for a set is built at step 1 on the run as it stands,** and step 12 keeps it when the set's box becomes a row.
- **E315 and E318 share a list.** Step 1 fixes the heading in the Devices window; step 11 makes the one list both windows use (R6), and the fix goes with it.
- **E297, E307 and E315:** *Place parts* shows a part's cut-out and its device as chips; both come from E297's `doorCutout` and the device row. Step 11 is after step 4.
- **E309 and E310:** a selector's words, level, are dimensioned to their middles as any block of words is. One step.
- **E307 and E312:** a legend plate is made to fit its words, and grows for holes it's given; it never raises E312's warning.
- **E306 comes after the plates** (step 7 after 5 and 6), so the picker goes on the boxes as they end up.
- **E316, E317 and E315:** a two-level block lists both markers, upper then lower; *Place parts* shows a strip's worked-out size.
- **E316 and E21:** jumper bars aren't built. The window has no *Link* column until E21 brings them. The picture shows one; the entry wins.
- **E316 and E291:** *Take the device's* has nothing to take on a terminal: *Levels* isn't drawn in Draft.
- **E320, E321 and E292:** Controller keeps its strip under the rail; a channel's settings open at the right as a point's do. A module's *Terminals…* stays a pop-up (ruled 10 Dec 2026).
- **E321 and E289:** the panel stands on the bottom bar and never covers it.
- **E322 and E280:** *Place on sheet* from *To draw…* goes to the sheet's own workbench, as moving there by hand does.
- **E298 and ST-21:** with `--no-open` it never waits for a key.

**Where a picture and its entry disagree**

- `e316-terminal-strip-window.png`: its *Link* column and *1–2 bridged* aren't built (E21). Its chip *Length 462 mm rail* is the rail's, shown for scale; only the strip's own length is worked out.
- `e320-e321-…png`: the panel covers the page's right side, its *New point* button among it. Build it so *New point* and the page's heading buttons stay reachable: the panel starts under the page heading. *My call.*
- `e315-…png`: *docked · ✕* stands for the window's usual title bar.

## 3. The order of work

Eighteen PRs, then the build. **No stop inside it.** Small fixes first, then each area in the order its entries stand on each other: devices, plates, the picker, terminal strips, *Place parts*, networks (E324 last of them), Design.

| Step | PR | Entries | Format | Prints that may move |
|---|---|---|---|---|
| 0 | the list, this plan, `CLAUDE.md`, R49 reworded | none | no | none |
| 1 | interface fixes: a set dragged by its handle; menus closing; the Devices heading; the workbench and the sheet's kind | E303, E304, E318, E322 | no | none |
| 2 | starting while another runs | E298 | no | none |
| 3 | Layout fixes: a rail's slots; a typed distance on a rail | E313, E314 | no | a rail under 26 mm long or 12.3 mm wide, wherever one is; KS-01's new case |
| 4 | devices: a door cut-out from its device; a timer's function | E297, E319 | moves | KS-01's cases only |
| 5 | a legend plate's settings; Check for a plate too small | E307, E312 | moves | KS-01's cases only |
| 6 | plates drawn and exported: the Ø, the words placed and dimensioned, a selector's words level, the export's title block | E308, E309, E310, E311 | no | **every door with a selector** (its words turn level) and a through-plate with its words *BELOW*; the details that show them |
| 7 | the picker: fields and characters | E306 | no | none |
| 8 | terminal strips a: terminal devices, a device a terminal, ends and markers in the file | E316 | moves | none (nothing is set yet) |
| 9 | terminal strips b: the window, Layout's drawing, the bill of materials, Check | E316 | no | KS-01's new strip and its bill of materials |
| 10 | terminal markers | E317 | no | none |
| 11 | *Place parts* as the Devices window | E315 | no | none |
| 12 | sets on their network, named freely | E299, E302 | moves | KS-01 sheet 20 (the block's words), sheet 19 |
| 13 | a set on a LAN and *Subnet*; the block's lines; *by others* shown | E300, E301, E305 | moves | KS-01 sheets 19 and 20 |
| 14 | the network diagram: a line a port, and the network the controller sits on | E323 | moves | every network sheet: CP-01's, BMS-01's, KS-01's 19 |
| 15 | network equipment a: the model, the Network view, its device and ports; E293's tick goes | E324 | moves | CP-02's and KS-01's switch sheets only if their blocks move (they shouldn't); the network sheets where a switch box changes |
| 16 | network equipment b: its block on a sheet, *To draw*, Layout, the bill of materials, Check; KS-01's gateway and patch point | E324 | no | KS-01's new cases; CP-02's switch sheet as its block (wiring unchanged) |
| 17 | Design: a plant's terminals folded; a point from the right | E320, E321 | no | none |
| 18 | the build | | | |

## 4. The steps

Each entry is what's built; these say only what the entry leaves to the step.

### Step 0
Bring the list and this plan into `docs/`. Reword R49 (§2). Bring `CLAUDE.md` up to date. Nothing built.

### Step 1: E303, E304, E318, E322
One PR, four small faults, a test each. E304: one helper every Ferrule-drawn menu uses, closing on a pointer-down outside it, Escape, and a pick. E322: keep the last workbench used for each kind of sheet in the editor's state, not in the file.

### Step 2: E298
The question is asked on the console, read from stdin; `Enter`, `O`, `Esc`. Where stdin isn't a terminal, or with `--no-open` or `--mcp`, it behaves as now. Closing the other is `POST /api/quit` to it, then wait for the port to come free (up to 5 s), then start as usual. The project list's version beside *Ferrule* comes from `/api/status`.

### Step 3: E313, E314
E314: write the failing test first from the user's case (a strip beside a breaker on a rail, 20 typed for the gap).

### Step 4: E297, E319
E297 as written, its pointers in the entry. E319: the device's *Function* list gains its first choice by name; nothing in the file changes for it.

### Step 5: E307, E312
The *Legend plate* block reuses a label plate's boxes (`GaProps.svelte`). Stored on the door device's GA item, only where it differs from the start.

### Step 6: E308, E309, E310, E311
E310 moves every selector on every example's door: look at each. E311's foot is the sheet's own title block strip (`TitleBlock.svelte`), not a copy of it.

### Step 7: E306
One component, `FieldInput`, grown: *Fields* and *Characters*. Then put on every box that prints, by the entry's rule; list in §6 each box it went on and each it didn't, with why.

### Step 8: E316a
`stripDevices` becomes a device a terminal (on the terminal's element), with a strip's ends and markers on the strip. The three new *suits*. *Levels* and *Conductor size* on the four terminal kinds. `stripSize` reads them. Nothing in the interface yet but the device's page.

### Step 9: E316b
The window, opened from a strip's *Terminals…* in Layout and from its Devices row. Layout draws the strip at its worked-out length, its blocks as the window draws them. The bill of materials counts each. Check: a level spare; a device that doesn't suit what the terminal is; an end or a marker ticked with no device (with the *no device* count).

### Step 10: E317
A schedule beside the wire markers', and in the same export.

### Step 11: E315
One list component for *Place parts* and the Devices window. The picture is the layout.

### Step 12: E299, E302
`Network.sets` and `Network.returnInPanel` in place of `runs`. *Add set*. The block is the network's, named ***Networked Devices***: *To draw*'s group (*Runs* now), *Place parts*, KS-01's sheet 20 title; R40 moved (§2). Every test of a run moves to a set.

### Step 13: E300, E301, E305
`addressAt` carries past the last part where the field is an IP address. *Subnet* on a LAN of a protocol that hasn't it: **BACnet/IP and Modbus TCP have it already** (v0.7 E22, `parseSubnet`), and Check already warns of an address outside it, a run's devices included. So Check gains one finding, a set running past the subnet's last address (E300's second reading). The block's lines.

### Step 14: E323
The diagram's feed from each port; the tick *The controller sits on this*; the dashed network above. Both the view and the network PDF.

### Step 15: E324a
Network equipment in the model and the Network view: *Add equipment*, its kind, device, ports and power. E293's `netSwitch` goes from a plant and a device, and `isSwitch` reads the kind. CP-02's and KS-01's switches move over. A network's *Port* can name a gateway's or level converter's port.

### Step 16: E324b
Its block on a sheet from *To draw*'s *Networked Devices*; its terminals wired and traced (a switch passes a LAN, a patch point passes a cable); Layout and the bill of materials by its device; Check's supply and *no device* findings as a part's. KS-01: a gateway with an M-Bus bus, a patch point.

### Step 17: E320, E321
As the picture, with §2a's note on what the panel mustn't cover.

### Step 18: the build
As the kickoff says.

## 5. Built as drafted, to be judged in testing

1. **E298:** the same version running opens its page without asking; `--no-open` never waits; the project list says its version.
2. **E299:** sets parted by a panel device make a block each. (The block's name is ruled: *Networked Devices*.)
3. **E300:** an IP address carries into the part before past .254; *Subnet* empty judges nothing.
4. **E301:** past eight sets, the first seven and *and n more sets*.
5. **E307:** no project-wide setting for legend plates.
6. **E309:** words dimensioned to their middle; *text centred* where they're centred both ways.
7. **E310:** four positions: the outer two beside the switch, the inner two over it.
8. **E311:** the export's foot is the title block strip.
9. **E313:** the figures: 26 mm long, 12.3 mm wide.
10. **E316:** an end clamp or carrier with no device drawn 8 mm wide, an end plate 1.5 mm; no *Link* column.
11. **E317:** its columns.
12. **E320, E321:** terminals open by themselves where they differ from the device's or a point has none; the panel starts under the page's heading.
13. **E322:** coming back to a kind of sheet returns to the workbench last used on it.
14. **E323:** nothing above the controller's own network is drawn; a WAN is typed words.
15. **E324:** the four kinds; a patch point never a box on the diagram; no PoE, radio or pulse input yet; kept on plant-view code underneath.

## 6. Changed during build

- **Step 0 (PR 377):** the list and this plan come in. **E324** (network equipment made in the Network view, in place of E293's *Network switch* tick) was raised and ruled as the build started. It's logged in the list and given steps 15 and 16, which moves Design to step 17 and the build to step 18. R49 is reworded (struck line kept), and `CLAUDE.md` names this build. **The sweep found and corrected:** the kickoff asked for the QA list's *After the QA* section, which the user's note on 0.8.180's list drops (§7, and the kickoff). The kickoff counted one PR more than §3's table had. §2a's E300 line called *Subnet* new, but it's there for BACnet/IP and Modbus TCP already (the entry's second reading said so).
- **Step 1 (PR 378):** E303, E304, E318 and E322, as §4. Decided in building:
  - **E303:** only the set's ⋮⋮ is draggable. No other list with a handle took a drag from its whole row: the terminals' grip already did the same, and Controller's chips and slots have no handle and no text to select.
  - **E304:** one helper, `src/web/dismiss.ts`, on *+ Network ▾*, *+ Module ▾*, the sheets' ▾ and a system's ⋯. The project row's ⋯ closed on a click outside it already, and now closes on the press. *+ field* is the browser's own drop-down.
  - **E318:** each group holds its heading and its rows, so the heading sticks only while they're under it.
  - **E322:** the rule is `src/web/benches.ts`. **Simulate stays** from sheet to sheet of any kind, as before (it's a session over the whole panel). Only the other workbenches follow the kind.
- **Step 2 (PR 379):** E298, as §4. Decided in building:
  - The rule and the question are `src/server/handover.ts`. After *Enter* it takes the same port as the old one lets it go, trying for 5 s. With one too old to be told (no *Quit Ferrule*), it tries for 2 minutes while its console window is closed by hand.
  - Ctrl+C at the question is Esc.
  - Tried for real: 0.8.180 left running, this build started at a console. The question showed, *Enter* closed 0.8.180, and this build answered on its port.
- **Step 3 (PR 380):** E313 and E314, as §4.
  - **E313:** `railSlots` draws no slot under 26 mm long or 12.3 mm across (`RAIL_SOLID_UNDER`), and never shortens one. KS-01's backplate (sheet 13) gains rails of 20, 15 and 7.5 mm beside the 28 mm one. Check's info lines grow by their three, pinned. Only sheet 13 moved.
  - **E314:** the failing case first (a part 20 mm from its neighbour, where the drop rule's *within its width or 10 mm* butted it back). A typed figure goes through `railPlacement`'s `typed` choice: exactly where it puts it, refused over a neighbour or off the rail's end. A drag and a drop are as before.
- **Step 4 (PR 381):** E297 and E319, as §4. The format moves to 64 (a device's `cutout`).
  - **E297:** `doorCutout` reads the device's first, then what's typed, then 22.3 round (`deviceCutout`). The device's box is on a lamp's, push button's and selector's page, with a *Cut-out* chip on its row. A cut-out typed wrongly on a device is refused, with how to write one.
  - **KS-01:** PRE FILTER on the FILTERS plate is given a new device, *Lamp 24 V AC, 30 mm*, with a 30 mm cut-out and size. It has no draw, so Simulate's figures don't move; Check's counts of things with no device and loads that don't say drop by one, pinned. Sheet 21's door and sheet 24's detail move for it.
  - **E319:** the device's empty *Timing* is named *Set in the field (multifunction)*. Nothing in the file changes for it. The box keeps its R40 name, *Timing*, where the entry says *Function*.
- **Step 5 (PR 382):** E307 and E312, as §4. The format moves to 65 (`legendPlate` on a door device).
  - **E307:** a door device's *Legend plate* block sets *Colour*, *Fixing* and *Hole Ø*. Every door device picked is set together.
  - **E307, how it grows:** given holes, the plate made grows 2½ diameters each end (and top and bottom for 4 holes) by a label plate's rule (`ownLegendPlate`), and the words stay centred. On the door its box grows by the same rule (`legendPlateBox`) and is drawn in its colour with its holes. **My call.**
  - **E312, CK-94:** a warning, judged at the words' engraved height against the room inside the holes (2½ diameters from each end) and past the symbol. KS-01's LP5 warns, and that alone across the fixtures, pinned.
  - **KS-01:** NOT THROUGH's own plate is yellow with 2 holes. Sheet 21 moves for it.
- **Step 6 (PR 383):** E308 to E311, as §4. Decided in building:
  - **E308:** the Ø goes 2½ mm up and right of the centre on the page, inside the hole where the figure fits clear of the mark's 2 mm arms, else on a 2 mm leader at 45° from the hole's edge (`cutoutLabel`). On a door back the size is written under the device, clear of any mark, as before. There it now reads the device's cut-out too (E297), where only a typed one was read.
  - **E309:** on the plate to make, a through-plate's words are centred midway between the hole's edge (its cut-out) and the plate's edge on their side. The door's sketch keeps its layout. Words are blocks for the ordinates: a plate's own lines one block, and captions in runs one under another. A legend on its own plate is centred both ways and carries the note's *text centred*.
  - **E310:** a word goes out along its direction until its level box clears the switch (its radius and the legend's gap) and its neighbour. A word of several goes onto two lines where that makes the plate narrower. Every door with a selector moves: CP-02's sheets 31 and 32, KS-01's 12, 15, 21 and 24. Looked at: the plates stay square, the words level over each tick.
  - **E311:** the set's `TitleBlock` drawn at each page's foot, given the page as its *Sheet* and *label plates* after the drawing ref. (`titleBlock`'s `opts`). Plates stop 3 mm above it, so a project's export runs to more pages.
- **Found by the full test run at step 5, put right in their own steps' commits:** E216's source test read the old drop call (step 3), and E226's the old legend box markup (step 5). FILTERS' cut-outs in x12's step 7 test read *4 × Ø22.3*, now *1 × Ø30, 3 × Ø22.3* (step 4). The full run at step 6 found two more: FILTERS' first hole moves with PRE FILTER's 30 mm (step 4), and E310's two lines never came, as `legendLines` won't wrap under 36 mm (step 6 now splits a name at its middle space).
- **Step 7 (PR 384):** E306, as §4. Decided in building:
  - The *+* is a button at the right of the box. It opens a menu under it that closes as every menu does (E304). The box's caret is kept while the menu is open.
  - **Where it went:** a label plate's lines (multiline, fields: a plate's text resolves them); a part's label, a section's label and a sheet's title (fields, as before).
  - **Characters only:** a project detail (it's what the fields read), and a plant's description, a detail's title and a layout device's own label. These three are drawn without resolving fields, so a field typed there would print as its braces.
  - **Not given it:** a file name, a search, a number box, and the wire's own text (its number and colour are worked out).
- **Step 8 (PR 385):** E316a, as §4. Decided in building:
  - **The order a strip is built in** is Layout's (by sheet, then across the sheet, as its strip has always been placed), not by number: the window, the length and the blocks all read it, so a two-level block takes the two that follow each other on the rail.
  - **A strip split on Layout** (LA-23) is in runs: each run takes the strip's ticked clamps, carriers and plates, as a run on a rail of its own would need them.
  - **A device given to a strip** (Design's row, until step 9 makes it open the window; Layout's *Device* for a strip) goes to each of its terminals it suits; the others keep theirs. Cleared, all are cleared. The row shows the device every terminal shares, or none.
  - *Levels* and *Conductor size* are under *Size and print* on a terminal device's page; one level is the start, so it isn't kept.
  - **Brought forward from step 9 so this PR passes on its own:** the bill of materials counting a strip by what it's built of, Check's strip findings (a level spare, a device that doesn't suit) and its *no device yet* count reading a strip as done when each terminal has a device. Their statements are rewritten in step 9 with the rest of E316.
  - **DESIGN.md's decisions table** had no rows for steps 1 to 7: they're added here with step 8's.
  - **Prints moved where §3 said none would:** CP-01's sheet 5 and CP-02's sheet 33. Their build scripts give each strip one plain *Terminal* device (the Devices row's, sized as a plain terminal). A terminal now takes only a device that suits what it is, so their fused and disconnect terminals keep none and take their own wider, taller generic size: X1, X2, X3, X4, X6 and X7 are longer and taller, and what's beside them on the rail moves along. That's E316's rule. So that the strips stay as they were otherwise, the scripts give each strip's fused, disconnect and earth terminals a generic device of their own kind at their generic size (`fillStripKinds`), and Check's *no device yet* stays as it was on CP-01, CP-02 and DB-01; their bills of materials list them (*Fused terminal, generic*).
- **Step 9 (PR 386):** E316b, as §4. Decided in building:
  - **The window floats**, as *Terminals…* does (a prompt opened from one thing), rather than tiling.
  - **Its rows:** blocks next to each other with the same device (or none, of the same kind) are one row, *1 – 5* where their numbers run in order, else listed (*25-37, 25-40, …*, as KS-01 numbers them); each block of levels its own row, *6 over 7*; each end, marker and plate its own row, *—*. Shift or Ctrl adds a row to those picked, as the key table has it for a selection.
  - **Ends and markers:** *End clamp, left* and *End clamp, right* share one *Device*; the marker carrier's side is a drop-down beside its tick (*left end*, *right end*, *both ends*).
  - **Terminal devices** at the side are the project's: a click gives one to the rows picked where it suits them. The picture's *Add before…* and *Add after…* aren't built: the entry says the window never adds a terminal. *Export marker schedule…* comes with E317 (step 10).
  - **Design's Parts:** a strip's row has a *Terminals…* button where other rows have a device drop-down (red while a terminal has none). A strip counts as having its device when each terminal has one; *Used* in Devices counts every device a strip uses.
  - **Layout's Properties** for a strip reads *Built of* (one device, *its terminals' devices*, or *terminals with no device*) with *Terminals…*; *Back to its worked-out size* where it's been sized by hand (it no longer gives every terminal one device).
  - **The strip's drawing** is a component of its own (`StripDrawing.svelte`), a drawing of the strip as a sheet is, so E260's test exempts it: its colours are the drawing's, not the theme's.
  - **Layout draws each piece at its width**, so a strip with fused or disconnect terminals now shows them wider than its plain ones: CP-01's sheet 5, CP-02's sheet 33 and KS-01's X0 on sheet 13 move with it.
  - **KS-01's X5** is on sheet 25 below the rail, not on a sheet of its own: a new sheet would renumber every title block. It's linked along its top by kind (blue; the earths green-yellow) so no terminal is left unconnected, and placed on sheet 13 on a 100 mm rail of its own under the earth bars, clear of where E115's and E287's tests place a handle's body and run trunking. Its carrier has no device, so Check's count shows that case (90 of 136).

- **Step 10 (PR 387):** E317, as §4. Decided in building:
  - **Where it is:** under the wire markers on Schedules' *Markers*, with the tick off: *Terminal markers*, a row a strip (*Markers, as fitted*, *Count*), with a row before it for the strip's own marker where it has a carrier. Grouped, they're lines of the one list.
  - **The export:** the markers CSV carries them after the wires', in its columns: *What* is *terminal* or *strip*, with the terminal's *Sheet-col*; grouped, *Goes on* is *Terminal* or *Strip*.
  - The strip window's *Export marker schedule…* (in E316's picture) isn't built: the schedule is one export with the wires', as the entry has it.
- **Step 11 (PR 388):** E315, as §4. Decided in building:
  - **One list:** `GroupedList.svelte`, the Devices window's groups and rows moved out of it (folding groups, the heading held while its rows are under it, E318; a row's name, quiet line, chips and what's said at the right), used by both. Devices keeps its ticks; Place parts has none.
  - **The order drop-down:** *By tag*, *By label*, *By sheet*, *Largest first*. The old column headings went with the table.
  - **A chip for the device:** its name, *no device* in amber; a strip whose terminals all have one, *its terminals' devices*; a controller, how many modules. An isolator's handle has no device chip.
  - **Under *All*,** a placed part's row is quiet with *placed ✓*; a click picks it on the sheet (if it's on this one) rather than picking it up. *Next with Alt* skips placed rows.
  - **The head line's other count:** on a door front, *backplate or inside the door n*; on a backplate or door back, *door front n*. The line under the list that said so before goes.
- **Step 12 (PR 389):** E299 and E302, as §4. Decided in building:
  - **The model:** `Network.sets` (each `NetSet` with what it is typed, and `at`: how many of the network's plant come before it while the port isn't wired) and `Network.returnInPanel`, in place of `runs` (format 67). **A block's sets** are the network's sets next to each other in its order, worked out (`setGroups`), never stored: a block names its group `<network>#<n>`. Sets brought together or parted by a move take their blocks with them; a block left with no group goes, with its wires.
  - **Moving a set** is ↑ and ↓ in *Devices, in order*, as a device's row (past the set or the plant next to it), only while the port isn't wired. The drag by its handle (E303) went with the run's block: a set is a row now, so nothing of it is dragged.
  - **In the address table** a set is folded to start; ▸ opens its fields in a row of their own (*Device*, *How many*, *Tags from*, *First address*, *Step*, *Description*, ✕) above its devices. *Add set* opens the new one.
  - **What a set is (E302)** is a text box with the project's other sets' words offered (a `datalist`). KS-01's two devices made only for its sets (*VAV controller*, *Room sensor*) are gone from its device table; the sets say it in words.
  - **Inside the code** the block's symbol is still `run` and the file is still `runs.ts`; nothing in the interface says *run*. KS-01's bus is *Bus with sets* and sheet 20 *Networked Devices*.
- **Step 13 (PR 390):** E300, E301 and E305, as §4. Decided in building:
  - **The carry (E300):** an IP's last part counts 1 to 254; past .254 the next is the part before's next, at .1 (*10.10.5.254*, then *10.10.6.1*), skipping .255 and .0.
  - ***Subnet* on any LAN:** a LAN whose protocol has no *Subnet* of its own (one typed under *Other*) shows one first among its settings; a bus doesn't. An address typed in *Other*'s own *Address* that's an IP is judged against it, as an IP field is.
  - **Check's new finding** (CK-97) is one line for the set, beside its devices' own *isn't in its subnet*.
  - **The block's lines (E301):** a line a set in the network's order, then the network's name and protocol, that line bold (it was the first line, the tags, that was bold).
  - ***Addresses by others* on the diagram (E305):** a second line under the network's heading; its column moves down for it.
  - **KS-01:** a new LAN, *LAN with a set*, BACnet/IP on 10.10.4.0/22, twelve room controllers from 10.10.5.250 (into 10.10.6.x), not on a port; and *LAN straight* ticked *Addresses by others*, its meter's typed address kept. Sheet 20's note says both, and the diagram on sheet 19 shows both.
- **Step 14 (PR 391):** E323, as §4. Decided in building:
  - **A line a network:** each from its own place on the controller's foot (the box widened to take them), down a lane at the sheet's left and across to its column. A later band's lanes run left of an earlier band's, and within a band the later columns turn higher, so no line crosses another or shares one. The heading sits under the lowest turn.
  - **The network the controller sits on** is the network's tick, *The controller sits on this*, one at most (ticking one unticks the rest), with *Beyond it*, typed, shown once ticked (format 68). Its box above is dashed where its addresses are by others, *by others* and what's beyond it on its second line. The line to the controller says its port and the port owner's address where it has a port; with none (KS-01's), it says nothing.
  - **KS-01:** *Site LAN*, BACnet/IP on 10.10.5.0/24, by others, *to the site WAN*, with no port: sheet 18 (its wiring) stays as it is, and the diagram on sheet 19 draws it above the controller.
- **Step 15 (PR 392):** E324a, as §4. Decided in building:
  - **Kept as a plant item underneath** (the entry's own call, R8), marked `equipment` with its `ports`; its port terminals are worked out from the ports (format 69). A port keeps its terminal's key (`~P1`…) through a rename, a move or a change of kind, so its wires stay on it; a serial port's cores are its key and a core (`~P4+`).
  - **Power terminals** are made *1* (+) and *2* (−) on *Add equipment* and kept as the item's own: CP-02's switch keeps its *G* and *G0* and its power point, so its sheet and its load are as they were.
  - **Names:** a new port is named on from its kind, *ETH1*, *SFP1*, *COM A*, *RS232-1*, *MBUS1*. Ethernet ports are one group, *Ethernet*, as the switches were drawn; fibre one, *Fibre*; a serial port its own name.
  - **The page** is under the list in the Network view's side panel, opened by picking a row; *Delete equipment* asks first.
  - **E303 and E299 together:** a set is a row, moved by arrows; a port is dragged by its handle. The test now says both.
  - **CP-02's and KS-01's switches** are network equipment with their ports as drawn; their devices suit *Network equipment*. Nothing on their sheets moves.
- **Step 16 (PR 393):** E324b, as §4. Decided in building:
  - **A bus leaving a gateway's port is drawn from the gateway's box** on the diagram, not the controller's foot: at the end of the first band below the gateway's with room, its line down from the box and across above that band, turning above every line from the controller there, so it crosses none (DE-63). Hung under the gateway's own column instead, KS-01's diagram ran past its sheet. Where the equipment isn't a box on the diagram, its network is drawn from the controller as before.
  - **A heading wider than its column's boxes goes onto two lines** (its port and name, then the rest), so a LAN with one device doesn't take a band's width for its heading. It moves KS-01's diagram only (*LAN straight*, *LAN with a set*); no other fixture's headings are that wide.
  - **A patch point** is passed through at no cost, as a link end is; it's never a device, a box, or loose comms on the diagram.
  - **The bill of materials** names equipment with no device by its description, *Gateway, Ethernet to M-Bus (no device picked)*, rather than the generic panel plant size; Check counts it among the things with no device (CK-19), as a part's.
  - **KS-01:** sheet 18's switch gets eight Ethernet and two fibre ports and + and − from 24 V rails at the sheet's top; a gateway on its PORT 4 (192.168.30.12) carries *M-Bus from the gateway*, a set of four heat meters; ETH B goes through a patch point to the meter. The switch's device is sized (40 × 90 mm; it was 1 × 1) and the three go on the backplate, sheet 13, on a rail of their own at its top left, clear of the cases lower down (E115's, E287's); the backplate's rails number from the new one down. Sheets 13, 18 and 19 move, as §3 says for KS-01's new cases.
- **Step 17 (PR 394):** E320 and E321, as the picture. Decided in building:
  - **The point's panel** is one component, `PointPanel.svelte`, for Equipment and Controller: 400 px wide (or 90% where narrower), its accent along its left edge, over the page from under its heading to the page's foot, so the bottom bar is never covered (E289). In Controller it starts under the rail and the module's strip, beside the module cards, so the strip stays in sight.
  - **The terminals' line** says *a point has none* where that's why it opened by itself, in amber, as *not as its device's* is. Opened or folded by hand, it stays so while that plant is picked; picking another plant goes back to what that one says. Past 24 terminals, the chips end *+n*.
  - **The settings row:** Device, Tag, Prefix (and *Its letters* with *Other…*), System, Connects by (and Protocol and Network with comms), Mark (and its letters with *Other*), Power, Information (one line, still resizable) and *In the panel*, wrapping only where the page is narrow; the device's line under it, then *Take the device's* where its terminals differ, the Lock numbering tick, Power's points with *From the panel*, and its addresses. *Mark*'s label is shortened (its words are its tooltip).
  - The README's Design picture is retaken.

## 7. What follows

The user's QA of the build. Its QA list has no *After the QA: tidy the three examples* section (the user's note on 0.8.180's list: omit in future). What's left of round two (E2, E12, E18, E19 beyond its feed, E20, E21) is next only on the user's word and with a plan of its own. v0.9 is Verify alone.
