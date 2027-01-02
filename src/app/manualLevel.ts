import { db, getSetting, setSetting } from '../data/db'
import { addDays, mondayOf } from '../domain/dates'
import { changeLevel, type Levels, type Sport } from '../domain/manualLevel'
import { getPlanConfig, savePlanConfig } from './config'
import { regenerate } from './plan'
import { getSignals } from './signals'

/** Semaine où j'ai moi-même monté le niveau de course : le bilan n'ajoute pas un cran de plus. */
export const MANUAL_WEEK_KEY = 'level.manualWeek'

export async function currentLevels(today: string): Promise<(Levels & { hurt: boolean }) | undefined> {
  const cfg = await getPlanConfig()
  if (!cfg) return
  const from = addDays(today, -6)
  const checks = await db.checkins.where('date').between(from, today, true, true).toArray()
  const signals = await getSignals()
  const hurt = checks.some((c) => c.douleur && c.douleur.intensite >= 2) || signals.some((s) => s.kind === 'douleur' && s.date >= from && s.date <= today)
  return { mode: cfg.mode ?? 'reprise', repriseLevel: cfg.repriseLevel, formeBaseMinutes: cfg.formeBaseMinutes, strengthLevel: cfg.strengthLevel, hurt }
}

export async function askLevel(sport: Sport, step: 1 | -1, today: string) {
  const cfg = await getPlanConfig()
  const levels = await currentLevels(today)
  if (!cfg || !levels || (step === 1 && levels.hurt)) return
  await savePlanConfig({ ...cfg, ...changeLevel(levels, sport, step), levelWeeks: 0 })
  if (sport === 'course' && step === 1) await setSetting(MANUAL_WEEK_KEY, mondayOf(today))
  await regenerate(`${step === 1 ? 'Tu as demandé plus' : 'Tu as demandé moins'} en ${sport}`, today, db, { force: 'auto' })
}

export const manualWeek = () => getSetting<string>(MANUAL_WEEK_KEY)
