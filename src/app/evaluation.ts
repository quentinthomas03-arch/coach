import { db, getSetting, setSetting } from '../data/db'
import type { ISODate, PlannedSession } from '../data/types'
import { addDays, mondayOf } from '../domain/dates'
import { offsetsFrom, profileFrom, type Evaluation } from '../domain/evaluation'
import { estimateFitness } from '../domain/fitness'
import { startLevelFor, type CurrentRunAbility } from '../domain/reprise'
import { sessionPaces } from '../domain/sessionPaces'
import { adjustPaces } from '../domain/sessionPrefs'
import type { FragileZone } from '../domain/routines'
import { buildRun, type Feeling, type RunRequest } from '../domain/alacarte'
import { strengthDescription, type StrengthSession } from '../domain/strength'
import { toIntervalsText } from '../domain/workout'
import { getEquipment, getPlanConfig, getSessionPrefs, savePlanConfig } from './config'
import { addPerformance, getPerformances } from './goals'
import { addMySession, isRunSession, regenerate, setLocked, STRENGTH_OFFSETS_KEY } from './plan'

const EVAL_KEY = 'eval.list'

export const getEvaluations = async () => (await getSetting<Evaluation[]>(EVAL_KEY)) ?? []

/** Enregistre une évaluation : niveau de renfo et ajustements par exercice, puis plan recalculé. */
export async function saveEvaluation(ev: Evaluation, today: ISODate) {
  const list = await getEvaluations()
  const previous = list.filter((e) => e.date < ev.date).at(-1)
  await setSetting(EVAL_KEY, [...list.filter((e) => e.date !== ev.date), ev])
  const profile = profileFrom(ev, previous)
  const cfg = await getPlanConfig()
  if (!profile || !cfg) return
  const current = (await getSetting<Record<string, number>>(STRENGTH_OFFSETS_KEY)) ?? {}
  await setSetting(STRENGTH_OFFSETS_KEY, offsetsFrom(profile, current))
  await savePlanConfig({ ...cfg, strengthLevel: profile.strengthLevel })
  await regenerate('Évaluation : renfo ajusté à ton niveau', today, db, { force: 'auto' })
}

/** « Combien de temps peux-tu courir sans t'arrêter ? » : place le plan au bon niveau. */
export async function setRunAbility(ability: CurrentRunAbility, today: ISODate) {
  const cfg = await getPlanConfig()
  if (!cfg) return
  const continuous = ability === 'plus-30'
  await savePlanConfig({
    ...cfg,
    mode: continuous ? 'forme' : 'reprise',
    repriseLevel: startLevelFor(ability),
    formeBaseMinutes: continuous ? (cfg.formeBaseMinutes ?? 110) : cfg.formeBaseMinutes,
    levelWeeks: 0,
    // Les semaines passées ne doivent pas écraser ce placement.
    lastReviewedWeek: addDays(mondayOf(today), -7),
  })
  await regenerate('Niveau de course mis à jour', today, db, { force: 'auto' })
}

/** Test 12 minutes : la distance donne les allures d'entraînement. */
export async function saveTwelveMinutes(distanceM: number, today: ISODate) {
  await addPerformance({ id: `perf-12min-${today}`, date: today, distanceM, timeSec: 720, source: 'test', label: 'Test 12 min' })
  await regenerate('Test 12 min : allures recalculées', today, db, { force: 'auto' })
}

/** Ce qu'il faut savoir pour construire une séance à la carte. */
export async function alaCarteContext(today: ISODate) {
  const cfg = await getPlanConfig()
  const prefs = await getSessionPrefs()
  const paces = adjustPaces(sessionPaces(estimateFitness(await getPerformances(), today), false), prefs)
  const yesterday = addDays(today, -1)
  const recentSessions = await db.sessions.where('date').between(yesterday, today, true, true).toArray()
  const recentActivities = await db.activities.where('date').between(yesterday, today, true, true).toArray()
  const evals = await getEvaluations()
  const profile = evals.length ? profileFrom(evals.at(-1)!, evals.at(-2)) : undefined
  return {
    canRunContinuously: cfg?.mode === 'forme',
    repriseLevel: cfg?.repriseLevel ?? 1,
    hardRecently: recentSessions.some((s) => s.key && s.status === 'done') || recentActivities.some((a) => (a.rpe ?? 0) >= 7),
    paces,
    zones: ((await db.profile.get('me'))?.injuries ?? []) as FragileZone[],
    strengthLevel: cfg?.strengthLevel ?? 1,
    equipment: await getEquipment(),
    offsets: await getSetting<Record<string, number>>(STRENGTH_OFFSETS_KEY),
    profile,
  }
}

/**
 * Avant d'ajouter une séance aujourd'hui : on fixe celle de l'autre famille (course ou renfo)
 * pour que le recalcul ne la fasse pas disparaître.
 */
export async function keepOtherToday(today: ISODate, adding: 'course' | 'renfo') {
  const list = await db.sessions.where('date').equals(today).toArray()
  for (const s of list) if (s.status === 'planned' && !s.locked && (adding === 'course' ? s.kind === 'renfo' : isRunSession(s))) await setLocked(s.id, true)
}

export async function addRunToday(req: Omit<RunRequest, 'feeling'> & { feeling: Feeling }, today: ISODate): Promise<PlannedSession> {
  const p = buildRun(req)
  await keepOtherToday(today, 'course')
  return addMySession(
    { date: today, kind: p.kind, title: p.title, durationMin: p.durationMin, workout: p.workout, workoutText: toIntervalsText(p.workout), key: p.key, reasons: ['Séance à la carte.', ...p.reasons] },
    today,
  )
}

export async function addStrengthToday(st: StrengthSession, title: string, today: ISODate): Promise<PlannedSession> {
  await keepOtherToday(today, 'renfo')
  return addMySession({ date: today, kind: 'renfo', title, durationMin: st.durationMin, strength: st, workoutText: strengthDescription(st), reasons: ['Renfo à la carte, à ton niveau.'] }, today)
}
