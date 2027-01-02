import { getLevel, MAX_REPRISE_LEVEL } from './reprise'

/**
 * « À LA CARTE » : c'est moi qui demande plus ou moins.
 * Un cran à la fois. Une hausse est refusée si une douleur a été signalée dans les 7 jours.
 */
export interface Levels {
  mode: 'reprise' | 'forme'
  repriseLevel: number
  formeBaseMinutes?: number
  strengthLevel: number
}

export type Sport = 'course' | 'renfo'

export const MAX_STRENGTH = 5

export function changeLevel(l: Levels, sport: Sport, step: 1 | -1): Partial<Levels> {
  if (sport === 'renfo') return { strengthLevel: Math.min(MAX_STRENGTH, Math.max(1, l.strengthLevel + step)) }
  if (l.mode === 'forme') return { formeBaseMinutes: Math.min(300, Math.max(90, Math.round((l.formeBaseMinutes ?? 120) * (1 + step * 0.1)))) }
  return { repriseLevel: Math.min(MAX_REPRISE_LEVEL, Math.max(1, l.repriseLevel + step)) }
}

export function levelText(l: Levels, sport: Sport): string {
  if (sport === 'renfo') return `Niveau ${l.strengthLevel}/${MAX_STRENGTH}`
  if (l.mode === 'forme') return `${l.formeBaseMinutes ?? 120} min de course par semaine`
  return `Niveau ${l.repriseLevel}/${MAX_REPRISE_LEVEL} : ${getLevel(l.repriseLevel).label}`
}
