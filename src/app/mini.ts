import { db } from '../data/db'
import { addDays } from '../domain/dates'
import { MINI_TITLE, preventionLevel, preventionRoutine, tenMinutes, type MiniId } from '../domain/mini'
import { routineSec, type FragileZone, type Routine } from '../domain/routines'
import { getSignals } from './signals'

export async function miniRoutine(id: MiniId, today: string): Promise<Routine> {
  const [sessions, profile, signals, checks] = await Promise.all([db.sessions.toArray(), db.profile.get('me'), getSignals(), db.checkins.toArray()])
  if (id === 'dix') return tenMinutes(Number(today.slice(-2)))
  const since = addDays(today, -7)
  const pain = signals.some((s) => s.kind === 'douleur' && s.date > since) || checks.some((c) => c.date > since && (c.douleur?.intensite ?? 0) >= 2)
  const times = sessions.filter((s) => s.title === MINI_TITLE.prevention && s.status === 'done').length
  return preventionRoutine(preventionLevel(times, pain), (profile?.injuries ?? []) as FragileZone[])
}

/** Une mini-séance terminée compte : régularité, défi et bilan. Une seule fois par jour. */
export async function logMini(id: MiniId, routine: Routine, today: string) {
  const key = `mini-${id}-${today}`
  const durationMin = Math.max(1, Math.round(routineSec(routine) / 60))
  await db.sessions.put({ id: key, externalId: `coach-${key}`, date: today, kind: 'renfo', title: MINI_TITLE[id], durationMin, reasons: ['Mini-séance faite.'], status: 'done', sync: { status: 'not-sent' }, origin: 'moi', locked: true })
  await db.feedback.put({ id: `fb-${key}`, sessionId: key, date: today, rpe: 3, at: new Date().toISOString() })
}
