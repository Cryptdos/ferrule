# v0.8.x14: the fourteenth fix build of round one (E325 to E330)

*Written 12 Dec 2026, from build 0.8.198. The list is `docs/enhancements-v0.8.md` (`enhancements.md` in the folder); where it and this plan disagree, the list wins and this plan is corrected.*

A small patch to the Network view and the network diagram, out of the first hour of testing 0.8.198. The QA of 0.8.198 itself carries on; what else it finds is a later build's.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R49).
2. The list: **E325 to E330**, six entries, in full, before step 1. All were raised and ruled on 12 Dec 2026. With them, the built entries they stand on or turn round: E294 (the diagram), E299 to E302 (sets), E320 (a plant's terminals folded), E323 (a line a port), E324 (network equipment).
3. `docs/design-v0.8.x13.md` §6, steps 12 to 16: what the thirteenth build decided about sets, the diagram and equipment.
4. `docs/functional-specification.md`: DE-63 (the diagram), DE-99 to DE-101 (the Network view), DE-117, DE-119, DE-121, DE-122.
5. The pictures: the canvas *Ferrule mock-ups: 0.8.198 QA*, boards 1, 3, 4 and 5 (board 2 was ruled out). They're looked at and never brought into the repo; their link is in the kickoff only. Where a picture and its entry disagree, the entry wins (§2a lists where).

## 2. Ground rules

- R6, R9, R17 (a set is never plant; equipment is made by hand, one at a time), R31, R40 (names, below), R42 and R43 (the format moves; the fixtures are rebuilt), R45 (generic: no maker's or product's name, though E330 was raised reading a maker's range), R47 (palette), R49.
- **No rule is turned round.** Two built calls are: E323's columns under the controller's foot, and x13's §6 call at step 16 (a gateway's bus drawn from its box in the band below, a wide heading on two lines). E325 replaces both.
- **R9:** *List each on its block* starts off; a set's tags start *Counted*; a fibre port's connector starts *SFP*; *Powers it* starts off; new equipment has no ports.
- **Nothing is shrunk to fit** (E325): text sizes stay `TEXT_MM`'s, nothing under 1.8 mm. A diagram past its sheet carries on onto another.
- **The picked network's highlight is interface only** (E326): never on a placed sheet or in a PDF.
- **R40 gains:** *Devices on it*; *Named*, *Counted* (a set's tags); *List each on its block*; *Serial converter*, *Pulse converter*, *DALI converter*, *Media converter*; *Pulse / digital input*, *DALI*; *Powers it*; *Connector*, *SFP*, *SC duplex*, *LC duplex*.
- **No hosts or slices, no ST connector, no *Where* column, no device built in** (each ruled 12 Dec 2026).

## 2a. Read against 0.8.198 (12 Dec 2026)

Read at `d09c9d7` (0.8.198).

- **E325.** `networkDiagram` (`src/core/networkdraw.ts`): columns in bands under the controller's foot, lanes from the foot (`LANE`), `NetworkRun.from` for a network leaving equipment, placed in a later band. All of the band layout is replaced; `networkData` (`network.ts`) and what a box says stay. A placed sheet is one `netmap` element with `params.width` (`network.ts`, *Place as sheet*); a second sheet needs the element to say which part it draws. `?network=1` prints the diagram alone (`app.ts`).
- **E326.** The view draws `diagram.prims` through `Prims` (`NetworkView.svelte`); a prim doesn't say which network it's of. It needs to.
- **E327.** The address table is the panel under the `svg` in `NetworkView.svelte`; E320's fold is `PlantPage.svelte`'s `.tfoot`.
- **E328.** `candidates` (`NetworkView.svelte`) is every plant not a module and not on it already, comms first. A device's `comms` is read there already (`hostComms`).
- **E329.** `NetSet { id, device, count, tagFrom, firstAddress, step, description, over, at }` on `Network.sets`; `tagAt`, `addressAt`, `setTags`, `blockLines` (`src/core/runs.ts`). Check's CK-97 and the address clash read a set by counting.
- **E330.** `EQUIPMENT_KINDS`, `NET_PORT_KINDS`, `portTerminals`, `nextName`, `addEquipment` (`src/core/equipment.ts`); `PROTOCOLS`. `addEquipment` makes power terminals *1* (+) and *2* (−) on all but a patch point; whether it makes any port to start is checked at step 2 and, if it does, stopped.

**Where the pictures and the entries disagree** (the entry wins)

- Board 4 has a *Where* column and says a set is one line on the bill of materials. Neither is so: no *Where* (ruled), and a set is never on the bill of materials (R17).
- Board 3 draws the networks not picked quieter. E326 only brings the picked one out.
- Board 3's list of devices names plant that isn't on KS-01.
- Board 5's second stack shows two buses KS-01 hasn't got; step 4 adds what KS-01 needs to show a second stack, or shows it in a test.

**Where two entries meet**

- **E325 and E326:** the diagram's prims carry their network's id from step 4; step 1 builds the highlight on the diagram as it stands and step 4 keeps it.
- **E325 and E330:** a network leaving a converter's port is drawn as one leaving a gateway's. Step 2 is before step 4.
- **E329 and E325:** a named set's box on the diagram says its first and last tags; nothing else of the diagram reads a set's names.
- **E327 and E329:** the named list is edited in the set's opened row, in the folded table. Step 1 is before step 3.

## 3. The order of work

One step, one PR, from PR 395, version 0.8.199.

| Step | PR | Entries | Format | Prints that may move |
|---|---|---|---|---|
| 0 | the list, this plan, `CLAUDE.md` | none | no | none |
| 1 | the Network view: the picked network; devices folded at the foot; the device list | E326, E327, E328 | no | none |
| 2 | network equipment: kinds, pulse and DALI ports, PoE, a fibre port's connector | E330 | moves | KS-01's switch sheet (a port's look) and its new cases |
| 3 | a set's devices named, listed on its block | E329 | moves | KS-01's *Networked Devices* sheet and its new case |
| 4 | the network diagram: rows in stacks, on to a next sheet | E325 | moves | **every network sheet:** CP-01's, CP-02's, BMS-01's, KS-01's |
| 5 | the build | | | |

## 4. The steps

### Step 0
The list (E325 to E330) and this plan into the repo; `CLAUDE.md` names this plan, the fourteenth build and the folder's `design-v0.8.x14.md` and `kickoff-v0.8.x14.md`; R40's names are added in the step that brings each.

### Step 1: E326, E327, E328
- A prim of the diagram says which network it's of (a field the print ignores). The view draws the picked network's in the accent; the list's picked row gets the accent along its edge.
- The address table moves into a foot of the drawing's panel, as `PlantPage`'s terminals: one line, opening upward over the drawing. *Add set* opens it.
- `candidates` filtered as E328 says; the select isn't shown with none.
- Tests: source tests for the fold and the highlight; a core function for *can this go on that network*, tested on KS-01's plant and networks.

### Step 2: E330
- `EquipmentKind` and `NetPortKind` gain theirs; `NetPort` gains `connector?` (fibre) and `powers?` (Ethernet); `PROTOCOLS` gains *DALI*; `FORMAT_VERSION` moves on.
- A port's terminals: a pulse input two, a DALI port two. An Ethernet port that *Powers it* takes the item's + and − away; unticking brings them back; wires on them go as any terminal's that goes.
- The port's look on a block and what's written by it follow its connector.
- KS-01: a pulse converter and a media converter; the switch's two fibre ports one *SFP*, one *SC duplex*.
- Tests, the specification (DE-122), R40.

### Step 3: E329
- `NetSet` gains `names?: { tag, address? }[]` and `listed?`; `FORMAT_VERSION` moves on. `setTags`, the addresses and Check read the names where there are any.
- The set's opened row: *Counted* or *Named*, the list, paste.
- `blockLines` and the block's drawing: a row a device with its box, where *List each on its block* is ticked; a second column inside the block past twelve rows.
- KS-01: a named set of five on *M-Bus from the gateway*, listed on its block.
- Tests, the specification (DE-119), R40.

### Step 4: E325
- `networkDiagram` laid out as rows in stacks: lanes from the controller's side; a row wraps at its stack's width; a child row under its equipment; a second stack when the first is the sheet's height; parts past two stacks.
- A `netmap` element says which part it draws; *Place as sheet* makes a sheet a part; the network PDF a page a part.
- The x13 tests of columns, bands and `from` are rewritten for rows; a test that no two lines of a diagram cross, run on every fixture and on a made-up project of twelve networks.
- Every fixture's network sheet moves; each is looked at.
- The specification (DE-63), the README's network picture, `docs/benchmark-ks01.md`.

### Step 5: the build
As the kickoff says.

## 5. Built as drafted, to be judged in testing

1. **E325:** a switch is a box on its row with its devices after it on the line; nothing is shrunk, and a diagram past two stacks goes onto a next sheet.
2. **E327:** it starts folded, stays as set while the view is open, and *Add set* opens it.
3. **E328:** plant with no device that connects by comms is offered on any network; with a device, only where its device speaks the protocol.
4. **E329:** *List each on its block* can be ticked on a counted set too; a second column inside the block past twelve rows.
5. **E330:** *DALI* is a protocol a bus can be; one *Powers it* port an item at most.

## 6. Changed during build

- **Step 0 (PR 395):** the list and this plan come in; `CLAUDE.md` names this build. Nothing more was logged in the folder.
- **Step 1 (PR 396):** E326, E327 and E328, as §4. Decided in building:
  - **E326:** a `Prim` carries `net` (any kind of prim), set on everything drawn for a network, the network the controller sits on included; the controller's box is none's. `Prims` takes `pick` and draws those prims in the accent; only the Network view passes it, so a sheet and the PDF can't show it.
  - **E327:** the folded line reads *▸ Devices on it*, the network's name, protocol, settings and port, then its count: its plant, and its sets with how many they hold (*1 device · 2 sets of 10*). What the table said under its heading is now the line.
  - **E328, for you to judge** (§5.3 widened): plant with no device that connects by comms is offered where *what it has* allows: its own protocol, where set, must be the network's, and its own ports, where it has any, the network's kind (Ethernet or fibre for a LAN, serial for a bus). Without that, KS-01's *M-Bus from the gateway* offered its two Ethernet-only plant, which the entry's *To look at* rules out. Plant with no ports drawn and no protocol is offered on any network, as §5.3 says.
  - **E328:** equipment's free port: one of the network's kind that no network leaves from, less one where it's already on another network of that kind (KS-01's gateway, its one Ethernet port on the switch's LAN, isn't offered on the other LANs). A bus's port kind is M-Bus for an M-Bus bus and RS-485 or RS-232 for any other; DALI joins at step 2.
  - Read for step 2: `PROTOCOLS` has *DALI* already (it's been a protocol since v0.6 E41), so step 2 adds only the port kind.
- **Step 2 (PR 397):** E330, as §4. Format 70. Decided in building:
  - `addEquipment` made no ports already (read at 0.8.198): nothing to stop.
  - **A pulse input's two terminals** are *+* and *−*, grouped under the port's name (*DI1*), as an M-Bus port's are, without the mark that makes a group a serial port, so no network can leave from it and it's wired as any terminal. Named on as *DI1*, *DI2*; a DALI port *DALI1*.
  - **A fibre port's connector:** what's written by it is its group: *Fibre* for SFP (as at 0.8.198, so an SFP port prints as before), *Fibre SC* and *Fibre LC* for the duplexes. The drawing: SFP a cage with one slot and its latch tab; SC duplex E324's two square ferrules; LC duplex two round ones. A name that's its connector's own (*SFP2*, *FX1*) follows a change between SFP and a duplex; a typed name stays. A pin carries `connector`, read and written with the file and passed to the view in its pin list.
  - **Powers it** is shown on an Ethernet port of anything but a patch point. Ticking one unticks any other; made a patch point, it goes with its power.
  - **KS-01:** the switch's second fibre port is *FX1*, *SC duplex*. A new sheet 26, *Network equipment*, holds the pulse converter (*DI1*, *DI2*, *COM A*, 24 V from rails) and the media converter (*ETH1* ticked *Powers it*, *FX1* LC duplex). It's last, so nothing else moves but *n of 26* in every sheet's title block. Neither is on the backplate: Check counts two more things with no device (the snapshot moves by that alone). *Bus with sets* now offers the pulse converter (its free RS-485 port) in *Put a device on it*.
  - The port row's kind select has a fixed width, so the name keeps room beside a connector or *Powers it*.
- **Step 3 (PR 398):** E329, as §4. Format 71. Decided in building:
  - **The named list is the set's own device rows** in the address table, opened under the set: each tag an input, ↑ ↓ ✕ in the *Port* cell (a set's device has no port), the address in the table's own column. The board drew a separate list; the table already had a row a device with its address, so a second list would have been two places for one thing (R6). The set's opened row has *Tags* (*Counted* | *Named*), *List each on its block*, and with *Named*, *Add row* and *Paste a column…* (a box to paste into, then *Fill the list*).
  - A pasted line's first tab-separated cell is its tag (a column copied from a schedule with more columns beside it).
  - **A named row's address** is kept with its row (`names[i].address`), so it moves with it; other fields typed over stay in `over` and are moved with the rows.
  - **A named set is said by its first and last tags with *…*** (*HM-CHW-01 … HM-DHW-01*) everywhere a set is one line: the table, *Devices, in order*, the block's line, the diagram, Check.
  - **The listed block:** a heading (*5 × Heat meter*), then rows of a 1.4-unit box, the tag, and the address at the column's right, 2.2 units apart; twelve rows a column, 38 units a column, the block widening past one column. Past eight sets the block still lists seven and *and n more sets*, a listed one among them as its rows.
  - **Check:** *n networked devices are tagged …* (CK-98) is an error, as two plant with one address are. And *Sheet n: run isn't connected* named the block by its code's word, which went from Ferrule in v0.8.x13: an unwired block is now *Networked Devices block*.
  - **KS-01 (step 3):** *M-Bus from the gateway*'s set is named, five pasted in (*HM-CHW-01* to *HM-DHW-01*, addresses 1 to 5), listed, its block placed below the boundary on sheet 20 with a note of its own. The block isn't wired (the gateway's M-Bus port is on sheet 18), so Check says *Sheet 20: Networked Devices block isn't connected*: that's the snapshot's one change. The diagram on sheet 19 says the new tags and *5 devices*: a consequence the plan's table didn't list.
- **Step 4 (PR 399):** E325, as §4. Decided in building:
  - **`networkDiagram(data, width, { height, part })`** gives its prims and how many parts (sheets) it takes. With a height (a sheet's, `NET_SHEET_H`, 85 units: the sheet's 90 less the netmap's place at 3 and a margin), it lays out in stacks and parts; `part` 1 on draws that part (a sheet), `part` 0 every part one under the other (the Network view). With none, one stack, everything (the tests that read the drawing whole).
  - **The lanes:** a row's line leaves the controller's right side, across to its turn, down to its row; the side's exits a lane apart, top to bottom, the second stack's first; the controller's box grows taller to give each a place of its own (12 networks: about 19 units). The first row has a lane too, so it jogs down from its exit rather than running straight out as on board 1.
  - **The stacks:** one where everything fits the height; else two, each half of what the lanes leave of the width. How many rows each holds is found by trying: the rows are measured at the widths the counts give, round until they settle. The second stack's lines run across the top, so both stacks start under them.
  - **A network off equipment:** a single one starts at the stack's left (board 5), its heading right of its drop where it fits. Several off one row each start at their equipment's foot, the furthest right first, so no drop runs through another's row. On a LAN, equipment a network leaves goes last on the row (a star has no order), so its drop clears the rows a long LAN wraps onto. On a bus the order stays; a bus device with a network of its own that isn't on the bus's last wrapped row would have its drop run down through the rows under it. No fixture has one; tell me if you draw one.
  - **A switch** is a box on its LAN's row like any device, bold, what's through it after it (§5.1); its own trunk under it went.
  - **A part past the first** has the controller at its head without the network it sits on (that's on part 1), and says *2 of 2* at its top right; part 1 says *1 of 2* only where there's a second.
  - **Place as sheet** makes a sheet a part, titled *Network diagram 1 of 2*, *2 of 2* (one alone stays *Network diagram*), each netmap carrying its `part` (shown in its properties as *Part*). Sheets placed before the diagram grew aren't added to by themselves: placing again adds a fresh set. *For you to judge in testing.*
  - **The PDF:** `networkSheetOnly` places the sheets in its copy and the print is given their ids (`__FERRULE_ONLY__` is now a list): a page a part.
  - **CP-02 has no network sheet** (the plan's table named it), so nothing of it moved. CP-01's, BMS-01's and KS-01's sheets moved, and nothing else.
  - The test that no line crosses another runs on every fixture (each part, and drawn whole) and on a made-up project of twelve networks with one off a gateway; it also finds a line running through a box. Lines of one network are held to it too.
  - The Network view's drawing still fills its panel's width, as it did, so a small diagram is drawn large.
- **Step 5, the build:** 0.8.203 published. Checked in its Linux build: CP-01, DB-01, CP-02 and KS-01 add and open; KS-01's network PDF is one page, and a made-up project with eight more networks exports its two. **Found there:** each page of a two-page network PDF said *Sheet 1 of 1* in its title block (a sheet printed alone was always *1 of 1*). Fixed in PR 400 (a sheet printed alone is numbered among those printed with it, *2 of 2*), with a test made to fail first, and the build published again as 0.8.204.

## 7. What follows

The user's QA of 0.8.198 carries on against this build. Its QA list is short, with no *After the QA* section. What's left of round two (E2, E12, E18, E19 beyond its feed, E20, E21) is next only on the user's word and with a plan of its own. v0.9 is Verify alone.
