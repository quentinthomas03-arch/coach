import type { WeekReview } from './reprise'

/**
 * PASSAGE DE 2 À 3 SORTIES.
 *
 * Proposé (jamais imposé) quand la reprise est bien engagée : au moins le niveau 4
 * (4 × 5 min), et 3 semaines de suite avec toutes les séances faites, effort
 * ressenti noté et modéré (5/10 au plus) et aucune douleur.
 */
export const THIRD_RUN_LEVEL = 4
export const THIRD_RUN_WEEKS = 3

export function suggestThirdRun(i: { runsPerWeek: number; mode: string; level: number; weeks: WeekReview[] }): boolean {
  if (i.runsPerWeek !== 2) return false
  if (i.mode === 'reprise' && i.level < THIRD_RUN_LEVEL) return false
  const last = i.weeks.slice(-THIRD_RUN_WEEKS)
  return last.length === THIRD_RUN_WEEKS && last.every((w) => w.planned >= 2 && w.done >= Math.min(w.planned, 2) && !w.pain && w.avgRpe != null && w.avgRpe <= 5)
}
