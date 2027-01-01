/**
 * CIRCUITS AU POIDS DU CORPS (façon prépa physique) : sans matériel, avec un record à battre.
 * - tours : N tours le plus vite possible (record = temps le plus court) ;
 * - max : le plus de tours possible en N minutes (record = le plus de tours) ;
 * - intervalles : effort / repos guidés (record = tours terminés).
 */
export type CircuitKind = 'tours' | 'max' | 'intervalles'
export type Intensity = 'doux' | 'normal' | 'dur'

export interface Move {
  name: string
  /** Variante plus facile (niveau doux). */
  easy?: string
  /** Répétitions au niveau normal (ignorées en intervalles). */
  reps: number
}

export interface Circuit {
  id: string
  name: string
  kind: CircuitKind
  blurb: string
  moves: Move[]
  rounds: number
  minutes?: number
  workSec?: number
  restSec?: number
  /** En déplacement : sans saut ni matériel, dans une chambre d'hôtel. */
  travel?: boolean
}

const squat: Move = { name: 'Squats', easy: 'Squats sur chaise', reps: 15 }
const pushup: Move = { name: 'Pompes', easy: 'Pompes contre un mur', reps: 8 }
const lunge: Move = { name: 'Fentes arrière', easy: 'Fentes courtes, main au mur', reps: 12 }
const climber: Move = { name: 'Mountain climbers', easy: 'Montées de genoux en appui sur une chaise', reps: 20 }
const knees: Move = { name: 'Montées de genoux', easy: 'Marche genoux hauts', reps: 30 }
const jacks: Move = { name: 'Jumping jacks', easy: 'Pas de côté bras levés', reps: 25 }
const burpee: Move = { name: 'Burpees', easy: 'Burpees sans saut ni pompe', reps: 6 }
const bridge: Move = { name: 'Ponts fessiers', reps: 15 }
const crunch: Move = { name: 'Relevés de buste', easy: 'Dead bug', reps: 12 }
const plank: Move = { name: 'Planche avec touchers d’épaules', easy: 'Planche sur les genoux', reps: 10 }

const wall: Move = { name: 'Chaise contre le mur (secondes)', easy: 'Chaise haute contre le mur (secondes)', reps: 30 }

export const CIRCUITS: Circuit[] = [
  { id: 'reveil', name: 'Réveil', kind: 'intervalles', blurb: '12 min pour transpirer sans te cramer.', moves: [jacks, squat, pushup, bridge], rounds: 3, workSec: 30, restSec: 30 },
  { id: 'jambes', name: 'Jambes d’acier', kind: 'tours', blurb: '4 tours contre la montre : cuisses et fessiers.', moves: [squat, lunge, bridge], rounds: 4 },
  { id: 'express', name: 'Dix minutes chrono', kind: 'max', blurb: 'Le plus de tours possible en 10 min.', moves: [squat, pushup, climber], rounds: 0, minutes: 10 },
  { id: 'brule', name: 'Brûle-graisse', kind: 'intervalles', blurb: '40 s d’effort, 20 s de repos, 4 tours.', moves: [knees, burpee, climber, jacks], rounds: 4, workSec: 40, restSec: 20 },
  { id: 'tronc', name: 'Tronc solide', kind: 'tours', blurb: '3 tours de gainage et d’abdos.', moves: [crunch, plank, bridge, climber], rounds: 3 },
  { id: 'defi', name: 'Le défi', kind: 'tours', blurb: '5 tours complets : ton test de forme, à refaire chaque mois.', moves: [burpee, squat, pushup, lunge], rounds: 5 },
  { id: 'chambre-flash', name: 'Chambre : dix minutes', kind: 'max', blurb: 'Le plus de tours en 10 min, sans un bruit.', moves: [squat, pushup, bridge], rounds: 0, minutes: 10, travel: true },
  { id: 'chambre-complet', name: 'Chambre : corps complet', kind: 'intervalles', blurb: 'Environ 20 min, sans saut : les voisins ne sauront rien.', moves: [squat, pushup, lunge, bridge, plank, crunch], rounds: 4, workSec: 30, restSec: 20, travel: true },
  { id: 'chambre-jambes', name: 'Chambre : jambes et tronc', kind: 'tours', blurb: '3 tours contre la montre.', moves: [squat, lunge, wall, crunch], rounds: 3, travel: true },
]

const FACTOR: Record<Intensity, number> = { doux: 0.6, normal: 1, dur: 1.4 }

export function movesFor(c: Circuit, level: Intensity): Move[] {
  return c.moves.map((m) => ({ name: level === 'doux' && m.easy ? m.easy : m.name, reps: Math.max(4, Math.round(m.reps * FACTOR[level])) }))
}

export interface Phase {
  type: 'effort' | 'repos'
  move: string
  sec: number
  round: number
}

/** Déroulé d'un circuit en intervalles (pas de repos après le dernier effort). */
export function intervalPhases(c: Circuit, level: Intensity): Phase[] {
  const out: Phase[] = []
  const moves = movesFor(c, level)
  for (let round = 1; round <= c.rounds; round++)
    for (const m of moves) out.push({ type: 'effort', move: m.name, sec: c.workSec!, round }, { type: 'repos', move: m.name, sec: c.restSec!, round })
  out.pop()
  return out
}

export interface CircuitResult {
  id: string
  level: Intensity
  date: string
  /** Temps total en secondes. */
  sec: number
  rounds: number
}

/** Record d'un circuit à un niveau donné (les niveaux ne se comparent pas). */
export function bestResult(results: CircuitResult[], c: Circuit, level: Intensity): CircuitResult | undefined {
  const list = results.filter((r) => r.id === c.id && r.level === level && (c.kind !== 'tours' || r.rounds >= c.rounds))
  return list.sort((a, b) => (c.kind === 'tours' ? a.sec - b.sec : b.rounds - a.rounds))[0]
}

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
