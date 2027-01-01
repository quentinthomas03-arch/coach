import type { Activity, PlannedSession } from '../data/types'
import { analyzeLaps } from './laps'
import { analyzeRun } from './runAnalysis'

/**
 * NOTE D'UNE SÉANCE (sur 100) : à quel point j'ai fait la séance demandée.
 *
 * - Durée (40 points) : faite par rapport au prévu. En faire trop coûte aussi.
 * - Intensité (40 points) : étapes dans la fourchette (tour par tour), sinon allure ou FC moyenne.
 * - Ressenti (20 points) : effort noté par rapport à l'effort attendu pour ce type de séance.
 * Une partie sans donnée est ignorée. Ce n'est pas une note de performance :
 * courir trop vite un footing fait baisser la note.
 */

export interface SessionScore {
  sessionId: string
  date: string
  title: string
  score: number
  parts: { label: 'Durée' | 'Intensité' | 'Ressenti'; pct: number }[]
  advice: string
}

/** Effort attendu (1-10) : [mini, maxi]. */
const EXPECTED_RPE: Record<string, [number, number]> = {
  recuperation: [1, 3],
  'marche-course': [2, 4],
  endurance: [2, 4],
  controle: [2, 4],
  'sortie-longue': [3, 5],
  seuil: [5, 7],
  fractionne: [5, 8],
  cotes: [5, 8],
  test: [7, 10],
}

const clamp = (x: number) => Math.max(0, Math.min(1, x))

export function scoreSession(s: PlannedSession, a: Activity, hrMax: number, rpe?: number): SessionScore {
  const parts: { label: 'Durée' | 'Intensité' | 'Ressenti'; pct: number; weight: number }[] = []
  let advice = ''

  const ratio = s.durationMin ? a.durationSec / 60 / s.durationMin : 1
  // Les étirements guidés ne sont souvent pas enregistrés : 85 % de la durée vaut « complet ».
  const duration = ratio >= 0.85 && ratio <= 1.15 ? 1 : ratio < 0.85 ? clamp(ratio / 0.85) : clamp(1 - (ratio - 1.15) * 2)
  parts.push({ label: 'Durée', pct: duration, weight: 40 })
  if (ratio < 0.7) advice = 'Séance écourtée : la prochaine fois, raccourcis-la avant de partir.'
  else if (ratio > 1.3) advice = 'Tu en as fait bien plus que prévu : le plan compte sur la récupération.'

  const laps = s.workout && a.laps?.length ? analyzeLaps(s.workout, a.laps) : undefined
  if (laps?.matched && laps.judged) {
    parts.push({ label: 'Intensité', pct: laps.ok / laps.judged, weight: 40 })
    if (laps.tooFast > laps.judged / 2) advice = 'Tu pars trop vite : vise le haut de la fourchette.'
    else if (laps.tooSlow > laps.judged / 2) advice = 'Allures en dessous de la cible : à revoir si ça se répète.'
  } else {
    const r = analyzeRun(a, s, hrMax)
    if (r.verdict !== 'inconnu') {
      const pct = r.verdict === 'dans-la-cible' ? 1 : r.verdict === 'trop-lent' ? 0.7 : 0.4
      parts.push({ label: 'Intensité', pct, weight: 40 })
      if (r.verdict === 'trop-vite' || r.verdict === 'trop-intense') advice = 'Trop intense pour cette séance : ralentis, tu dois pouvoir parler.'
    }
  }

  const expected = EXPECTED_RPE[s.kind]
  if (rpe != null && expected) {
    const gap = rpe < expected[0] ? expected[0] - rpe : rpe > expected[1] ? rpe - expected[1] : 0
    parts.push({ label: 'Ressenti', pct: clamp(1 - gap * 0.25), weight: 20 })
    if (!advice && rpe > expected[1] + 1) advice = 'Ressentie plus dure que prévu : soigne ton sommeil et reste facile la prochaine fois.'
  }

  const total = parts.reduce((t, p) => t + p.weight, 0)
  const score = Math.round((parts.reduce((t, p) => t + p.pct * p.weight, 0) / total) * 100)
  return {
    sessionId: s.id,
    date: a.date,
    title: s.title,
    score,
    parts: parts.map((p) => ({ label: p.label, pct: Math.round(p.pct * 100) })),
    advice: advice || (score >= 85 ? 'Séance réussie, continue comme ça.' : 'Bonne séance.'),
  }
}
