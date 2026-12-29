# Design review: a port's role (v0.9 E677)

28 Dec 2026, 23:10; ruled 29 Dec, 00:03 and 00:10 (below). This is the review E677 asked for (ruled 22:25: review it now, rule from the note). Your remit from 23:00 sets its bounds: the network side is a schematic enabler for the panel's network equipment and what runs off the controller, not a network design tool. It stops where addressing and configuration begin, and those are commissioning's documents.

## Where it stands

- **A box's ports are counted, not mapped (E665).** No port has a role. Which port is the drawing's (E675, ruled 22:23): the concept says the box and the kind of interface.
- **Every use is already told apart by what uses the port:**
  - A thing *plugged straight into* a box takes one of its ports, inside the LAN the box sits on.
  - A *LAN of its own* leaving a box takes one.
  - The *link up* takes one.

## The roles you named, against the remit

| Role | What it is | In the remit? |
|---|---|---|
| **Switch port** | The box's ports are bridged, like a built-in switch for a daisy chain: what's on them is one LAN | **Yes.** It decides whether things can plug straight into the box or a switch is wanted in the panel, so it's what's wired where on site |
| **Isolated** | Each port is its own interface, its own network | **Yes, as the wiring.** It's a LAN of its own off the box. Its subnet and gateway are configuration |
| **Routed** | The box routes between its networks (BACnet routing, IP routing) | **No.** It's configuration, and it follows from two networks leaving one box anyway |
| **Managed switch: VLAN, isolation, trunk** | How a managed switch is set up, usually by the site's IT | **No.** Per your 23:00 input, it's the site's, and often unknown at design |

## My recommendation (to rule)

1. **A role follows from what uses the port; it isn't set.** There's no role field to keep in step with the concept and the drawing. Properties says it against each interface, in words and without addresses: *ETH · switched into Site LAN*, *ETH · LAN 1 leaves here*, *ETH · its link up*. It needs no new window.
2. **A device says whether its Ethernet ports are switched or each its own interface.** This is a fact about the product, held with its interfaces in Devices (E669). With it, Check flags:
   - two things plugged straight into a box whose ports are each their own interface, where a switch is wanted in the panel;
   - a LAN of its own off a box whose ports are switched, which would really be one LAN.
   A device that says neither is taken as switched, as most two-port controllers are. This is the part that helps the build: the right number of switches in the panel, and the right ports wired.
3. **Left out:** routing, VLANs, port isolation, speed and duplex, spanning tree and link aggregation. They're configuration, the site's or commissioning's. The site's two uplinks are already counted. PoE budgets are power, and would be an entry of their own if wanted.

## What it would take

- **Properties:** the words against each interface. **Devices:** one choice on a device's interfaces. **Check:** two findings.
- **Small:** no new window, and nothing the drawing has to change.

## Ruled

- **A, ruled 29 Dec 2026, 00:03: as drafted.** A role follows from use and is shown in words against each interface, not set (1 and 3).
- **B, redrafted at 00:05 and tried on the board first (ruled 00:10).** Your 00:03 input: a controller whose second and third Ethernet ports can each be independent or bridged, on the site's network or a private one, and bridged into a ring by RSTP. Flagging a ring tells an installer the IP network can be ringed. So B is now in two parts:
  1. **Which ports can be bridged.** A device says, with its interfaces in Devices (E669), which of its Ethernet ports can be bridged into one LAN (a built-in switch) and which always stand alone (the site's, say). How a box's ports are used follows from what's plugged in, as A has it. Check flags two cases: things plugged straight into ports that can't be bridged, where a switch is wanted, and a LAN of its own off a port that's bridged. The modes themselves are configuration, and stay out.
  2. **Chains and rings.** Through bridged ports, boxes can be daisy-chained, and the chain closed into a ring by RSTP. A LAN says so: its chain's length is counted, and a ring is marked *RSTP* on the concept and the Draft, its devices counted against the most its device says a ring takes. No figure is built in: it's the device's, as a bus's unit loads are.
- **B, ruled 29 Dec 2026, 01:01: as on the board** (00:57), with what was added there from your 00:34 and 00:46 words:
  - a device on a LAN takes a drop where it has a port to spare, plugged into it: that's how a chain is made, and a one-port device refuses, saying why;
  - a device holds *Most in a daisy chain* beside *Most in an RSTP ring*; a chain reads *chain · 3 of 20*, the least any device in it says, red past it;
  - a set on a LAN is *Wired as* *Each plugged in*, *A daisy chain* (one port of what it's plugged into) or *A ring by RSTP* (two), its count over it (*chain · 6 of 20*, *RSTP ring · 7 of 50*), the most its device's where a device of its name says, else its own.

  Set out with the rest of the network side in `design-network.md` §5.
