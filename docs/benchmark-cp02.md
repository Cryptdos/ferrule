# Fixture: CP-02 plant room control panel

A fixture beside CP-01, DB-01 and BMS-01 (`src/bench/cp02.ts`, written to a file by `scripts/build-cp02.ts`, checked by `src/bench/cp02.test.ts`). An example on the project list since v0.8 E17, beside CP-01 and DB-01.

A 33-sheet BMS control panel (the original's 31, a module drawn over two sheets and a detail), redrawn from a real as-built set at the end of v0.7. **Nothing from the original is kept but its structure:** the building, client, people, firms, makers, parts, product names and drawing numbers are all invented or left out, and the plant is renamed generically. The original isn't stored in the repo.

Drawn entirely through the core operations: tags, terminal and wire numbers come from Renumber.

On sheets 7, 9 and 10 the 0V rail's colour code at its left end is slid along the rail, past the first drop into the terminals below, whose wire ran through it (v0.8 E155). On sheets 2 to 13 the top rail starts under the section's title, so its colour, and those of the rails under it, are slid past the title together (v0.9 E854); sheet 14's start below its title, clear of it (v0.9 E913).

## Rails

| Rail | What |
|---|---|
| L, N | Mains, 230 V |
| CCT, 0V | 24 V AC control, from TX1 |
| FCCT | CCT through the fire alarm healthy and emergency stop healthy relays: drops on either |
| PCCT | FCCT through both pressurisation units' healthy relays: the heat pumps run on it |
| LT | Lamp test: CCT while the lamp test button is held, onto every lamp's test terminal |
| UL, UN | The UPS's output: a supply of its own, each conductor ticked *Mark with name* (v0.8 E232), so the rails read `UL` and `UN` at each end and every wire on them is marked UL or UN, its number not printed |
| G, G0 | 24 V AC from TX2: the controller, the network switch, the pressure sensors |
| +24V, 0VDC | From the 24 V DC power supply: the display and the flow meters, and the 0 V every analogue signal returns to. G0 joins it at one place, on sheet 15 (v0.9 E913) |

**What's off the UPS stays live with the panel's isolator off, so it's orange** (v0.9 E913): UL and UN, and G and +24V, which are made from them; their 0 Vs keep their colours. A plate on the backplate over the isolator says so, with violet, which is a voltage from outside the panel (v0.9 E921), and so does a note on the cover.

## Plant

| Tags | What |
|---|---|
| UPS-01 | UPS in the panel: mains in, and an output of its own that follows "mains in on, or not faulted", so it carries on from its battery; its fault to a digital input |
| PSU-01, NSW-01, DSP-01 | 24 V DC power supply, network switch, touchscreen display (on the door) |
| ES-01 | Emergency stop at the plant room's door, healthy till it's pressed (v0.9 E913: a push button on the sheet before, and not plant) |
| FAI-01, SEF-01 | Fire alarm interface and firefighters smoke extract (by others) |
| PU-01, PU-02 | Pressurisation units (by others), their healthy contacts |
| LIFT-1 to LIFT-7 | Lifts (by others), each a non-critical and a critical fault |
| HP-01, HP-02 | Air source heat pumps (by others); HP-02 heating or cooling |
| AHU-01, AHU-02 | Air handling units (by others), each with three filter switches |
| EF-01 to EF-03, DC-01 | Extract fans with airflow switches; EF-01 with a 0–10 V speed; a door curtain |
| TH-01 to TH-04 | Trace heating faults |
| SB-01, SB-02, WM-01 to -03, ATS-04 | Supply breaker status, water meters (usage meter mark), a lift's transfer switch |
| HP-…-FM, -TT; AHU-…-TT, -PT | Flow meters (24 V DC), temperature sensors, pressure sensors (24 V AC) |
| HP-02-MV-01 to -04 | Heat pump 2's isolation valves, 24 V AC, each with an end switch |

The controller: a power supply module on 24 V AC, a host (three RS-485 ports, two Ethernet, USB), two UIO-16s, four DI-16s and two DO-8s. The host and the display are on the BMS network (BACnet/IP). Their IP addresses and its subnet and gateway are in its file, shown nowhere since v0.9 E678.

## Sheets

| Sheet | What |
|---|---|
| 1 | Cover: the wire sizes table, the set's contents (v0.9 E858), what each rail is, notes, the title |
| 2 | The door-interlocked isolator, the panel live lamp, TX1 with a breaker on each side onto CCT and 0 V, control circuit healthy; the fire alarm and emergency stop relays (the stop in the field) and their lamps; FCCT, PCCT; the lamp test |
| 3 | The pressurisation units' healthy relays and lamps; the smoke extract's running relay |
| 4–6 | Seven lifts' faults, a relay and a lamp each |
| 7, 8 | The heat pumps: hand-off-auto on PCCT, Auto through a digital output; enabled through the flow switches; HP-02's heating or cooling selector. Each hand-off-auto two poles, *I* to Hand and *II* to Auto, both fed (v0.8.x16, E363, in place of a changeover; its positions table left off); the heating or cooling selector a closed pole in 0 to heating and an open one in I to cooling. HP-02's two relays are interlocked (v0.9 E859): each one's closed contact, on its fourth pole, in the wire back from the other's output, so no switch or output brings in the two together, and by hand it's always as the switch is (E862); KS-01's sheet 48 has the circuit as it was |
| 9, 10 | The air handling units: hand-off-auto on FCCT, enable, fault, three filter switches |
| 11, 12 | The extract fans and the door curtain: hand-off-auto on FCCT through the smoke extract's relay (stopped while it runs), enable, fault, flow failed |
| 13 | Trace heating faults |
| 14 | The UPS, the laptop socket, TX2 onto G and G0, the 24 V DC power supply and the display, both on their DC rails from their feet (v0.9 E913) |
| 15 | The controller: its power supply module, the host, its RS-485 out, the network switch; G0 and the DC's 0 V joined, with a note saying it's the only place (v0.9 E913) |
| 16–19 | The two universal modules, eight channels a sheet. Each sensor's cable is screened, its screen on an earth terminal after its cores (v0.9 E913); extract fan 1's speed, on sheet 11, the same |
| 20–27 | The four digital input modules: relays' contacts, and a few field contacts; the second module's 12 to 15 the valves' open relays |
| 28 | The first digital output module, channels 1 to 4: each contact is a selector's Auto path, out and back |
| 29 | Its channels 5 to 8: heat pump 2's four isolation valves, driven through its heating or cooling relay, their end switches through relays to the inputs |
| 30 | The second digital output module |
| 31 | The door: the display, every lamp, push button and selector at its device's size with its legend above it (v0.8 E184, E189), the name and danger plates, the panel data |
| 32 | Detail A: the legends at 1:5 (the original's label sheet) |
| 33 | The backplate: the controller on the top rail, the rest below on five more, the earth bar under the fifth (v0.8 E149); over the isolator, the plate that says what stays live with it off (v0.9 E913) |
| 34 | The cut list (v0.8.x16, E382): the backplate's six 830 mm DIN rails as one row, pieces 1–6 (five till v0.9 E913, whose earth terminals made the strips longer), and its earth bar; each section's total |

## Where it differs from the original

- **The original's thirty-odd field terminals each side of a relay** are drawn as Ferrule draws them: a terminal at the boundary straight above each field pin.
- **Nothing's typed on a link end** (v0.9 E860): a switch's Auto goes out saying the output it's for, *Module 9 DO1 (28-8)*, and the output's two ends say the switch and the relay they come from and go to, *S7-19 24* and *R7-18 A1*, straight under its terminals, *On end* (v0.9 E861).
- **Relays aren't labelled:** their tags and contact lists say where each is used, as the original's do.
- **The isolation valves' outputs** take the first digital output module's second sheet: with the valves under them, its eight channels don't fit one.
- **The UPS** is drawn with a supply of its own out, so the wires past it number afresh.
- **PCCT** is FCCT through both pressurisation units' healthy relays, drawn on sheet 2 beside FCCT; the original makes it from one.
- **The network switch** is on the controller's sheet, on the 24 V AC it runs on; the original draws it with the small power.
- **The door's legends** are each its part's schematic label (v0.8 E184), above it, in a box sized to its text. On the 1:13.7 door they're drawn at their engraved size without words, and read on detail A at 1:5 (sheet 32). The legend plates under each lamp, before E184, said the same words: they went with it, so the door has two plates, its name and its danger label
- **The emergency stop** is plant, as all that's in the field is, drawn as its contact (v0.9 E913: a push button with the emergency stop head before, which Check said wasn't plant).
- **Every part has a device** (a generic one for each kind, named by what it is and not what it's for, its rating with it: *Circuit breaker, 2 pole, 6 A type D*; v0.9 E913), so the backplate and bill of materials have sizes. Every fused terminal is 1 A.
- **Every load says what it draws** (v0.9 E959), a typical figure a device: a relay 1.2 VA, a 24 V lamp 0.5, a 230 V one 3, a valve actuator 5, a flow meter and a pressure sensor 1, the network switch 5, the display 10, the controller's supply module 20; and its laptop socket allows for 3 A, off a 6 A breaker. So Simulate says nothing amber, and its two transformers carry 3.6 A and 2.2 A at most of their 12.5 A.

## What's checked

`src/bench/cp02.test.ts`:

- everything inside the drawing area, no text under 1.8 mm; the 31 sheets in order; every number the tool's own;
- FCCT, PCCT and LT are switched lines; the door-interlocked isolator, the stop healthy till it's pressed, the UPS's output following mains in or no fault;
- the valves wired through the mode relays; the legends on the door and detail A at 1:5;
- the controller's modules, every point on the channel it's drawn to, straight or through its relays, heat pump 2's two enables each behind the other's interlock, and nothing confirmed by hand (v0.9 E890, E927); the revisions' statuses;
- Check: no errors and no warnings (v0.9 E913, R62); its notes listed: the numbers locked, the modules' spare channels, *Spare: 17 controller channels* (v0.8 E49), one wire number that sits on a wire (CK-85), 12-29's, with no room on its wire's left nor along it (v0.8 E238), the earth points, *5 earth connections on the drawing; the layout's bars have 10 ways* (v0.8 E230), each rail's fill, and a rail with *18% spare, less than 20%* (v0.9 E9);
- every analogue signal out to the field in a screened cable, its screen on an earth terminal, and the two 0 Vs joined at the one place (v0.9 E913); every panel wire has a colour (v0.8 E273), those the drawing left without coloured as their supply, else pink as a signal;
- saving and opening again;
- Simulate: at rest the fire alarm isn't healthy and FCCT is dead; the UPS carries on with the isolator off until its fault is clicked; hand-off-auto runs a unit in Hand and on the controller's output in Auto; the fire alarm and the emergency stop (latched) each drop FCCT and stop it; a pressurisation unit alarm drops PCCT, stopping a heat pump but not an air handling unit; the lamp test lights every lamp; heat pump 2's heating or cooling by its selector, through its flow switch.
