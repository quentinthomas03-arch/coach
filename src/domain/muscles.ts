import type { ISODate } from '../data/types'

/**
 * RÉCUPÉRATION MUSCULAIRE (repère simple, pas une mesure) : chaque série et chaque minute
 * de course fatiguent des muscles ; la fatigue compte en entier le jour même, moitié le
 * lendemain, plus rien ensuite.
 */
export const MUSCLES = ['Mollets', 'Cuisses', 'Ischios', 'Fessiers', 'Abdos', 'Dos', 'Haut du corps'] as const
export type Muscle = (typeof MUSCLES)[number]

const BY_EXERCISE: Record<string, Muscle[]> = {
  squat: ['Cuisses', 'Fessiers'],
  'goblet-squat': ['Cuisses', 'Fessiers'],
  'pont-fessier': ['Fessiers', 'Ischios'],
  'mollets-marche': ['Mollets'],
  'mollets-sol': ['Mollets'],
  'mollets-excentriques': ['Mollets'],
  'gainage-ventral': ['Abdos'],
  'gainage-lateral': ['Abdos'],
  'dead-bug': ['Abdos'],
  'bird-dog': ['Dos', 'Abdos'],
  'fente-arriere': ['Cuisses', 'Fessiers'],
  'step-up': ['Cuisses', 'Fessiers'],
  'descente-marche': ['Cuisses'],
  chaise: ['Cuisses'],
  equilibre: ['Mollets'],
  clamshell: ['Fessiers'],
  'pompes-inclinees': ['Haut du corps'],
  'kb-deadlift': ['Ischios', 'Fessiers', 'Dos'],
  'short-foot': ['Mollets'],
  'pont-ischios': ['Ischios', 'Fessiers'],
}

const RUN_LOAD: [Muscle, number][] = [['Mollets', 1.4], ['Cuisses', 1.1], ['Ischios', 0.9], ['Fessiers', 0.8]]
const PER_SET = 12

export interface MuscleEffort {
  date: ISODate
  /** Renfo : exercices faits avec leur nombre de séries. */
  sets?: { exerciseId: string; sets: number }[]
  runMinutes?: number
  /** Circuit au poids du corps : tout le corps. */
  circuitMinutes?: number
}

const daysBetween = (a: ISODate, b: ISODate) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

/** Pourcentage de récupération de chaque muscle (100 = frais). */
export function muscleRecovery(efforts: MuscleEffort[], today: ISODate): { muscle: Muscle; pct: number }[] {
  const fatigue = new Map<Muscle, number>(MUSCLES.map((m) => [m, 0]))
  const add = (m: Muscle, v: number) => fatigue.set(m, fatigue.get(m)! + v)
  for (const e of efforts) {
    const age = daysBetween(e.date, today)
    const weight = age === 0 ? 1 : age === 1 ? 0.5 : 0
    if (!weight) continue
    for (const s of e.sets ?? []) for (const m of BY_EXERCISE[s.exerciseId] ?? []) add(m, s.sets * PER_SET * weight)
    if (e.runMinutes) for (const [m, k] of RUN_LOAD) add(m, e.runMinutes * k * weight)
    if (e.circuitMinutes) for (const m of MUSCLES) add(m, e.circuitMinutes * 2.5 * weight)
  }
  return MUSCLES.map((muscle) => ({ muscle, pct: Math.round(100 - Math.min(100, fatigue.get(muscle)!)) }))
}
