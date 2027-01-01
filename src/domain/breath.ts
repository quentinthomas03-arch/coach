import type { ISODate } from '../data/types'
import { daysBetween } from './dates'

/**
 * TEST DU SOUFFLE : monter toujours le même nombre d'étages, puis chronométrer le temps
 * pour retrouver une respiration normale. Repère personnel, pas un examen médical.
 */
export interface BreathResult {
  date: ISODate
  floors: number
  climbSec: number
  recoverySec: number
}

/** Dû le dimanche, ou s'il n'y en a jamais eu / plus depuis 8 jours. */
export function breathDue(results: BreathResult[], today: ISODate): boolean {
  const last = results[results.length - 1]
  if (!last) return true
  const since = daysBetween(last.date, today)
  return since >= 8 || (since >= 2 && new Date(`${today}T12:00:00`).getDay() === 0)
}

/** Évolution depuis le premier test au même nombre d'étages (négatif = mieux). */
export function breathDelta(results: BreathResult[]): { climbSec: number; recoverySec: number } | undefined {
  const last = results[results.length - 1]
  if (!last) return undefined
  const first = results.find((r) => r.floors === last.floors)
  if (!first || first === last) return undefined
  return { climbSec: last.climbSec - first.climbSec, recoverySec: last.recoverySec - first.recoverySec }
}
