import { db, getSetting, setSetting } from '../data/db'
import type { ISODate } from '../data/types'
import { addDays } from '../domain/dates'
import { analyzeLaps } from '../domain/laps'
import { easyPaceAdjustment, qualityAdjustment, type EasyRun } from '../domain/autoAdjust'
import { hrMaxOf } from '../domain/fitness'
import { offsetAfterFeedback } from '../domain/sessionPrefs'
import { scoreSession, type SessionScore } from '../domain/sessionScore'
import { RUN_TYPES } from '../domain/activities'
import { getSessionPrefs, KEYS } from './config'

const ADJUST_KEY = 'pace.autoAdjustedAt'
const EASY = new Set(['endurance', 'sortie-longue', 'recuperation', 'marche-course', 'controle'])

/** Mes sorties des dernières semaines rapprochées de la séance prévue, avec effort et FC max. */
async function matchedRuns(today: ISODate, days: number) {
  const from = addDays(today, -days)
  const [acts, sessions, feedback, profile] = await Promise.all([
    db.activities.where('date').between(from, today, true, true).toArray(),
    db.sessions.where('date').between(addDays(from, -1), addDays(today, 1), true, true).toArray(),
    db.feedback.where('date').between(addDays(from, -1), addDays(today, 1), true, true).toArray(),
    db.profile.get('me'),
  ])
  const hrMax = hrMaxOf(profile?.hrMax, profile ? new Date(today).getFullYear() - profile.birthYear : 35)
  const runs = acts.flatMap((a) => {
    const s = RUN_TYPES.has(a.type) ? sessions.find((x) => x.id === a.matchedSessionId) : undefined
    if (!s) return []
    const rpe = feedback.find((f) => f.sessionId === s.id || f.activityId === a.id)?.rpe ?? a.rpe
    return [{ a, s, rpe }]
  })
  return { runs, hrMax }
}

/** Notes des dernières séances courues avec la montre (la plus récente d'abord). */
export async function recentScores(today: ISODate, count = 6): Promise<SessionScore[]> {
  const { runs, hrMax } = await matchedRuns(today, 35)
  return runs
    .map(({ a, s, rpe }) => scoreSession(s, a, hrMax, rpe))
    .sort((x, y) => (x.date < y.date ? 1 : -1))
    .slice(0, count)
}

const QUALITY_KEY = 'pace.qualityAdjustedAt'
const QUALITY = new Set(['seuil', 'fractionne', 'cotes'])

/** Après l'import : revoit les allures rapides selon les répétitions tenues ou non. */
export async function autoAdjustQuality(today: ISODate): Promise<boolean> {
  const { runs } = await matchedRuns(today, 42)
  const list = runs.flatMap(({ a, s, rpe }) => {
    if (!QUALITY.has(s.kind) || !s.workout || !a.laps?.length) return []
    const l = analyzeLaps(s.workout, a.laps)
    return l.matched ? [{ date: a.date, judged: l.judged, tooSlow: l.tooSlow, rpe }] : []
  })
  const change = qualityAdjustment(list, await getSetting<ISODate>(QUALITY_KEY))
  if (!change) return false
  const prefs = await getSessionPrefs()
  const next = Math.max(-30, Math.min(30, (prefs.qualityOffset ?? 0) + change.delta))
  await setSetting(QUALITY_KEY, today)
  if (next === (prefs.qualityOffset ?? 0)) return false
  await setSetting(KEYS.prefs, { ...prefs, qualityOffset: next })
  await setSetting(KEYS.notice, { at: today, messages: [change.reason] })
  return true
}

/** Après l'import : ralentit ou accélère l'allure facile si 3 sorties de suite le justifient. */
export async function autoAdjustPaces(today: ISODate): Promise<boolean> {
  const { runs, hrMax } = await matchedRuns(today, 28)
  const easy: EasyRun[] = runs.filter(({ s }) => EASY.has(s.kind)).map(({ a, rpe }) => ({ date: a.date, rpe, hrPct: a.avgHr ? a.avgHr / hrMax : undefined }))
  const change = easyPaceAdjustment(easy, await getSetting<ISODate>(ADJUST_KEY))
  if (!change) return false
  const prefs = await getSessionPrefs()
  const next = offsetAfterFeedback(prefs.easyOffset, change.fb)
  await setSetting(ADJUST_KEY, today)
  if (next === prefs.easyOffset) return false
  await setSetting(KEYS.prefs, { ...prefs, easyOffset: next })
  await setSetting(KEYS.notice, { at: today, messages: [change.reason] })
  return true
}
