/**
 * The plate right above the isolator of a panel with a battery in it (v0.9 E913, ruled 1 Jan 2027, 09:25 and 14:52): what stays
 * live with it off, by its wires' colours. Its supply's own and what's made from it are orange, and a voltage from outside the
 * panel violet.
 */
import type { Element, GaItem, Project } from "../core/model";
import { addGaItem, getPage } from "../core/ops";

/** `over`: how far over the isolator, past its own label where that's on the plate. */
export function staysLivePlate(p: Project, layout: string, isolator: Element, over = 2): GaItem {
  const body = (getPage(p, layout).gaItems ?? []).find((it) => it.refs?.includes(isolator.id) && !it.part)!;
  const [w, h] = [112, 31];
  return addGaItem(p, layout, { kind: "label", x: body.x + body.w / 2 - w / 2, y: body.y - over - h, w, h, text: "ORANGE AND VIOLET WIRES\nSTAY LIVE WITH THIS\nISOLATOR OFF", textMm: 5, colour: "yellow", symbol: "electricity", fixing: "adhesive" });
}
