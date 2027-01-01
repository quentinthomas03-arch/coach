import { db } from '../data/db'
import type { ISODate } from '../data/types'
import { addDays, daysBetween } from '../domain/dates'
import { dailyAdvice, type Advice } from '../domain/advice'
import { hrMaxOf } from '../domain/fitness'
import { efficiencyTrend, habitEffects, strengthProgress } from '../domain/trends'
import { tabacStatus } from '../domain/tabac'
import { getTabac } from './config'
import { recentScores } from './coaching'

export async function progressData(today: ISODate) {
  const from = addDays(today, -84)
  const range = <T extends { where: (k: string) => { between: (a: string, b: string, c: boolean, d: boolean) => { toArray: () => Promise<unknown[]> } } }>(t: T) => t.where('date').between(from, today, true, true).toArray()
  const [acts, sessions, feedback, checkins, wellness, profile] = await Promise.all([
    range(db.activities as never),
    range(db.sessions as never),
    range(db.feedback as never),
    range(db.checkins as never),
    range(db.wellness as never),
    db.profile.get('me'),
  ])
  const hrMax = hrMaxOf(profile?.hrMax, profile ? new Date(today).getFullYear() - profile.birthYear : 35)
  return {
    efficiency: efficiencyTrend(acts as never, hrMax),
    strength: strengthProgress(sessions as never),
    effects: habitEffects(feedback as never, checkins as never, wellness as never),
    sessions: sessions as import('../data/types').PlannedSession[],
    checkins: checkins as import('../data/types').MorningCheckin[],
    wellness: wellness as import('../data/types').Wellness[],
  }
}

export async function todayAdvice(today: ISODate): Promise<Advice> {
  const d = await progressData(today)
  const check = d.checkins.find((c) => c.date === today)
  const done = d.sessions.filter((s) => s.status === 'done' && s.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1))
  const since = (date?: ISODate) => (date ? daysBetween(date, today) : undefined)
  const first = d.sessions.map((s) => s.date).sort()[0]
  const tabac = await getTabac()
  const status = tabac ? tabacStatus(tabac, [], today) : undefined
  const scores = await recentScores(today, 2)
  const e = d.efficiency
  return dailyAdvice({
    painLevel: check?.douleur?.intensite,
    sleepLastNight: d.wellness.find((w) => w.date === today)?.sleepHours,
    drankYesterday: !!check?.alcool && check.alcool !== 'aucun',
    smokeFreeDays: status?.phase === 'sans-tabac' ? status.daysSmokeFree : undefined,
    intensity: scores.flatMap((s) => s.parts.filter((p) => p.label === 'Intensité').map((p) => p.pct)),
    // Appli toute neuve : pas de reproche avant d'avoir une semaine d'historique.
    daysSinceSession: since(done[0]?.date),
    daysSinceStrength: since(done.find((s) => s.kind === 'renfo')?.date) ?? ((since(first) ?? 0) >= 7 ? undefined : 0),
    paceGain: e.length >= 3 ? e[0].pace - e[e.length - 1].pace : undefined,
  })
}
