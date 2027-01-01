import { db, getSetting, setSetting, type CoachDB } from '../data/db'
import type { BreathResult } from '../domain/breath'
import type { Cagnotte } from '../domain/cagnotte'

export const getBreath = async (database: CoachDB = db) => (await getSetting<BreathResult[]>('breath.results', database)) ?? []

export async function saveBreath(r: BreathResult, database: CoachDB = db) {
  const list = (await getBreath(database)).filter((x) => x.date !== r.date)
  await setSetting('breath.results', [...list, r].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-200), database)
}

export const getCagnotte = async (database: CoachDB = db) => (await getSetting<Cagnotte>('tabac.cagnotte', database)) ?? { spent: 0 }
export const saveCagnotte = (c: Cagnotte, database: CoachDB = db) => setSetting('tabac.cagnotte', c, database)
