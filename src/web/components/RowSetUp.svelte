<script lang="ts">
  /**
   * The picked row as one list of properties (E705): the plant's own first, its *Device* at the top to inherit from or to
   * skip, each of the grid's columns a line in the grid's order; then its points as tabs, the picked one's lines under
   * them. A line picked is the cell picked, and the other way about, and picking one moves nothing: a line with more to it
   * has a ▸, which stays as it's left from row to row. What's set goes through the grid's own rules (`setCell`), so a cell
   * and its line are one thing.
   */
  import type { GridOption, GridRow } from "../../core/grid";
  import type { Dots } from "../griddots";
  import { choiceSays, protocolGroup } from "../../core/choicesays";
  import { newNetworkHere } from "../networkhere";
  import { commsPoint, allocate, goesTo, straightOnly, pointType, sensorKindsFor, setPlantDesign, updateDesignPoint } from "../../core/design";
  import { descState, fits, followAgain, patternOf, placeWords, shapeKey, tagShape, teachWord, workOut } from "../../core/descfromtag";
  import { deviceAs } from "../../core/devicefrom";
  import { ioWord, isBlankPoint, pointsStand } from "../../core/devicepoints";
  import { heldSays } from "../heldsays";
  import { ioTypeOf } from "../../core/iotype";
  import { DEVICE_COL_LABELS, deviceCell, kindColumns } from "../../core/devices";
  import { GOES_TO, VOLTAGE_FORMS, plantLabel, type IoPoint, type PlantItem } from "../../core/model";
  import { powerPointsOf, viewsOf } from "../../core/modules";
  import { wiredOn } from "../../core/network";
  import { nextTagFree } from "../../core/tagnext";
  import { cellOf, optionsOf, setCell, protocolsBy, termSetsOf, type PCol, type PRow } from "../../core/plantgrid";
  import { natural } from "../../core/plantsort";
  import { roleNotices, formLabel } from "../../core/points";
  import { heldByDevice, heldCol, deviceDiffs, takeDeviceTerminals, tookTerminalsText, updatePlant, type TookTerminals } from "../../core/ops";
  import { terminalLabel, terminalsWithoutId } from "../../core/terminals";
  import { pointVoltage } from "../../core/voltage";
  import { confirmWiring, wiringOf } from "../../core/wiring";
  import { deviceLibrary } from "../devices.svelte";
  import { stepHint } from "../descstep";
  import type { Editor } from "../editor.svelte";
  import { giveOffer, newDevice, offersOf } from "../newdevice";
  import { startPlacing } from "../placing";
  import { suggestHere } from "../suggesthere";
  import { channelChoices, putOnChannel, putSays, takeChannel, wiredSays, wiredTo, wiringSaid, wrongChannel } from "../../core/wiredchannels";
  import MarkPic from "./MarkPic.svelte";
  import PointTabs from "./PointTabs.svelte";
  import TermsGrid from "./TermsGrid.svelte";
  import PropGrid from "./PropGrid.svelte";

  let {
    editor,
    plant,
    point,
    order,
    col,
    moves,
    dots,
    opened = $bindable(),
    onat,
    onpattern,
    onsystems,
    ondelete,
  }: {
    editor: Editor;
    plant: PlantItem;
    point?: IoPoint;
    /** The grid's columns as they stand, left to right. */
    order: PCol[];
    /** The cell picked in the grid, each time `moves` goes on. */
    col: PCol;
    moves: number;
    dots: Dots;
    /** The lines opened by their ▸: kept by the panel, so from row to row they stay as they're left. */
    opened: Record<string, boolean>;
    onat: (c: PCol) => void;
    onpattern: () => void;
    onsystems: (at: string) => void;
    /** The point the list's of, taken off its plant. */
    ondelete: () => void;
  } = $props();

  const key = $derived(`plant:${plant.id}`);
  const row = $derived<PRow>({ id: `${plant.id}:${point?.name ?? ""}`, plant: plant.id, ...(point ? { point: point.name } : {}), first: !point || plant.points?.[0] === point });
  const dev = $derived(plant.device ? editor.project.devices?.find((d) => d.id === plant.device) : undefined);
  const nets = $derived(editor.project.networks ?? []);
  const wiredNet = $derived(wiredOn(editor.project).get(plant.id));
  const view = $derived(viewsOf(editor.project, plant.id)[0]);
  /** Typed over, and a pattern there for it to go back to. */
  const canFollow = $derived.by(() => {
    const pat = patternOf(editor.project, plant.tag);
    const k = shapeKey(plant.tag);
    return !!pat && !!k && !editor.project.tagReview?.[k] && descState(editor.project, plant) === "manual" && fits(pat, plant.tag);
  });

  const opt = (value: string, label = value, says?: string): GridOption => ({ value, label: label || "None", ...(says ? { says } : {}) });
  /** What its device has the say of (ruled 30 Dec 2026, 12:37): its points' IO type, kind, signal and terminals. */
  const held_ = $derived(heldByDevice(editor.project, plant));
  const lock = $derived(held_ ? heldSays(editor, plant, held_.dev) : undefined);
  const holds = (c: string) => !!held_ && !!point && (c === "terminals" || !isBlankPoint(point)) && heldCol(held_, c, point);
  const locked = (r: GridRow): GridRow => (lock && holds(r.id) ? { ...r, lock, after: undefined } : r);
  /** What a column's choice is, in a few words. */
  const says = (c: PCol, v: string) => choiceSays(editor.project, c, v, { plant, type: point ? ioWord(point.form) : "" });
  const read = (id: string, label: string, value: string, why: string, more: Partial<GridRow> = {}): GridRow => ({ id, category: "", label, value, editor: { kind: "read" }, why, ...more });
  /** A few short choices as buttons, more as a list. */
  const pickFrom = (list: string[], c?: PCol): GridRow["editor"] => {
    const options = list.map((v) => ({ ...opt(v, v || "None", c && says(c, v)), ...(c === "type" && v ? { tone: v.toLowerCase() } : {}) }));
    return options.length <= 6 && options.map((o) => o.label).join("").length <= 26 ? { kind: "choices", options } : { kind: "select", options };
  };
  /** A column's line: its cell's value, and what's wrong with it or still to set, as the cell's corner says it. */
  function cell(c: PCol, label: string, ed: GridRow["editor"], why: string, more: Partial<GridRow> = {}): GridRow {
    const x = cellOf(editor.project, row, c);
    const d = dots[c];
    return {
      id: c,
      category: "",
      label,
      value: c === "tag" && !plant.tag && !x.wrong ? "" : x.text,
      editor: ed,
      why,
      ...(x.wrong
        ? { check: { level: "error" as const, why: `${x.wrong.says}. What's typed is kept until it's put right` }, ...(x.wrong.meant ? { suggested: { value: x.wrong.meant, why: x.wrong.says } } : {}) }
        : d && d.level !== "later"
          ? { check: { level: d.level === "error" ? ("error" as const) : ("warning" as const), why: d.title } }
          : {}),
      ...more,
    };
  }
  const opts = (c: PCol) => optionsOf(editor.project, row, c);

  // Its device: the project's that suit it, the library's, or a new one made from it.
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  const fromLib = $derived(useLib && deviceLibrary.loaded ? offersOf(editor.project, deviceLibrary.list, "plant").filter((o) => o.lib) : []);
  const NEW = "new:";
  const LIB = "lib:";
  const diffs = $derived(deviceDiffs(plant, dev));
  const differs = $derived(diffs.length > 0);
  const deviceRow = $derived.by((): GridRow => {
    const names = opts("device");
    const options: GridOption[] = [
      ...names.map((v) => opt(v, v || "No device", v ? says("device", v) : dev ? "it keeps its points and terminals, its own to change" : undefined)),
      ...fromLib.map((o) => ({ value: `${LIB}${o.id}`, label: o.d.name, group: "From the library" })),
      { value: NEW, label: "New device…", ...(fromLib.length ? { group: "Or" } : {}) },
    ];
    const more: GridRow[] = [];
    if (dev) {
      const d = deviceAs(editor.project, dev);
      const n = editor.project.plant.filter((p) => p.device === dev.id).length;
      const its = d.has;
      more.push(read("dev.is", "It is", [its?.power === "none" ? "passive" : its?.power === "gives" ? "powered, giving power" : its?.power === "others" ? "powered by others" : "powered", its?.panel ? "in the panel" : "in the field", ...(its?.net ? ["on a network"] : [])].join(", "), "Its device's, set in the Devices window"));
      for (const c of kindColumns(d.kind, [d])) {
        const x = deviceCell(d, c, d.kind);
        if (x.unset || (x.text && x.text !== "–" && x.text !== "none")) more.push(read(`dev.${c}`, DEVICE_COL_LABELS[c], x.text || "Not set", "Its device's, set in the Devices window", x.unset ? { warn: true } : {}));
      }
      if (d.points?.length) more.push(read("dev.points", "Points", d.points.map((q) => `${q.name} ${ioWord(q.form)}`).join(", "), "Those it has. Any this plant doesn't use are offered beside its own"));
      if (d.maker || d.part) more.push(read("dev.part", "Maker · Part", [d.maker, d.part].filter(Boolean).join(" · "), "Its device's, as the bill of materials says it"));
      more.push(read("dev.used", "Used by", n === 1 ? "This one" : `${n} plant`, "Sort or filter by Device to see them together"));
    }
    return cell("device", "Device", { kind: "select", options }, dev ? "The real device it is: its points, terminals and mark come from it, and follow it as it's changed. No device lets it go, its points and terminals staying as its own" : "Pick one, and its points, terminals and mark come with it. Or skip it: a device can be given at any time", {
      ...(more.length ? { sub: more } : {}),
      ...(differs ? { check: { level: "warning", why: `Not as ${dev!.name} has it now. ${diffs.map((x) => x.says).join(". ")}. Take the device's puts it right` } } : {}),
      after: differs ? { label: "Take the device's", to: "take", title: "Its points and terminals made what its device has" } : dev ? { label: "Go to it ↗", to: "editDevice", title: `${dev.name} in the Devices window` } : { label: "New…", to: "newDevice", title: "A device made from this plant as it's set up, and given to it" },
    });
  });

  /** The plant's own lines for a column. */
  function plantRows(c: PCol): GridRow[] {
    switch (c) {
      case "system":
        return [cell("system", "System", { kind: "combo", options: [opt("", "None"), ...(editor.project.systems ?? []).map((s) => opt(s, s, says("system", s)))], placeholder: "None" }, "The system it's in. Typed, a new one is made. Its own typed again in other capitals renames it for all its plant", plant.inPanel ? { off: "In the panel, so it's listed under Panel" } : { after: { label: "Systems…", to: "systems", title: "Every system: rename one, or put them in order" } })];
      case "tag":
        return [cell("tag", "Tag", plant.tag || !nextTags.length ? { kind: "text", tag: true, placeholder: "Type it" } : { kind: "combo", options: nextTags.map((t) => opt(t)), placeholder: "Type it, or pick the next free" }, "Letters go to capitals, and a space to a hyphen")];
      case "description": {
        // Inferred reads as anything inherited does, *From its pattern*; typed over, it's set here, and Reset follows it again.
        const is = descState(editor.project, plant);
        return [
          cell("description", "Description", { kind: "text", placeholder: "What it is" }, `${stepHint(editor.project, plant).replace(/^./, (x) => x.toUpperCase())}.`, {
            ...(is === "inferred" ? { from: "its pattern" } : canFollow ? { from: "here" } : {}),
            ...(is === "to review" ? { check: { level: "warning" as const, why: "Its description taught a pattern: read it over in Patterns, then save it" } } : {}),
            ...(shapeKey(plant.tag) ? { after: { label: "Pattern…", to: "pattern", title: "The pattern its shape of tag follows, in Patterns" } } : {}),
          }),
          // A code its pattern hasn't met: asked here, once for every tag with it.
          ...gaps.map((g): GridRow => ({ id: `code:${g.place}|${g.code}`, category: "", label: `${g.code} means`, value: "", editor: { kind: "text", placeholder: `Its words, for every tag with ${g.code}` }, why: `${g.code} is new to its pattern: ${placeWords(g.place)}. Answered once, every tag with it reads so`, indent: true, check: { level: "warning", why: `What ${g.code} stands for` } })),
        ];
      }
      case "mark":
        return [cell("mark", "Mark", { kind: "combo", options: opts("mark").map((v) => opt(v)), placeholder: "None" }, "What's drawn in its box. Type letters of your own: T, RH, CO2")];
      case "power": {
        const pts = powerPointsOf(plant);
        return [
          cell("power", "Power", pickFrom(opts("power"), "power"), "By others prints POWER BY OTHERS on its view. From the panel: tick which of its points are its power"),
          ...(plant.power !== "panel"
            ? []
            : pts.length
              ? pts.map((pt): GridRow => ({ id: `fed:${pt.name}`, category: "", label: pt.name, value: plant.powerPoints?.includes(pt.name) ? "1" : "0", editor: { kind: "tick" }, why: `Fed from the panel here: ${formLabel(pt.form)}, ${pt.pins.map((t) => terminalLabel(plant, t)).join(" ")}`, indent: true }))
              : [read("fed", "Power point", "None yet", "Add one, IO type PWR, then tick it here", { indent: true, check: { level: "warning", why: "It has no power point yet: add one, IO type PWR, then tick it here" } })]),
        ];
      }
      case "drawn": {
        const text = cellOf(editor.project, row, "drawn").text;
        return [read("drawn", "Drawn", text, view ? "The sheet and column it's drawn at" : "Place puts it on a sheet: Draft, with it on the pointer", { shown: text || "Not yet", after: view ? { label: "Go to it ↗", to: "go" } : { label: "Place", to: "place" } })];
      }
      default:
        return [];
    }
  }
  /** The picked point's lines for a column. */
  function pointRows(c: PCol): GridRow[] {
    const q = point;
    switch (c) {
      case "point":
        return [cell("point", "Point", { kind: "combo", options: q && q.form !== "none" ? [] : opts("point").map((v) => opt(v)), placeholder: "Name it, or pick its IO type" }, dev?.points?.length ? `Its name. ${dev.name}'s own, picked, comes set up` : "Its name, as its view prints it over its terminals")];
      case "type":
        return [cell("type", "IO type", pickFrom(opts("type"), "type"), "What it is to the controller: a DI and an AI come from the plant, a DO and an AO go to it. COMMS is on a network")];
      case "signal": {
        if (!q || q.form === "none") return [];
        if (q.form === "comms") return [cell("signal", "Protocol", { kind: "combo", options: protocolsBy().map((v) => ({ ...opt(v, v, says("signal", v)), group: protocolGroup(v) })), placeholder: "None yet" }, "What it speaks: picked, or typed. On a network, it takes that network's where it hasn't its own")];
        const io = ioTypeOf(q.form);
        if (io === "PWR") {
          const v = VOLTAGE_FORMS.has(q.form) ? pointVoltage(editor.project, plant, q) : undefined;
          return [cell("signal", "Signal", { kind: "combo", options: opts("signal").map((x) => opt(x)), placeholder: "24 V AC in, 230 V AC out…" }, `Its voltage and which way it goes: what it needs, never what's drawn. Check holds it against what feeds it${v?.fromDevice ? `. Its voltage is its device's, ${dev?.name ?? ""}` : ""}`)];
        }
        // An output's says itself (E797): which way its terminals are, volt-free or a voltage, is what each one does. Over a
        // contact, whether the plant's own voltage is a low one (v0.9 E952).
        if (io === "DO") return [cell("signal", "Signal", q.form === "powered-in" ? { kind: "read" } : pickFrom(opts("signal"), "signal"), `The controller switches it. Its terminals say how: Input and Common, a contact across the plant's own; Signal and Return, a voltage put on them. Whether it's a relay or a triac is its module's${q.form === "powered-in" ? "" : ". Where the plant's own voltage is mains, say so: its wires are External LV"}`)];
        const out = [cell("signal", "Signal", pickFrom(opts("signal"), "signal"), io === "DI" ? "Volt-free: the plant's a contact, at the controller's own voltage. Voltage: the plant puts one out; where it's mains, say so, and its wires are External LV. Pulse: a meter's contact, each closing counted" : "How it's carried. Typed in the grid, a range or a sensor's curve is read for what it is: 0-10V, 10K3A1")];
        const kinds = q.form === "analogue-out" && q.signal ? sensorKindsFor(q.signal) : [];
        if (kinds.length > 1) out.push({ id: "sensor", category: "", label: "Powered", value: q.sensor ?? "", editor: { kind: "choices", options: kinds.map((k) => opt(k.value, k.label, k.hint)) }, why: "By its loop, or on its own supply", indent: true, ...(q.sensor ? {} : { check: { level: "warning", why: "How it's powered: by its loop, or on its own supply" } }) });
        return out;
      }
      case "network":
        // A comms point's place, as an IO point's is its channel (E724).
        return !q || commsPoint(plant) !== q ? [] : [cell("network", "Network", { kind: "select", options: ["", ...nets.map((n) => n.name)].map((v) => opt(v, v || (nets.length ? "None yet" : "No networks yet"), says("network", v))) }, "The LAN or bus it's on", { after: plant.network || wiredNet ? { label: "Go to it ↗", to: "goNetwork", title: "Its network, in Network" } : { label: "New…", to: "newNetwork", title: "A network of what it speaks, with it on it" }, ...(wiredNet ? { value: nets.find((n) => n.id === wiredNet)?.name ?? "", off: "From the drawing: its wiring puts it on it" } : {}) })];
      case "terminals":
        if (q?.form === "comms") return [cell("terminals", "Terminals", { kind: "combo", options: termSetsOf(editor.project, plant, q).map((x) => ({ value: x.text, label: x.text, says: x.says })), placeholder: "Pick the usual, or type" }, "By what it speaks: a LAN's an Ethernet port, a bus's its pair, its reference and its screen, a lead's its port. ▸ has them a row each")];
        return q && q.form !== "none" ? [cell("terminals", "Terminals", { kind: "combo", options: termSetsOf(editor.project, plant, q).map((x) => ({ value: x.text, label: x.text, says: x.says })), placeholder: "Pick the usual, or type: T1=Signal" }, "Each with what it does: T1=Signal T2=Return. ▸ has them a row each")] : [];
      case "channel": {
        if (!q || !pointType(q.form)) return [];
        const where = goesTo(q);
        const wired = q.channel ? undefined : wiredTo(editor.project, plant, q);
        const out: GridRow[] = [
          // An analogue point, and a pulse, only ever go straight to their channel (E797, ruled 19:49 and 21:59).
          ...(straightOnly(q) ? [] : [{ id: "goes", category: "", label: "Goes to", value: where, editor: { kind: "choices", options: GOES_TO.filter((g) => !(g.value === "panel" && q.channel && editor.designView === "controller")).map((g) => opt(g.value, g.value === "relay" ? "Via relay" : g.value === "panel" ? "Panel only" : "Channel", g.hint)) }, why: "Where the point's wired to" } as GridRow]),
          cell("channel", "Channel", { kind: "select", options: [opt("", "None yet"), ...channelChoices(editor.project, plant, q).map((x) => ({ value: x.text, label: x.text, group: x.group, ...(x.says ? { says: x.says } : {}) }))] }, "The controller's channel it's on: only those free that take it, the one the drawing takes it to first", where === "panel" ? { off: "It stays in the panel, so it needs no channel" } : q.channel ? {} : { after: { label: "Suggest", to: "suggest", title: "The next free channel that takes this point, and only this one. The whole panel's is in Controller" } }),
        ];
        // Drawn to a channel and not on it, or said to stay in the panel (v0.9 E890): where, and one press puts it there.
        if (wired) out.push(read("wired", "Wired", `To ${wired.text}${wired.relay ? ` via ${wired.relay}` : ""}`, "Where the drawing takes it", { indent: true, after: { label: "Put it there", to: "wired", title: `On ${wired.text}, ${wired.relay ? "via relay" : "straight to its channel"}, as it's drawn` } }));
        if (q.channel) {
          const w = wiringOf(editor.project, plant, q);
          // On the wrong one (v0.9 E927): the press that puts it right, or, where the drawing says none, *Confirm by hand*.
          const wrong = w.kind === "not" || w.kind === "held" ? wrongChannel(editor.project, plant, q, w) : undefined;
          const byHand = { label: "Confirm by hand", to: "confirm", title: "You've checked the drawing: it's wired. Kept until the wiring at either end changes" };
          const why = wrong?.said ?? (w.kind === "half" ? `Its ${w.missing}: it can't come on till that's put right` : w.kind === "unsaid" ? "Say what each terminal does, in its plant's Terminals, and it's followed to its channel" : undefined);
          out.push(read("wired", "Wired", wiringSaid(w), "Read off the drawing once it and its channel are on a sheet", {
            indent: true,
            ...(w.kind === "confirmed"
              ? { after: { label: "Take it off", to: "unconfirm", title: "Take the confirmation off: it's judged by its wiring again" } }
              : why
                ? { after: wrong?.put ? { ...putSays(wrong.put), to: "right" } : byHand, check: { level: "warning", why } }
                : {}),
          }));
        }
        return out;
      }
      default:
        return [];
    }
  }
  const termsSaid = $derived.by(() => {
    const n = plant.terminals.length;
    if (!n) return "None yet";
    const off = plant.terminals.filter((t) => !(plant.points ?? []).some((q) => q.pins.includes(t))).length;
    return `${n}${off ? `, ${off === n ? "none" : `${off} not`} on a point` : ""}`;
  });
  const POINT = new Set<PCol>(["point", "type", "signal", "terminals", "channel", "network"]);
  const rows = $derived.by((): GridRow[] => {
    const bare = terminalsWithoutId(plant).length;
    const shown = plant.hideNumbers && !bare;
    return [
      deviceRow,
      {
        id: "hideNumbers",
        category: "",
        label: "Hide terminal numbers",
        value: plant.hideNumbers ? "1" : "0",
        editor: { kind: "tick" },
        why: "Each terminal shows its name alone on the drawing, with no numbered box. Its device's answer, till you give this plant its own",
        ...(plant.hideOwn ? { from: "here" } : dev && (!!dev.hideNumbers || shown) ? { from: dev.name } : {}),
        ...(bare && !plant.hideNumbers ? { off: `${bare} of its terminals ${bare === 1 ? "has" : "have"} no name yet: with numbers hidden, a terminal shows its name alone` } : !plant.terminals.length ? { off: "It has no terminals yet" } : {}),
      },
      ...order.filter((c) => c !== "device" && !POINT.has(c)).flatMap(plantRows),
      { id: "inPanel", category: "", label: "In the panel", value: plant.inPanel ? "1" : "0", editor: { kind: "tick" }, why: "A power supply, a UPS, a battery: listed under Panel, drawn above the boundary, placed on the layout" },
      read("terms", "All its terminals", "", "Every terminal it has, a row each: its number, its name, the point it's on and what it does there. ▸ opens them", { shown: termsSaid }),
      { id: "info", category: "", label: "Information", value: plant.info ?? "", editor: { kind: "text", placeholder: "Model, rating, supply…" }, why: "Printed under its box on the drawing" },
      // Its points' tabs, over what's the picked one's.
      { id: "tabs", category: "", label: "", value: "", editor: { kind: "held", wide: true } },
      ...order.filter((c) => POINT.has(c)).flatMap(pointRows).map(locked),
    ];
  });

  const gaps = $derived.by(() => {
    const pat = plant.descByTag ? patternOf(editor.project, plant.tag) : undefined;
    return pat ? workOut(pat, plant.tag).gaps.flatMap((g) => (g.gap === "new" && g.place && g.code ? [{ place: g.place, code: g.code }] : [])) : [];
  });
  /** The next free tag of each family and ending here, its own system's first: for plant with none. */
  const nextTags = $derived.by(() => {
    if (plant.tag) return [];
    const used = new Set(editor.project.plant.map((p) => p.tag).filter(Boolean));
    const last = new Map<string, { tag: string; n: number; mine: boolean }>();
    for (const p of editor.project.plant) {
      const s = p.module || p.equipment || p.id === plant.id ? undefined : tagShape(p.tag);
      if (!s) continue;
      const k = `${s.family}|${s.letters}`;
      const was = last.get(k);
      const n = parseInt(s.number, 10);
      const mine = (!!plant.system && p.system === plant.system) || !!was?.mine;
      last.set(k, !was || n >= was.n ? { tag: p.tag, n, mine } : { ...was, mine });
    }
    return [...last.values()].map((x) => ({ tag: nextTagFree(used, x.tag) ?? "", mine: x.mine })).filter((x) => x.tag).sort((a, b) => Number(b.mine) - Number(a.mine) || natural(a.tag, b.tag)).slice(0, 14).map((x) => x.tag);
  });

  function onchange(id: string, value: string) {
    const was = point?.name;
    const go = (fn: Parameters<Editor["apply"]>[0]) => editor.apply(fn);
    const of = () => editor.project.plant.find((p) => p.id === plant.id);
    if (id.startsWith("code:")) {
      const [place, code] = id.slice(5).split("|") as [string, string];
      return void (value.trim() && go((p) => teachWord(p, shapeKey(plant.tag)!, place, code, value.trim())));
    }
    if (id.startsWith("fed:")) {
      const name = id.slice(4);
      const now = plant.powerPoints ?? [];
      return void go((p) => updatePlant(p, plant.id, { powerPoints: value === "1" ? [...now, name] : now.filter((n) => n !== name) }));
    }
    switch (id) {
      case "device":
        if (value === NEW) return void newDevice(editor, [key]);
        if (value.startsWith(LIB)) {
          const o = fromLib.find((x) => x.id === value.slice(LIB.length));
          return void (o && giveOffer(editor, [key], o, (i) => deviceLibrary.get(i)));
        }
        break;
      case "hideNumbers":
        return void go((p) => updatePlant(p, plant.id, { hideNumbers: value === "1" }));
      case "inPanel":
        return void go((p) => setPlantDesign(p, plant.id, { inPanel: value === "1" }));
      case "info":
        return void go((p) => updatePlant(p, plant.id, { info: value }));
      case "sensor":
        return void (was && go((p) => updateDesignPoint(p, plant.id, was, { [id]: value } as never)));
      case "goes":
        return void (
          was &&
          go((p) => {
            updateDesignPoint(p, plant.id, was, { goesTo: value as "channel" });
            if (value === "panel" && point?.channel) allocate(p, plant.id, was, null);
          })
        );
    }
    const old = plant.system;
    if (!go((p) => setCell(p, { ...row }, id as PCol, value))) return;
    const it = of();
    if (!it) return;
    if (id === "tag" && !plant.tag && it.tag && !it.system) {
      // The one system its family's in, where it has none.
      const fam = tagShape(it.tag)?.family;
      const sys = [...new Set(editor.project.plant.filter((p) => p.id !== it.id && p.system && tagShape(p.tag)?.family === fam).map((p) => p.system!))];
      if (fam && sys.length === 1) go((p) => setPlantDesign(p, plant.id, { system: sys[0]! }));
    }
    if (id === "system" && old && it.system !== old && !(editor.project.systems ?? []).includes(old) && old.toLowerCase() === (it.system ?? "").toLowerCase()) editor.flash(`${old} is ${it.system}, on all its plant`);
    if (id === "device") {
      const d = editor.project.devices?.find((x) => x.id === it.device);
      const off = pointsStand(it, d).astray;
      if (off.length) editor.flash(`${d!.name} has no ${off.join(" or ")}: name ${off.length === 1 ? "it" : "each"} as one of its points, or add ${off.length === 1 ? "it" : "them"} to the device`);
    }
    // The row stays its point's: one renamed, or the first one made.
    const now = id === "point" ? it.points?.find((q) => q.name.toLowerCase() === value.trim().toLowerCase())?.name : it.points?.some((q) => q.name === was) ? was : it.points?.[0]?.name;
    if (now && now !== was) editor.designPick = { plant: [it.id], point: now };
  }
  function onlink(to: string) {
    if (to === "pattern") onpattern();
    else if (to === "systems") onsystems(plant.system ?? "");
    else if (to === "newDevice") newDevice(editor, [key]);
    else if (to === "editDevice" && dev) editor.goToDevice(dev.id);
    else if (to === "take") {
      let took: TookTerminals | undefined;
      if (editor.apply((p) => void (took = takeDeviceTerminals(p, plant.id))) && took) editor.flash(tookTerminalsText(took));
    } else if (to === "wired") {
      const w = point && wiredTo(editor.project, plant, point);
      if (w && editor.apply((p) => putOnChannel(p, plant.id, point!.name, w))) editor.flash(`${plantLabel(plant)} ${point!.name} is on ${w.text}, ${wiredSays(w)}`);
    } else if (to === "right") {
      const w = point && wiringOf(editor.project, plant, point);
      const put = w && (w.kind === "not" || w.kind === "held") ? wrongChannel(editor.project, plant, point!, w).put : undefined;
      if (put) editor.apply((p) => takeChannel(p, put.plant, put.point, put));
    } else if (to === "suggest") suggestHere(editor, [{ plant: plant.id, point: point?.name }]);
    else if (to === "newNetwork") newNetworkHere(editor, [plant.id]);
    else if (to === "goNetwork") editor.goToNetwork(plant.id, wiredNet ?? plant.network ?? "");
    else if (to === "place") startPlacing(editor, plant);
    else if (to === "go" && view) editor.goTo(view.el.id);
    else if ((to === "confirm" || to === "unconfirm") && point) editor.apply((p) => confirmWiring(p, plant.id, point!.name, to === "confirm"));
  }
  const isCol = (id: string) => id === "device" || (order as string[]).includes(id);
</script>

<PropGrid
  {rows}
  plain
  at={col}
  asked={moves}
  onat={(id) => isCol(id) && onat(id as PCol)}
  {onchange}
  {onlink}
  {held}
  {under}
  {pic}
  bind:opened
  opens={(r) => (r.id === "terminals" && !!point) || r.id === "terms"}
  onreset={(id) => editor.apply((p) => (id === "description" ? followAgain(p, plant.id) : updatePlant(p, plant.id, { hideNumbers: !!dev?.hideNumbers })))}
  canReset={(r) => (r.id === "hideNumbers" ? !!plant.hideOwn : r.id === "description" && canFollow)}
  label="{plantLabel(plant)}: its set-up"
/>

{#snippet held(r: GridRow)}{#if r.id === "tabs"}<div class="tabs"><PointTabs {editor} {plant} {point} {ondelete} /></div>{/if}{/snippet}
{#snippet under(r: GridRow)}
  {#if r.id === "terminals" && point}
    <TermsGrid {editor} project={editor.project} item={plant} point={point.name} run={(fn) => editor.apply(fn)} store="point.terminals" />
    {#each roleNotices(plant, point) as m (m)}<p class="amber">{m}.</p>{/each}
  {:else if r.id === "terms"}<TermsGrid {editor} project={editor.project} item={plant} run={(fn) => editor.apply(fn)} store="plant.terminals" />{/if}
{/snippet}
{#snippet pic(r: GridRow, v: string)}{#if r.id === "mark"}<MarkPic says={v} />{/if}{/snippet}

<style>
  .amber {
    margin: 0;
    padding: 4px 8px 6px 18px;
    color: var(--warn);
  }
  /* Across the list to both its edges, as a heading is. */
  .tabs {
    margin: 0 -8px -6px -18px;
  }
</style>
