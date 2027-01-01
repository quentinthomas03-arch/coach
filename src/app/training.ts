import { db, getSetting, setSetting } from '../data/db'
import type { ISODate } from '../data/types'
import { RUN_TYPES } from '../domain/activities'
import type { CircuitResult } from '../domain/circuits'
import { addDays } from '../domain/dates'
import { muscleRecovery, type MuscleEffort } from '../domain/muscles'

const KEY = 'circuits.results'

export const circuitResults = async () => (await getSetting<CircuitResult[]>(KEY)) ?? []

export async function saveCircuitResult(r: CircuitResult) {
  await setSetting(KEY, [...(await circuitResults()), r])
}

export async function recoveryToday(today: ISODate) {
  const from = addDays(today, -1)
  const [acts, sessions, circuits] = await Promise.all([
    db.activities.where('date').between(from, today, true, true).toArray(),
    db.sessions.where('date').between(from, today, true, true).toArray(),
    circuitResults(),
  ])
  const matched = new Set(acts.map((a) => a.matchedSessionId))
  const efforts: MuscleEffort[] = [
    ...acts.filter((a) => RUN_TYPES.has(a.type)).map((a) => ({ date: a.date, runMinutes: a.durationSec / 60 })),
    // Séances faites à la main (sans activité de la montre).
    ...sessions.filter((s) => s.status === 'done').flatMap((s): MuscleEffort[] => (s.strength ? [{ date: s.date, sets: s.strength.items }] : matched.has(s.id) || s.kind === 'repos' ? [] : [{ date: s.date, runMinutes: s.durationMin }])),
    ...circuits.filter((c) => c.date >= from).map((c) => ({ date: c.date, circuitMinutes: c.sec / 60 })),
  ]
  return muscleRecovery(efforts, today)
}
