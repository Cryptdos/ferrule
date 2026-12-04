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

/** A wire's (leg's) colour given back to *Auto* (v0.8 E92). */
export function wireColourToAuto(editor: Editor, pageId: string, id: string): void {
  editor.apply((p) => setWireColour(p, pageId, [id], null));
}

/** A wire's (leg's) colour, set by hand. */
export function changeWireColour(editor: Editor, pageId: string, id: string, colour: string): void {
  const seg = editor.project.pages.find((p) => p.id === pageId)?.segments.find((s) => s.id === id);
  const to = colour.trim() ? colourCode(colour) : "";
  const also = seg?.colour && to && seg.colour !== to ? wiresAlsoRecoloured(editor.project, pageId, id) : [];
  if (!also.length) {
    editor.apply((p) => setWireColour(p, pageId, [id], colour));
    return;
  }
  editor.ask = {
    text: question(also.length, seg!.colour!),
    answers: [
      { label: "All of them", run: () => editor.apply((p) => setWireColour(p, pageId, [id], colour, { connected: true })) },
      { label: "Just this one", run: () => editor.apply((p) => setWireColour(p, pageId, [id], colour)) },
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
