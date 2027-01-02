# Example: CP-01 AHU control panel

The example for v0.7.0 (`src/bench/cp01.ts`, written to a file by `scripts/build-cp01.ts`, and added from the project picker). Each new version v0.x.0 has a new example, redrawn from a drawing the user gives, which joins the others on the project list (v0.8 E17: CP-01, DB-01 and CP-02 are there now); this one replaced LSP-01.

It's a 36-sheet control panel for an air handling unit, with a BMS controller, redrawn from a real set. **Nothing from the original is kept but its structure:** the building, client, people, firms, makers, parts and drawing numbers are all invented or left out. The original isn't stored in the repo.

Drawn entirely through the core operations, as the editor and the MCP tools draw: tags, terminal and wire numbers come from Renumber; labels that name plant use `{plant:…}` fields, so a stamped sheet names its own plant.

## Plant

| Tags | What |
|---|---|
| PSU-01, UPS-01, BAT-01, BAT-02 | 24 V DC power supply, its DC UPS and two 12 V batteries, in the panel |
| HMI-01 | Touchscreen on the door, on the host's USB |
| FA-01 to FA-03, FOS-01 to FOS-03 | Three fire alarm interfaces (by others), each with a firemans override switch: the AHU, the pantry extract, the toilet extract |
| AHU-01-SF, AHU-01-EF | Supply and extract EC fans: enable, 0–10 V speed, Modbus RTU; power by others |
| AHU-01-TW | Thermal wheel drive: enable, 0–10 V speed, fault, Modbus RTU; power by others |
| AHU-01-DMP-01, -02 | Inlet and extract dampers, 24 V spring return, with an end switch |
| AHU-01-DPS-01 to -05 | Filter and fan differential pressure switches |
| AHU-01-TT-01 to -06, -HT-01, -02, -PT-01, -02 | Temperature sensors, humidity and temperature sensors, duct pressure transmitters |
| AHU-01-VLV-01, -02, RSR-VLV-01, -02 | Coil valves and riser end of line valves: 24 V, 0–10 V position and feedback |
| VU-01, VU-02 | Two ventilation units (by others): run and fault |
| PEF-01, -02, TEF-01, -02 | Pantry and toilet extract fan units, twin fans, power by others; each with an airflow switch |
| ATS-01, ATS-02 | Smoke vent supplies' transfer switches (by others) |
| WM-01 to WM-05 | Water meters' pulses |
| HM-01 to -04, EM-01 to -04 | Heat and electricity meters on the second Modbus bus: two sets on the network, named with their tags and listed on their block, not plant (v0.8 E336) |

The controller: a power supply module, a host (three RS-485 ports, LON, two USB, two Ethernet), three DI-16s, a UI-16, two AO-8s, two DO-8s and a spare slot.

## Sheets

| Sheet | What |
|---|---|
| 1 | Cover: the general notes, and the title over the set's contents (v0.9 E858) |
| 2 | Revisions and the symbol legend |
| 3 | The door at true scale: two leaves, the lamps, the touchscreen, the label plates |
| 4, 6, 7, 22 | Spare |
| 5 | The backplate at true scale: the controller, the panel's parts, the terminal strips, the earth bar (v0.8 E149), its trunking meeting at its corners and 60 mm deep; over the isolator, the plate that says what stays live with it off (v0.9 E913) |
| 8 | Power: the incoming supply from below, the incomer isolator, the laptop socket on its RCBO, the power supply with the panel live lamp, the 24 V breaker and healthy lamp, the UPS and its batteries, their leads orange and 2.5 mm²; the plate over the isolator shown beside it (v0.9 E913, E926) |
| 9 | Power distribution: the 0 V and 24 V blocks |
| 10 | Fire alarm interface: three groups, each a fused feed out to the fire alarm's contact back to a healthy relay, and the override switch back to its relay (the AHU's has two) |
| 11 | Fan control: each fan's run relay on (fire alarm healthy and the BMS's enable) or the override, through its damper's open relay |
| 12, 14 | The supply and extract fans (one template): enable through disconnect terminals, the speed through the run relay's changeover |
| 13, 15 | The inlet and extract dampers (one template): 24 V, driven open by the BMS or the override, the end switch back to the open relay |
| 16 | The thermal wheel, its fault clouded at revision B; the fans' bus in from the extract fan in the field, and back through its own end-of-line terminals (E205) |
| 17–20 | The four extract fan units (one template): enabled by a volt-free loop, speed in, fan fail out |
| 21 | The network diagram (spare in the original) |
| 23 | The controller: its power supply, the host's ports, the touchscreen, COM A, the AHU fans' bus, out once by link ends to the supply fan (E205), and COM B, the meters' bus, out by link ends to sheet 25 (E336, E344) |
| 24 | The controller's modules, with the spare slot |
| 25 | The meters' bus (v0.8 E336; after the modules since E344): in on X4 from COM B by link ends, out to its *Networked Devices* block, the heat meters then the electricity meters, each a row with a box to tick and its tag (its address too till v0.9 E678). Not in the original, which listed the meters as plant. |
| 26–31 | The three DI-16s, eight channels a sheet |
| 32, 33 | The UI-16 |
| 34, 35 | The two AO-8s |
| 36, 37 | The two DO-8s, each output driving an interposing relay |

## Where it differs from the original

Each is Ferrule's way of drawing the same thing.

- **The label sheet is the door's label plates.** The inside warning label is on the door with the rest.
- **What stays live with the isolator off is orange** (v0.9 E913): the 24 V DC, off the UPS's batteries, and the batteries' own leads. A plate on the backplate over the isolator says so, with violet, which is a voltage from outside the panel (v0.9 E921).
- **Power and local isolators by others** are *Power by others* on the plant, not drawn: the plant view says so on its left.
- **Each device is drawn once, with all its terminals** (v0.8 E88), its comms port on its own sheet: COM A goes out once (v0.8 E205): by link ends from the controller sheet to the supply fan's three terminals, then fan to fan in the field, by link ends at each device's pins below the boundary, to the extract fan and on to the thermal wheel; from the wheel it comes back through three terminals of its own with nothing else on them, noted as the end of the line, where it's terminated (120 Ω) and tested. The fans sit 6 units lower than the other field devices, for the bus's two rows of field link ends above them; the AHU fan template is the fan without its bus. The network diagram is sheet 21. The meters' bus is comms only, so its port isn't set: there's no wiring for it to reach.
- **Nothing's typed on a link end** (v0.9 E860): each says what its wire lands on at its other end, *Module 7 AO3 (34-15)* over the supply fan's speed, *PEF-01 FAN FAIL (17-39)* under its channel. On a module's sheet they're straight under their terminals, *On end* (v0.9 E861), clear of the wires either side; a valve's feedback goes out under the rails.
- **The 0 V and 24 V ring round the panel is a note.** The rails are one distribution, so they aren't chained sheet to sheet with link ends.
- **The fire alarm and override relays sit at the top,** fed through the field from below, as the original's do; the relays' contacts are numbered as Ferrule numbers them (13-14, 11-12/14…), not by the relay base.
- **A module's field devices are laid out left to right in channel order,** each taking the room it needs, rather than under their channel: a module view's terminals are 3 apart.
- **Every part has a device** (a generic one for each kind, named by what it is and not what it's for, its rating with it: *Circuit breaker, 2 pole, 6 A type D*; v0.9 E913), so Check's supply loads are worked out.

## What's checked

`src/bench/cp01.test.ts`:

- everything inside the drawing area, no text under 1.8 mm;
- the 36 sheets in the original's order, and the meters' bus after the controller's modules (v0.8 E336, E344);
- every number the tool's own: renumbering again changes nothing;
- names from plant data, and the three templates stamped as above, each stamped unit's contacts its own relays';
- the controller's modules and every point on the channel it's drawn to, straight or by its relay (v0.9 E890; or confirmed through its relay);
- Check: no errors and no warnings; the modules' spare channels one info line, *Spare: 23 controller channels* (v0.8 E49); no wire's text sits on a wire: at 2.0 mm the four numbers that did between drops 3 apart (23-26, 25-8's colour, 25-10, 31-19) fit, or are written along their wires (v0.8 E153, E220, CK-85);
- the door and backplate GAs, revision B's cloud, saving and opening again;
- Simulate: at rest; the supply fan on fire alarm healthy and the BMS's enable once its damper is open; the override running both fans with no BMS and no fire alarm; each fan's enable never on before its damper's open, and always on with its run relay in (v0.9 E865), both held by the wiring.
