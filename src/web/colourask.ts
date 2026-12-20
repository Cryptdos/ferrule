/**
 * Changing a colour that was passed on (v0.6 E4): where connected wires set
 * by hand have the colour being changed, ask whether they go with it, *All of
 * them* or *Just this one*. Only asked when there are any: *Auto* wires follow
 * by themselves (v0.8 E92).
 */
import { connectedOfColour } from "../core/legcolours";
import type { Element, ParamValue } from "../core/model";
import { barsOn, recolourFromBars, setWireColour, updateDistribution, updateElement, wiresAlsoRecoloured } from "../core/ops";
import { barColour, colourCode } from "../core/wirecolours";
import type { Editor } from "./editor.svelte";

const question = (n: number, colour: string) => `Change the ${n} connected wire${n === 1 ? " that is" : "s that are"} ${colour} as well?`;

/** Wires' (legs') colour given back to *Auto* (v0.8 E92). */
export function wireColourToAuto(editor: Editor, pageId: string, ids: string[]): void {
  editor.apply((p) => setWireColour(p, pageId, ids, null));
}

/** Wires' (legs') colour, set by hand: one's, or several together, asked once for them all (v0.9 E228). */
export function changeWireColour(editor: Editor, pageId: string, ids: string[], colour: string): void {
  const picked = new Set(ids);
  const segs = editor.project.pages.find((p) => p.id === pageId)?.segments.filter((s) => picked.has(s.id)) ?? [];
  const to = colour.trim() ? colourCode(colour) : "";
  const changing = to ? segs.filter((s) => s.colour && s.colour !== to) : [];
  const also = new Set(changing.flatMap((s) => wiresAlsoRecoloured(editor.project, pageId, s.id)).filter((id) => !picked.has(id)));
  if (!also.size) {
    editor.apply((p) => setWireColour(p, pageId, ids, colour));
    return;
  }
  const were = [...new Set(changing.map((s) => s.colour!))];
  editor.ask = {
    text: question(also.size, were.length < 2 ? were[0]! : `${were.slice(0, -1).join(", ")} or ${were.at(-1)}`),
    answers: [
      { label: "All of them", run: () => editor.apply((p) => setWireColour(p, pageId, ids, colour, { connected: true })) },
      { label: ids.length === 1 ? "Just this one" : "Just these", run: () => editor.apply((p) => setWireColour(p, pageId, ids, colour)) },
    ],
  };
}

/** A block's or rail's colour or distribution. */
export function changeBar(editor: Editor, pageId: string, el: Element, params: Record<string, ParamValue>): void {
  const id = el.id;
  const from = barColour(editor.project, el);
  const to = barColour(editor.project, { ...el, params: { ...el.params, ...params } });
  const also = from && to && from !== to ? connectedOfColour(editor.project, { bars: [id] }, from, { only: "hand" }) : [];
  const change = () => void editor.apply((p) => updateElement(p, pageId, id, { params }));
  if (!also.length) return change();
  editor.ask = {
    text: question(also.length, from),
    answers: [
      {
        label: "All of them",
        run: () =>
          editor.apply((p) => {
            recolourFromBars(p, [id], from, to);
            updateElement(p, pageId, id, { params });
          }),
      },
      { label: "Just this one", run: change },
    ],
  };
}

/** A distribution's colour: passed to its blocks and rails that have none of their own. */
export function changeDistributionColour(editor: Editor, distId: string, colour: string): void {
  const d = editor.project.distributions.find((x) => x.id === distId);
  const from = d?.colour ?? "";
  const to = colour.trim() ? colourCode(colour) : "";
  const bars = barsOn(editor.project, distId).filter((b) => !editor.project.pages.flatMap((p) => p.elements).find((e) => e.id === b)?.params.colour);
  const also = from && to && from !== to ? connectedOfColour(editor.project, { bars }, from, { only: "hand" }) : [];
  const change = () => void editor.apply((p) => updateDistribution(p, distId, { colour }));
  if (!also.length) return change();
  editor.ask = {
    text: question(also.length, from),
    answers: [
      {
        label: "All of them",
        run: () =>
          editor.apply((p) => {
            recolourFromBars(p, bars, from, to);
            updateDistribution(p, distId, { colour });
          }),
      },
      { label: "Just this one", run: change },
    ],
  };
}
