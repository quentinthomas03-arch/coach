import type { Activity, MorningCheckin, PlannedSession, SessionFeedback, Wellness } from '../data/types'
import { RUN_TYPES } from './activities'
import { addDays, mondayOf } from './dates'
import type { ISODate } from '../data/types'

/** TENDANCES : ce que mes propres données disent de mes progrès et de mes habitudes. */

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

export interface EfficiencyPoint {
  weekStart: ISODate
  /** Allure (s/km) ramenée à la même fréquence cardiaque (70 % de la FC max). */
  pace: number
}

/**
 * Allure à cardio égal : sorties aérobies d'au moins 15 min (55 à 82 % de la FC max),
 * vitesse rapportée à la FC, moyenne par semaine. Une allure qui baisse = un progrès.
 * Chaleur, dénivelé et fatigue la font aussi varier : seule la tendance compte.
 */
export function efficiencyTrend(acts: Activity[], hrMax: number): EfficiencyPoint[] {
  const weeks = new Map<ISODate, number[]>()
  for (const a of acts) {
    if (!RUN_TYPES.has(a.type) || !a.distanceM || !a.avgHr || a.durationSec < 900) continue
    const pct = a.avgHr / hrMax
    if (pct < 0.55 || pct > 0.82) continue
    const w = mondayOf(a.date)
    weeks.set(w, [...(weeks.get(w) ?? []), a.distanceM / a.durationSec / a.avgHr])
  }
  return [...weeks.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([weekStart, ef]) => ({ weekStart, pace: Math.round(1000 / (mean(ef) * hrMax * 0.7)) }))
}

export interface StrengthProgress {
  name: string
  unit: 'reps' | 's'
  first: number
  last: number
  times: number
}

/** Volume par exercice (séries × répétitions ou secondes) entre la première et la dernière séance faite. */
export function strengthProgress(sessions: PlannedSession[]): StrengthProgress[] {
  const map = new Map<string, StrengthProgress>()
  for (const s of [...sessions].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    if (s.status !== 'done' || !s.strength) continue
    for (const i of s.strength.items) {
      const unit = i.sec ? 's' : 'reps'
      const total = i.sets * (i.sec ?? i.reps ?? 0)
      if (!total) continue
      const key = `${i.name}|${unit}`
      const p = map.get(key)
      if (p) {
        p.last = total
        p.times++
      } else map.set(key, { name: i.name, unit, first: total, last: total, times: 1 })
    }
  }
  return [...map.values()].sort((a, b) => b.times - a.times || a.name.localeCompare(b.name, 'fr'))
}

export interface HabitEffect {
  habit: 'sommeil' | 'alcool' | 'cigarettes'
  text: string
}

const fr = (n: number) => n.toFixed(1).replace('.', ',')

/**
 * Effort ressenti selon mes habitudes. Rien n'est affiché sous 3 séances par groupe
 * ni pour un écart de moins de 0,7 point. C'est un constat, pas une preuve de cause.
 */
export function habitEffects(feedback: SessionFeedback[], checkins: MorningCheckin[], wellness: Wellness[]): HabitEffect[] {
  const check = new Map(checkins.map((c) => [c.date, c]))
  const sleep = new Map(wellness.map((w) => [w.date, w.sleepHours]))
  const compare = (habit: HabitEffect['habit'], side: (d: ISODate) => 'avec' | 'sans' | undefined, label: string, other: string): HabitEffect[] => {
    const a = feedback.filter((f) => side(f.date) === 'avec').map((f) => f.rpe)
    const b = feedback.filter((f) => side(f.date) === 'sans').map((f) => f.rpe)
    if (a.length < 3 || b.length < 3) return []
    const gap = mean(a) - mean(b)
    if (Math.abs(gap) < 0.7) return []
    return [{ habit, text: `${label}, tes séances te paraissent ${gap > 0 ? 'plus dures' : 'plus faciles'} : ${fr(mean(a))}/10 contre ${fr(mean(b))} ${other}.` }]
  }
  return [
    ...compare('sommeil', (d) => { const h = sleep.get(d); return h == null ? undefined : h < 6.5 ? 'avec' : h >= 7 ? 'sans' : undefined }, 'Après une nuit courte', 'après 7 h et plus'),
    ...compare('alcool', (d) => { const v = check.get(d)?.alcool; return v == null ? undefined : v === 'aucun' ? 'sans' : 'avec' }, 'Au lendemain d’un verre', 'sans alcool la veille'),
    ...compare('cigarettes', (d) => { const n = check.get(d)?.cigarettes; return n == null ? undefined : n > 0 ? 'avec' : 'sans' }, 'Au lendemain de cigarettes', 'sans en avoir fumé'),
  ]
}

/** Sommeil moyen de la semaine sous 6 h (au moins 4 nuits mesurées) : on ne monte pas. */
export function shortSleepWeek(wellness: Wellness[], weekStart: ISODate): boolean {
  const end = addDays(weekStart, 7)
  const nights = wellness.filter((w) => w.date >= weekStart && w.date < end && w.sleepHours != null).map((w) => w.sleepHours!)
  return nights.length >= 4 && mean(nights) < 6
}
