import { getSignals } from './signals'
import { cigaretteLogs } from '../domain/signals'
import type { ISODate } from '../data/types'
import { db } from '../data/db'
import { addDays } from '../domain/dates'
import { changeLine, progressLines } from '../domain/insights.week'
import { buildLoadEntries } from '../domain/load'
import { tabacStatus } from '../domain/tabac'
import { weeklyReview, type WeeklyReview } from '../domain/weeklyReview'
import { getPlanConfig, getTabac } from './config'
import { nutritionDay } from './nutrition'

export async function weekExtras(monday: ISODate) {
  const prevMonday = addDays(monday, -7)
  const end = addDays(monday, 7)
  const [sessions, next, acts, fb, well] = await Promise.all([
    db.sessions.where('date').between(prevMonday, end, true, false).toArray(),
    db.sessions.where('date').between(end, addDays(end, 7), true, false).toArray(),
    db.activities.where('date').between(prevMonday, end, true, false).toArray(),
    db.feedback.where('date').between(prevMonday, end, true, false).toArray(),
    db.wellness.where('date').between(prevMonday, end, true, false).toArray(),
  ])
  const entries = buildLoadEntries(acts, sessions, fb)
  const avg = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : undefined)
  const totals = (from: ISODate, to: ISODate) => {
    const e = entries.filter((x) => x.date >= from && x.date < to)
    return {
      minutes: e.reduce((a, x) => a + x.minutes, 0),
      sessions: e.length,
      runEffort: avg(e.filter((x) => x.run).map((x) => x.rpe)),
      sleepH: avg(well.filter((w) => w.date >= from && w.date < to && w.sleepHours != null).map((w) => w.sleepHours!)),
    }
  }
  const now = totals(monday, end)
  const planned = next.filter((s) => s.status === 'planned' && s.kind !== 'repos').reduce((a, s) => a + s.durationMin, 0)
  return { progress: progressLines(now, totals(prevMonday, monday)), change: changeLine(now.minutes, planned) }
}

export async function buildWeeklyReview(monday: ISODate, today?: ISODate): Promise<WeeklyReview> {
  const end = addDays(monday, 7)
  const [cfg, sessions, nextSessions, acts, fb, checkins, well, weights, notes, tabacCfg] = await Promise.all([
    getPlanConfig(),
    db.sessions.where('date').between(addDays(monday, -7), end, true, false).toArray(),
    db.sessions.where('date').between(end, addDays(end, 7), true, false).toArray(),
    db.activities.where('date').between(addDays(monday, -7), end, true, false).toArray(),
    db.feedback.where('date').between(addDays(monday, -7), end, true, false).toArray(),
    db.checkins.where('date').between(monday, end, true, false).toArray(),
    db.wellness.where('date').between(monday, end, true, false).toArray(),
    db.bodyMetrics.where('date').between(monday, end, true, false).toArray(),
    db.notes.where('date').between(monday, end, true, false).count(),
    getTabac(),
  ])
  const waterMl: number[] = []
  for (let i = 0; i < 7; i++) waterMl.push((await nutritionDay(addDays(monday, i))).waterMl)
  let tabacLine: string | undefined
  if (tabacCfg) {
    const logs = cigaretteLogs(await db.checkins.toArray(), await getSignals())
    const st = tabacStatus(tabacCfg, logs, addDays(end, -1))
    tabacLine = st.phase === 'preparation' ? `Tabac : J−${st.daysUntilQuit} avant l’arrêt.` : `Tabac : ${st.daysSmokeFree} jour(s) sans fumer, ${Math.round(st.moneySaved ?? 0)} € économisés.`
  }
  return weeklyReview({
    monday,
    today,
    tone: cfg?.tone ?? 'direct',
    sessions,
    nextSessions,
    entries: buildLoadEntries(acts, sessions, fb),
    checkins,
    sleepHours: well.map((w) => w.sleepHours),
    waterMl,
    weights: weights.filter((w) => w.weightKg).map((w) => ({ date: w.date, kg: w.weightKg! })),
    tabacLine,
    notesCount: notes,
  })
}
