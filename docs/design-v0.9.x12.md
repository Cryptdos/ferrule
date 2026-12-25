# v0.9's thirteenth build: the property grid in Properties and Devices (2 items, two PRs, one build)

*Written 25 Dec 2026, on the user's word (05:58: in and built, as a build of its own), to build the two entries the twelfth build parked (`design-v0.9.x11.md` §6, published as v0.9.142): **E414** and **E415**, in the list's section* N11 and N1*, with the ruling of 25 Dec 05:58 logged under E414. It follows the twelfth build straight on; nothing else comes into it.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54). R54's scope reaches Draft's and Panel's Properties and Devices, as N11 ruled (widened in the twelfth build's PR 3).
2. The list: **E414** and **E415** in full, with their rulings of 23 Dec (18:05, 18:17) and 25 Dec (05:58). Search the archive with it for what they meet: **E404** (the property grid and its editors), **E383** (the parent list), **E225** (a device picked or made as it's drawn: `DeviceBox`), and each earlier entry a section of Properties or Devices cites.
3. The twelfth build's §6: its two bullets that parked these, and why they're a build of their own.
4. `docs/functional-specification.md`: the statements of Draft's Properties (DR-), Panel's (GA-) and Devices (DV-).

**Mock-ups,** in `docs/mockups/` since the twelfth build's step 0, rough concepts (what goes where, not the look): `n11-props.png` (E414: a coil's page, *Part*, *Tag and text*, *Device*, *Terminals*, *Contacts*, *Look*), `n11-devices.png` (E415: the list *Compact*, a relay's page) and `property-grid.png` (the grid's look, E404's).

## 2. Ground rules

### How the PRs go (as the twelfth build's)

- **Two PRs, by theme** (§3), in order; each entry a commit of its own, named for it, E414 split into commits named for it (*v0.9 E414: Draft's parts (1 of n)*); PRs merged with a **merge commit**; the whole test run once before each PR goes up.

### Rules

- **The version** goes on from `0.9.142`: PR 1 is `0.9.143`, so the build is `v0.9.144`.
- **No rule is added;** R54 stands as the twelfth build widened it.
- **Each property's selector** (ruled 25 Dec 2026, 05:58, *follow the terminals' page*): a **selection row** (E404's *choices*) for a small fixed set of short choices, about five at most (*Field · Panel*, *AC · DC · Either*, *Levels 1 · 2 · 3*); a **steps bar** (E404's *steps*) for ordered values on a fixed, standard series (wire sizes); a **drop-down** for a longer list, or one that grows from the project (systems, supplies, devices, coils), **and for a rating** (06:01: makers' ratings vary, *1, 3, 5, 6, 10 A*, so a rating is a number typed, or a drop-down where the app offers its own, never a bar); a **tick** for on or off; a **number** for a free figure, with its unit; **swatches** for colours.
- **A list made ready, or a combo** (ruled 25 Dec 2026, 06:26: *streamline data entry and properties setup*): a setting whose values come from a list (a standard series: ratings, voltages, cut-outs, curves; or one that grows from the project and the library: makers, part numbers, protocols) is a **combo**, the grid's new editor: typed as any figure or words, or picked from its list, opened by its ▾ under the row, which typing narrows. **The hierarchy trickles down:** what's set higher narrows what's offered under it, as the terminals' page narrows *Family*, *Size*, *Levels* (E404): what a device suits, the rows it has and its ratings; its maker, its part numbers; AC or DC, its voltages; a part's kind, the devices it's offered.
- **A combo is a drop-down** (ruled 25 Dec 2026, 07:02: a list under its row, a rating's, takes too much room): typed, or picked from its list dropped over the rows, one item a line.
- **WPF's look, clean and simple** (ruled 25 Dec 2026, 06:46, with a picture of WPF's grid): no boxing round every value; a value reads as plain text, its editor's box showing only on hover and while it's edited; every editor fills its value's column to the same edge, its unit and a combo's ▾ inside it, so the columns are one width; a selection row keeps its options (*– 1 2 3 4*) with **a box round only the one picked**, a combo's list the same.
- **Names on a device's page** (ruled 25 Dec 2026, 07:20 and 07:21): *Takes* reads ***Voltage***; *AC, DC or Either* and *AC or DC* read ***Current flow***; ***Poles*** are boxed options for every kind, as *Current flow*'s are; *What it is* (the list's column, the page's first category) reads ***Description***.
- **What's impossible for its kind isn't offered** (ruled 25 Dec 2026, 07:44: *a transformer is AC only*, and a logic sweep of the settings): a choice no device of its kind can have is greyed, its why on hover, and the choice that fits suggested while none is picked (V3: never set for it); a value saved before that breaks it is said in amber.
- **A setting is presented once what it needs is set** (ruled 25 Dec 2026, 08:00: *BBMD etc. only presented as options once the required option is set*): the hierarchy trickling down (06:26) to whether a row shows at all; one set before what it needs stays, in amber, saying what it needs.
- **The grid's editors grow, once, in PR 1,** so both entries add rows, not code (E404's ruling): **multi-line text** (a device's notes), **pictures** (a device's pictures, added and taken off), and **a row holding a window's own editor** where no simple one can (a selector's positions table, a part's device picker, a wire's sizes table): drawn in the value's place, or across the row where it's wide, its why in the pane as any row's, searched and folded with its category.
- **Everything each section edits today is kept:** every control, choice, check, link and hint of `Props.svelte`, `GaProps.svelte`, `DeviceProps.svelte` and the Devices list comes over, as a row, a row's why in the pane, or a row's mark. The tests that read their markup are brought to the rows, each kept to the ruling it holds.
- **The file format doesn't move.** **R45:** nothing of a job's, no maker. **No library is added.**

## 2a. Where the entries meet

- **One property grid:** both add rows to E404's `PropGrid`; the editors PR 1 adds serve PR 2.
- **A part's *Device* row** (E414) is E225's `DeviceBox` held in a row; *Go to device* opens E415's page for it.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. The grid's editors and Devices | 0.9.143 | Step 0, E415 | None |
| 2. Draft's and Panel's Properties | 0.9.144 | E414 | None |

No sheet, pack page, plate or layout moves: both are windows. A moved pixel is a fault.

## 4. Each PR

### PR 1: step 0; E415

- **Step 0:** `CLAUDE.md` names this plan as the one being built; `bun run bun:check` (its line in §6); the ruling of 05:58 logged under E414 and E415.
- **E415:** the grid's three editors; the Devices list on E383's parent list, *Compact* (P21) and its columns named *Name*, *Description* (07:21; the entry's *What it is*), *Used by* and Check; a device's page as the grid's rows, in its categories (*Description*, *Electrical*, *Size and print*, *Terminals*, *Notes and pictures*, and the rest it has).
- *To look at once built:* the Devices window, *Compact* on and off; a relay's page; a pan assembly's; a module's.

### PR 2: E414

- **Draft's Properties:** each kind of part's settings as the grid's rows, in categories (a coil: *Part*, *Tag and text*, *Device*, *Terminals*, *Contacts*, *Look*); values only, the why in the pane; ■ set here, □ from elsewhere (its symbol, its device, Renumber); several picked, *(mixed)*; terminals and contacts as collections opening in place, a contact's place a ↗ link to it.
- **Panel's Properties:** each kind of part placed on a surface, the same way.
- *To look at once built:* each kind of part in KS-01, one picked and three; on Panel, a rail, a duct, a device, a door, a detail frame.

## 4a. What was checked before the build

- E404's grid: its editors (*text*, *number*, *select*, *tick*, *choices*, *steps*, *colour*, *read*, *link*, *collection*), its marks and *(mixed)*; the terminals' page (`termpage.ts`) uses *choices* (*Levels*, *Two on*, *Markers*) and *steps* (*Size*).
- The forms: `Props.svelte` (1,500 lines), `GaProps.svelte` (1,007), `DeviceProps.svelte` (1,045), `DevicesWindow.svelte` (612). The tests that read them: 82, 28, 30 and 12 files.

## 5. What's built as drafted

1. **E415:** the list's columns and *Compact*'s look; the categories each kind of device has beyond the ruled five.
2. **E414:** the categories each kind of part has beyond a coil's; which sections' controls became rows, which a row's why, which a held editor.
3. **The selectors:** which is chosen for each row, by 05:58's rule.

## 6. Changed during build

*Step 0 (PR 1).*

- **Bun:** `bun run bun:check` says *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* Nothing to take up.
- **CLAUDE.md** names this plan, and says a build ends with its own report (the kickoff's three-build wording is history).
- **Seven rulings came while the build ran,** each logged under E414 or E415 in the list and in §2, and built to: **06:26** (lists made ready, combos, the hierarchy trickling down), **06:46** (WPF's look, clean: a box round only the option picked), **07:02** (a combo a drop-down, not a list under its row), **07:20** (*Voltage*, *Current flow*, poles boxed), **07:21** (*Description*), **07:44** (a transformer AC only; a logic sweep) and **08:00** (a setting presented once what it needs is set), the last four on a device's page, in PR 1. Asked at 07:06 whether *(mixed)* shows where several picked differ, as WPF's does: it does, the grid's since E404 (a box's placeholder, a drop-down's first line, a half-ticked box, a selection row with none boxed).

*E415 (PR 1).*

- **The grid's editors** (§2): words over several lines and pictures, as ruled; three more the page needed to keep all it edits, decided here: **a held editor** (the caller's own in a row: *Suits* under its six headings, a module's digital inputs, a plant device's terminals table, a selector's positions table, *Used by*'s links); **an action done in place** (a link without ↗: *Back to the usual*, *Size from its parts*, *Same as all*, *Clear: take everything*), as ↗ means going somewhere; and **a value still to set in amber** (`warn`), for *Current flow* with nothing picked, as the page's amber note was (E404's `alert` is a fault's red). And **the combo** (06:26; a drop-down, 07:02): typed, or picked from its list dropped by its ▾ or ↓ over the rows, one item a line, on the page's body so the grid's scroll never cuts it off; typing narrows it, ↑ ↓ move along it, Enter or a click picks, Esc closes it, and what's typed and not picked is kept as typed. (Built first as a list under its row, its items a wrap of buttons: ruled out at 07:02 as taking too much room.)
- **Which setting is which editor** (§5's point 3, by 05:58, 06:01 and 06:26): **combos** for *Maker*, *Part number*, *Voltage* (*Takes* before 07:20, and its *to*, its DC), *Gives*, *Rating*, *Rated current*, *Prints*, *Cut-out*, a contactor's *Contact block's part*, *Ethernet speaks*, *RS-485 speaks*, *BACnet profile*, *Bus port takes* and a module's *Max current*; **selection rows** for *Current flow* (*AC · DC · Either*, or a supply's *AC · DC*), every kind's *Poles* (*– 1 2 3 4*, ruled 07:20; a count beyond four that the device or its kind's others hold boxed after them; before it, any kind but a breaker, an isolator and a fuse had a combo, as a relay can have more), *Built-in auxiliaries* (*None · 1 NO · 1 NC · 1 NO + 1 NC*, the terminals, *13 14* and *21 22*, in its why), each style, *Handle*, *Handle colours*, *Commons*, a pan's poles, pitch, incomer's poles and bars, and a setting a device gives its part with five choices or fewer; **drop-downs** for the longer (*Suits*, *3D model*, *Digital outputs*, *Thread*, *Set for*, each angle); **ticks**; **numbers** for a free figure (draw, efficiency, size, ways, clearances, how far it stands proud, a handle's size, a lever's length); **swatches** for a lamp's and a push button's colours.
- **The lists** (`devicelists.ts`): each a standard series, generic (the usual ratings by kind, supply voltages, cut-outs, a breaker's curves, a fuse's classes, protocols, BACnet's profiles), with what the project's and the library's devices hold, once each, figures smallest first. **The hierarchy:** *Suits* is moved to the top of *Description* (once *What it is*) (before it, after the part number), as it decides the rest; its maker narrows *Part number* (its kind's first, each with its device's name beside it); its current flow narrows *Voltage* and *Gives*; its kind narrows the ratings, poles, prints and cut-outs offered. A figure typed reads *2,5* as 2.5 and *24 V* as 24; words that aren't a figure change nothing (a number box couldn't take them; a combo can).
- **WPF's look** (06:46): a value plain until hovered or edited; every editor its value column's width, its unit and ▾ inside its box; a selection row's options plain figures with a box round only the one picked, the combo's list the same; *+ Pictures…* a link. **It's the grid's, so the Terminals window's block page takes it too.** A drop-down's words were cut at their foot in a row's height by the app's padding (the Terminals window's too, since E404): fixed with it.
- **Its categories are named, not numbered** (the entry's names, *What it is*, *Description* since 07:21, and the rest; `n11-devices.png` numbered them, as the terminals' page numbers its hierarchy). **Size and print** has *Width*, *Height* and *Depth* rows (*Body width* and so on where it has a front), its W × H × D once on one line. ***Used by*** is a category, its count its note, its links held in a row named *What has it* (the window's *Used by · n* heading went). A lamp's door devices' *Mounting: Door* is a read row; any other's *Mounting* a collection of ticks opening in place. A selector's or handle's angles are a drop-down a position, with *Back to the usual* an action. The page's grid fills the window's page column, its why pane in sight at its foot.
- **The list on the parent list:** the kind drop-down beside the search (`DesignList`'s words after the search); its filters as chips with counts in place of the *Show* drop-down; *By name* and *Most used* are *Sort by*'s *Name* and *Most used*, the same again reversing it, kept on this machine with *Compact* (on to start, as Parts'); `DesignList` gains `thirdWidth` so *Used by*'s column is a count's width. A row's chips are its words (*Maker A · RLY-24 · Voltage 24 V AC · Draw 2 VA · Poles 2*), cut short in their column with the whole on hover; what's not set, once an amber chip, is its *Check* mark, a count saying which on hover; *Same* and *Differs* are words beside its name. **A plain click picks a device and leaves the ticks,** as the window's list did (Parts' plain click replaces them, E386); Ctrl and Shift tick as P18's. **Its group headings no longer hold at the top while scrolled** (v0.8 E318's): the parent list's don't; Place parts keeps E318's. A case for you to judge.
- **Voltage, Current flow, poles boxed, Description** (07:20, 07:21): ***Voltage*** is the name wherever a device's voltage is named, so its chips (*Voltage 24 V AC*), Design's device set-up, a part's page and the sync's rundown say it too; nothing printed names it, so no print moves. A transformer's or a supply's page has two ***Current flow*** rows, one under its *Voltage* and one under its *Gives*, each following the voltage it says. ***Description*** is the Devices window's, its column and its page's first category; Parts' list, its Picked page and *To draw* still say *What it is*: a widening for you (§7). **A count of poles beyond four** can't be set on a device that holds none: a call for you (§7).
- **The logic sweep** (07:44), the device page's every setting against its kind: **a transformer's** *Current flow*, its voltage's and its *Gives*', **AC alone** (`AC_ONLY`, `devicelists.ts`), DC and *Either* greyed (*A transformer works on AC only: a power supply gives DC*), AC suggested while none is picked, a DC one saved before in amber, its lists AC's whatever's picked. The rest was found narrowed already: what a kind has at all (`deviceSays`: no voltage on a breaker), its ratings, poles, prints, cut-outs and lists by kind, voltages by current flow, *Separate AC and DC* only with *Either*, *Efficiency* 1 to 100 %, a range's top under its bottom dropped as it's read (`parseTakes`); Draft's and Panel's settings grey where they don't apply (DR-14). Found, and built on 08:00's word: **the network settings by what's spoken**. *Bus port takes* shows once its RS-485 port speaks a protocol, *BACnet profile* and *Can route between networks* once a port speaks BACnet, and *Can be a BBMD* once its Ethernet port speaks BACnet/IP. One set before what it needs stays, in amber, its ⓘ saying what it needs. Check reads none of them by what's spoken, so nothing it finds moves.
- **Several ticked devices aren't edited together:** the page is the picked one's, the buttons acting on the ticked, as before. P18's *edited together* for devices isn't in E415; a widening for you (§7).

## 7. What follows

- **Several devices edited together** (P18): ticked devices' shared settings on one page, *(mixed)* where they differ, as Parts' Picked page has. Not in E415; an entry if wanted.
- ***Description* for Parts' *What it is*** (its column, its *Sort by*, its Picked page's column, *To draw*'s), as the Devices window's since 07:21: an entry if wanted.
- **A count of poles beyond four** (a selector of several blocks, a six-pole isolator): the *Poles* row's boxes end at 4, with a count a device already holds boxed after them; a typed count at the row's end, if wanted, is an entry.

The user's QA of v0.9.144; then v0.10 (Verify, v0.8's round two with E19 by Fable), on the user's word.
