/**
 * The plate right above the isolator of a panel with a battery in it (v0.9 E913, ruled 1 Jan 2027, 09:25 and 14:52): what stays
 * live with it off, by its wires' colours: its supply's own, and a voltage's from outside the panel. A label plate like any
 * other, its two colours short codes (v0.9 E953, ruled 2 Jan 2027, 07:10: "The user can enter something like
 * {supply:d_kjdl3xw} to fill in the colour etc."), so it says what they are in *Supplies*.
 */
import type { Distribution, Element, GaItem, Project } from "../core/model";
import { addGaItem, getPage } from "../core/ops";

/** `of`, the conductor that stays live; `over`, how far over the isolator, past its own label where that's on the plate. */
export function staysLivePlate(p: Project, layout: string, isolator: Element, of: Distribution, over = 2): GaItem {
  const body = (getPage(p, layout).gaItems ?? []).find((it) => it.refs?.includes(isolator.id) && !it.part)!;
  const [w, h] = [112, 31];
  return addGaItem(p, layout, { kind: "label", x: body.x + body.w / 2 - w / 2, y: body.y - over - h, w, h, text: `{supply:${of.id}.COLOUR} AND {supply:external-elv.COLOUR} WIRES\nSTAY LIVE WITH THIS\nISOLATOR OFF`, textMm: 5, colour: "yellow", symbol: "electricity", fixing: "adhesive" });
}
