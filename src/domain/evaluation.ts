import type { ISODate } from '../data/types'
import { daysBetween } from './dates'

/**
 * ÉVALUATION : des tests simples, faisables à la maison, pour placer le coach à ton niveau.
 *
 * - Chaque test donne une note de 1 à 5 d'après des repères indicatifs (adulte actif) :
 *   ce ne sont ni des normes médicales ni un classement, ils servent à doser les séances.
 * - La note règle le niveau de départ des exercices correspondants.
 * - Le point le plus faible devient la priorité du renfo à la carte.
 * - On refait les tests toutes les 6 semaines pour mesurer les progrès.
 */

export type Quality = 'gainage' | 'jambes' | 'fessiers' | 'mollets' | 'haut-du-corps' | 'stabilite'

export const QUALITY_LABEL: Record<Quality, string> = {
  gainage: 'Gainage',
  jambes: 'Jambes',
  fessiers: 'Fessiers',
  mollets: 'Mollets',
  'haut-du-corps': 'Haut du corps',
  stabilite: 'Équilibre',
}

export interface EvalTest {
  id: string
  name: string
  quality: Quality
  unit: 's' | 'rép.'
  how: string
  /** Seuils des notes 2, 3, 4 et 5 (en dessous du premier : note 1). */
  thresholds: [number, number, number, number]
  /** Exercices du renfo dont le niveau suit ce test. */
  exercises: string[]
}

export const EVAL_TESTS: EvalTest[] = [
  {
    id: 'planche',
    name: 'Planche',
    quality: 'gainage',
    unit: 's',
    how: 'Sur les avant-bras, corps aligné. Arrête dès que le bassin tombe ou monte.',
    thresholds: [20, 45, 75, 120],
    exercises: ['gainage-ventral', 'gainage-lateral', 'dead-bug', 'bird-dog'],
  },
  {
    id: 'chaise',
    name: 'Chaise contre le mur',
    quality: 'jambes',
    unit: 's',
    how: 'Dos au mur, cuisses à l’horizontale. Tiens le plus longtemps possible.',
    thresholds: [25, 45, 70, 100],
    exercises: ['chaise', 'squat', 'goblet-squat', 'fente-arriere', 'descente-marche'],
  },
  {
    id: 'pont',
    name: 'Pont fessier sur une jambe',
    quality: 'fessiers',
    unit: 'rép.',
    how: 'Répétitions propres sur une jambe. Note le côté le plus faible.',
    thresholds: [6, 12, 20, 30],
    exercises: ['pont-fessier', 'pont-ischios', 'kb-deadlift', 'step-up', 'clamshell'],
  },
  {
    id: 'mollets',
    name: 'Mollets sur une jambe',
    quality: 'mollets',
    unit: 'rép.',
    how: 'Monte haut sur la pointe, une main au mur, rythme régulier. Note le côté le plus faible.',
    thresholds: [10, 18, 25, 35],
    exercises: ['mollets-marche', 'mollets-sol', 'mollets-excentriques'],
  },
  {
    id: 'pompes',
    name: 'Pompes',
    quality: 'haut-du-corps',
    unit: 'rép.',
    how: 'Pompes complètes sans pause, corps gainé. Zéro est une réponse valable.',
    thresholds: [5, 12, 22, 35],
    exercises: ['pompes-inclinees'],
  },
  {
    id: 'equilibre',
    name: 'Équilibre yeux fermés',
    quality: 'stabilite',
    unit: 's',
    how: 'Sur une jambe, yeux fermés, près d’un mur. Arrête quand le pied se pose. Note le côté le plus faible.',
    thresholds: [5, 12, 25, 45],
    exercises: ['equilibre', 'short-foot'],
  },
]

export interface Evaluation {
  date: ISODate
  /** Résultat brut par test (un test peut être passé). */
  results: Record<string, number>
}

export const RETEST_DAYS = 42

export function scoreOf(test: EvalTest, value: number): 1 | 2 | 3 | 4 | 5 {
  let score = 1
  for (const t of test.thresholds) if (value >= t) score++
  return score as 1 | 2 | 3 | 4 | 5
}

export interface QualityScore {
  test: EvalTest
  value: number
  score: number
  /** Écart avec l'évaluation précédente (valeur brute). */
  delta?: number
}

export interface Profile {
  scores: QualityScore[]
  /** Note moyenne sur 5. */
  average: number
  /** Niveau de renfo conseillé (1 à 4 : le 5 se gagne à l'entraînement). */
  strengthLevel: number
  weakest: QualityScore
  strongest: QualityScore
}

export function profileFrom(current: Evaluation, previous?: Evaluation): Profile | undefined {
  const scores: QualityScore[] = EVAL_TESTS.filter((t) => current.results[t.id] != null).map((t) => {
    const value = current.results[t.id]
    const before = previous?.results[t.id]
    return { test: t, value, score: scoreOf(t, value), delta: before != null ? value - before : undefined }
  })
  if (!scores.length) return undefined
  const average = scores.reduce((a, s) => a + s.score, 0) / scores.length
  const sorted = [...scores].sort((a, b) => a.score - b.score)
  return {
    scores,
    average: Math.round(average * 10) / 10,
    strengthLevel: Math.min(4, Math.max(1, Math.round(average))),
    weakest: sorted[0],
    strongest: sorted[sorted.length - 1],
  }
}

/** Ajustement de niveau par exercice (−2 à +2 autour du niveau global). Les autres ajustements sont gardés. */
export function offsetsFrom(profile: Profile, current: Record<string, number> = {}): Record<string, number> {
  const next = { ...current }
  for (const s of profile.scores) {
    const offset = Math.max(-2, Math.min(2, s.score - profile.strengthLevel))
    for (const id of s.test.exercises) {
      if (offset === 0) delete next[id]
      else next[id] = offset
    }
  }
  return next
}

export function retestDue(last: Evaluation | undefined, today: ISODate): boolean {
  return !last || daysBetween(last.date, today) >= RETEST_DAYS
}
