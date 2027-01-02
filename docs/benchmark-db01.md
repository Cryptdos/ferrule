# Fixture: DB-01 mechanical distribution board

A fixture beside CP-01 and BMS-01 (`src/bench/db01.ts`, written to a file by `scripts/build-db01.ts`, checked by `src/bench/db01.test.ts`). An example on the project list since v0.8 E17, beside CP-01 and CP-02.

A 14-sheet three-phase distribution board, redrawn from a real set at the end of v0.7. **Nothing from the original is kept but its structure:** the building, client, people, firms, makers, parts and drawing numbers are all invented or left out. The original isn't stored in the repo.

Drawn entirely through the core operations, as the editor and the MCP tools draw: tags, terminal and wire numbers come from Renumber.

On sheets 11 to 14 the rails' colours at their left ends are slid past the section's title, which the top one was printed through (v0.9 E854).

## Plant

| Tags | What |
|---|---|
| EM-01 | Energy meter in the board: each line and the neutral pass through it (*Through* points), its RS-485 port on the Modbus RTU metering bus at unit 1 |
| HTR (E…) | Anti-condensation heater in the board, 30 W, on the panel thermostat |
| AHU-02 | Toilet air handling unit, fed from way 1 through the meter |
| EF-02 | Kitchenette extract fan, fed from way 3 |

## Sheets

| Sheet | What |
|---|---|
| 1 | Cover: the wire sizes table, cable colours, the field terminal note, the set's contents (v0.9 E858), the title |
| 2 | The revision list, with its status |
| 3 | The door at 1:9.2: the rain hood over it, the danger label plate, the isolator's door handle, the panel data |
| 4 | The backplate: the incomer and its distribution blocks, the meter, the heater and its thermostat on one rail, the breakers on the next, the outgoing terminals on the last |
| 5–9 | Spare, as in the original |
| 10 | The mains incomer: the supply from below (by others), the four-pole 250 A isolator up to a distribution block on each line and the neutral, 120 mm² in and 2.5 mm² out to each way (v0.9 E913, E928), the earth bar to earth |
| 11 | Way 1: a three-pole 20 A type C breaker through the energy meter to the toilet AHU |
| 12 | Way 2: spare, its breaker fitted, a future kitchen exhaust fan |
| 13 | Way 3, a 4 A type B breaker to the kitchenette extract fan; way 4 split to its lines, L1 a 6 A type B breaker through the panel thermostat to the heater, L2 and L3 spare |
| 14 | Ways 5 and 6: spare |

Each distribution sheet, 11 to 14, has a rail for L1, L2, L3 and N on the supply, and an earth rail on the panel's Earth (v0.8 E149: thin, dash-dot, the earth sign by its name E), named at both ends: they carry the bars across the sheets, as the original's *1/L1 BAR* ends do.

## Where it differs from the original

Each is Ferrule's way of drawing the same thing.

- **The outgoing ways leave through a terminal strip, X1.** The original takes each way's cables straight from its breaker and the neutral bar; Ferrule's Check asks for a terminal where a wire crosses the panel boundary.
- **The incomer's sheet has no boundary,** as CP-01's power sheet hasn't: the supply's arrows come up from below, *(by others)* beside them.
- **The original's distribution board symbol** between the isolator and the bars is a distribution block on each line and the neutral (v0.9 E913: the isolator went straight to the rails before, its 120 mm² tails with nowhere to step down).
- **The label sheet is the door's label plate.** Sheet 4, the label sheet in the original, is the backplate.
- **The rain hood is a box and a note** over the door: it isn't a part.
- **The meter's terminals** are in along its top and out along its bottom, its mark on its left and its tag beside it, so its wiring runs straight.
- **The spare ways' breakers are fitted** (v0.9 E913), each rated and on the backplate, its outputs left open. The original's aren't, and were noted so here while five of them were on the layout.
- **The heater and its thermostat:** the thermostat is a contact *operated by temperature* (B); the heater is plant in the panel. The original tags them by sheet and column, as Ferrule does.
- **The three-phase loads take 230 V:** their voltage to earth (U0), as Check reads a plant's power in, line to neutral.
- **Every part has a device** (a generic one for each kind, named by what it is, its rating with it: *Circuit breaker, 3 pole, 16 A type C*; v0.9 E913), so the bill of materials and the backplate have sizes.

## What's checked

`src/bench/db01.test.ts`:

- everything inside the drawing area, no text under 1.8 mm;
- the 14 sheets in the original's order, five spare;
- every number the tool's own: renumbering again changes nothing;
- a distribution block on each line and the neutral, the incomer's 120 mm² tails on them; the five bars on every distribution sheet, named at both ends;
- six ways: the breakers' poles and ratings, every one on the backplate, the four-pole isolator;
- the meter: each line and the neutral keep their number and colour through it; its port on the metering bus at unit 1;
- the thermostat tagged TS (Ferrule's letters, v0.9 E288); the cover's wire sizes table; the revision's status; the door's label plate, handle, rain hood and panel data; the incomer's 120mm² wires;
- the thermostat on the backplate and the bill of materials; the three-phase loads fed at 230 V;
- Check: no errors and no warnings (v0.9 E913, R62); its notes are the fixed tags (the plant's), the backplate's rails, and no wire's text on a wire: wire 13-10's number on sheet 13, between the outgoing breaker's poles 3 apart, fits at 2.0 mm (v0.8 E153, E220, CK-85); the backplate's earth bar (M5, 10 ways, so 270 × 15 mm, v0.8 E254) has the ways its earth connections need, said as *3 earth connections on the drawing; the layout's bars have 10 ways* (v0.8 E149, E230);
- saving and opening again;
- Simulate: a supply through the meter powers the toilet AHU at rest, and the extract fan; the heater runs only with its thermostat made; the main isolator off powers nothing.
