# Ferrule's letters

Ferrule tags every part with its letters followed by where it's drawn, its sheet and column (DESIGN.md §8): a relay at sheet 10, column 16 is `R10-16`. There's one set of letters, Ferrule's, and only one: no standard to choose and no overrides (v0.9 E288, ruled 21 Dec 2026). Ferrule is a platform with an encouraged style, and its drawings are read by a huge range of people, few of whom have read a standard, so the letters are chosen to explain themselves. There's no key on the drawing.

## The rules the letters follow

- **A tag identifies; it never describes** (R53). A part's tag is its letters and its sheet-column, and nothing else. What it's for goes in its label: a breaker before a transformer is `F1-12`, labelled for what it feeds, never `PMCB1`.
- **Every part's and controller's tag is generated** (R3): the *Tag* box shows the tag Renumber gives and can't be typed in. *Tag fixed* freezes it, through Renumber and a move, for a drawing that's been issued.
- **Single letters wherever there's one,** and IEC 81346-2's letter kept wherever it still reads well. Two or three letters only where they read better than one (TX, SKT, ES and the switches worked by a quantity).
- **A prefix of more than one letter is followed by a hyphen; a single letter isn't**, as plant's are (`SEF-3-13`, `B3-13`). So `R1-12` and `C11-4`, but `TX-12-2`, `SKT-3-5`, `ES-4-8` and `TS-6-2`; the hyphen stops `PS-1-5` reading as `PS1`.
- **Never I or O,** which read as 1 and 0.
- **Ferrule's letter is the only one a kind has,** so a contact linked to a coil takes its coil's tag, and a pole is in its tag (`R2-12/2`, R23).

## The set

| Part | Letters | Why |
|---|---|---|
| Relay (a coil and its contacts) | **R** | *Parts from IEC* (K). R reads as a relay straight away, as it does on the drawings Ferrule's readers see |
| Timer relay (a coil and its contacts) | **T** | *Parts from IEC* (K, a relay's). T reads as a timer at a glance (v0.9 E442, ruled 25 Dec 2026, turning round E288's R): T alone wasn't taken, TX being a transformer and TS a temperature switch |
| Contactor (its coil, its main contacts and its auxiliaries) | **C** | *Parts from IEC* (Q). C reads as a contactor |
| Isolator / switch-disconnector | **Q** | IEC's, kept: it reads well enough. I is barred (it reads as a 1) and S is for switches worked by hand |
| Fuse | **F** | IEC's: protecting |
| MCB, RCBO, RCD, surge device | **F** | *Parts from IEC*, as Ferrule always has: the standard's examples list breakers under Q, but in a control panel they're there for protection, so every protective device is F |
| Push button | **B** | *Parts from IEC* (S). A button springs back; B reads as one |
| Emergency stop (a push button whose *Head* is *Emergency stop*) | **ES** | *Parts from IEC* (S). Given by Ferrule from its head: it stays in when pressed, and it's its own |
| Selector, and a key switch (a push button whose *Head* is *Key*) | **S** | IEC's, kept for a switch: one that stays where it's put. Ferrule's key head stays where it's turned, so it's a switch, not a button |
| Contact worked by temperature (a thermostat) | **TS** | *Parts from IEC* (B, sensing). A switch worked by a quantity is lettered by what works it, from its *Operated by*, so Ferrule gives it by itself |
| Contact worked by pressure (a differential pressure switch too) | **PS** | As above |
| Contact worked by flow | **FS** | As above |
| Contact worked by level | **LS** | As above |
| Contact worked by position (a door's switch) | **AS** | As above: an *actuated switch*, more general than a door switch |
| Indicator lamp | **P** | IEC's, kept: a pilot light, so it reads either way. L was floated, but L1, L2 and L3 are on every power sheet, and a lamp at sheet 1, column 5 would be L1-5 |
| Transformer | **TX** | *Parts from IEC* (T). TX reads as a transformer, as it does on panel builders' drawings |
| Terminal, connector (plug and socket) | **X** | IEC's: interfacing. A terminal in a strip is numbered by its strip (X1, or whatever the strip's named) |
| Socket outlet | **SKT** | *Parts from IEC* (X). X reads as a terminal to someone who's never read the standard |
| Earth block | **E** | *Parts from IEC* (X). E reads as earth, and covers every earth the block takes, protective, functional and screens. An earth symbol and the earth bar take no tag; an earth terminal in a strip is numbered by its strip |
| Busbar, distribution block, cable | **W** | IEC's: guiding |
| Controller (BMS outstation, PLC) and its modules | **A** | *Parts from IEC* (K), as Ferrule always has: A reads naturally for an outstation, and IEC leaves it unused. A controller and its modules are always A, tagged from its map (R16) |

**R and C are Ferrule's, not IEC's.** IEC has R for restricting (a resistor or diode) and C for storing (a battery or capacitor). If a resistor or battery symbol is ever added as a part, it takes another letter.

Not tagged:

- **A link end, an earth symbol, a power rail, a strip line, a cable screen and an incoming supply:** drawing features, not objects.
- **Plant views:** a view shows its plant's tag, the same on every view.

## Plant's letters are the user's

Everything in the panel is Ferrule's to define, so it has a set tag: it's part of the panel. Everything in the field can be anything (an AHU, a DPS), so plant's letters are typed by the user in *Plant set up*'s *Prefix*: SEF, AHU, DPS, FCU. A power supply or battery that sits in the panel is plant too, a device rather than a consistent part, so it's named by the user (PSU). There are no classes to pick from (they went with v0.9 E288, reversing v0.7 E28's list).

- A plant's number is Renumber's, from the sheet-column of its first view (`SEF-3-13`); its family's next free (v0.8 E348); or typed with its letters, the site's name, which has no sheet-column as it has to match the points list, the BMS and the labels in the field.
- With no letters typed and no tag, a plant shows `?`: Renumber leaves it and Check counts them.
- Plant is found on the drawing through its wiring, which carries the sheet-column: its channel on a module tagged by sheet-column, its terminals, and a link end's reference to where the wire carries on.
