/**
 * *Tick when done* (v0.9 E252): the short list at the foot of a step's last page, of what it needs before the next one
 * starts, said as what's been done. The lines are the project's *Finishing checks* (E256), each under the steps it belongs
 * to; two are Ferrule's own, said only where they apply.
 */
import { deviceLabels, labelsEach } from "./devicelabels";
import { layoutRules, plateRect } from "./ga";
import type { Project } from "./model";
import type { PackPage } from "./buildpack";

/** How near a plate's edge trunking is to lie over the plate's own fixings, near its corners, mm. */
export const OVER_FIXINGS = 60;

/** What a page's step is, whatever pages it's over: a run of pages of the one job has its list on the last. */
const jobOf = (pg: PackPage): string => `${pg.title.replace(" (continued)", "")}|${pg.of.replace(/ \((?:part|pass) .*\)$/, "")}`;

/** Each step's last page given its list. */
export function tickWhenDone(project: Project, pages: PackPage[]): PackPage[] {
  const labelled = new Set(deviceLabels(project).map((l) => l.id));
  return pages.map((pg, i) => {
    const next = pages[i + 1];
    if (!pg.of || (next && jobOf(next) === jobOf(pg))) return pg;
    // Everything the job fits, over all its pages.
    let from = i;
    while (from > 0 && jobOf(pages[from - 1]!) === jobOf(pg)) from--;
    const job = pages.slice(from, i + 1);
    const done = doneFor(project, pg, job, (id) => labelled.has(id));
    return done.length ? { ...pg, done } : pg;
  });
}

function doneFor(project: Project, pg: PackPage, job: PackPage[], labelled: (id: string) => boolean): string[] {
  const checks = project.finishingChecks;
  const title = pg.title.replace(" (continued)", "");
  const plate = project.pages.find((p) => p.ga?.view === "backplate" && pg.of.startsWith(p.title || "Backplate"));
  if (title === "Mark out")
    // Up to then there's only pencil on the plate.
    return plate && pg.drawn && pg.drawn.lines.length + pg.drawn.outlines.length ? ["Rail, trunking and the biggest parts laid on it, before anything is drilled"] : [];
  if (title.startsWith("Drill ") || title === "Cut out") return checks.drilling;
  if (title === "Rail and trunking") {
    const trunking = job.some((q) => q.items.some((it) => it.heavy && it.kind === "trunking"));
    return [...checks.runs.filter((l) => trunking || !/trunking/i.test(l)), ...(plate && overFixings(project, plate) ? ["Trunking drilled out over the plate's fixings"] : []), ...checks.drilling];
  }
  // A step that fits parts: the label plates by their own line, the rest by the others.
  const plates = title.endsWith(": label plates");
  const ids = job.flatMap((q) => [...q.items.filter((it) => it.heavy).map((it) => it.id), ...(q.rail?.parts.filter((x) => x.here && !x.strip).map((x) => x.id) ?? [])]);
  // A rail with nothing on it but a terminal strip, which its own pages build up, has nothing held yet.
  if (pg.rail && !ids.length) return [];
  const parts = checks.parts
    .filter((l) => /label plate/i.test(l) === plates)
    .filter((l) => !/device label/i.test(l) || (!pg.strip && ids.some(labelled)))
    .map((l) => (/^device labels on$/i.test(l) ? `${l}${labelSaid(project, title.startsWith("The door: "))}` : l));
  return title === "Screwed down" ? [...checks.drilling, ...parts] : parts;
}

/** Where a device's two labels go, by *Second label* (v0.9 E253, E286, its run drawn on the layout); one on its back, on a door. */
function labelSaid(project: Project, door: boolean): string {
  if (door) return ": one on the back of each";
  if (labelsEach(project) < 2) return "";
  return layoutRules(project).secondLabel === "trunking" ? ": one on it, one on the trunking above it or to its left, as the layout shows" : ": one on it, one on the backplate above it, or on the trunking where it can't be seen there";
}

/** Whether a plate has trunking near enough its edge to lie over the studs or bolts that hold it. */
function overFixings(project: Project, plate: Project["pages"][number]): boolean {
  const { w, h } = plateRect(plate.ga!, project.panel);
  return (plate.gaItems ?? []).some((it) => it.kind === "trunking" && (it.x < OVER_FIXINGS || it.y < OVER_FIXINGS || it.x + it.w > w - OVER_FIXINGS || it.y + it.h > h - OVER_FIXINGS));
}
