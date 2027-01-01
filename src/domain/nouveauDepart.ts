import type { MorningCheckin } from '../data/types'
import type { TabacSettings } from './tabac'
import { addDays, parseISODate, toISODate } from './dates'

/**
 * NOUVEAU DÉPART : compteurs sans tabac et sans alcool (à l'heure près),
 * paliers à débloquer et défi de 30 jours. Logique pure.
 * Les dates-heures sont locales, au format AAAA-MM-JJTHH:mm.
 */

export interface AlcoolSettings {
  /** Début de la pause alcool. */
  since: string
}

const HOUR = 3600_000

export function parseLocal(s: string): Date {
  const [d, t = '00:00'] = s.split('T')
  const [h, m] = t.split(':').map(Number)
  const date = parseISODate(d)
  date.setHours(h || 0, m || 0, 0, 0)
  return date
}

export function toLocal(d: Date): string {
  return `${toISODate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export interface Counter {
  started: boolean
  /** Temps écoulé depuis le départ, ou temps restant avant. */
  days: number
  hours: number
  totalHours: number
}

export function counter(since: Date, now: Date): Counter {
  const ms = now.getTime() - since.getTime()
  const totalHours = Math.floor(Math.abs(ms) / HOUR)
  return { started: ms >= 0, days: Math.floor(totalHours / 24), hours: totalHours % 24, totalHours }
}

/** Début de la série sans tabac : l'heure d'arrêt, ou le lendemain de la dernière cigarette notée. */
export function smokeFreeStart(s: TabacSettings, checkins: MorningCheckin[]): Date {
  const quit = parseLocal(`${s.quitDate}T${s.quitTime ?? '00:00'}`)
  let start = quit
  for (const c of checkins) {
    if (!c.cigarettes) continue
    // Le check du matin porte sur la veille : la série repart à minuit le jour du check.
    const restart = parseISODate(c.date)
    // La veille du jour J (ou le jour J avant un arrêt le soir) ne compte pas comme rechute.
    const smokedOn = addDays(c.date, -1)
    const beforeQuit = smokedOn < s.quitDate || (smokedOn === s.quitDate && (s.quitTime ?? '00:00') >= '12:00')
    if (!beforeQuit && restart > start) start = restart
  }
  return start
}

/** Début de la série sans alcool. Un verre déclaré au check fait repartir la série. */
export function soberStart(a: AlcoolSettings, checkins: MorningCheckin[]): Date {
  let start = parseLocal(a.since)
  const firstDay = a.since.slice(0, 10)
  for (const c of checkins) {
    if (!c.alcool || c.alcool === 'aucun' || addDays(c.date, -1) <= firstDay) continue
    const restart = parseISODate(c.date)
    if (restart > start) start = restart
  }
  return start
}

/** Argent économisé au prorata des heures sans tabac. */
export function savedMoney(s: TabacSettings, hours: number): number {
  return Math.round((hours / 24) * s.cigsPerDayBefore * (s.packPrice / s.cigsPerPack) * 100) / 100
}

export interface Badge {
  id: string
  emoji: string
  label: string
  done: boolean
  /** Ce qu'il reste à faire. */
  left?: string
}

export function badges(input: { smokeDays?: number; soberDays?: number; sessionsDone: number; strengthDone: number }): Badge[] {
  const days = (id: string, emoji: string, label: string, have: number | undefined, need: number): Badge => ({
    id,
    emoji,
    label,
    done: (have ?? 0) >= need,
    left: (have ?? 0) >= need ? undefined : `encore ${need - (have ?? 0)} j`,
  })
  const count = (id: string, emoji: string, label: string, have: number, need: number): Badge => ({
    id,
    emoji,
    label,
    done: have >= need,
    left: have >= need ? undefined : `encore ${need - have}`,
  })
  const out: Badge[] = []
  if (input.smokeDays != null)
    out.push(
      ...[1, 3, 7, 14, 30, 90].map((n) => days(`tabac-${n}`, '🚭', `${n} j sans tabac`, input.smokeDays, n)),
    )
  if (input.soberDays != null) out.push(...[7, 14, 30].map((n) => days(`alcool-${n}`, '💧', `${n} j sans alcool`, input.soberDays, n)))
  out.push(
    count('seance-1', '👟', 'Première séance', input.sessionsDone, 1),
    count('seance-10', '🏃', '10 séances', input.sessionsDone, 10),
    count('renfo-4', '💪', '4 renfos', input.strengthDone, 4),
  )
  return out
}

export type ChallengeDay = 'reussi' | 'rate' | 'avenir'

/** Défi 30 jours : un jour est réussi sans cigarette ni verre déclaré. */
export function challenge(start: string, today: string, checkins: MorningCheckin[], length = 30): ChallengeDay[] {
  return Array.from({ length }, (_, i) => {
    const day = addDays(start, i)
    if (day >= today) return 'avenir'
    const next = checkins.find((c) => c.date === addDays(day, 1))
    const drank = !!next?.alcool && next.alcool !== 'aucun'
    return next?.cigarettes || drank ? 'rate' : 'reussi'
  })
}
