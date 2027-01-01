/** CAGNOTTE : l'argent non fumé remplit une jauge vers ce qu'on veut s'offrir. */
export interface Cagnotte {
  label?: string
  price?: number
  /** Déjà dépensé sur la cagnotte (cadeaux offerts). */
  spent: number
}

export interface CagnotteStatus {
  available: number
  pct: number
  reached: boolean
  /** Jours restants au rythme d'avant l'arrêt. */
  daysLeft?: number
}

export function cagnotteStatus(c: Cagnotte, moneySaved: number, perDay: number): CagnotteStatus {
  const available = Math.max(0, Math.floor(moneySaved - c.spent))
  if (!c.price) return { available, pct: 0, reached: false }
  const reached = available >= c.price
  return {
    available,
    pct: Math.min(100, Math.round((available / c.price) * 100)),
    reached,
    daysLeft: !reached && perDay > 0 ? Math.ceil((c.price - available) / perDay) : undefined,
  }
}
