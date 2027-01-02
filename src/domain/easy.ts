import type { Activity } from '../data/types'
import { addDays, mondayOf } from './dates'
import type { LoadEntry } from './load'

/** « Ça devient facile » : effort et allure des courses, semaine par semaine. */
export interface EasyWeek {
  start: string
  effort?: number
  /** Secondes par km. */
  pace?: number
}

export const isRun = (a: Activity) => a.type === 'Run' || a.type === 'TrailRun' || a.type === 'Treadmill'

export function easyWeeks(entries: LoadEntry[], acts: Activity[], today: string, weeks = 12): EasyWeek[] {
  const out: EasyWeek[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(mondayOf(today), -7 * i)
    const end = addDays(start, 7)
    const runs = entries.filter((e) => e.run && e.date >= start && e.date < end)
    const dist = acts.filter((a) => isRun(a) && a.date >= start && a.date < end && (a.distanceM ?? 0) > 500)
    const m = dist.reduce((a, x) => a + x.distanceM!, 0)
    const effort = runs.length ? Math.round((runs.reduce((a, r) => a + r.rpe, 0) / runs.length) * 10) / 10 : undefined
    const pace = m ? Math.round(dist.reduce((a, x) => a + x.durationSec, 0) / (m / 1000)) : undefined
    if (effort != null || pace != null) out.push({ start, effort, pace })
  }
  return out
}
