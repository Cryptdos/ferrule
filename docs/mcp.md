# Ferrule MCP server

Ferrule exposes its drawing operations as MCP tools, so Claude can draft and edit drawings directly (DESIGN.md §12). The tools call the same core module as the editor: everything Claude does is an ordinary edit that you can see, undo by hand, renumber and check.

## Connecting

**Settings → Status** in Ferrule shows the exact settings for the Ferrule you're running, ready to copy, and whether Claude is connected (and the last tool it used).

**Claude Code** (or any client that speaks streamable HTTP), with Ferrule running:

```sh
claude mcp add --transport http ferrule http://127.0.0.1:4810/mcp
```

**Claude Desktop** (stdio). In `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "ferrule": {
      "command": "C:\\Temp\\eCAD\\ferrule.exe",
      "args": ["--mcp"]
    }
  }
}
```

With `--mcp`, Ferrule checks for a running Ferrule on port 4810 and relays to it, so the browser editor and Claude share one server. If none is running, it starts one itself (without opening a browser; the address is in Claude's MCP log), so you can still open http://127.0.0.1:4810/ to watch.

**Ferrule on another machine** (a central Ferrule on the home network or VPN). Give `--mcp` that Ferrule's address, and the exe on your own machine relays Claude to it and starts none of its own:

```json
{
  "mcpServers": {
    "ferrule": {
      "command": "C:\\path\\to\\ferrule.exe",
      "args": ["--mcp", "http://server:4810"]
    }
  }
}
```

`server`, `server:4810` and `192.168.1.20` work too; without a port it's 4810. Opened from another computer, **Settings → Status** shows these settings with the address filled in. Claude Code takes the address directly: `claude mcp add --transport http ferrule http://server:4810/mcp`. Every tool works the same, with two things to know. Claude's view of a sheet needs Chrome or Chromium on the machine Ferrule runs on. A PDF export is saved into that machine's `exports` folder. The endpoint is as open as the page: whoever can reach the server can edit drawings through it.

## Working alongside the editor

An open editor tab follows changes Claude makes: it reloads the project and says so. If you were mid-edit when Claude saved, your unsaved change is refused rather than overwriting Claude's, and the tab reloads with a message. Undo history is cleared on reload, because it no longer applies.

## Tools

| Tool | What it does |
|---|---|
| `list_projects`, `create_project`, `project_info`, `update_project_info` | Projects (`create_project` takes the file name, kept as given; a taken name is refused), title block fields, numbering scheme |
| `list_symbols` | Symbol ids, settings and terminal names |
| `get_page` | Everything on a sheet, with terminal positions and wire numbers |
| `view_page` | A PNG of a sheet as it prints (needs Edge or Chrome) |
| `add_page`, `update_page`, `delete_page` | Sheets, titles, order, panel boundary, spare sheets (annotations only) |
| `add_element`, `update_element`, `move_element`, `delete_element` | Symbols, text, boxes, plates (and deleting wires or sections by id) |
| `connect`, `disconnect` | Wires: terminal to terminal, or tee into a wire |
| `label_wire` | A wire's number (locked, so Renumber keeps it), and that leg's core colour (IEC 60757, e.g. Bu or BuWh for blue with a white stripe), printed along it; `connected` changes the connected wires that had its old colour too |
| `link` | Contact → coil, or pair two link ends (a wire to bare paper in `connect` ends in one) |
| `add_supply` | The project's supplies (v0.6 E29), each one voltage system: a name, a voltage in volts and a system (`1ph`, `3ph`, `3ph-n`, `dc`, `dc-split`, `ac-control`: +V and 0V checked as AC, v0.8 E102), with its conductors made to suit (named as their roles unless named, coloured or tagged as given). Distribution blocks and power rails pick a conductor with `params.dist`; an Incoming supply picks a supply with `params.supply`, and its arrows are the supply's conductors. Changing the system keeps a conductor whose place is still there (Line becomes L1). |
| `update_conductor` | A supply's conductor's name, wire number (`tag`: every wire on it carries it) or colour, by id or as `Controls: CCT`. With `switchedFrom` it adds a switched line (E49) from that line, or switches one from another; `delete` deletes a switched line. |
| `add_plant`, `place_plant_view`, `set_view_channels` | Field equipment (prefix or fixed tag, pins and points by quick entry or in full: forms, what outputs follow, pin ids and groups; information lines, its power: none, by others, or from the panel with its power points, v0.8 E112) and its view, drawn once a section at a time (`shows`: both, power or controls) with all its terminals; a module view and its run of channels |
| `add_section` | Labelled section boxes |
| `controller`, `add_module` | Controllers: list them (each module's tag, type, points as `A3-23:DI2` and where it's drawn), add, rename or delete one; add modules by type and channel count with their pins generated from a pattern (ids, first pin, names, shared commons), set each point's job label, add spare slots, move, readdress or delete modules. Module views are placed with `place_plant_view`; `saveModel` keeps a module as a model in the device table and `device` adds one from it |
| `devices` | Design's Devices view: each drawn part, terminal strip, module and plant item, and each motor (v0.8 E106), with the device it has, and the project's device table; `add` makes a device (a breaker's, isolator's, fuse's or contactor's with `ratedA` and `prints`, v0.8 E107), `set` gives things (part tags, strip names, plant tags) a device, and what's placed on a GA takes its size; each device lists its serial (v0.8 E114), how it's matched with its twin in the shared library |
| `place_controller` | Lay a controller's modules out on a GA sheet, side by side in rail order, onto a DIN rail; `update_page` type `ga` makes an empty sheet a GA |
| `schedules` | Terminal, field cable, IO (controllers' points), plant points and bill of materials schedules |
| `save_template`, `apply_template` | Templates and stamping for other plant |
| `renumber`, `check`, `schedules` | Tags and wire numbers, rule checks (a three-phase load's lines among them, v0.8 E124), terminal/cable schedules |
| `simulate` | Run the relay logic through a sequence of actions (switches, push buttons, plant outputs, waiting); reports coils energised, lamps lit, plant points on and any *never on while …* that's come true after each, and, where devices say draws or ratings, each supply's and protective or switching device's load in amps, live and max, with a warning for each over its rating (v0.8 E103, E107); each load's own draw once, or *no draw set* with a warning counting them, and why a figure is *-- A* (v0.8 E118) |
| `read_logic` | The drawing's logic read off its wiring, in words: a sheet's lines, a thing's, or all of them, with what each works, how it stands (*right*, *changed since*, a back-feed, nothing brings it on), and each *never on while …* with whether the wiring holds it and, if not, how it comes about |
| `set_never` | Ask that a thing is never on (or is always on) while others are, or take one away: judged from the wiring there and then, for every way its contacts can be (e.g. two contactors never in together). Marking a line *Right* is the user's, in the *Logic* window |
| `export_pdf` | Saves the A4 PDF into an `exports` folder beside `projects` |

Coordinates are grid units: x 0–150 across (2 per column, 75 columns), y 0–90 down. Sheets are referred to by number, elements and wires by id.

## Security

The HTTP endpoint listens on 127.0.0.1 only (unless you start Ferrule with `--host`), and refuses requests from web pages served by other sites.
