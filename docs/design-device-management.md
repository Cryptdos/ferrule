# Devices: management, and the library kept apart from the project

A proposal for v0.8.x, raised testing build 0.8.58 on 5 Dec 2026, reworked the same night with your model of syncing. For you to read and mark up; once it's settled, it goes in as entries.

## Where it stands (build 0.8.58)

- **Design's Devices view** lists every thing that needs a device (a coil, a strip, a module, a plant item), grouped by kind, and is where a device is given to a thing. A device is edited in Properties once a row that has it is picked; one no row has is listed at the foot, under *Devices not used yet*.
- **The shared library** sits beside the projects folder and is seen by every project. *From the library…* lists it: *Use in this project* copies an entry into the project; *Delete from library* removes it. A library entry can't be edited.
- **A project's devices** are kept in its file. One brought from the library is a copy; editing it changes the copy only. *To library* shows only on a device made in the project, so once a device is in the library nothing sends later changes back.
- **What's missing:** no list of the devices themselves (six MCBs is already a long, unsorted list of rows), no way to edit the library, and no way to see how a project's copy and the library's differ, or to bring them back together.

## The proposal

### 1. Two catalogues, each edited in its own place

A device lives in one place, and is edited there:

- **Project devices** are in the project's file. Edited in the project, they change the project and nothing else.
- **Library devices** are in the library. Edited in the library, they change the library and nothing else.
- **A project opens with its own devices only.** Nothing is read from the library, compared or changed when it opens. The library is looked at when you open it.

### 2. A serial number for every device

Every device gets a **serial** when it's made: a random code (eight letters and digits), never shown in the drawings, never typed, never reused.

- **It travels with the device.** A library device brought into a project keeps its serial; a project device sent to the library keeps its. So device A in the library and device A in every project that has it share one serial, whatever each is named.
- **The serial is how a device is matched** across the library and projects, never its name.
- **Shown only in the device's Properties**, small and greyed (*Serial 7K3Q9XM2*), so two devices with the same name can be told apart.
- **Duplicate** gives the copy a new serial: it's a new device.

### 3. The table: one window, two tabs

Both catalogues are shown in the same table, in **one window with two tabs** (ruled 5 Dec 2026: simpler to get about than several windows):

- **Devices…** (Design's top bar, beside the Devices view) opens it.
- Its **Project** tab: the project's devices. Its **Library** tab: the library's devices, in place of *From the library…*.

**The table:** one row a device, with columns *Name*, *Maker*, *Part*, *Kind* (what it suits), the electrical line (*24 V AC · 5 VA*; *Gives 24 V DC · 100 VA*; *10 A · type B*), *Used* (in the project's: how many things have it) and *Library* / *Project* (each tab says whether the other side has a device with its serial, and if so whether they're the same: *Same*, *Differs*, or *Not in the library* / *Not in this project*).

- **Grouped by kind** (Lamps, Breakers and fuses, Motors…), each group folding, with its count.
- **Filter:** a search box over every column, and a kind drop-down; in the project's, *Used*, *Not used* and *Differs from the library*.
- **Sorted** by any column, clicking its heading.
- **Picking a row** opens the device in Properties, where it's edited.
- **In the project's:** *+ Device*, *Duplicate* (the quickest way to six MCBs that differ only in rating), *Delete*, *Show where it's used* (ticks the things that have it in the Devices view).
- **In the library's:** *+ Device*, *Duplicate*, *Delete*, *Use in this project*.

The Devices view itself stays the place where things are given devices (with E108's *Pick by type* and E109's *Untick all*). E110 (a list of the project's devices in that view) is replaced by the **Devices…** window's Project tab.

### 4. Syncing, by hand, either way

Nothing is changed in either place by itself. A device and its namesake on the other side (the same serial) are brought together only when you say so, from whichever side you're on:

| From | You choose | What happens |
|---|---|---|
| A **library** device (Library…) | ***Sync to this project…*** | The project's device with its serial takes the library's changes |
| A **project** device (Devices…) | ***Sync to the library…*** | The library's device with its serial takes the project's changes |
| A project device with no library twin | ***To library*** | It goes into the library, with its serial |
| A library device with no project twin | ***Use in this project*** | It comes into the project, with its serial |

**Each sync shows its rundown first:** every field that will change, from what to what (*Draw (VA): 5 → 3*; *Part: LA-24 → LA-24B*; *Takes: 24 V DC → 24 V AC*), each ticked; untick any to leave it. *Sync* applies the ticked ones; *Cancel* changes nothing. A sync into the library says first that other projects' copies will then differ from it.

- **Several devices at once: one rundown a device** (ruled 5 Dec 2026). Syncing more than one steps through them, *Device 1 of 3*, each with its own rundown, so every device that would be overwritten is checked. On each: *Sync n changes*, *Skip this one*, *Create new*, and *Cancel the rest*. It ends with a line a device saying what was done.
- ***Create new*** (ruled 5 Dec 2026): in place of overwriting, the version being sent goes in as a **new entry beside the old one**, with a new serial: into the library from a project (*Create new*), or into the project from the library (*Bring in as new*). The existing entry is left as it is.
- **Importing never overwrites a project device.** *Use in this project* on a library device the project already has (by serial) offers its rundown as a sync instead, or *Bring in as a separate device* (a new serial, named *Name (2)*).
- **A project device's things follow it:** syncing a change into a project device changes every thing that has it (a GA's sizes too, DE-91).
- **A project with the library switched off** (LA-39) shows only its own devices; there's nothing to sync with.

### 5. What a device carries, for loads and ratings

Kept with the device, as one place for each thing:

- **Loads:** *Takes* and *Draw (VA)*: coils, lamps, plant items, modules, motors (E106), socket outlets (E111).
- **Supplies:** *Gives*, *Rating (VA)*, *Efficiency %*: transformers, plant power outputs.
- **Switching and protection:** *Rated current (A)* (E107), with what else is printed (a curve, a breaking capacity: *type B*, *6 kA*, as text). A part that has a device prints its rating from it; with none, the rating typed on the part prints, as today.

## Ruled, 5 Dec 2026

1. One window, two tabs (*Project*, *Library*).
2. The rundown is field by field, each ticked, as mocked up; with several devices, one rundown a device, with *Skip this one* and *Create new*.
3. The *Same / Differs* column is worked out only while the window is open: a project opens with its own devices and reads nothing from the library.
4. E110 is replaced by the window's Project tab.
5. Test files are rebuilt, not brought up to date: no file is kept from build to build before release.

**Logged as E114** in `docs/enhancements-v0.8.md`, for the fifth fix build (`docs/design-v0.8.x5.md`).
