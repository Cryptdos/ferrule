<script lang="ts">
  import { netOf, wiredOn } from "../../core/network";
  import { jumperName, jumperOf, jumperProblem, jumperTags } from "../../core/jumpers";
  import { blockListing, findGroup, setBlockListing, setTags } from "../../core/runs";
  import { channelLabel, pointOnChannel } from "../../core/design";
  import { resolveFields } from "../../core/fields";
  import { columnOf } from "../../core/geometry";
  import { blockWays, earthConductors, fromIncomer, isFieldWire, routeOf, showsColourByDefault, showsNumberByDefault } from "../../core/wires";
  import {
    deleteElements,
    deleteSegments,
    linkContact,
    tieLamp,
    pairLinkEnds,
    setPlantViewTerminals,
    updateSection,
    deleteSections,
    deleteClouds,
    updateCloud,
    resetRoute,
    setWireKind,
    autoColourOf,
    setViewChannels,
    addWireSizeRow,
    deleteWireSizeRow,
    moveWireSizeRow,
    updateWireSizeRow,
    resetWireTexts,
    setFlip,
    setLampTestFeed,
    rotateElements,
    setConductorNumber,
    setConductorCable,
    setConductorSize,
    setConductorReleased,
    updateElement,
    takeDevice,
    setViewSpan,
    setViewMarkAt,
    followWire,
    setViewSide,
    setGroupSide,
    type ElementPatch,
    plantLabel,
    addAsset,
    updatePoint,
    conductorLabel,
    supplyTree,
    setPlantViewShows,
    newPoles,
    hasWires,
    setContactMade,
    setSelectorPole,
    addJumper,
    removeJumper,
    splitProblem,
    takeGoneOff,
    deviceKeySuits,
  } from "../../core/ops";
  import { channelItems, channelRuns, channelShown, channelsFree, controllerName, elsewhereByView, goneOn, moduleTitle, otherSection, powerTerminals, SECTION_NAMES, sectionsDrawn, wiresOnGone } from "../../core/modules";
  import { startPlacing } from "../placing";
  import { asLeft, asTyped } from "../numberbox";
  import { readImage } from "../images";
  import { parseShot, retakeShot, shotName } from "../../core/shots";
  import { retaken } from "../scene3d";
  import { stateReader } from "../../core/states3d";
  import type { Simulator } from "../sim.svelte";
  import { address, contactMade, contactMarksIn, linkPlace, contactType, isMaster, isSlave, isTimed, lampIn, masterOf, partnerOf, printedTerminal, slavesOf } from "../../core/xref";
  import PositionsGrid from "./PositionsGrid.svelte";
  import { canFlip, canRotate, contactPole, isBar, positionCode, selectorNames, selectorPoles, selectorPositions, localGeometry, paramApplies, partName, parsePlantPins, requireSymbol, textDown, viewLayout, viewLeastWidth, viewSides, viewWidth, type ViewSide } from "../../core/symbols";
  import ColourSelect from "./ColourSelect.svelte";
  import WiresProps from "./WiresProps.svelte";
  import DeviceBox from "./DeviceBox.svelte";
  import { deviceKeyOf } from "../newdevice";
  import ConductorSelect from "./ConductorSelect.svelte";
  import { changeBar, changeWireColour, wireColourToAuto } from "../colourask";
  import { displayTag, mainContactsCoilLabel } from "../../core/tags";
  import { EARTH_DIST, WIRE_SIZES, voltageBand, type ParamValue } from "../../core/model";
  import { isLitButton } from "../../core/ga";
  import { barSaid, canFeedPan, panFeeders, panFeeding, panName, panOf, panWayChoices, panWayFit, panWays, pansOf, parsePanWay, straightTo } from "../../core/pan";
  import { setPanIncomer, setPanWay } from "../../core/ops";
  import { supplyOf, wireSize } from "../../core/conductors";
  import { describeExpectation, formLabel, isInputForm, pointRef } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import FieldInput from "./FieldInput.svelte";
  import SharedProps from "./SharedProps.svelte";
  import { drivenText, partDiffers, partDriven } from "../../core/drives";
  import SheetProps from "./SheetProps.svelte";
  import MarkdownEditor from "./MarkdownEditor.svelte";

  /** `sim`, while Simulate runs: a picture of the 3D view's retaken with its parts as they are (v0.9 E275). */
  let { editor, sim = null }: { editor: Editor; sim?: Simulator | null } = $props();
  /** A picture of the 3D view being taken again (v0.9 E159). */
  let retaking = $state(false);

  const page = $derived(editor.page);
  const sel = $derived(page.elements.filter((e) => editor.selection.includes(e.id)));
  const segs = $derived(page.segments.filter((s) => editor.selection.includes(s.id)));
  const describe = (ref: [string, string]) => {
    const el = page.elements.find((e) => e.id === ref[0]);
    if (!el) return "?";
    if (el.symbol === "junction") return "junction";
    const name = el.tag || requireSymbol(el.symbol).name;
    return `${name}:${ref[1]}`;
  };
  const secs = $derived(page.sections.filter((s) => editor.selection.includes(s.id)));
  /** Parts whose terminals aren't drawn (v0.8 E151): Properties names them instead. */
  /** A push button that can't be lit (v0.9 E156, E201): it has a device, and that isn't Illuminated. */
  const notLit = (b: import("../../core/model").Element) => b.symbol === "pushbutton" && !!b.device && editor.project.devices?.find((d) => d.id === b.device)?.illuminated !== true;
  const TERMS_NAMED = new Set(["contact", "coil", "lamp", "pushbutton", "selector", "isolator", "fuse", "transformer", "socket", "plug-socket"]);
  const one = $derived(sel.length === 1 ? sel[0]! : null);
  const def = $derived(one ? requireSymbol(one.symbol) : null);

  function patch(p: ElementPatch) {
    if (!one) return;
    const id = one.id;
    editor.apply((proj) => updateElement(proj, editor.pageId, id, p));
  }
  function setParam(key: string, value: ParamValue, merge?: string) {
    if (!one) return;
    const id = one.id;
    const pageId = editor.pageId;
    // A block's or rail's colour passed on to its wires: ask whether they follow (v0.6 E4).
    if (isBar(one) && (key === "colour" || key === "dist")) return changeBar(editor, pageId, one, { [key]: value });
    // An unwired isolator given a new function takes the poles last set for it (v0.8 E369): a contactor, 2 the first time.
    if (one.symbol === "isolator" && key === "function" && !hasWires(editor.project, id))
      return editor.apply((p) => updateElement(p, pageId, id, { params: { function: value, poles: newPoles(p, String(value), id) } }));
    editor.apply((p) => updateElement(p, pageId, id, { params: { [key]: value } }), merge ? { merge } : {});
  }

  /** A selector's positions in order, each its code and name, for its table (v0.8 E363). */
  function positionHeads(el: import("../../core/model").Element): { pos: number; code: string; name: string }[] {
    return selectorNames(el).map((n) => ({ pos: n.pos, code: positionCode(selectorPositions(el), n.pos), name: n.name }));
  }

  /** Every coil in the project, for the contact link dropdown. */
  const coils = $derived(
    editor.project.pages.flatMap((pg) =>
      pg.elements.filter(isMaster).map((el) => ({
        el,
        // Labels with fields ({plant:…}) read as they print.
        label: `${displayTag(el, editor.project)}  (sheet ${pg.number}, col ${columnOf(el.pos[0])})${el.label ? " " + resolveFields(el.label, editor.project) : ""}`,
      })),
    ),
  );
  const arrows = $derived(
    editor.project.pages.flatMap((pg) =>
      pg.elements
        .filter((e) => e.symbol === "link" && e.id !== one?.id)
        .map((el) => ({ el, label: `${linkPlace(pg, el)}${el.label ? " " + resolveFields(el.label, editor.project) : ""}` })),
    ),
  );
</script>

<!-- What's shown on the plant's or module's other views, one line a view with one Go to (v0.8 E51). -->
{#snippet onOtherViews(lines: { at: { el: { id: string }; address: string }; text: string }[])}
  {#each lines as l (l.at.el.id)}
    <div class="elsewhere">
      <span>On {l.at.address}: {l.text}</span>
      <button class="link-btn" title="Go to that view" onclick={() => editor.goTo(l.at.el.id)}>Go to</button>
    </div>
  {/each}
{/snippet}

<div class="props">
  {#if one && def}
    <h3>{partName(one)}</h3>
    <div class="pos">Sheet {page.number} · column {columnOf(one.pos[0])} · ({one.pos[0]}, {one.pos[1]})</div>
    <!-- Its device, with *Go to device* (v0.8 E134): a part's own, or a plant view's plant's. None, no line. -->
    {@const devId = one.device ?? (one.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === one.params.plant)?.device : undefined)}
    {@const dev = devId ? editor.project.devices?.find((d) => d.id === devId) : undefined}
    {@const terms = TERMS_NAMED.has(one.symbol) ? localGeometry(one, "").terminals.map((t) => printedTerminal(editor.project, one, t.name) ?? t.name) : []}
    {#if terms.length}
      <!-- Not drawn on the part (v0.8 E151): what the wire list calls them. -->
      <div class="devline" title="Its terminals, as the wire list names them: they aren't drawn on the sheet">Terminals: {terms.join(" · ")}</div>
    {/if}
    {@const devKey = deviceKeyOf(editor.project, one)}
    {#if devKey}
      <!-- Picked, or made, as it's drawn (v0.9 E225), on what takes a device of its own. -->
      <DeviceBox {editor} keys={[devKey]} devices={[devId]} kind={deviceKeySuits(editor.project, devKey)?.[0] ?? ""}>
        {#snippet after()}{#if notLit(one)}<span class="quiet" title="Its device isn't ticked Illuminated, so it takes no lamp: tick it in Devices where it has one"> Not illuminated</span>{/if}{/snippet}
      </DeviceBox>
    {:else if dev}
      <div class="devline">Device: {dev.name} <button class="link" onclick={() => editor.goToDevice(dev.id)} title="Devices… on the Project tab with this device picked, to edit it">Go to device</button></div>
    {/if}
    {@const master = masterOf(editor.project, one)}
    {#if isSlave(one)}
      <label>
        <!-- A Contact can be driven by a selector or a push button as by a coil (v0.8 E363). -->
        {one.symbol === "contact" ? "Driven by" : "Driven by coil"}
        <select
          value={master?.el.id ?? ""}
          onchange={(e) => {
            const v = e.currentTarget.value || null;
            const id = one.id;
            editor.apply((p) => linkContact(p, id, v));
          }}
        >
          <option value="">Not linked</option>
          {#each coils.filter((c) => one.symbol === "contact" || c.el.symbol === "coil") as c (c.el.id)}
            <option value={c.el.id}>{c.label}</option>
          {/each}
        </select>
      </label>
      {#if master}
        <button class="link-btn" onclick={() => editor.goTo(master.el.id)}>Go to {master.el.symbol === "coil" ? "coil" : "switch"} {displayTag(master.el, editor.project)} →</button>
        {#if master.el.symbol === "selector" && one.symbol === "contact"}
          <!-- Its own row of its switch's positions table (v0.8 E363): a click makes or breaks it there. -->
          {@const made = contactMade(editor.project, one)}
          {@const cid = one.id}
          <div class="sub">Made in</div>
          <PositionsGrid
            heads={positionHeads(master.el)}
            rows={[{ label: `/${contactPole(one, false)}`, made, toggle: (pos) => editor.apply((p) => setContactMade(p, cid, made.includes(pos) ? made.filter((x) => x !== pos) : [...made, pos])) }]}
          />
        {/if}
        {#if one.symbol === "contact"}
          <!-- Its pole, as its tag says it (v0.8 E151): set by Renumber, or here by hand, and then kept. -->
          <label title="The pole of its coil's device it's on: its tag says it after a slash, and its terminals are numbered from it">
            Pole
            <input
              type="number"
              min="1"
              max="9"
              value={contactPole(one, isTimed(editor.project, one))}
              onchange={(e) => {
                const n = Math.round(Number(e.currentTarget.value));
                if (!(n >= 1 && n <= 9)) return;
                const id = one.id;
                const pageId = editor.pageId;
                editor.apply((p) => updateElement(p, pageId, id, { params: { pole: n, poleByHand: true } }));
              }}
            />
          </label>
        {/if}
      {/if}
    {/if}
    {#if one.symbol === "lamp"}
      <!-- A lamp in a push button (v0.9 E156): one part with it, its tag and its device the button's. -->
      {@const lid = one.id}
      {@const lits = editor.project.pages.flatMap((pg) => pg.elements.filter((b) => b.symbol === "pushbutton" && (b.id === master?.el.id || !lampIn(editor.project, b))).map((b) => ({ b, pg })))}
      {#if lits.length}
        <label title="It's the lamp in an illuminated push button: one part, with the button's tag and device, its terminals X1 and X2">
          Lit push button
          <select value={master?.el.id ?? ""} onchange={(e) => { const v = e.currentTarget.value || null; editor.apply((p) => tieLamp(p, lid, v)); }}>
            <option value="">A lamp of its own</option>
            <!-- One whose device isn't Illuminated is there, greyed, and says why (v0.9 E201). -->
            {#each lits as x (x.b.id)}<option value={x.b.id} disabled={notLit(x.b) && x.b.id !== master?.el.id}>{displayTag(x.b, editor.project)}  (sheet {x.pg.number}, col {columnOf(x.b.pos[0])}){x.b.label ? ` ${resolveFields(x.b.label, editor.project)}` : ""}{notLit(x.b) ? ": Not illuminated" : ""}</option>{/each}
          </select>
        </label>
      {/if}
      {#if master}<button class="link-btn" onclick={() => editor.goTo(master.el.id)}>Go to its push button {displayTag(master.el, editor.project)} →</button>{/if}
    {/if}
    {#if one.symbol === "pushbutton" && isLitButton(editor.project, one)}
      <!-- Its lamp, on a rung of its own (v0.9 E156). -->
      {@const lamp = lampIn(editor.project, one)}
      {#if lamp}<button class="link-btn" onclick={() => editor.goTo(lamp.el.id)}>Go to its lamp at {address(lamp.page, lamp.el.pos)} →</button>
      {:else}<p class="hint">Illuminated, its lamp not drawn yet: place an Indicator lamp on the rung that lights it, and pick this button as its <em>Lit push button</em>.</p>{/if}
    {/if}
    {#if def.kind(one) && !master}
      <label>
        Tag
        <!-- Generated, never typed (v0.9 E288, R3, R53): the tag Renumber gives, its letters and its sheet-column. -->
        <input
          value={one.tag}
          disabled
          title="Given by Renumber: its letters and its sheet-column. Tag fixed keeps it as it is, through Renumber and a move"
          placeholder={one.symbol === "terminal" ? "numbered by Renumber" : `${displayTag(one, editor.project)} (numbered by Renumber)`}
        />
      </label>
      <!-- A tag is fixed only where there's one (v0.8 E354: the box only ever shows what's held; Renumber numbers a part with none). -->
      <label class="check" title={one.tag ? "" : "Renumber gives it a tag first: a part with no tag is numbered by Renumber"}>
        <input type="checkbox" checked={one.params.locked === true && !!one.tag} disabled={!one.tag && one.params.locked !== true} onchange={(e) => setParam("locked", e.currentTarget.checked)} />
        Tag fixed (Renumber keeps it as it is)
      </label>
      <!-- Over the per-item lock (v0.7 E27): while the project's numbering is locked, a part can be let go. -->
      {#if editor.project.numberingLock && one.tag && one.params.locked !== true}
        <label class="check" title="Kept on it until Lock numbering is turned off">
          <input type="checkbox" checked={one.params.released === true} onchange={(e) => setParam("released", e.currentTarget.checked)} />
          Released from Lock numbering (Renumber can change it)
        </label>
      {/if}
    {/if}
    {#if isMaster(one)}
      {@const slaves = slavesOf(editor.project, one)}
      <div class="sub">Contacts ({slaves.length})</div>
      {#if slaves.length === 0}
        <p class="hint">None yet. Select a contact and pick this coil under “Driven by coil”.</p>
      {:else}
        <p class="hint">Drag the contact table on the drawing to move it; click a row, or double-click a contact, to jump.</p>
      {/if}
      {#each slaves as s (s.el.id)}
        <button class="link-btn" onclick={() => editor.goTo(s.el.id)}>
          {s.el.symbol === "contact" ? `/${contactPole(s.el, isTimed(editor.project, s.el))} ` : ""}{contactType(s.el)} {contactMarksIn(editor.project, s.el)} at {address(s.page, s.el.pos)} →
        </button>
      {/each}
    {/if}
    {#if one.symbol === "link"}
      {@const partner = partnerOf(editor.project, one)}
      <label>
        Continues at
        <select
          value={partner?.el.id ?? ""}
          onchange={(e) => {
            const v = e.currentTarget.value || null;
            const id = one.id;
            editor.apply((p) => pairLinkEnds(p, id, v));
          }}
        >
          <option value="">Not linked</option>
          {#each arrows as a (a.el.id)}
            <option value={a.el.id}>{a.label}</option>
          {/each}
        </select>
      </label>
      {#if partner}
        <button class="link-btn" onclick={() => editor.goTo(partner.el.id)}>Go to {linkPlace(partner.page, partner.el)} →</button>
      {/if}
      <!-- Quicker linking (controller.md §5): click the partner on any sheet, or, from a source,
           bare paper to carry the wire on there (A27). -->
      <div class="buttons">
        <button
          onclick={() => (editor.linking = { from: one.id, address: linkPlace(editor.page, one) })}
          title="Click the link end to link to, on any sheet; or bare paper, to carry the wire on from there to a terminal">Link…</button
        >
      </div>
      {#if one.params.source === false && partner && one.params.sameLabel !== false && partner.el.label}
        <p class="hint">Shows its source's label. Untick <em>Same label as its source</em> to give it its own.</p>
      {/if}
    {/if}
    {#if one.symbol === "text"}
      <div class="sub">Text</div>
      <MarkdownEditor
        value={one.label}
        oninput={(v) => {
          const id = one.id;
          editor.apply((p) => updateElement(p, editor.pageId, id, { label: v }), { merge: `notes:${id}` });
        }}
      />
    {:else if one.symbol === "revtable" || one.symbol === "legend" || one.symbol === "bomtable"}
      <p class="hint">
        {one.symbol === "revtable"
          ? "Lists the project's revisions: add and edit them under Project settings."
          : one.symbol === "bomtable"
            ? "Everything placed on the panel, as the bill of materials in Schedules lists it: each device by the device picked for it in Design, terminals, label plates, DIN rail and trunking. It keeps itself up to date."
            : "One of each part drawn in the project, by name. It keeps itself up to date."}
      </p>
    {:else if one.symbol === "wiresizes"}
      <!-- The supplies' rows keep themselves up to date; under them, rows added here (v0.8 E38): printed text, read by nothing. -->
      <p class="hint">Each supply's conductor is listed, kept up to date. Under them, rows of your own:</p>
      <div class="sizerows">
        {#each one.sizeRows ?? [] as row, i (i)}
          {@const id = one.id}
          <div class="sizerow">
            <input
              class="name"
              value={row.name}
              placeholder="Signals, External voltages…"
              title="What the row is"
              onchange={(e) => {
                const v = e.currentTarget.value;
                editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { name: v }));
              }}
            />
            <ColourSelect value={row.colour} onchange={(v) => editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { colour: v }))} />
            <input
              class="size"
              list="wire-sizes-rows"
              value={row.size}
              placeholder="Size"
              title="Its size (mm²), or empty where it varies"
              onchange={(e) => {
                const v = e.currentTarget.value;
                editor.apply((p) => updateWireSizeRow(p, editor.pageId, id, i, { size: v }));
              }}
            />
            <button class="icon-btn" title="Up" disabled={i === 0} onclick={() => editor.apply((p) => moveWireSizeRow(p, editor.pageId, id, i, -1))}>↑</button>
            <button class="icon-btn" title="Down" disabled={i === (one.sizeRows?.length ?? 0) - 1} onclick={() => editor.apply((p) => moveWireSizeRow(p, editor.pageId, id, i, 1))}>↓</button>
            <button class="danger icon-btn" title="Delete the row" onclick={() => editor.apply((p) => deleteWireSizeRow(p, editor.pageId, id, i))}>✕</button>
          </div>
        {/each}
        <datalist id="wire-sizes-rows">{#each WIRE_SIZES as sz (sz)}<option value={sz}></option>{/each}</datalist>
      </div>
      <div class="buttons">
        <button onclick={() => { const id = one.id; editor.apply((p) => addWireSizeRow(p, editor.pageId, id)); }}>Add row</button>
      </div>
    {:else if one.symbol === "image"}
      <!-- A picture is placed like any part; its file is chosen here (T2). -->
      {@const shown = String(one.params.asset ?? "")}
      {@const shot = shown === "@logo" ? null : parseShot(one.params.shot)}
      {#if shot}
        <!-- Taken of the 3D view (v0.9 E159): kept as it was till it's taken again. -->
        <p class="hint">The panel in 3D: {shotName(shot).toLowerCase()}. It doesn't follow the panel as that changes.</p>
        <div class="buttons"><button
          disabled={retaking}
          title={sim ? "Take it again from the same view and with its room light as it was, of the panel as it stands now and as Simulate has it. Where it is on the sheet stays" : "Take it again from the same view, of the panel as it stands now, at rest, with the room light on. Where it is on the sheet stays"}
          onclick={async () => {
            const [pg, id] = [editor.pageId, one.id];
            retaking = true;
            // While Simulate runs, its parts as they are now, and the room light the picture had (v0.9 E275).
            const run = sim;
            const asset = await retaken(editor.project, shot, run ? (blocks) => stateReader(editor.project, run.circuit, blocks)(run.state) : null);
            retaking = false;
            if (!asset) editor.flash("The picture couldn't be taken here: no panel, or no 3D");
            else if (editor.apply((p) => retakeShot(p, pg, id, asset))) editor.flash("Taken again");
          }}>{retaking ? "Taking it…" : "Retake"}</button
        ></div>
      {/if}
      <label>
        Shows
        <select
          value={shown === "@logo" ? "logo" : "picture"}
          onchange={(e) => setParam("asset", e.currentTarget.value === "logo" ? "@logo" : "")}
        >
          <option value="picture">A picture</option>
          <option value="logo">The project's logo (set under Project…)</option>
        </select>
      </label>
      {#if shown !== "@logo"}
        <label class="filepick">
          {shown && editor.project.assets?.[shown] ? `Picture: ${editor.project.assets[shown]!.name ?? "chosen"}` : "No picture chosen yet"}
          <span class="button">Choose a picture…</span>
          <input
            type="file"
            accept="image/*"
            hidden
            onchange={async (e) => {
              const f = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!f) return;
              try {
                const img = await readImage(f);
                const id = one.id;
                editor.apply((p) => updateElement(p, editor.pageId, id, { params: { asset: addAsset(p, img), shot: "" } }));
              } catch (err) {
                editor.flash((err as Error).message);
              }
            }}
          />
        </label>
      {/if}
    {:else if ["arrow", "highlight", "callout", "polygon"].includes(one.symbol)}
      <p class="hint">
        {one.symbol === "polygon" || one.symbol === "arrow"
          ? "Drag a corner's square to move it."
          : one.symbol === "highlight"
            ? "Drag the corner square to size it."
            : "Call-outs number 1, 2, 3… on each sheet as they're placed."}
      </p>
    {:else if one.symbol === "plant-view" && !one.label}
      <!-- No label of its own: the box shows the plant's tag, description and information, set in Plant. -->
    {:else if one.symbol !== "junction"}
      {#if one.symbol === "plant-view"}
        <p class="hint">Plant views no longer have their own label: what it says belongs in the plant's information (Plant) or a Text annotation. Clear it to remove it.</p>
      {/if}
      <label>
        Label
        <!-- A contactor's main contacts: the empty box shows their coil's label, which they print (v0.8 E362). -->
        <FieldInput
          {editor}
          value={one.label}
          placeholder={mainContactsCoilLabel(editor.project, one) ? `from its coil: ${mainContactsCoilLabel(editor.project, one)}` : ""}
          onchange={(v) => patch({ label: v })}
        />
      </label>
      {#if (one.symbol === "lamp" && !master) || one.symbol === "pushbutton" || one.symbol === "selector"}
        <!-- Its legend on the door (v0.8 E375): empty, it reads the label; typed, the door, a detail and the plates' export
             read this, and the schematic, schedules and cross-references keep the label. -->
        <label title="What its legend on the door reads. Empty: its label">
          Legend
          <FieldInput {editor} value={typeof one.params.legend === "string" ? one.params.legend : ""} placeholder={one.label ? `as its label: ${one.label}` : "as its label"} onchange={(v) => setParam("legend", v.trim())} />
        </label>
      {/if}
        <!-- Longer labels wrap onto more lines at this width (28); shown before there's a label, so it's found. -->
        <label>
          Label width (units, 0: one line)
          <input
            type="number"
            min="0"
            max="150"
            step="1"
            value={typeof one.params.labelWidth === "number" ? one.params.labelWidth : 0}
            onchange={(e) => setParam("labelWidth", Math.max(0, Math.min(150, Number(e.currentTarget.value) || 0)))}
          />
        </label>
    {/if}
    {#if one.symbol === "run"}
      <!-- A Networked Devices block's own settings (v0.8 E337): a row a set on it, *List each* and its *Rows* (E345). -->
      {@const found = findGroup(editor.project, String(one.params.run ?? ""))}
      {@const listing = blockListing(one)}
      {@const elId = one.id}
      {#if found}
        <div class="sub">Its sets</div>
        {#each found.group.sets as set (set.id)}
          <div class="setrow">
            <label class="check" title="A row a device on the block, a box to tick by hand as each is wired. Not on the diagram">
              <input type="checkbox" checked={listing.has(set.id)} onchange={(e) => {
                const on = e.currentTarget.checked;
                const pageId = editor.pageId;
                editor.apply((p) => setBlockListing(p, pageId, elId, set.id, on ? 0 : null));
              }} /> <span>List each <span class="settags">{setTags(set)}</span></span>
            </label>
            {#if listing.has(set.id)}
              <label class="check cols" title="How many down a column; the columns follow. Empty: twelve">
                Rows
                <input type="number" min="1" step="1" placeholder="12" value={listing.get(set.id) || ""} onchange={(e) => {
                  const n = Number(e.currentTarget.value) || 0;
                  const pageId = editor.pageId;
                  editor.apply((p) => setBlockListing(p, pageId, elId, set.id, n));
                }} />
              </label>
            {/if}
          </div>
        {/each}
        <p class="hint">What each set is, its tags and addresses, is in Design's Network view.</p>
      {/if}
    {/if}
    {#if one.symbol === "paneldata"}
      <!-- Its rows are the panel's (v0.9 E14), held once and set in the Panel window: this table shows one of the two sets. -->
      <p class="hint">Its rows are the panel's {one.params.which === "build" ? "build notes" : "data"}, set once for the panel: every table showing them follows.</p>
      <div class="buttons"><button onclick={() => (editor.open.panel = true)}>Panel… →</button></div>
    {/if}
    {#if one.symbol === "ctrlmap"}
      <label>
        Controller
        <select value={String(one.params.ctrl ?? "")} onchange={(e) => setParam("ctrl", e.currentTarget.value)}>
          <option value="">The first one</option>
          {#each editor.project.controllers ?? [] as c (c.id)}
            <option value={c.id}>{controllerName(editor.project, c)}</option>
          {/each}
        </select>
      </label>
      <p class="hint">Its modules in rail order: tag, bus address, maker, model, type and where each is drawn; spare slots dashed. It keeps up by itself.</p>
    {/if}
    {#if isBar(one)}
      <!-- Picks a supply's conductor, listed by supply (v0.6 E29): Controls: CCT. -->
      <label>
        Supply
        <!-- Each conductor with its colour's swatch (v0.8 E348): Ferrule's own list. The panel's one Earth (v0.8 E149), built in. -->
        <ConductorSelect project={editor.project} value={String(one.params.dist ?? "")} onchange={(v) => setParam("dist", v)} top={[{ value: "", label: "None (local: joins nothing, gives no number)" }, { value: EARTH_DIST, label: "Earth (E)", colour: "GnYe" }]} />
      </label>
      {#if !editor.project.supplies.length && one.params.dist !== EARTH_DIST}
        <p class="hint">The project's supplies are set up under Supplies in the top bar.</p>
      {/if}
      {#if one.symbol === "busbar"}
        {@const n = blockWays(editor.project, one)}
        <p class="hint">{n} wire{n === 1 ? "" : "s"}: needs at least {n} way{n === 1 ? "" : "s"}</p>
      {:else if one.params.dist === EARTH_DIST}
        <p class="hint">An earth rail: drawn thin and dash-dot, the earth sign by its name. Every earth symbol, earth terminal and earth block is on the Earth.</p>
      {:else}
        {@const d = editor.project.distributions.find((x) => x.id === one.params.dist)}
        {@const sup = d ? editor.project.supplies.find((x) => x.id === d.supply) : undefined}
        {@const band = sup ? voltageBand(sup) : undefined}
        <p class="hint">
          {band === "lv"
            ? `Drawn heavier: ${sup?.name} is low voltage (${sup?.voltage} V)`
            : band === "elv"
              ? `Drawn lighter: ${sup?.name} is extra-low voltage (${sup?.voltage} V)`
              : sup
                ? `Drawn as extra-low voltage: ${sup.name}'s voltage isn't set`
                : "Drawn as extra-low voltage until it's on a supply"}.
        </p>
      {/if}
    {/if}
    {#if one.symbol === "supply"}
      <!-- An Incoming supply picks a supply, as a rail does (v0.6 E29): its arrows are its conductors. -->
      <label>
        Supply
        <select value={String(one.params.supply ?? "")} onchange={(e) => setParam("supply", e.currentTarget.value)}>
          <option value="">None yet</option>
          {#each editor.project.supplies as s (s.id)}
            <option value={s.id}>{s.name}{s.voltage ? ` (${s.voltage} V)` : ""}</option>
          {/each}
        </select>
      </label>
      {#if !one.params.supply}
        <p class="hint">Pick its supply: its arrows are counted and named from the supply's conductors, and what Check and Simulate read as its voltage comes from it.</p>
      {/if}
    {/if}
    <!-- What its device sets (v0.8 E291, R46): greyed at the device's value; where it changes terminals and differs, said. -->
    {@const driven = new Map(partDriven(editor.project, one).map((x) => [x.drive.param, x]))}
    {@const differs = partDiffers(editor.project, one)}
    {#each def.params.filter((x) => !x.hidden && (typeof x.hideOff === "function" ? !x.hideOff(one) : !x.hideOff || paramApplies(x, one, editor.project))) as p (p.key)}
      {@const v = one.params[p.key] ?? p.default}
      {@const dv = driven.get(p.key)}
      {#if !paramApplies(p, one, editor.project)}
        <label class="off" title="Doesn't apply to this {def.name.toLowerCase()} as it's set">
          {p.labelFor?.(one) ?? p.label}
          <select disabled>
            <option>{p.options?.find((o) => o.value === p.fixed)?.label ?? p.fixed ?? "–"}</option>
          </select>
        </label>
      {:else if one.symbol === "lamp" && p.key === "colour" && dev?.colour}
        <!-- A lamp's device sets its colour (v0.8 E264, R46): its own is greyed, kept under it. -->
        <label class="off" title="Its device's colour, set in Devices; its own ({v}) is kept, and back if the device's is cleared or the device changed">
          {p.label}
          <select disabled>
            <option>{p.options?.find((o) => o.value === dev.colour)?.label ?? dev.colour} (its device's)</option>
          </select>
        </label>
      {:else if dv}
        {@const shown = (x: ParamValue) => p.options?.find((o) => o.value === String(x))?.label ?? drivenText(x)}
        <label class="off" title={dv.drive.terminals ? "Its device's, set in Devices: Take the device's draws the part to it" : `Its device's, set in Devices; its own (${shown(dv.own)}) is kept, and back if the device's is cleared or the device changed`}>
          {p.labelFor?.(one) ?? p.label}
          <select disabled>
            <option>{shown(dv.value)} (its device's)</option>
          </select>
        </label>
        {#if dv.drive.terminals && String(dv.value) !== String(dv.own)}
          <p class="hint differs">Drawn with {shown(dv.own)}: not as its device has it.</p>
        {/if}
      {:else if p.type === "bool"}
        <label class="check">
          <input type="checkbox" checked={v === true} onchange={(e) => setParam(p.key, e.currentTarget.checked)} />
          {p.label}
        </label>
      {:else}
        <label>
          <span>
            {p.labelFor?.(one) ?? p.label}
            {#if p.help}<span class="help" title={p.help}>?</span>{/if}
          </span>
          {#if p.type === "select"}
            <select value={String(v)} onchange={(e) => setParam(p.key, e.currentTarget.value)}>
              {#each p.optionsFor?.(one) ?? p.options ?? [] as o (o.value)}
                <option value={o.value}>{o.label}</option>
              {/each}
            </select>
          {:else if p.type === "number"}
            <input
              type="number"
              min={p.min}
              max={p.max}
              step={p.step?.(one) ?? 1}
              value={Number(v)}
              oninput={(e) => {
                // Live while scrolling or typing, where the setting can hold it (v0.9 E223); one undo step for the lot.
                const n = asTyped(e.currentTarget.value, p);
                if (n !== null) setParam(p.key, n, `${one.id}:${p.key}`);
              }}
              onchange={(e) => {
                // Left, or on Enter: put to its least or its most (v0.9 E223), and the field shows what's stored
                // (v0.8 E56: 9 on a double strip is kept as 10).
                const field = e.currentTarget;
                const n = asLeft(field.value, p);
                if (n !== null && n !== Number(one.params[p.key] ?? p.default)) setParam(p.key, n, `${one.id}:${p.key}`);
                const id = one.id;
                const el = editor.page.elements.find((x) => x.id === id) ?? one;
                setTimeout(() => (field.value = String(el.params[p.key] ?? p.default)));
              }}
            />
          {:else}
            <input value={String(v)} placeholder={p.placeholderFor?.(one) ?? p.placeholder} onchange={(e) => setParam(p.key, e.currentTarget.value)} />
          {/if}
        </label>
      {/if}
    {/each}
    {#if differs.length}
      <!-- Drawn otherwise than its device for what changes its terminals (v0.8 E291, R48): taken by hand, one undo step. -->
      <div class="buttons">
        <button onclick={() => { const id = one.id; editor.apply((p) => takeDevice(p, editor.pageId, id)); }} title="Redraw the part as its device has it: wires on terminals that stay keep their place; one on a terminal that goes is left loose">Take the device's</button>
      </div>
    {/if}
    {#if one.symbol === "selector"}
      <!-- Its positions table (v0.8 E363): a row a pole, its own and those drawn apart, a click makes or breaks it. -->
      {@const sid = one.id}
      {@const own = selectorPoles(one)}
      <div class="sub">Positions table</div>
      <PositionsGrid
        heads={positionHeads(one)}
        rows={[
          ...own.map((p, i) => ({ label: `/${i + 1}`, made: p.closed, toggle: (pos: number) => editor.apply((pr) => setSelectorPole(pr, sid, i + 1, p.closed.includes(pos) ? p.closed.filter((x) => x !== pos) : [...p.closed, pos])) })),
          ...slavesOf(editor.project, one).map((s) => {
            const made = contactMade(editor.project, s.el);
            const cid = s.el.id;
            return { label: `/${contactPole(s.el, false)}`, made, where: address(s.page, s.el.pos), go: () => editor.goTo(cid), toggle: (pos: number) => editor.apply((pr) => setContactMade(pr, cid, made.includes(pos) ? made.filter((x) => x !== pos) : [...made, pos])) };
          }),
        ]}
      />
      <p class="hint">A pole made in its rest position is drawn closed. For more, place a Contact and pick this switch under “Driven by”: it takes the next pole, wherever it's drawn.</p>
    {/if}
    {#if one.symbol === "isolator"}
      <p class="hint">
        {#if one.params.function === "contactor"}
          Worked by its coil: pick the coil under “Driven by coil”. The handle doesn't apply. Its auxiliaries can be on it, or place a Contact driven by its coil wherever it's wanted.
        {:else if one.params.function === "breaker" || one.params.function === "rcd"}
          A breaker trips and resets by hand on its own toggle, so no operator is drawn.
        {:else}
          Worked by hand. For poles that a coil works, set the function to contactor main contacts.
        {/if}
      </p>
    {/if}
    {#if one.labelAt || one.ratingAt || one.tagAt}
      <!-- Its label block or its rating was dragged clear (v0.4.x T14, v0.8 E40): both go back. -->
      <div class="buttons">
        <button onclick={() => { const id = one.id; editor.apply((p) => updateElement(p, editor.pageId, id, { labelAt: null, ratingAt: null, tagAt: null })); }}>Label back to its place</button>
      </div>
    {/if}
    {#if one.symbol === "link" && one.params.turned === true}
      <!-- Turned by hand (v0.7 E3): it no longer follows its wire until this. -->
      <div class="buttons">
        <button onclick={() => { const id = one.id; editor.apply((p) => followWire(p, editor.pageId, id)); }}>Follow the wire</button>
      </div>
    {/if}
    {#if one.symbol === "plant-view" && typeof one.params.markAt === "number"}
      <!-- Its mark slid round the outline by hand (v0.7 E6). -->
      <div class="buttons">
        <button onclick={() => { const id = one.id; editor.apply((p) => setViewMarkAt(p, editor.pageId, id, null)); }}>Mark back to its place</button>
      </div>
    {/if}
    {#if one.namesAt}
      <!-- A rail's or block's names at its ends, each dragged by itself (v0.7 E13). -->
      <div class="buttons">
        {#if one.namesAt.left}
          <button onclick={() => { const id = one.id; editor.apply((p) => updateElement(p, editor.pageId, id, { nameAt: { end: "left", at: null } })); }}>Left name back to its place</button>
        {/if}
        {#if one.namesAt.right}
          <button onclick={() => { const id = one.id; editor.apply((p) => updateElement(p, editor.pageId, id, { nameAt: { end: "right", at: null } })); }}>Right name back to its place</button>
        {/if}
      </div>
    {/if}
    {#if one.codesAt}
      <!-- A rail's colour code at each end, slid along it by itself (v0.8 E155). -->
      <div class="buttons">
        {#if one.codesAt.left !== undefined}
          <button onclick={() => { const id = one.id; editor.apply((p) => updateElement(p, editor.pageId, id, { codeAt: { end: "left", at: null } })); }}>Left colour back to its place</button>
        {/if}
        {#if one.codesAt.right !== undefined}
          <button onclick={() => { const id = one.id; editor.apply((p) => updateElement(p, editor.pageId, id, { codeAt: { end: "right", at: null } })); }}>Right colour back to its place</button>
        {/if}
      </div>
    {/if}
    {#if isMaster(one) && (typeof one.params.xrefDx === "number" || typeof one.params.xrefDy === "number")}
      <div class="buttons">
        <button
          onclick={() => {
            const id = one.id;
            editor.apply((p) => {
              const el = p.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
              if (el) {
                delete el.params.xrefDx;
                delete el.params.xrefDy;
              }
            });
          }}>Put the contact table back beside the coil</button
        >
      </div>
    {/if}
    {#if one.symbol === "plant-view"}
      {@const item = editor.project.plant.find((x) => x.id === one.params.plant)}
      {@const shown = new Set(String(one.params.show ?? "").split(",").filter(Boolean))}
      <div class="sub">{item ? (item.module ? moduleTitle(editor.project, one) : `${plantLabel(item)} ${item.description}`) : "Plant item missing"}</div>
      {#if item}
        <!-- Straight to its row in Design (v0.8 E50): plant on the Plant view, a module on the Controller view. -->
        <button
          class="goto-plant"
          title={item.module ? "Open Design's Controller view with this module picked" : "Open Design's Equipment, its Plant list, with this plant picked"}
          onclick={() => {
            editor.mode = "design";
            editor.designView = item.module ? "controller" : "equipment";
            if (!item.module) editor.equipList = "plant";
            editor.designPick = { plant: [item.id] };
          }}>{item.module ? "Go to module" : "Go to plant"}</button
        >
        <!-- Beside it, for a plant on a network (v0.9 E368): to its row on its network. -->
        {@const onNet = item.module ? undefined : netOf(item, wiredOn(editor.project))}
        {#if onNet}<button class="goto-plant" title="Open Design's Network view on its network, its row picked" onclick={() => editor.goToNetwork(item.id, onNet)}>Go to network</button>{/if}
      {/if}
      {@const gone = goneOn(one)}
      {#if gone.length && item}
        <!-- Terminals no longer on it (v0.9 E232), crossed out where they're drawn: put right here, or a wire at a time. -->
        {@const on = wiresOnGone(editor.page, one).length}
        <div class="sub">Not on it any more</div>
        <p class="hint">{gone.length === 1 ? "1 terminal is" : `${gone.length} terminals are`} crossed out: {gone.length === 1 ? "it isn't" : "they aren't"} on {plantLabel(item)} any more.{on ? ` ${on === 1 ? "1 wire is" : `${on} wires are`} still on ${gone.length === 1 ? "it" : "them"}: pick one and drag its end onto another terminal.` : ""}</p>
        <button
          title={`Take the crossed terminals off this view${on ? `, and the ${on === 1 ? "wire" : `${on} wires`} on ${gone.length === 1 ? "it" : "them"}` : ""}`}
          onclick={() => { const id = one.id; editor.apply((p) => takeGoneOff(p, editor.pageId, id)); }}>Take {gone.length === 1 ? "it" : "them"} off</button>
      {/if}
      {@const least = viewLeastWidth(one)}
      <!-- A chosen width (v0.4.x T2): its groups spread with equal gaps, so each drops straight to what it wires to.
           The box holds the width drawn, edge to edge, and starts at its least (v0.6 E6). -->
      <div class="grid">
        <label>Width (units)
          <input type="number" min={least} max="150" step="1" value={viewWidth(one)}
            onchange={(e) => { const id = one.id; const v = Number(e.currentTarget.value); editor.apply((p) => setViewSpan(p, editor.pageId, id, v > least ? v : null)); }} />
        </label>
        <button title="As wide as the usable sheet from where it stands" onclick={() => { const id = one.id; editor.apply((p) => setViewSpan(p, editor.pageId, id, "fit")); }}>Fit to sheet</button>
      </div>
      {#if !item?.module}
        <!-- The tag, description and information under the box wrap to this, as a coil's label does: wider than the box where there's room. -->
        <label title={textDown(one) ? "How far its description and information run down before wrapping into another column beside it. 0: one line each" : "The width its tag, description and information wrap to. 0: the box's width and a little more"}>
          {textDown(one) ? "Text width (units down, 0: one line each)" : "Text width (units, 0: as the box)"}
          <input
            type="number"
            min="0"
            max="150"
            step="1"
            value={typeof one.params.labelWidth === "number" ? one.params.labelWidth : 0}
            onchange={(e) => setParam("labelWidth", Math.max(0, Math.min(150, Number(e.currentTarget.value) || 0)))}
          />
        </label>
      {/if}
      <!-- Which side its terminals are on (v0.4.x T15); a module's are on its bottom edge only (v0.8 E144). -->
      {#if !item?.module}
      <label>Terminals on
        <select value={viewSides(one).view} onchange={(e) => { const id = one.id; const v = e.currentTarget.value as ViewSide; editor.apply((p) => setViewSide(p, editor.pageId, id, v)); }}>
          <option value="top">The top</option>
          <option value="bottom">The bottom</option>
          <option value="left">The left</option>
          <option value="right">The right</option>
        </select>
      </label>
      {@const groupNames = [...new Set(parsePlantPins(String(one.params.ppins ?? "")).filter((x) => String(one.params.show ?? "").split(",").includes(x.pin) && x.label).map((x) => x.label))]}
      {#if groupNames.length > 1}
        <!-- Each group of terminals on a side of its own (v0.4.x T15): power on top, control below. -->
        <div class="sub">Groups</div>
        <!-- One compact table, a row a group, plant and module views alike (v0.8 E59). -->
        {@const sd = viewSides(one)}
        <table class="groups">
          <thead><tr><th>Group</th><th>Side</th></tr></thead>
          <tbody>
            {#each groupNames as gname (gname)}
              <tr>
                <td>{gname}</td>
                <td>
                  <!-- A group faces any side (v0.8 E89, turning round E25). -->
                  <select aria-label="{gname}: side" value={sd.groups[gname] ?? sd.view} onchange={(e) => { const id = one.id; const v = e.currentTarget.value as ViewSide; editor.apply((p) => setGroupSide(p, editor.pageId, id, gname, v)); }}>
                    {#each [sd.view, ...(["top", "right", "bottom", "left"] as const).filter((x) => x !== sd.view)] as side (side)}
                      <option value={side}>{side[0]!.toUpperCase() + side.slice(1)}</option>
                    {/each}
                  </select>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      {/if}
      {/if}
      {#if item?.module}
        <!-- A module view shows a run of channels (v0.8 E94): how many, in sequence from its first; nothing to tick. -->
        <!-- A shared common a channel here relies on, drawn on another view, is named there with the channels (v0.8 E85). -->
        {@const other = elsewhereByView(editor.project, one, channelItems(item, one, (t) => terminalLabel(item, t)))}
        {@render onOtherViews(other.lines)}
        {#if item.points?.length}
          {@const free = channelsFree(editor.project, item, one)}
          {@const now = typeof one.params.count === "number" ? one.params.count : 0}
          {#if free.max || now}
          <label>
            Channels
            <select
              value={now}
              onchange={(e) => {
                const n = Number(e.currentTarget.value);
                const id = one.id;
                editor.apply((p) => setViewChannels(p, editor.pageId, id, n));
              }}
            >
              {#each Array.from({ length: Math.max(free.max, now) }, (_, i) => i + 1) as n (n)}
                <option value={n}>{n}: {channelRuns(item, Array.from({ length: n }, (_, i) => free.first + i))}</option>
              {/each}
            </select>
          </label>
          <p class="hint">In sequence from {item.points[free.first]?.name ?? "the first channel free"}; up to the next view's first channel or the module's end. What's left goes on another view, from To draw or Ctrl+D. The module keeps one tag, from its first view; points drawn on a later view are referred to with where they are, e.g. <code>A3-23:DO5 (4-10)</code>.</p>
          {/if}
        {/if}
        {@const labelled = (item.points ?? []).filter((q) => channelShown(item, q, shown))}
        {#if labelled.length}<div class="sub">Labels</div>{/if}
        {#each labelled as pt (pt.name)}
          {#if pointOnChannel(editor.project, { module: item.id, point: pt.name })}
          <label class="joblabel">
            {pt.name}
            <input value={channelLabel(editor.project, item, pt)} disabled title="It follows the point on this channel (Design → Controller)" />
          </label>
          {:else}
          <label class="joblabel">
            {pt.name}
            <input
              value={pt.label ?? ""}
              placeholder="What it does on this job"
              onchange={(e) => {
                const v = e.currentTarget.value;
                const name = pt.name;
                const pid = item.id;
                editor.apply((p) => updatePoint(p, pid, name, { label: v }));
              }}
            />
          </label>
          {/if}
        {/each}
      {:else if item}
        <!-- Plant is drawn once (v0.8 E88), a section at a time (E112): a view shows both its sections, or one. -->
        {@const hasPower = !!powerTerminals(item)}
        {@const elsewhere = sectionsDrawn(editor.project, item, one.id)}
        {@const cur = hasPower ? String(one.params.shows ?? "") || "both" : "both"}
        <label title="Which of its sections this view draws: each is drawn once, so one already on another view is greyed">
          Shows
          <select
            value={cur}
            onchange={(e) => {
              const v = e.currentTarget.value as "both" | "power" | "controls";
              const id = one.id;
              const pg = editor.pageId;
              editor.apply((p) => setPlantViewShows(p, pg, id, v));
            }}
          >
            <option value="both" disabled={hasPower && (elsewhere.has("power") || elsewhere.has("controls"))}>Power + controls</option>
            {#if hasPower}
              <option value="power" disabled={elsewhere.has("power")}>Power{elsewhere.has("power") ? `: on sheet ${elsewhere.get("power")!.page.number}` : ""}</option>
              <option value="controls" disabled={elsewhere.has("controls")}>Controls{elsewhere.has("controls") ? `: on sheet ${elsewhere.get("controls")!.page.number}` : ""}</option>
            {/if}
          </select>
        </label>
        <!-- The other section's view, one line with one Go to, as a module view's (v0.8 E120). -->
        {@const away = otherSection(editor.project, one)}
        {#if away}
          <div class="elsewhere">
            {#if away.at}
              <span>{away.other === "power" ? "Power" : "Controls"}: on {away.at.address}</span>
              <button class="link-btn" title="Go to that view" onclick={() => editor.goTo(away.at!.el.id)}>Go to</button>
            {:else}
              <span>{away.other === "power" ? "Power" : "Controls"}: not drawn yet</span>
              <!-- Placed from here as from To draw (v0.9 E221). -->
              <button class="link-btn" disabled={editor.simulating} title="Place its {SECTION_NAMES[away.other]}: click where on this sheet, or turn to another first" onclick={() => startPlacing(editor, item)}>Place…</button>
            {/if}
          </div>
        {/if}
        <p class="hint">{hasPower ? "Plant is drawn once, a section at a time: its Power (the power points ticked in Design) and its Controls, together or on views of their own." : "Plant is drawn once, with all its terminals. In Design, Power: From the panel, with its power points ticked, makes its Power a section of its own."} Its terminals are under Terminals… in Design.</p>
        {#if item.points?.length}
          <div class="sub">Points</div>
          {#each item.points as pt (pt.name)}
            {@const mine = editor.project.expectations.filter((x) => x.point === pointRef(item.id, pt.name))}
            <div class="point">
              <strong>{pt.name}</strong> · {formLabel(pt.form)} · {pt.pins.map((t) => terminalLabel(item, t)).join(" ")}
              {#each mine as x (x.id)}<div class="hint">{describeExpectation(editor.project, x)}</div>{/each}
              {#if isInputForm(pt.form) && !mine.length}<div class="hint">No expectation (Expectations…)</div>{/if}
            </div>
          {/each}
        {/if}
      {/if}
    {/if}
    {#if (one.symbol === "isolator" || one.symbol === "fuse" || one.symbol === "terminal") && pansOf(editor.project).length}
      <!-- A pan assembly's way, set here (v0.9 E277, in place of where it stands in Panel, E153): offered only to what's
           wired straight to a pan's lines, its free ways on those lines; Panel follows. The bar and the hole its neutral and
           earth go in (E185). What switches a supply onto a pan's lines is marked its incomer, here too. -->
      {@const fed = panFeeding(editor.project, one)}
      {@const mine = parsePanWay(one.params.panWay)}
      {#if (fed && !canFeedPan(editor.project, one)) || mine}
        {@const choices = panWayChoices(editor.project, one)}
        {@const fit = panWayFit(editor.project, one)}
        <label title={fed ? `Wired straight to ${panName(fed.asm)}'s lines: its free ways on the lines it's wired from. Panel puts it there, and it isn't dragged off` : "Not wired straight to a pan's lines any more: Check says so"}>
          Pan way
          <select value={one.params.panWay ?? ""} onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setPanWay(p, one.id, v || null)); }}>
            <option value="">Not set</option>
            {#if mine && !choices.some((c) => c.key === one.params.panWay)}<option value={one.params.panWay}>{panWays(editor.project).get(one.id)?.name ?? "its way"} (as it was)</option>{/if}
            {#each choices as c (c.key)}<option value={c.key}>{c.name}</option>{/each}
          </select>
        </label>
        {#if fit && "why" in fit && !mine}<p class="hint warn">No way of {panName(fit.asm)} takes it: {fit.why}.</p>
        {:else if fit && !choices.length && !mine}<p class="hint warn">Every way of {panName(fit.asm)} on its lines is taken.</p>{/if}
      {:else if canFeedPan(editor.project, one) && (typeof one.params.panIncomer === "string" || straightTo(editor.project, one, "out").some(Boolean))}
        {@const into = typeof one.params.panIncomer === "string" ? one.params.panIncomer : ""}
        {@const strip = one.symbol === "terminal" ? String(one.params.strip ?? "X1") : null}
        <label title="The device that switches a supply onto a pan's lines: Panel puts it in the pan's incomer's place, and the place's style and size follow its device. A strip's terminals are marked together, each of them">
          Pan incomer
          <select value={into} onchange={(e) => { const v = e.currentTarget.value; editor.apply((p) => setPanIncomer(p, one.id, v || null)); }}>
            <option value="">None</option>
            {#each pansOf(editor.project) as q (q.it.id)}<option value={q.it.id} disabled={q.it.id !== into && panFeeders(editor.project, q.it).some((g) => !g.some((e) => e.id === one.id || (strip !== null && e.symbol === "terminal" && String(e.params.strip ?? "X1") === strip)))}>{panName(q.it)}</option>{/each}
          </select>
        </label>
      {/if}
      {@const on = panWays(editor.project).get(one.id)}
      {#if on}<p class="hint">On {panName(on.asm)} at {on.name}. {barSaid(panOf(editor.project, on.asm), on.hole)}.</p>{/if}
    {/if}
    <div class="row">
      <span>Rotation {one.rot}°</span>
      {#if page.boundaryY !== null}<span> · {one.zone === "external" ? "Field (below boundary)" : "In panel"}</span>{/if}
    </div>
    {#if one.symbol === "terminal" && one.zone !== "external"}
      <!-- A strip split into two strips after it (v0.9 E79), named in the split's window. -->
      {@const why = splitProblem(editor.project, one.id)}
      <div class="buttons">
        <button disabled={!!why} title={why ?? "The terminals after this one, in the strip's order, go to a new strip: you name it next"} onclick={() => (editor.splitting = { after: one.id })}>Split strip after this terminal</button>
      </div>
      <!-- Its jumper (v0.9 E75): which, and taken off here. -->
      {@const jmp = jumperOf(editor.project, one.id)}
      {#if jmp}
        <div class="row jumper">
          <span>On a jumper: {jumperName(jmp)}: {jumperTags(editor.project, jmp.terminals)}</span>
          <button onclick={() => editor.apply((p) => removeJumper(p, jmp.id))} title="Take the jumper off its terminals, on every sheet and the strip">Take off jumper</button>
        </div>
      {/if}
    {/if}
  {:else if secs.length === 1 && sel.length === 0 && segs.length === 0}
    {@const sec = secs[0]!}
    <h3>Section box</h3>
    <label>
      Label
      <FieldInput
        {editor}
        value={sec.label}
        placeholder="e.g. MAIN INCOMING SECTION"
        onchange={(v) => {
          const id = sec.id;
          editor.apply((p) => updateSection(p, editor.pageId, id, { label: v }));
        }}
      />
    </label>
    <div class="pos">Columns {columnOf(sec.rect[0])}–{columnOf(sec.rect[0] + sec.rect[2] - 1)}</div>
    <p class="hint">Drag the label to move it. Drag an edge or a corner to resize just that side.</p>
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const id = sec.id;
          editor.apply((p) => deleteSections(p, editor.pageId, [id]));
          editor.selection = [];
        }}>Delete</button
      >
    </div>
  {:else if segs.length === 1 && sel.length === 0}
    {@const seg = segs[0]!}
    {@const cond = editor.project.conductors.find((c) => c.id === seg.conductor)}
    <h3>Wire</h3>
    <div class="pos">{describe(seg.from)} → {describe(seg.to)}</div>
    {#if cond}
      <label>
        Wire number
        <input
          value={cond.number}
          placeholder={cond.locked ? "no number (locked)" : "set by Renumber"}
          onchange={(e) => {
            const v = e.currentTarget.value;
            const id = cond.id;
            editor.apply((p) => setConductorNumber(p, id, v, true));
          }}
        />
      </label>
      <label class="check">
        <input
          type="checkbox"
          checked={cond.locked === true}
          onchange={(e) => {
            const locked = e.currentTarget.checked;
            const id = cond.id;
            const n = cond.number;
            editor.apply((p) => setConductorNumber(p, id, n, locked));
          }}
        />
        Lock number (Renumber keeps it)
      </label>
      {#if editor.project.numberingLock && cond.number && !cond.locked}
        <label class="check" title="Kept on it until Lock numbering is turned off">
          <input
            type="checkbox"
            checked={cond.released === true}
            onchange={(e) => {
              const v = e.currentTarget.checked;
              const id = cond.id;
              editor.apply((p) => setConductorReleased(p, id, v));
            }}
          />
          Released from Lock numbering (Renumber can change it)
        </label>
      {/if}
      <!-- The whole wire's (v0.6 E48): printed beside its label, and listed in Schedules as a cable. -->
      <label>
        Cable
        <input
          value={cond.cable ?? ""}
          placeholder="e.g. Cat6, USB"
          onchange={(e) => {
            const v = e.currentTarget.value;
            const id = cond.id;
            editor.apply((p) => setConductorCable(p, id, v));
          }}
        />
      </label>
      <!-- The whole wire's (v0.7 E33): its supply's unless given its own, which prints at the end of its label. -->
      {@const sz = wireSize(editor.project, cond)}
      {@const fromSupply = supplyOf(editor.project, cond)?.size ?? ""}
      <label title="Set only where it differs from its supply's: it then prints at the end of its label">
        Size (mm²)
        <input
          list="wire-sizes-props"
          value={cond.size ?? ""}
          placeholder={fromSupply ? `${fromSupply}, its supply's` : "None: on no supply"}
          onchange={(e) => {
            const v = e.currentTarget.value;
            const id = cond.id;
            editor.apply((p) => setConductorSize(p, id, v));
          }}
        />
        <datalist id="wire-sizes-props">{#each WIRE_SIZES as s (s)}<option value={s}></option>{/each}</datalist>
      </label>
      {#if sz.printed}<p class="hint">Its own size: printed after its colour.</p>{/if}
      {@const isField = isFieldWire(page, seg)}
      <!-- Held by this leg (v0.6 E4): *Auto*, what it's connected to gives, or set by hand (v0.8 E92). A field wire's *Auto* is none; one set by hand prints (v0.8 E90). -->
      <label>
        Core colour
        <ColourSelect
          value={isField && !seg.colourSet ? undefined : seg.colour}
          auto={autoColourOf(editor.project, editor.pageId, seg.id)}
          isAuto={!seg.colourSet}
          onauto={() => wireColourToAuto(editor, editor.pageId, [seg.id])}
          onchange={(v) => changeWireColour(editor, editor.pageId, [seg.id], v)}
        />
      </label>
      {#if isField}<p class="hint">A field wire takes no colour by itself; one set here by hand prints on its label. The panel's colour is carried through it.</p>{/if}
      <!-- Off an incoming supply it's the incoming cable, a field core with no choice (v0.8 E261). -->
      {@const incomer = fromIncomer(page, seg)}
      <label title={incomer ? "Off an incoming supply: the incoming cable, a field core. It goes into an isolator, whose outgoing wires carry the supply's number" : undefined}>
        Kind
        <select
          disabled={incomer}
          value={incomer ? "field" : seg.field === undefined ? "auto" : seg.field ? "field" : "panel"}
          onchange={(e) => {
            const v = e.currentTarget.value;
            const id = seg.id;
            editor.apply((p) => setWireKind(p, editor.pageId, [id], { field: v === "auto" ? null : v === "field" }));
          }}
        >
          <option value="auto">Automatic: {isField && seg.field === undefined ? "field" : "panel"} (by the panel boundary)</option>
          <option value="panel">Panel wiring</option>
          <option value="field">Field wire (dashed, out to plant)</option>
        </select>
      </label>
      {#if incomer}<p class="hint">Off an incoming supply: a field core, always.</p>{/if}
      <!-- Shown by the usual rules; the drafter can hide either to cut clutter. -->
      {@const earth = earthConductors(editor.project)}
      <!-- What prints with Show number left to the rules (DR-25): the tick says what's on the sheet. -->
      {@const usual = showsNumberByDefault(editor.project, page, seg.id)}
      <label class="check">
        <input
          type="checkbox"
          checked={seg.showNumber ?? usual}
          onchange={(e) => {
            const v = e.currentTarget.checked;
            const id = seg.id;
            // Back to the usual rule when it matches it.
            editor.apply((p) => setWireKind(p, editor.pageId, [id], { showNumber: v === usual ? null : v }));
          }}
        />
        Show number{isField
          ? " (field wires don't, usually)"
          : earth.has(seg.conductor)
            ? " (earth wires don't, usually)"
            : !usual && seg.showNumber === undefined
              ? " (printed once per sheet, on its longest run)"
              : ""}
      </label>
      <!-- How its number and colour read beside an upright run (v0.8 E238, E239): one setting for both. -->
      <label>
        Number
        <select
          value={seg.numberWay ?? "auto"}
          title="Beside an upright run: Auto is on its left where there's room, else along the wire; Across and Along stay as set. The colour always reads across, on the right"
          onchange={(e) => {
            const v = e.currentTarget.value;
            const id = seg.id;
            editor.apply((p) => setWireKind(p, editor.pageId, [id], { numberWay: v === "auto" ? null : (v as "across" | "along") }));
          }}
        >
          <option value="auto">Auto</option>
          <option value="across">Across</option>
          <option value="along">Along</option>
        </select>
      </label>
      {#if seg.colour && (!isField || seg.colourSet)}
        <!-- A field wire prints a colour set by hand (v0.8 E90), as a panel wire prints its own. -->
        {@const usualColour = showsColourByDefault(editor.project, page, seg)}
        <label class="check">
          <input
            type="checkbox"
            checked={seg.showColour ?? usualColour}
            onchange={(e) => {
              const v = e.currentTarget.checked;
              const id = seg.id;
              editor.apply((p) => setWireKind(p, editor.pageId, [id], { showColour: v === usualColour ? null : v }));
            }}
          />
          Show colour
        </label>
      {/if}
      <p class="hint">
        The number prints on one side of the wire and the colour on the other: over and under a level run; left and right of an
        upright one, the number along the wire where its left has no room. The colour is this leg's, between its two ends; the
        number is the whole wire's. Conductor joins {cond.terminals.length} terminals.
      </p>
    {/if}
    <div class="row">Route: {seg.route === "manual" ? "adjusted by hand" : "automatic"}</div>
    <p class="hint">Drag a leg of the wire to move it. The ends stay on their terminals. Drag its number or its colour to slide that one along the wire.</p>
    {#if seg.labelAt !== undefined || seg.colourAt !== undefined}
      <!-- Reset puts both back (v0.8 E276): the number where it's placed, the colour beside it. -->
      <div class="buttons">
        <button onclick={() => { const id = seg.id; editor.apply((p) => resetWireTexts(p, editor.pageId, id)); }}>Number and colour back to their place</button>
      </div>
    {/if}
    <div class="buttons">
      <!-- Red (v0.9 E304, ruled 22 Dec 2026): it throws away a route drawn by hand. -->
      <button
        class="danger"
        disabled={seg.route !== "manual"}
        onclick={() => editor.apply((p) => resetRoute(p, editor.pageId, [seg.id]))}>Reset route</button
      >
      <button
        class="danger"
        onclick={() => {
          editor.apply((p) => deleteSegments(p, editor.pageId, [seg.id]));
          editor.selection = [];
        }}>Delete</button
      >
    </div>
  {:else if editor.selectedClouds.length === 1 && sel.length === 0}
    {@const cloud = editor.selectedClouds[0]!}
    {@const owner = editor.project.revisions.find((r) => r.clouds.some((c) => c.id === cloud.id))}
    <h3>Revision cloud</h3>
    <p class="hint">
      Marks what changed in a revision. The triangle carries the revision letter. Drag the triangle to move the cloud, an
      edge or corner to resize it. Only the latest revision's clouds print.
    </p>
    <label>
      Revision
      <select
        value={owner?.rev ?? ""}
        onchange={(e) => {
          const rev = e.currentTarget.value;
          const id = cloud.id;
          editor.apply((p) => updateCloud(p, id, { rev }));
        }}
      >
        {#each editor.project.revisions as r (r.rev)}<option value={r.rev}>{r.rev} {r.description}</option>{/each}
      </select>
    </label>
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const id = cloud.id;
          editor.apply((p) => deleteClouds(p, [id]));
          editor.selection = [];
        }}>Delete cloud</button
      >
    </div>
  {:else if sel.length + segs.length > 1}
    <h3>{[sel.length ? `${sel.length} part${sel.length === 1 ? "" : "s"}` : "", segs.length ? `${segs.length} wire${segs.length === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ")} selected</h3>
    <!-- Several alike given one device (v0.9 E225). -->
    {@const devKeys = sel.map((e) => deviceKeyOf(editor.project, e))}
    {@const devKinds = new Set(devKeys.map((k) => (k ? deviceKeySuits(editor.project, k)?.[0] : "")))}
    {#if sel.length > 1 && devKinds.size === 1 && !devKinds.has("")}
      <DeviceBox {editor} keys={devKeys.filter((k): k is string => !!k)} devices={sel.map((e) => (e.symbol === "plant-view" ? editor.project.plant.find((x) => x.id === e.params.plant)?.device : e.device))} kind={[...devKinds][0] ?? ""} />
    {/if}
    <!-- Several of one kind: every setting they have, as for one, (mixed) where they differ, one undo (v0.9 E311). -->
    {#if sel.length > 1 && new Set(sel.map((e) => e.symbol)).size === 1}<SharedProps {editor} {sel} />{/if}
    {@const terms = sel.filter((e) => e.symbol === "terminal")}
    {#if terms.length}
      <!-- Their strip and its identifier are among what they have in common (v0.9 E311), above; a jumper across them is
           an action, and stays here. -->
      {#if terms.length > 1}
        <!-- A jumper across them (v0.9 E75, E152): neighbours on one strip; it joins them, wired together or not. -->
        {@const jr = jumperProblem(editor.project, terms.map((t) => t.id))}
        <div class="buttons">
          <button
            disabled={"problem" in jr}
            title={"problem" in jr ? jr.problem : `A jumper across these ${terms.length} terminals, joining them as a wire would: on the sheet, the strip, the bill of materials and the build pack`}
            onclick={() => {
              const ids = terms.map((t) => t.id);
              editor.apply((p) => addJumper(p, ids));
            }}>Add jumper</button
          >
        </div>
        {#if "problem" in jr}<p class="hint">{jr.problem}</p>{/if}
      {/if}
    {/if}
    {#if segs.some((s) => s.route === "manual")}
      <div class="buttons">
        <!-- Red (v0.9 E304): it throws away routes drawn by hand. -->
        <button
          class="danger"
          onclick={() => {
            const ids = segs.map((s) => s.id);
            editor.apply((p) => resetRoute(p, editor.pageId, ids));
          }}>Reset wire routes</button
        >
      </div>
    {/if}
    {#if !sel.length}<WiresProps {editor} {segs} />{/if}
  {:else}
    <SheetProps {editor} />
  {/if}
  {#if sel.length > 0}
    <div class="buttons">
      {#if sel.some((e) => canRotate(e))}
        <button
          onclick={() => {
            const ids = sel.map((e) => e.id);
            editor.apply((p) => rotateElements(p, editor.pageId, ids));
          }}>{sel.length === 1 && sel[0]!.symbol === "text" ? (sel[0]!.rot ? "Level (R)" : "Read up the page (R)") : "Rotate (R)"}</button
        >
      {/if}
      {#if sel.every((e) => e.symbol === "plant-view" && !e.params.pmod)}
        <!-- A plant view's text (v0.8 E144): under the box, or each line up the page side by side below it; set on several
             at once. *Down* isn't offered where a view has terminals on its bottom edge. -->
        {@const downOk = sel.every((e) => { const l = viewLayout(e); return l.view !== "bottom" && !l.terms.some((t) => t.side === "bottom"); })}
        <label title="Under: tag, description and information under the box. Down: each up the page, side by side below it">Text
          <select value={sel.every((e) => textDown(e)) ? "down" : "under"} onchange={(e) => { const ids = sel.map((x) => x.id); const v = e.currentTarget.value; editor.apply((p) => { for (const id of ids) updateElement(p, editor.pageId, id, { params: { ptext: v === "down" ? "down" : "" } }); }); }}>
            <option value="under">Under</option>
            <option value="down" disabled={!downOk}>Down</option>
          </select>
        </label>
      {/if}
      {#if sel.every((e) => e.symbol === "lamp" && e.params.testPin === true)}
        <!-- A lamp's test feed (v0.8 E142): Wired, or From a rail by its conductor's name, no wire drawn; several set together. -->
        {@const feed = sel.every((e) => e.params.testRail === sel[0]!.params.testRail) ? String(sel[0]!.params.testRail ?? "") : "~"}
        <label title="Wired: a wire from its dot. From a rail: the rail's name over its stub, and no wire">Test feed
          <ConductorSelect project={editor.project} value={feed} prefix="From a rail: " top={[{ value: "", label: "Wired" }]} onchange={(v) => { const ids = sel.map((x) => x.id); if (v === "~") return; editor.apply((p) => setLampTestFeed(p, editor.pageId, ids, v || null)); }} />
        </label>
      {/if}
      {#if sel.every((e) => canFlip(e))}
        <!-- Flip: only on the parts that flip (v0.6 E5), and only the symbol turns over. -->
        <label class="check" title="Turn the symbol over: its tag, label and position names stay where they are">
          <input type="checkbox" checked={sel.every((e) => !!e.flip)} onchange={(e) => { const ids = sel.map((x) => x.id); const on = e.currentTarget.checked; editor.apply((p) => setFlip(p, editor.pageId, ids, on)); }} /> Flip
        </label>
      {/if}
    </div>
    <!-- The wires picked with them (v0.9 E228), under the parts' own boxes. -->
    {#if segs.length > 1}<WiresProps {editor} {segs} heading />{/if}
    <!-- Delete on a row of its own, as on every part (v0.8 E248): not beside a plant view's *Text*. -->
    <div class="buttons">
      <button
        class="danger"
        onclick={() => {
          const ids = sel.map((e) => e.id);
          const segIds = segs.map((s) => s.id);
          editor.apply((p) => {
            deleteSegments(p, editor.pageId, segIds);
            deleteElements(p, editor.pageId, ids);
          });
          editor.selection = [];
        }}>Delete</button
      >
    </div>
  {/if}
</div>

<style>
  /* Said quietly on a line of its own words (v0.9 E201). */
  .quiet {
    color: var(--text-3);
    font-size: 12px;
  }
  .joblabel {
    display: grid;
    grid-template-columns: 44px 1fr;
    gap: 4px;
    align-items: center;
    font-size: 12px;
    margin: 2px 0;
  }
  .point {
    font-size: 12px;
    margin-bottom: 3px;
  }
  .props {
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  h3 {
    margin: 0;
    font-size: 14px;
  }
  .pos {
    font-size: 12px;
    color: var(--text-3);
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  label.off {
    color: var(--text-3);
  }
  /* A part drawn otherwise than its device (v0.8 E291): a warning, amber. */
  .hint.differs {
    color: var(--warn);
  }
  /* Nothing in the panel may be wider than the panel. */
  .props :global(label > input:not([type="checkbox"])),
  .props :global(label > select),
  .props :global(label > textarea) {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  label.check {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  /* A Wire sizes table's own rows (v0.8 E38): name, colour and stripe, size, then up, down and delete. */
  .sizerows {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .sizerow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 4.5em auto auto auto;
    gap: 3px;
    align-items: center;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--line);
  }
  /* The name across the top; the colour pair, size and buttons under it. */
  .sizerow .name {
    grid-column: 1 / -1;
  }
  .sizerow .icon-btn {
    padding: 0 5px;
  }
  /* Shown on another view (v0.8 E51): one line a view, with Go to. */
  .elsewhere {
    display: flex;
    gap: 8px;
    align-items: baseline;
    font-size: 12px;
    color: var(--text-3);
    margin: 2px 0;
  }
  .goto-plant {
    margin: 2px 0 6px;
  }
  .row {
    font-size: 12px;
    color: var(--text-2);
  }
  .sub {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    margin-top: 4px;
  }
  .ticks {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .link-btn {
    text-align: left;
    font-size: 12px;
    padding: 3px 8px;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  .filepick .button {
    display: inline-block;
    margin-top: 3px;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    padding: 3px 10px;
    cursor: pointer;
    font-size: 13px;
    align-self: flex-start;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
    line-height: 1.5;
    margin: 0;
  }
  .help {
    display: inline-block;
    width: 14px;
    height: 14px;
    margin-left: 4px;
    border-radius: 50%;
    background: var(--picked);
    color: var(--text);
    font-size: 10px;
    line-height: 14px;
    text-align: center;
    cursor: help;
  }
  table.groups {
    border-collapse: collapse;
    font-size: 12px;
    width: 100%;
  }
  table.groups th {
    text-align: left;
    font-weight: 600;
    color: var(--text-2);
    padding: 0 4px 2px 0;
  }
  table.groups td {
    padding: 1px 4px 1px 0;
    border-top: 1px solid var(--line);
  }
  table.groups td:last-child {
    width: 1%;
  }
  table.groups select {
    font-size: 12px;
    padding: 1px 2px;
  }
  .setrow {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .setrow .cols {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .setrow .cols input {
    width: 56px;
  }
  .setrow .settags {
    color: var(--text-3);
  }
</style>
