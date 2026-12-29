/**
 * Every example's power points given their voltage (v0.9 E611, ruled 15:20: required): its device's where it says, else
 * what the point is, picked here by its plant's tag (and its point's name where a plant has more than one). A power point
 * with neither throws, so no example is left with one to set. Run once its tags are given (after Renumber).
 */
import { updateDesignPoint } from "../core/design";
import { VOLTAGE_FORMS, powerVoltage, type Project } from "../core/model";
import { pointVoltage } from "../core/voltage";

export function giveVoltages(project: Project, picks: Record<string, string> = {}): void {
  for (const it of project.plant) {
    if (it.module) continue;
    for (const q of it.points ?? []) {
      if (!VOLTAGE_FORMS.has(q.form) || q.signal) continue;
      const own = pointVoltage(project, it, q);
      const v = (own?.fromDevice ? powerVoltage(own.text) : undefined) ?? picks[`${it.tag} ${q.name}`] ?? picks[it.tag];
      if (!v) throw new Error(`${it.tag} ${q.name}: a power point with no voltage, and no device to say it`);
      updateDesignPoint(project, it.id, q.name, { signal: v });
    }
  }
}
