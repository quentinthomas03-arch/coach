import { db, getSetting, setSetting } from '../data/db'
import type { MorningCheckin, PlannedSession } from '../data/types'
import { addDays } from '../domain/dates'
import type { AlcoolSettings } from '../domain/nouveauDepart'
import type { TabacSettings } from '../domain/tabac'
import { buildStrengthSession, strengthDescription, type StrengthSession } from '../domain/strength'
import { getEquipment, getPlanConfig, getTabac } from './config'
import { addMySession, STRENGTH_OFFSETS_KEY } from './plan'

const ALCOOL_KEY = 'alcool.config'

export const getAlcool = () => getSetting<AlcoolSettings>(ALCOOL_KEY)
export const setAlcool = (a: AlcoolSettings | undefined) => setSetting(ALCOOL_KEY, a)

export interface DepartData {
  tabac?: TabacSettings
  alcool?: AlcoolSettings
  checkins: MorningCheckin[]
  sessionsDone: number
  strengthDone: number
}

export async function loadDepart(): Promise<DepartData> {
  const [tabac, alcool, checkins, done] = await Promise.all([
    getTabac(),
    getAlcool(),
    db.checkins.toArray(),
    db.sessions.where('status').equals('done').toArray(),
  ])
  return { tabac, alcool, checkins, sessionsDone: done.length, strengthDone: done.filter((s: PlannedSession) => s.kind === 'renfo').length }
}

/** Renfo express : 12 minutes, à faire tout de suite. Renvoie l'identifiant de la séance. */
export async function startExpressStrength(today: string): Promise<string> {
  const existing = (await db.sessions.where('date').equals(today).toArray()).find((s) => s.title === 'Renfo express' && s.status === 'planned')
  if (existing) return existing.id
  const recent = await db.sessions.where('date').between(addDays(today, -30), today, true, true).toArray()
  const doneCount = recent.filter((s) => s.kind === 'renfo' && s.status === 'done').length
  const st: StrengthSession = buildStrengthSession({
    template: doneCount % 2 === 0 ? 'A' : 'B',
    level: (await getPlanConfig())?.strengthLevel ?? 1,
    equipment: await getEquipment(),
    offsets: await getSetting<Record<string, number>>(STRENGTH_OFFSETS_KEY),
    maxMinutes: 12,
  })
  const session = await addMySession(
    {
      date: today,
      kind: 'renfo',
      title: 'Renfo express',
      durationMin: st.durationMin,
      strength: st,
      workoutText: strengthDescription(st),
      reasons: ['Séance courte que tu as lancée : mieux vaut 12 minutes que rien.'],
    },
    today,
  )
  return session.id
}
