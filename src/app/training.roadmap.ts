import { db } from '../data/db'
import { addDays, mondayOf } from '../domain/dates'
import { currentChallenge, type Challenge, type ChallengeWeek } from '../domain/challenge'
import { buildLoadEntries } from '../domain/load'
import { abilityFromTest } from '../domain/roadmap'
import { getPlanConfig } from './config'
import { setRunAbility } from './evaluation'
import { getSignals } from './signals'
import { isRunSession } from './plan'

export async function weekChallenge(today: string): Promise<Challenge | undefined> {
  const cfg = await getPlanConfig()
  if (!cfg) return
  const [acts, sessions, fb, checks, signals] = await Promise.all([db.activities.toArray(), db.sessions.toArray(), db.feedback.toArray(), db.checkins.toArray(), getSignals()])
  const entries = buildLoadEntries(acts, sessions, fb)
  const first = mondayOf(cfg.startDate > today ? today : cfg.startDate)
  const weeks: ChallengeWeek[] = []
  for (let start = first; start <= mondayOf(today); start = addDays(start, 7)) {
    const end = addDays(start, 7)
    const inWeek = (d: string) => d >= start && d < end
    const mine = entries.filter((e) => inWeek(e.date))
    weeks.push({
      minutes: mine.reduce((a, e) => a + e.minutes, 0),
      sessions: mine.length,
      renfo: sessions.filter((s) => inWeek(s.date) && s.kind === 'renfo' && s.status === 'done').length,
      pain: signals.some((s) => s.kind === 'douleur' && inWeek(s.date)) || checks.some((c) => inWeek(c.date) && (c.douleur?.intensite ?? 0) >= 2),
    })
  }
  return currentChallenge(weeks)
}

export async function placeFromTest(minutes: number, effort: number, today: string) {
  await setRunAbility(abilityFromTest(minutes, effort), today)
}

/** La course faite aujourd'hui (effort connu) et la prochaine prévue. */
export async function runDebrief(today: string) {
  const [sessions, activities, feedback] = await Promise.all([
    db.sessions.where('date').between(today, addDays(today, 14), true, true).toArray(),
    db.activities.where('date').equals(today).toArray(),
    db.feedback.where('date').equals(today).toArray(),
  ])
  const done = sessions.find((s) => s.date === today && s.status === 'done' && isRunSession(s))
  const run = activities.find((a) => a.type === 'Run' || a.type === 'TrailRun' || a.type === 'Treadmill')
  if (!done && !run) return null
  const rpe = feedback.find((f) => (done && f.sessionId === done.id) || (run && f.activityId === run.id))?.rpe ?? run?.rpe
  const next = sessions.filter((s) => s.date > today && s.status === 'planned' && isRunSession(s)).sort((a, b) => (a.date < b.date ? -1 : 1))[0]
  return { rpe, next }
}
