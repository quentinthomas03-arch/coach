/**
 * DÉFI DE LA SEMAINE, évolutif : réussi, le suivant est plus dur ; raté ou douleur, il s'allège.
 * Trois familles en rotation. Tout se recalcule depuis l'historique, rien à cocher.
 */
export interface ChallengeWeek {
  /** Minutes de sport (toutes activités). */
  minutes: number
  sessions: number
  renfo: number
  pain: boolean
}

export type ChallengeKind = 'minutes' | 'sessions' | 'renfo'

export const CHALLENGE_TIERS = 5
const TARGETS: Record<ChallengeKind, number[]> = {
  minutes: [60, 90, 120, 150, 180],
  sessions: [2, 3, 3, 4, 5],
  renfo: [1, 1, 2, 2, 3],
}
const ORDER: ChallengeKind[] = ['sessions', 'minutes', 'renfo']

export interface Challenge {
  kind: ChallengeKind
  tier: number
  target: number
  done: number
  success: boolean
  text: string
}

const text = (kind: ChallengeKind, n: number) =>
  kind === 'minutes' ? `Bouger ${n} minutes dans la semaine` : kind === 'sessions' ? `Faire ${n} séances cette semaine` : `Faire ${n} renfo${n > 1 ? 's' : ''} cette semaine`

const build = (index: number, tier: number, w: ChallengeWeek): Challenge => {
  const kind = ORDER[index % ORDER.length]
  const target = TARGETS[kind][tier - 1]
  return { kind, tier, target, done: w[kind], success: w[kind] >= target, text: text(kind, target) }
}

/** `weeks` : les semaines depuis le départ, la dernière étant la semaine en cours. */
export function currentChallenge(weeks: ChallengeWeek[]): Challenge {
  let tier = 1
  weeks.slice(0, -1).forEach((w, i) => {
    const ok = build(i, tier, w).success && !w.pain
    tier = Math.min(CHALLENGE_TIERS, Math.max(1, tier + (ok ? 1 : -1)))
  })
  const now = weeks[weeks.length - 1] ?? { minutes: 0, sessions: 0, renfo: 0, pain: false }
  return build(Math.max(0, weeks.length - 1), now.pain ? Math.max(1, tier - 1) : tier, now)
}
