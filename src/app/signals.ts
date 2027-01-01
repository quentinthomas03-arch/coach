import { db, getSetting, setSetting, type CoachDB } from '../data/db'
import type { PlannedSession } from '../data/types'
import { todayISO } from '../domain/dates'
import { dayValues, type Heard, type Signal, type SportType } from '../domain/signals'
import { logCraving, getCravings } from './tabac'
import { markDone } from './plan'

const KEY = 'signals'

export const getSignals = async (database: CoachDB = db) => (await getSetting<Signal[]>(KEY, database)) ?? []

export async function yesterdayValues(yesterday: string) {
  return dayValues(await getSignals(), yesterday)
}

/** La séance prévue que ce sport remplit (la marche et le vélo s'ajoutent à part). */
const fills = (sport: SportType, s: PlannedSession) => (sport === 'Run' ? s.kind !== 'renfo' && s.kind !== 'repos' : sport === 'WeightTraining' && s.kind === 'renfo')

export async function tell(h: Heard): Promise<Signal> {
  const date = todayISO()
  const signal: Signal = { ...h, date, at: new Date().toISOString() }
  if (h.kind === 'envie') await logCraving({ at: signal.at, resisted: true })
  if (h.kind === 'sport' && h.sport && h.minutes) {
    const sport = h.sport
    const planned = (await db.sessions.where('date').equals(date).toArray()).find((s) => s.status === 'planned' && fills(sport, s))
    if (planned) {
      signal.sessionId = planned.id
      signal.plannedMin = planned.durationMin
      await db.sessions.update(planned.id, { durationMin: h.minutes })
      await markDone(planned.id, 5)
    } else {
      signal.activityId = `manuel-${Date.now()}`
      await db.activities.put({ id: signal.activityId, date, type: h.sport, durationSec: h.minutes * 60, rpe: h.sport === 'Walk' ? 2 : 5, name: 'Noté à la main' })
    }
  }
  await setSetting(KEY, [...(await getSignals()), signal].slice(-2000))
  return signal
}

export async function untell(signal: Signal) {
  await setSetting(KEY, (await getSignals()).filter((s) => s.at !== signal.at || s.kind !== signal.kind))
  if (signal.kind === 'envie') await setSetting('tabac.cravings', (await getCravings()).filter((c) => c.at !== signal.at))
  if (signal.activityId) await db.activities.delete(signal.activityId)
  if (signal.sessionId) {
    await db.sessions.update(signal.sessionId, { status: 'planned', durationMin: signal.plannedMin })
    await db.feedback.delete(`fb-${signal.sessionId}`)
  }
}
