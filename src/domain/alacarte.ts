import type { EquipmentId, SessionKind } from '../data/types'
import { easyWorkout, fartlekWorkout } from './forme'
import { applyPaces, type SessionPaces } from './sessionPaces'
import { withRoutines, type FragileZone } from './routines'
import { estimateDurationSec, type Block, type Workout } from './workout'
import { getLevel } from './reprise'
import { buildStrengthSession, getExercise, itemDurationSec, sessionDurationSec, type StrengthItem, type StrengthSession } from './strength'
import type { Quality } from './evaluation'

/**
 * SÉANCE À LA CARTE : je choisis l'envie, le temps et la forme du jour,
 * le coach construit la séance à mon niveau.
 *
 * Garde-fous : pas d'intensité si je suis fatigué, le lendemain d'une séance dure,
 * ou tant que je ne cours pas encore 30 min d'affilée.
 */

export type RunChoice = 'footing' | 'fractionne' | 'seuil' | 'cotes' | 'recuperation'
export type Feeling = 'fatigue' | 'normal' | 'forme'

export const RUN_CHOICE_LABEL: Record<RunChoice, string> = {
  footing: 'Footing',
  fractionne: 'Fractionné',
  seuil: 'Tempo',
  cotes: 'Côtes',
  recuperation: 'Récupération',
}

export interface RunRequest {
  choice: RunChoice
  /** Temps total disponible, échauffement et étirements compris. */
  minutes: number
  feeling: Feeling
  /** Vrai une fois la reprise terminée (30 min de course continue). */
  canRunContinuously: boolean
  /** Niveau de reprise (1 à 9), tant que je ne cours pas en continu. */
  repriseLevel?: number
  /** Séance dure aujourd'hui ou hier. */
  hardRecently: boolean
  paces?: SessionPaces
  zones?: FragileZone[]
}

export interface RunProposal {
  kind: SessionKind
  title: string
  workout: Workout
  durationMin: number
  reasons: string[]
  key: boolean
}

/** Échauffement guidé + étirements ajoutés à chaque séance. */
const ROUTINES_MIN = 9

const step = (label: string, sec: number, zone: number) => ({ label, durationSec: sec, target: { kind: 'hrZone' as const, zone } })

/** Marche-course à mon niveau de reprise, ajustée au temps (10 min de marche autour). */
function walkRun(minutes: number, level: number): Workout {
  const l = getLevel(level)
  const room = Math.max(5, minutes - 10) * 60
  // Si deux répétitions ne tiennent pas, un seul bloc de course.
  const reps = l.reps > 1 ? Math.min(l.reps + 2, Math.floor(room / (l.runSec + l.walkSec))) : 1
  const main: Block =
    reps > 1
      ? { role: 'main', repeat: reps, steps: [step('Course facile', l.runSec, 2), step('Marche', l.walkSec, 1)] }
      : { role: 'main', steps: [step('Course facile', Math.min(l.runSec, room), 2)] }
  return { blocks: [{ role: 'warmup', steps: [step('Marche active', 300, 1)] }, main, { role: 'cooldown', steps: [step('Marche', 300, 1)] }] }
}

/** Structure commune des séances soutenues : échauffement, répétitions, retour au calme. */
function intervals(minutes: number, work: number, rest: number, zone: number, label: string, max: number): { workout: Workout; reps: number } {
  const warm = 12 * 60
  const cool = 6 * 60
  const reps = Math.max(2, Math.min(max, Math.floor((minutes * 60 - warm - cool) / (work + rest))))
  const main: Block = { role: 'main', repeat: reps, steps: [step(label, work, zone), step('Récup en trottinant', rest, 1)] }
  return {
    reps,
    workout: { blocks: [{ role: 'warmup', steps: [step('Échauffement facile', warm, 2)] }, main, { role: 'cooldown', steps: [step('Retour au calme', cool, 1)] }] },
  }
}

export function buildRun(req: RunRequest): RunProposal {
  const reasons: string[] = []
  let choice = req.choice
  const hard = choice === 'fractionne' || choice === 'seuil' || choice === 'cotes'
  if (hard && !req.canRunContinuously) {
    choice = 'footing'
    reasons.push('Pas encore d’intensité : on construit d’abord 30 min de course continue. Le reste viendra vite.')
  } else if (hard && req.feeling === 'fatigue') {
    choice = 'recuperation'
    reasons.push('Tu es fatigué : la séance dure devient un footing de récupération.')
  } else if (hard && req.hardRecently) {
    choice = 'footing'
    reasons.push('Séance dure aujourd’hui ou hier : on reste facile pour bien l’assimiler.')
  }
  const run = Math.max(15, Math.min(120, req.minutes - ROUTINES_MIN))
  // Les séances soutenues demandent de la place pour s'échauffer.
  if ((choice === 'fractionne' || choice === 'seuil' || choice === 'cotes') && run < 30) {
    reasons.push('Moins de 40 min disponibles : trop court pour une séance soutenue bien échauffée.')
    choice = 'footing'
  }
  let kind: SessionKind = 'endurance'
  let title = 'Footing à la carte'
  let workout: Workout
  if (!req.canRunContinuously) {
    kind = 'marche-course'
    title = 'Marche-course à la carte'
    workout = walkRun(run, req.repriseLevel ?? 1)
    reasons.push('À ton niveau de reprise, sans forcer : tu dois pouvoir parler.')
  } else if (choice === 'fractionne') {
    kind = 'fractionne'
    if (req.feeling === 'forme') {
      const s = intervals(run, 180, 120, 5, 'Vite, régulier', 6)
      workout = s.workout
      title = `Fractionné ${s.reps} × 3 min`
      reasons.push('En forme : répétitions de 3 min, pour le moteur (VO2max).')
    } else {
      const s = fartlekWorkout(run)
      workout = s.workout
      title = `Fartlek ${s.reps} × 1 min`
      reasons.push('Fartlek : des accélérations courtes, sans te mettre dans le rouge.')
    }
  } else if (choice === 'seuil') {
    kind = 'seuil'
    // Blocs les plus longs possibles (2 au minimum) sans dépasser le temps : 18 min d'échauffement et de retour.
    const wanted = req.feeling === 'forme' ? 600 : 420
    const work = [wanted, 420, 300].find((w) => w <= wanted && 18 + (2 * (w + 120)) / 60 <= run + 1) ?? 300
    const s = intervals(run, work, 120, 4, 'Allure tempo', 3)
    workout = s.workout
    title = `Tempo ${s.reps} × ${work / 60} min`
    reasons.push('Tempo : soutenu mais contrôlé, tu peux dire quelques mots.')
  } else if (choice === 'cotes') {
    kind = 'cotes'
    const s = intervals(run, 45, 90, 4, 'Montée dynamique', 10)
    workout = s.workout
    title = `Côtes ${s.reps} × 45 s`
    reasons.push('Côtes : force et foulée, avec peu de chocs. Redescends en trottinant.')
  } else if (choice === 'recuperation') {
    kind = 'recuperation'
    title = 'Footing de récupération'
    workout = easyWorkout(Math.min(run, 35))
    reasons.push('Très facile : le but est de te sentir mieux en rentrant qu’en partant.')
  } else {
    workout = easyWorkout(run)
    reasons.push('Footing à allure de conversation : la base de la forme.')
  }
  // En reprise et en récupération, pas de fourchettes d'allure à suivre : on écoute le souffle.
  const paced = req.canRunContinuously && kind !== 'recuperation' ? applyPaces(workout, req.paces) : workout
  const full = withRoutines(paced, req.zones)
  return {
    kind,
    title,
    workout: full,
    durationMin: Math.round(estimateDurationSec(full) / 60),
    reasons,
    key: kind === 'fractionne' || kind === 'seuil' || kind === 'cotes',
  }
}

/* ---------- Renfo ciblé ---------- */

export type StrengthFocusChoice = 'complet' | Quality

const FOCUS_EXERCISES: Record<Quality, string[]> = {
  gainage: ['gainage-ventral', 'dead-bug', 'gainage-lateral', 'bird-dog'],
  jambes: ['goblet-squat', 'fente-arriere', 'chaise', 'step-up'],
  fessiers: ['pont-fessier', 'kb-deadlift', 'clamshell', 'pont-ischios'],
  mollets: ['mollets-marche', 'mollets-excentriques', 'mollets-sol', 'equilibre'],
  'haut-du-corps': ['pompes-inclinees', 'gainage-ventral', 'gainage-lateral', 'bird-dog'],
  stabilite: ['equilibre', 'short-foot', 'clamshell', 'bird-dog'],
}

export function buildFocusStrength(opts: {
  focus: StrengthFocusChoice
  minutes: number
  level: number
  feeling: Feeling
  equipment: EquipmentId[]
  offsets?: Record<string, number>
  zones?: FragileZone[]
}): StrengthSession {
  const base = buildStrengthSession({
    template: 'A',
    level: opts.level,
    equipment: opts.equipment,
    offsets: opts.offsets,
    zones: opts.zones,
    deload: opts.feeling === 'fatigue',
    maxMinutes: opts.minutes,
  })
  if (opts.focus === 'complet') return base
  const available = new Set(opts.equipment)
  const level = base.level
  const items: StrengthItem[] = []
  for (const id of FOCUS_EXERCISES[opts.focus]) {
    let ex = getExercise(id)
    while (!ex.equipment.every((e) => available.has(e)) && ex.fallback) ex = getExercise(ex.fallback)
    if (!ex.equipment.every((e) => available.has(e)) || items.some((i) => i.exerciseId === ex.id)) continue
    const p = ex.levels[Math.min(5, Math.max(1, level + (opts.offsets?.[ex.id] ?? 0))) - 1]
    items.push({
      exerciseId: ex.id,
      name: ex.name,
      description: ex.description,
      sets: opts.feeling === 'fatigue' ? Math.max(1, p.sets - 1) : p.sets,
      reps: p.reps,
      sec: p.sec,
      restSec: p.restSec,
      variant: p.variant,
      unilateral: !!ex.unilateral,
    })
  }
  const maxSec = opts.minutes * 60
  while (sessionDurationSec(items) > maxSec) {
    const many = items.filter((i) => i.sets > 1)
    if (many.length) many.reduce((a, b) => (itemDurationSec(b) > itemDurationSec(a) ? b : a)).sets -= 1
    else if (items.length > 2) items.pop()
    else break
  }
  return { template: 'A', level, items, durationMin: Math.round(sessionDurationSec(items) / 60) }
}
