# Simulate's panel: ideas for a redesign

Ideas raised testing build 0.8.58 on 5 Dec 2026. **Chosen 5 Dec 2026: Idea A (tabs), with C (pinned rows), and a view switch for the figures on the sheet.**

## Where it stands (build 0.8.58)

One floating panel (SM-10 to SM-12): the clock and its buttons; faults (a short, chatter, nothing supplying it, a *never* that's happened); then one long list in sections: *Supplies* (live / max), *Plant points*, *Inputs*, *Coils and lamps*, *Expectations*. Every section lists the whole project, every sheet, in drawing order.

**What goes wrong as a project grows:** CP-02's panel already runs to hundreds of rows. Finding one input means scrolling past every coil; there's no telling which rows are on the sheet you're looking at; and E107 (a load at every protective and switching device) and E106 (motors) will add more.

## What stays, whatever's chosen

- **The clock bar** at the top: time, *Run*/*Pause*, speed, *Next timer*, *Reset*.
- **Faults** under it, always in view, never in a tab: a short, chatter, nothing supplying it, a *never* that's happened, and (new) anything over its rating (E107, E101).
- **Clicking a name shows it on the drawing** (SM-11), and goes to its sheet.

## Idea A: tabs by what you're doing

Four tabs under the faults, each with its count:

| Tab | Holds | Shown as |
|---|---|---|
| **Operate** | What you click: switches, buttons, selectors, breakers and fuses to open, terminals to open (E80), plant outputs, coils and timers to flag | Each with its control (*On/Off*, *Hold*, its positions) |
| **Watch** | What responds: coils, timers (with their time left), lamps, motors, plant inputs (green/red against their expectation) | Each with its state |
| **Power** | Supplies, then each protective and switching device under the supply that feeds it, as a tree (E107) | Live / max, against its rating; over it in red |
| **Expectations** | The list, as today | Held or broken |

On every tab:

- **This sheet / All sheets**, a toggle at the top, *This sheet* to start: only what's on the sheet in view (or its tile).
- **Search**, over tags, labels and plant names.
- **Sort:** by sheet and position (as drawn), by name, or *changed first* (what's on, or changed last, at the top).
- **Grouped by sheet** under *All sheets*, each sheet folding.

## Idea B: one list, filtered

The sections stay one list, with filter chips across the top (*Inputs*, *Coils*, *Lamps*, *Plant*, *Power*, *Expectations*, each on or off) and the same *This sheet* toggle, search and sort. Lighter to build, but it doesn't separate what you click from what you watch.

## Idea C: a pinned list, on top of A or B

A ☆ on any row pins it to a **Pinned** list at the top of the panel (a tab of its own in A). A test sequence keeps its handful of switches, coils and lamps together, wherever they are in the project.

- **Kept in the project file?** So a test sequence's pins are there next time. Or for the session only.

## The figures on the sheet: a view switch (chosen)

*Figures ▾* in the panel's clock bar: **All**, **Supplies only**, **Loads only**, **Protection only**, **None**. It sets what prints on the sheet in Simulate (supplies' loads, E103; loads' draws; protective and switching devices', E107), each at 1.8 mm under its part; the panel's *Power* tab holds every figure whatever's shown. Like the other view switches, it's the viewer's, not the drawing's.

## Other things worth having

- **The figures on the sheet at 1.8 mm** (E103, E107), the panel holding the full figures, so a sheet with a load at every breaker doesn't clutter.
- **A hover** on a row rings its part on the drawing without moving the view; a click goes to it.
- **Points not set up** (E98's crossed terminals) listed under *Watch* or *Operate*, greyed, with what's missing.
- **The panel as a tile** (WN-10) beside the sheet, for a large project on a wide screen.

## Ruled, 5 Dec 2026

- **Idea A (tabs), with C (pinned rows)**, and the *Figures* view switch.
- **Pinned rows are kept in the project file.**
- **The panel starts on *This sheet*,** and remembers where you left off (tab, *This sheet / All sheets*, search, folds, scroll) while the project is open; closing it forgets.
- ***Power* is a tree,** each supply with what it feeds under it, **and it folds,** a branch at a time.
- ***Max* in place of *worst case*** everywhere a load is shown (*Live 0.30 A · max 0.43 A*).

- **The *Figures* switch is in the panel's clock bar** (second pass, 5 Dec 2026): it's a view setting, but it's about what Simulate shows, so it sits with Simulate's controls. Not in the top bar.
- **Red is kept for faults** (a short, chatter, a *never* that's happened, nothing supplying it). **A load over its rating is a warning, in amber:** *is over its rating* when live is over, *can go over its rating* when only its max is (E107, E101).

- ***Amps / VA*, a switch beside *Figures*** (third pass, 5 Dec 2026): every load figure in the unit picked. Amps need a voltage (the device's, or the supply's the wire is on); with neither, *-- A*. Nothing falls back from one to the other (E103).
- **Anything three-phase gives two figures:** its total, and what each phase carries (E101).
- **Loads and ratings are Simulate's alone:** worked out only there, off the drawing's thread. Check says nothing of them (E107).
- **A pin saves, and isn't a step on the undo list.**
- ***Max* is everything a thing can reach, all on at once:** no diversity, no inrush.

**Logged as E113** in `docs/enhancements-v0.8.md`, for the fifth fix build (`docs/design-v0.8.x5.md`).
