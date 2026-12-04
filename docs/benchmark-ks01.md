# Fixture: KS-01 kitchen sink

A fixture beside CP-01, DB-01, CP-02 and BMS-01 (`src/bench/ks01.ts`, written to a file by `scripts/build-ks01.ts`, checked by `src/bench/ks01.test.ts`). An example on the project list since v0.8 E70, after CP-02.

**What it's for:** testing every build against the same file. Each sheet takes one theme, holds the scenarios and edge cases found in testing, and carries a Text note, *What to check*, with the results expected. Its tests hold every one of them, so a build that changes one fails CI. A later fix that's a case on a drawing adds its case here, in the PR that builds it.

Generic, like the other examples: no names, firms, parts or drawing numbers. Drawn entirely through the core operations; tags, terminal and wire numbers come from Renumber.

## Supplies

| Supply | Conductors | What |
|---|---|---|
| Mains | L (Bn), N (Bu) | In on sheet 1 through an Incoming supply and a two-pole isolator |
| Controls | 24V (Rd), 0V (Bk) | From sheet 1's transformer through a two-pole breaker |
| Spare 24V | S24 (Rd), S0V (Bk) | Nothing feeds it, on purpose (sheets 2 and 4) |
| Three phase | L1 (Bn), L2 (Bk), L3 (Gy), N (Bu) | In on sheet 1 through an Incoming supply of its own, straight to a duct heater (v0.8 E81) |

## Sheets

| Sheet | Theme | What's on it | What to check |
|---|---|---|---|
| 1 | Current, as Simulate draws it | The incomer; a transformer on L and N, its secondary through a breaker onto 24V and 0V, S1 drawn from the transformer and S2 to it; three lamps fed from 24V, one feed drawn from the rail and two towards it, returning through one terminal (X0) to 0V; a lamp lit through its lamp test terminal by a push button, its +V through a contact of FAULT; a lift's two volt-free contacts below the boundary fed from one terminal linked on to another, each back to a coil; two lamps, ON 1 and ON 2, fed from 24V with their LT terminals on the lamp test's wire; a three-phase duct heater straight off a three-phase Incoming supply; short 24V and 0V rails top right, a lamp (FUSED) fed through a fused terminal | At rest the lamps run down from the rail however drawn (E53), their returns into X0 and on (E28). The breaker opened: nothing on S1 or S2 (E52). Lamp test held: TESTED lit, its LT wire running (E54). Lift Fault made: only its feed and return run, not the link on to Alarm's terminal (E71). At rest ON 1 and ON 2 run on +V and not on LT; lamp test held, every LT wire runs and TESTED shows nothing on its +V side (E77). The duct heater runs on L1, L2 and L3, and N back (E81). The fused terminal clicked open in Simulate: FUSED goes out, the wire past it dead; its two sides keep one number (E80). SECONDARY set to one pole in Draft: its wires on 3 and 4 go, and *Undo* brings them back (E76; tested, not noted on the sheet) |
| 2 | No source, nothing live | Spare 24V's rails and a lamp | NEVER LIT stays dark; Check says nothing supplies S24 (E55) |
| 3 | Field wires and colour | A link below the boundary between two boundary terminals' field sides, on to a lamp (LOOPED); a ring to RING's +V, teed off the wire to a boundary terminal and round through a link below the boundary; 24V out to a flow switch's contact and back to a coil; a temperature sensor's analogue output back to a link end | The link and the loops out to plant are dashed, unnumbered and uncoloured (E65); sheet 1's incoming legs too, set to *Field wire* by hand (E82, E68's reverted). The wire on from the link and the coil's A1 wire are red, carried through (E43). The sensor's wire back takes no colour (E43). A dashed wire can't be coloured (E47). In Simulate LOOPED's current runs from the rail through the link into +V (E78), and RING's both ways round into +V (E79) |
| 4 | Numbers | S24 out on a boundary terminal, linked below the boundary to the next, and back onto S0V; 24V out through a pressure switch and back to a coil; FEED, a fuse off 24V at the right, its outgoing wire level to a contact further left, on to a coil | Out reads S24's tag and back S0V's: the link doesn't carry the number across (E66). Check's join of S24 and S0V names this sheet and picks the link (E73). Through the pressure switch, its own number either side. On Spare 24V, which nothing feeds, so its short doesn't stop Simulate on the other sheets. FEED's outgoing wire is numbered from the fuse's column, where it's fed, not from the contact's end, further left at the same height (E34). |
| 5 | Plant and module views | A UIO-8 over two views, channels 1, 2 and 4 on the left with 1–4's commons, 3 and 5–8 on the right, the commons shared in pairs; a DI-8 placed twice, the second view with nothing named; a supply fan on three views | The UIO's left view has one line, *IO3, IO5–IO8*; IO3 is drawn on the right, its common C (5) on the left only, under IO4's heading, and the right view's line names it, *IO1, IO2, IO4, C (5)* (E85). Unticked channel by channel the left view shrinks to nothing, each C going with the last channel that uses it there, C (5) moving on to the right with IO3 (E51, E60, E85). The DI's second view is empty: no finding for a terminal on two sheets (E61), and an info line that it shows no terminals (E86). The fan: two lines on each view |
| 6 | Check | An earth block of 10, one wire on terminal 8 and an earth off one end; a door switch through a selector to DI1 (via a link pair to sheet 5), confirmed by hand; a pump with its Enable unwired; a link end with no partner | No finding for the earth block's spare ways (E48); spares as one info line (E49); the door switch an info line with *Back to review* (E57); the pump's Enable and NOWHERE are warnings, deliberate |
| 7 | Text on the sheet | A fuse, a transformer and a motor, each rating dragged from its label; a row of lamps with LT, one label wrapped; rails of different name lengths; a coil whose contact table is dragged; a cable screen with its cable text dragged below its label; a Wire sizes table with rows of its own | Ratings apart (E40); labels at 1.8 mm, one wrapped (E41); LT on the right, texts clear (E44); rail numbers in a column at the left ends (E39); the table where it was dragged (E42, E46); the screen dashed (E67), its cable a block of its own, where it was dragged (E87); Signals and External voltages under the supplies (E38) |
| 8 | Contacts | A relay, a contactor and a timer, each with a normally open and a normally closed contact in a chain to a lamp, and a changeover fed on both sides, its common to another lamp | Marks as the devices in the field are (E75): relay 11/14, 21/22, 31/32/34; contactor 13/14, 21/22, 31/32/34; timer 15/18, 25/26, 35/36/38. The wire check and terminal plans name each contact's end by its printed mark (E83) |

## Check

Every finding, pinned in `src/bench/__snapshots__/ks01.test.ts.snap` (numbers written `#`). The deliberate ones, and the incidental ones a test sheet carries:

- **Error:** *Sheet 4: Spare 24V S24 is joined to Spare 24V S0V*: sheet 4's link, deliberate; *Show* picks the link (E73).
- **Warnings, deliberate:** *S24 feeds 1 part and nothing supplies it* and the same for S0V (sheet 2); *Input Pump Enable … isn't wired to anything* (CK-21); *a link end isn't linked to another* on sheet 6 (NOWHERE).
- **Warnings, incidental:** coils with no contacts (sheets 1, 3, 4); sheet 3's TO CONTROLLER link end has no partner; sheet 7's lamps' LT terminals and the screen aren't connected; plant points that go to a channel and have none (the controller is there for sheets 5 and 6 only); the fan's Run unwired.
- **Info:** *Sheet 5: A…A's view shows no terminals: tick its channels, or delete it*, deliberate (E86); the fan's Fault, a spare; *Spare: 15 controller channels*; *Door switch Open … to A…:DI1: confirmed by hand*; loads that don't say what supply they take.

A change in this list is a change in Check: read it before updating the snapshot (`bun test --update-snapshots src/bench/ks01.test.ts`).
