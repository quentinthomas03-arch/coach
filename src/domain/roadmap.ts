import type { CurrentRunAbility } from './reprise'
import { MAX_REPRISE_LEVEL } from './reprise'

/** Semaines restantes jusqu'à 30 min : un niveau par semaine réussie, plus une semaine allégée sur quatre. */
export const weeksLeft = (level: number) => Math.ceil(((MAX_REPRISE_LEVEL - level + 1) * 4) / 3)

/** Résultat du test « je cours tranquillement jusqu'à 30 min » → niveau de départ. */
export function abilityFromTest(minutes: number, effort: number): CurrentRunAbility {
  if (minutes >= 30) return effort <= 5 ? 'plus-30' : '20-30'
  if (minutes >= 20) return '20-30'
  if (minutes >= 10) return '10-20'
  if (minutes >= 5) return '5-10'
  return 'moins-5'
}
