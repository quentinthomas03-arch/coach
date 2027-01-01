import type { ISODate, MorningCheckin } from '../data/types'
import { addDays } from './dates'
import { norm } from './foodSearch'
import { analyzeNote } from './notes'
import type { FragileZone } from './routines'
import type { CigaretteLog } from './tabac'

/**
 * « DIS-LE À TON COACH » : ce que je lui signale en direct, dans la journée.
 * Lecture par boutons ou mots-clés (pas d'IA). Le check du matin du lendemain reprend
 * ces valeurs ; s'il est rempli, c'est lui qui fait foi.
 */

export type SignalKind = 'envie' | 'fume' | 'boit' | 'creve' | 'douleur' | 'sport'

export type SportType = 'Run' | 'Walk' | 'Ride' | 'WeightTraining'

export interface Signal {
  at: string
  date: ISODate
  kind: SignalKind
  /** Nombre de cigarettes ou de verres. */
  count?: number
  zone?: FragileZone
  sport?: SportType
  minutes?: number
  /** Ce qu'il faut défaire si j'annule. */
  activityId?: string
  sessionId?: string
  plannedMin?: number
}

export type Heard = Pick<Signal, 'kind' | 'count' | 'zone' | 'sport' | 'minutes'>

const NUMBERS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 }
const toCount = (w: string | undefined) => (w ? (NUMBERS[w] ?? (Number(w) || 1)) : 1)
const N = '(\\d+|un|une|deux|trois|quatre|cinq|six)'

const SPORTS: [RegExp, SportType][] = [
  [/\b(couru|courir|footing|jogging|course)\b/, 'Run'],
  [/\b(marche|balade|randonnee)\b/, 'Walk'],
  [/\b(velo|roule)\b/, 'Ride'],
  [/\b(muscu|renfo|musculation)\b/, 'WeightTraining'],
]

/** Ce que le coach comprend d'une phrase libre. */
export function hear(text: string, date: ISODate): Heard[] {
  let t = norm(text).replace(/['’]/g, ' ')
  const out: Heard[] = []

  if (/\benvie\b[^.,]*\b(fumer|clope|cigarette|cloper)/.test(t)) {
    out.push({ kind: 'envie' })
    t = t.replace(/\benvie\b[^.,]*\b(fumer|clope|cigarette|cloper)\w*/g, ' ')
  }
  // Les négations sont retirées avant de chercher : « pas fumé », « rien bu », « pas mal », « pas fatigué ».
  t = t.replace(/\b(pas|rien|jamais|plus) (du tout )?(fume|bu|picole|creve|fatigue|epuise|mal)\w*/g, ' ')

  const smoked = t.match(new RegExp(`\\b(?:fume|grille|crame)\\b(?: ${N})?`))
  if (smoked) out.push({ kind: 'fume', count: toCount(smoked[1]) })

  const drinks = t.match(new RegExp(`\\b${N} (?:bieres?|pintes?|coupes?|verres? de (?:vin|rouge|blanc|rose|champagne)|verres? d alcool)`))
  const drank = /\b(bu|picole)\b/.test(t) && !/\b(bu|picole) (\w+ )?(\w+ )?(d )?(eau|cafes?|the|tisanes?|jus)\b/.test(t)
  if (drinks || drank) out.push({ kind: 'boit', count: toCount(drinks?.[1]) })

  const duration = t.match(/\b(\d+) ?(min|mn|minutes|h)\b/)
  const sport = SPORTS.find(([re]) => re.test(t))
  if (duration && sport) out.push({ kind: 'sport', sport: sport[1], minutes: Number(duration[1]) * (duration[2] === 'h' ? 60 : 1) })

  for (const i of analyzeNote({ date, text: t, at: '' })) {
    if (i.kind === 'douleur') out.push({ kind: 'douleur', zone: i.zone })
    if (i.kind === 'fatigue') out.push({ kind: 'creve' })
  }
  return out
}

const sum = (list: Signal[], kind: SignalKind) => list.filter((s) => s.kind === kind).reduce((n, s) => n + (s.count ?? 1), 0)

export const drinksLevel = (n: number): MorningCheckin['alcool'] => (n <= 0 ? undefined : n <= 2 ? '1-2' : '3+')

/** Ce que j'ai signalé un jour donné, au format du check du lendemain. */
export function dayValues(signals: Signal[], date: ISODate): { cigarettes?: number; alcool?: MorningCheckin['alcool'] } {
  const day = signals.filter((s) => s.date === date)
  return { cigarettes: sum(day, 'fume') || undefined, alcool: drinksLevel(sum(day, 'boit')) }
}

/** Cigarettes par jour : le check du matin fait foi, sinon ce que j'ai signalé. */
export function cigaretteLogs(checkins: MorningCheckin[], signals: Signal[]): CigaretteLog[] {
  const logs = new Map<ISODate, number>()
  for (const s of signals) if (s.kind === 'fume') logs.set(s.date, (logs.get(s.date) ?? 0) + (s.count ?? 1))
  // Le check du matin porte sur la veille.
  for (const c of checkins) if (c.cigarettes != null) logs.set(addDays(c.date, -1), c.cigarettes)
  return [...logs].map(([date, count]) => ({ date, count }))
}

/** Les checks du matin complétés par les signaux des jours sans réponse (pour les bilans par jour). */
export function overlayCheckins(checkins: MorningCheckin[], signals: Signal[]): MorningCheckin[] {
  const byDate = new Map(checkins.map((c) => [c.date, c]))
  for (const date of new Set(signals.filter((s) => s.kind === 'fume' || s.kind === 'boit').map((s) => s.date))) {
    const next = addDays(date, 1)
    const v = dayValues(signals, date)
    const c = byDate.get(next) ?? ({ date: next, at: '' } as MorningCheckin)
    byDate.set(next, { ...c, cigarettes: c.cigarettes ?? v.cigarettes, alcool: c.alcool ?? v.alcool })
  }
  return [...byDate.values()]
}

/** La série repart au dernier signal postérieur à son début prévu. */
export function restartFrom(start: Date, signals: Signal[], kind: 'fume' | 'boit', notBefore: Date): Date {
  return signals.reduce((best, s) => {
    const at = new Date(s.at)
    return s.kind === kind && at > notBefore && at > best ? at : best
  }, start)
}
