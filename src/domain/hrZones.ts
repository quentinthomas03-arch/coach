/*
 * Zones cardiaques, adaptées de RaceTale Runner Tools
 * (github.com/krasenslavov/racetale-runner-tools, licence MIT, © 2026 RaceTale).
 * Voir THIRD-PARTY.md.
 */
export interface HrZone {
  zone: number
  name: string
  fromBpm: number
  toBpm: number
}

const BANDS = [
  ['Très facile', 50, 60],
  ['Facile', 60, 70],
  ['Soutenu', 70, 80],
  ['Dur', 80, 90],
  ['Maximum', 90, 100],
] as const

/** Avec la FC de repos : méthode de Karvonen (réserve cardiaque) ; sinon % de la FC max. */
export function hrZones(maxHr: number, restingHr?: number): HrZone[] {
  const reserve = restingHr !== undefined && restingHr > 0 && restingHr < maxHr
  const at = (p: number) => Math.round(reserve ? restingHr + (p / 100) * (maxHr - restingHr) : (p / 100) * maxHr)
  return BANDS.map(([name, from, to], i) => ({ zone: i + 1, name, fromBpm: at(from), toBpm: at(to) }))
}
