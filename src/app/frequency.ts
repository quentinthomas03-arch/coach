import { db, getSetting, setSetting } from '../data/db'
import { addDays, mondayOf } from '../domain/dates'
import { suggestThirdRun, THIRD_RUN_WEEKS } from '../domain/frequency'
import { reviewWeek } from '../domain/progression'
import { getPlanConfig, savePlanConfig } from './config'
import { regenerate } from './plan'
import { getSignals } from './signals'

const LATER_KEY = 'frequency.later'

export async function thirdRunSuggested(today: string): Promise<boolean> {
  const cfg = await getPlanConfig()
  if (!cfg) return false
  const later = await getSetting<string>(LATER_KEY)
  if (later && today < later) return false
  const [sessions, feedback, checkins, signals] = await Promise.all([db.sessions.toArray(), db.feedback.toArray(), db.checkins.toArray(), getSignals()])
  const current = mondayOf(today)
  const weeks = Array.from({ length: THIRD_RUN_WEEKS }, (_, i) => {
    const week = addDays(current, -7 * (THIRD_RUN_WEEKS - i))
    const r = reviewWeek(week, sessions, feedback, checkins, 'course')
    const hurt = signals.some((s) => s.kind === 'douleur' && s.date >= week && s.date < addDays(week, 7))
    return { ...r, planned: Math.min(r.planned, cfg.runsPerWeek), done: Math.min(r.done, cfg.runsPerWeek), pain: r.pain || hurt }
  })
  return suggestThirdRun({ runsPerWeek: cfg.runsPerWeek, mode: cfg.mode ?? 'reprise', level: cfg.repriseLevel, weeks })
}

export async function acceptThirdRun(today: string) {
  const cfg = await getPlanConfig()
  if (!cfg) return
  await savePlanConfig({ ...cfg, runsPerWeek: 3 })
  await regenerate('Tu passes à 3 sorties par semaine', today, db, { force: 'auto' })
}

export const postponeThirdRun = (today: string) => setSetting(LATER_KEY, addDays(today, 14))
