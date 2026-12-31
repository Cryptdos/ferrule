/**
 * Cells on the clipboard for a spreadsheet (v0.9 E758, from 30 Dec 2026, 15:36): as text, and as a table whose cells say
 * they're text, so Excel leaves *+V=Input Enable=Common* and *1-31* as they are; pasted as text alone it makes them a
 * formula and a date. A plain number stays a number, to add up.
 */
import { cellLines } from "../core/plantgrid";
const NUMBER = /^-?(0|[1-9]\d{0,14})(\.\d+)?$/;
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\r?\n/g, "<br style='mso-data-placement:same-cell'>");
export function cellsHtml(text: string): string {
  const cell = (t: string) => `<td${t && !NUMBER.test(t) ? ` style="mso-number-format:'\\@'"` : ""}>${esc(t)}</td>`;
  return `<table>${cellLines(text, true).map((l) => `<tr>${l.map(cell).join("")}</tr>`).join("")}</table>`;
}
export function putCells(data: Pick<DataTransfer, "setData"> | null | undefined, text: string): void {
  data?.setData("text/plain", text);
  data?.setData("text/html", cellsHtml(text));
}
