import type { ISODate } from '../data/types'

/**
 * AJUSTEMENT AUTOMATIQUE DE L'ALLURE FACILE, d'après les sorties faciles réellement courues.
 *
 * - Les 3 dernières sorties faciles (depuis le dernier ajustement) vont toutes dans le même sens :
 *   trop dures (effort ≥ 6 ou FC ≥ 85 % de la FC max) → 10 s/km plus lent ;
 *   très faciles (effort ≤ 2 et FC < 70 %) → 10 s/km plus rapide.
 * - Il faut au moins une mesure (effort ou FC) par sortie. Courir plus vite que demandé
 *   ne change rien : ce serait récompenser l'erreur la plus fréquente.
 */

export interface EasyRun {
  date: ISODate
  rpe?: number
  /** FC moyenne rapportée à la FC max (0 à 1). */
  hrPct?: number
}

export const RUNS_NEEDED = 3

export function easyPaceAdjustment(runs: EasyRun[], since?: ISODate): { fb: 'trop-rapide' | 'trop-lent'; reason: string } | undefined {
  const last = runs
    .filter((r) => (!since || r.date > since) && (r.rpe != null || r.hrPct != null))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(-RUNS_NEEDED)
  if (last.length < RUNS_NEEDED) return undefined
  if (last.every((r) => (r.rpe ?? 0) >= 6 || (r.hrPct ?? 0) >= 0.85))
    return { fb: 'trop-rapide', reason: 'Tes 3 dernières sorties faciles étaient dures (effort ou cardio) : j’ai ralenti ton allure facile de 10 s/km.' }
  // « Très facile » exige les deux mesures : un seul indice ne suffit pas pour accélérer.
  if (last.every((r) => r.rpe != null && r.rpe <= 2 && r.hrPct != null && r.hrPct < 0.7))
    return { fb: 'trop-lent', reason: 'Tes 3 dernières sorties faciles étaient très faciles, cardio bas : j’ai accéléré ton allure facile de 10 s/km.' }
  return undefined
}

/** Séance de qualité (seuil, fractionné, côtes) jugée tour par tour. */
export interface QualityRun {
  date: ISODate
  judged: number
  tooSlow: number
  rpe?: number
}

/**
 * Deux séances de qualité de suite dans le même sens : majorité d'étapes sous la cible
 * (ou effort ≥ 9) → 5 s/km plus lent ; allures tenues avec un effort ≤ 5 → 5 s/km plus rapide.
 */
export function qualityAdjustment(runs: QualityRun[], since?: ISODate): { delta: 5 | -5; reason: string } | undefined {
  const last = runs.filter((r) => (!since || r.date > since) && r.judged > 0).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-2)
  if (last.length < 2) return undefined
  if (last.every((r) => r.tooSlow > r.judged / 2 || (r.rpe ?? 0) >= 9)) return { delta: 5, reason: 'Tes 2 dernières séances rapides étaient trop exigeantes : j’ai ralenti leurs allures de 5 s/km.' }
  if (last.every((r) => r.tooSlow <= r.judged * 0.2 && r.rpe != null && r.rpe <= 5)) return { delta: -5, reason: 'Tu as tenu tes 2 dernières séances rapides sans forcer : j’ai accéléré leurs allures de 5 s/km.' }
  return undefined
}
