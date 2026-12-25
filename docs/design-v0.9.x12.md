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
- **WPF's look, clean and simple** (ruled 25 Dec 2026, 06:46, with a picture of WPF's grid): no boxing round every value; a value reads as plain text, its editor's box showing only on hover and while it's edited; every editor fills its value's column to the same edge, its unit and a combo's ▾ inside it, so the columns are one width; a selection row keeps its options (*– 1 2 3 4*) with **a box round only the one picked**, a combo's list the same.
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
- **E415:** the grid's three editors; the Devices list on E383's parent list, *Compact* (P21) and its columns named *Name*, *What it is*, *Used by* and Check; a device's page as the grid's rows, in its categories (*What it is*, *Electrical*, *Size and print*, *Terminals*, *Notes and pictures*, and the rest it has).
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
- **Two rulings came while the build ran,** each logged under E414 and E415 in the list and in §2, and built to in both PRs: **06:26** (lists made ready, combos, the hierarchy trickling down) and **06:46** (WPF's look, clean: a box round only the option picked).

## 7. What follows

The user's QA of v0.9.144; then v0.10 (Verify, v0.8's round two with E19 by Fable), on the user's word.
