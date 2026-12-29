# The network side, as ruled (v0.9 E624, E635 to E679)

*From the QA of 0.9.160, 28 and 29 Dec 2026. This note puts the network entries, as ruled, in one place for the build that takes them up. **The entries say what's wanted:** where this note and an entry disagree, the entry wins and this note is corrected. The entries were ruled on the artifact* Ferrule: Network tab board*. Its code is in `network-board\` beside this file. The board's QA list, `qa-network-board.md`, says what to see, item by item, on its Network kitchen sink, which KS-01's network takes in the build.*

Most network entries were ruled *as on the board* (28 Dec 2026, 23:58). E677's B and E666 were ruled at 01:01 on 29 Dec, E678 beyond the Network tab at 00:10, E675 as drafted (22:23) and E676 as drafted (20:53). The rulings went note by note through the day, so a later entry often moves an earlier one on. Each such entry has a *Since its ruling* line saying so (the sweep, 29 Dec 2026).

## 1. The remit (E678, its rule added)

- **The network side holds what the panel's drawings and its install need:**
  - the network equipment;
  - what's on which network, and what's plugged into what;
  - the buses and their capacity;
  - every device accounted for.
- **Addressing and configuration are commissioning's,** and go in other documents.
- **So nothing of them is shown anywhere: no address, no setting, and nothing beyond the site's LAN.** That covers:
  - Properties, the grid, the buckets' and the page's heads;
  - the Draft and the network sheet;
  - the Network schedule, which lists each network's devices and ports alone;
  - the `{network}` field, which prints the network alone (*Bus 1*);
  - a paste or an import, which takes no addresses;
  - Duplicate, which counts tags alone.
- **What a project already holds of them stays in its file, unseen.** Nothing in a project is lost.
- **Check's address and settings findings go too** (ruled 01:55, the sweep's call 2): an IP outside its subnet, an address used twice or used elsewhere, a LAN's gateway address taken, a MAC above *Max master*, a set past its subnet, a BACnet device instance, name or network number used twice, and *n devices have no address yet*. Check keeps the network side's own: a network on a protocol its port doesn't speak, a bus with more devices than its port takes, a set's tag used twice, and the capacity counts.
- **In the remit:**
  - protocols;
  - equipment and its interfaces;
  - what's plugged into what;
  - sets, by their tags;
  - unit loads and the capacity counts (§3);
  - which ports can be bridged, and chains and rings (§5).
- **The protocol sweep of 28 Dec, 22:40, came out again** (`sweep-2026-12-28-protocol-settings.md` is history, not to build from). Its protocols are back on *Other*'s fields, and MS/TP has no *Max info frames*.

## 2. The view (E624, E639, E640, E642, E648 to E653)

- **No list** (E648, which turns round R49 and P1 for this view). The view is the diagram, with *Concept | Draft* at its top (E666).
- ***To add*** is pinned over the concept's left, as the browser is over the drawing (E648).
  - **Devices:** every device that can go on a network, by protocol. The groups are folded to start (P24), and a search opens them.
  - **When folded,** *To add* is a tab with its count (*To add · n*).
  - **A device already on a network** is greyed, its network named at the row's end. It can still be dragged.
  - **Network equipment** is listed as rows, each renamed in place (✎ or a double-click; E596's dashed line).
  - ***+ Equipment ▾*** is under its search, at its head.
  - **Its search** lights the concept's cards.
- ***Properties*** is a window at the right (E652, which turns round R49, P9 and P20 for this view). It's a property grid for what's picked on the concept: a network, a box, a device, a set or the controller.
  - Its categories open, as every Properties' do (P24).
  - The window grows to its rows, up to the screen's height.
  - A switch or a converter picked opens no window: it's edited on its card (E651).
  - The controller's *Description* is read only, set on its page (E652, ruled with E596 at 01:10).
- ***Grid*** (E649, E655) and a box's ***Interfaces*** (E653) are windows too.
- **The concept** is padded 2000 px at each side and 1000 above and below.
  - It's dragged round with the left button held, or the middle button, or Space and the left (E624).
  - The wheel zooms round the pointer, and its zoom bar is at its foot.
- **The diagram's card has no head** (E640, which turns round P6 for it). A picked network's or box's line in the page's head ends with the count of networks and its ?.
- **Taken over:** E642's kept column, and the four layouts compared on the board (*Side*, *Over*, *Inline*, *Drawer*), are the board's own and not built. E645, set aside, is struck (29 Dec, 01:58), with E638, E659, E670 and E673, all addressing or settings.

## 3. The concept (E635, E641, E643, E661, E663 to E668, E672, E675)

- **What a LAN is:** everything switched together at layer 2. It's one bucket, holding its switches and what's plugged into them. A second LAN exists only where something separates it: a LAN of its own off a box (E667, which turns round E664).
- **The site's LAN:**
  - its cloud is at its top, reading *beyond the panel · n uplinks, m used* (its uplinks are set in its Properties);
  - under the cloud, what's plugged straight into the site;
  - it has no *Protocol* and no *Interface* (E636, E643).
- **Boxes:** the controller, a switch and a converter, each with its interfaces (E661).
  - What's plugged into a box hangs under it (E668).
  - A box's ports are counted by kind, not mapped (E665): *13 of 18 ports*, opening to *12 of 16 Ethernet* and *1 of 2 Fibre*.
  - Where a box is short of ports, its count is red and its bucket says so by kind (*3 Ethernet short*).
- **A network off a box** hangs under it.
  - *A network off it* makes a LAN where the box has a free Ethernet interface, and a bus otherwise (E641).
  - It leaves from the box by its interface's kind (*Ethernet · Building controller*). Which of the box's ports it uses is the drawing's, a bus's too (E675).
  - A LAN of its own has a *Protocol*, *None: plain Ethernet* first. A bus keeps its protocol (E636).
- **A converter's upstream interface** is the one it sits on a network by. Its *Links up by* is worked out (*Worked out: Fibre*) or picked, and networks leave from its other interfaces (E663).
- **A bus's capacity** is counted against its kind (E668), with a (?) saying why and what's wanted past it:
  - RS-485: 32 unit loads, the master among them;
  - M-Bus: its master's rating;
  - DALI: 64 addresses;
  - KNX twisted pair: 64 devices a segment.
- **Unit loads are typed as decimals,** as a data sheet gives them (0.18). Empty is a whole one, and a fraction typed is read as its decimal (23:34).
- **Sets** carry their tags as ranges (E671), on a bus or a LAN. A set on a LAN is *Wired as* each plugged in, a daisy chain or a ring (§5).
- **Names first:** the network side names a thing by its name, with its tag after it only once the tag is given (E672). Check's network findings follow the same rule.

## 4. Making, moving and deleting (E641, E647, E651, E653, E662, E669)

- **A + makes new things only** (E641):
  - at a network's foot: a set, a switch or a converter;
  - on a box: *A network off it*.
  - A switch or converter added on a network comes with the interface it needs to be on it.
  - Kit already in the project is dragged on from *To add*, never offered in a + menu.
- **Drags are moves** (E647):
  - **onto a network or a box:** a device, a switch or a converter, from *To add* or from elsewhere on the concept;
  - **reordering:** a network dragged by its head along its row lands where a marker shows, gaps included;
  - **refusals** are said beside the pointer, by what's wrong (*… speaks Modbus RTU, not BACnet MS/TP*);
  - **chains:** a device dropped on another device on a LAN plugs into it if it has a port to spare. A one-port device refuses (E677 B).
- **Network equipment comes in three kinds** (E662), each shown by its icon on its card:
  - a switch, with Ethernet and fibre interfaces only;
  - a converter, a gateway among them;
  - a patch point.
- **Equipment is edited on its card** (E651): its name in place, its kind by its icon, its device under its name.
- **Its interfaces come from its device** where it has one, with *Open in Devices*; where it has none, it keeps its own (E669). Either way they're seen in its *Interfaces* window (E653).
  - A change that leaves it no interface of its network's kind takes it off that network, and a toast says why.
- **Deleting:** a card's ✕, shown while it's hovered, deletes it, and Undo brings it back. A bucket's ✕ deletes its network. Nothing drawn, wired or in the panel can be deleted this way (E651).

## 5. Ports that can be bridged, chains and rings (E677; `design-port-roles.md`)

- **A, a port's role:** it follows from what uses the port, and there's no role to set. It's said against each interface in Properties: *ETH · switched into Site LAN*, *ETH · LAN 1 leaves here*, *ETH · its link up*. Routing, VLANs, isolation and a managed switch's set-up are configuration, and out.
- **B, which ports can be bridged:** a device, or a box with none, says
  - which of its Ethernet ports *can be bridged* (a switch's always all; unset, all);
  - its *Most in an RSTP ring* and its *Most in a daisy chain*.
- **Check's two findings:**
  - *…: k plugged straight in, its ports bridged only X: a switch is wanted*;
  - *…: LAN leaves a port that's bridged into NET: they'd be one LAN*.
- **A chain** is counted at its first device: *chain · 3 of 20*, the most being the least any device in it says. It's red past that, and its LAN says why.
- **A ring by RSTP:** *A ring by RSTP* on a chain's first device closes the chain back into what it hangs from.
  - It's bracketed and counted, *RSTP ring · 4 of 50*, against the least of its head's and its devices' figures.
  - The head takes a second port for it.
  - Where a device in it hasn't two ports that can be bridged, it says *… can't pass the ring on*.
- **A set on a LAN** is *Wired as* *Each plugged in*, *A daisy chain* (taking one port of what it's plugged into) or *A ring by RSTP* (taking two). Its count shows over it.

## 6. The grid (E649, E654, E655, E674, with E656 to E658 and E679)

- **The grid is a window of four tables** (E655, its rule added, patch points apart), with a tab and a count for each:
  - *Networks*: Name, Kind, Protocol, Leaves from, Uplinks, Return in the panel;
  - *Devices*: From, Name, Tag, Kind, Plugged into, Unit load, Device;
  - *Switches* and *Converters*: Name, Tag, Device, Network, Plugged into, Interfaces. A switch also has *Ports used*; a converter, *Links up by* and the networks off it.
  - There's no table for patch points.
- **Copying out and back:**
  - A table copies out as it's held: a header row, then a value a cell, plain.
  - It comes back one for one by the clipboard; there's no file.
  - A row whose key is new is made, and a name typed on a table's foot row adds one.
  - A whole row copied and pasted goes through the review onto the cursor's network (E654).
- **A row's right-click** takes it off its network or deletes it, never what's wired, drawn or in the panel. *Fill series* stays on the right-click.
- **Every grid's, from the board:**
  - Delete empties the cells picked, as *Clear* does (E674);
  - a drop-down stays inside its grid (E656);
  - a tick box is ticked by a click (E679);
  - a cell that can't be typed in flags only what's wrong (E655, 23:42).
- **Every property grid's:** *Copy* gives the name and value, *Copy value* the value alone (E658), and a drop-down's options are in the theme's colours (E657).

## 7. The Draft (E666; E644 and E660 taken over)

- **It's read only,** drawn from the concept, and it's what the network sheet prints.
- **It's an outline:**
  - each box with what's plugged into it under it, off its trunk, the controller and network equipment double-lined;
  - a network off a box hung by a dashed line, its words on a line of their own: its interface's kind, its name, its protocol and its count;
  - a bus as a heavy cable, its devices dropped off it, ended with a bar;
  - a chain in series, and a ring bracketed with its count;
  - comms on no network wrapped at the foot.
- **It's paged:**
  - rows run down a column, columns along the sheet, then on to the next sheet;
  - no box is cut, and a continued column is headed *… X, continued*;
  - each sheet is marked *k of N* at its right.
- **In the view,** each sheet shows in a dashed outline, one under the other. A print takes a sheet.
- **A click** on a network's line or words lights it. Nothing is picked.

## 8. In Design and in the panel (E676)

- **In Design,** network equipment is listed under a group of its own, *Network equipment*, after *Panel*. It's found by its search, and its page opens as any part's does.
- **In Panel,** equipment on a network is offered to place under *Network equipment*: the network drawing counts as its drawing. Equipment on no network waits for a network or its block, as now.

## 9. What the file holds (R42, R43: `FORMAT_VERSION` moves)

- **A plant item:** what it's plugged into (`hangsFrom` on the board, named for E641's first draft); its unit load; the Ethernet ports that can be bridged (`bridges`); `ringMost` and `chainMost`; `ringBack` (a chain closed into a ring); and `upFrom`, the interface a two-way product links up by where its device marks none (E663).
- **A device** (`devices.ts`): its interfaces (`ports`, E669), its unit load, `bridges`, `ringMost`, `chainMost`, and its kind of equipment (`equipKind`, so a switch is offered switches' devices).
- **A network:** its `uplinks` (the site's), and its master's unit load.
- **A set:** what it's plugged into, its tags as ranges (`pattern`), its unit load, `wiredAs` (chain or ring) and `chainMost`.
- **An interface:** `upstream` (E663). `NetPortKind` gains *KNX TP*.
- **Addresses and settings** stay in the type and the file, unread by the network side (E678).
