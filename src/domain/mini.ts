import { LIBRARY } from './library'
import type { FragileZone, Routine, RoutineItem } from './routines'
import { ZONE_ROUTINE_EXTRAS } from './routines'

/**
 * Deux mini-séances guidées : PRÉVENTION (mollets, chevilles, hanches, après la course)
 * et JUSTE 10 MIN (les jours sans envie). La prévention s'adoucit après une douleur
 * et se corse avec l'habitude (niveaux 1 à 3).
 */
export type MiniId = 'prevention' | 'dix'
export const MINI_TITLE: Record<MiniId, string> = { prevention: 'Prévention coureur', dix: 'Juste 10 min' }

const it = (name: string, description: string, sec: number, sides?: boolean): RoutineItem => ({ name, description, sec, sides })

export const preventionLevel = (timesDone: number, pain: boolean) => (pain ? 0 : Math.min(3, 1 + Math.floor(timesDone / 4)))

export function preventionRoutine(level: number, zones: FragileZone[] = []): Routine {
  const sec = level >= 3 ? 55 : level === 2 ? 45 : 35
  const base =
    level === 0
      ? [
          it('Mollet tenu, deux pieds', 'Monte à mi-hauteur sur la pointe des pieds, mains au mur, et tiens sans bouger. Arrête si ça fait mal.', 30),
          it('Chaise contre le mur, peu fléchie', 'Dos au mur, genoux légèrement pliés, tiens sans forcer.', 30),
          it('Pont fessier', 'Allongé, pieds à plat, monte le bassin et serre les fesses.', 40),
          it('Équilibre sur un pied', 'Sur une jambe, genou souple.', 30, true),
        ]
      : [
          it('Mollets debout, descente lente', 'Monte sur les deux pieds, redescends en 3 secondes. Sur une marche si c’est facile.', sec),
          it('Soléaire genou fléchi', 'Genoux pliés, monte et descends sur la pointe des pieds, lentement.', sec),
          it('Pont fessier', level >= 2 ? 'Sur une jambe, l’autre tendue ; alterne.' : 'Allongé, pieds à plat, monte le bassin et serre les fesses.', sec),
          it('Abduction de hanche', 'Allongé sur le côté, lève la jambe tendue, lentement.', sec - 10, true),
          it('Équilibre sur un pied', level >= 3 ? 'Les yeux fermés, près d’un mur.' : 'Sur une jambe, genou souple.', 30, true),
        ]
  const extras = zones.flatMap((z) => ZONE_ROUTINE_EXTRAS[z]?.warmup ?? []).filter((e) => !base.some((b) => b.name === e.name))
  return { id: 'mobilite', name: level === 0 ? 'Prévention douce' : `Prévention coureur, niveau ${level}`, items: [...base, ...(level ? extras.slice(0, 2) : [])] }
}

export function tenMinutes(day: number): Routine {
  const sets = [
    ['Cercles de bras', 'Le chat', 'Cercles de hanches debout', 'Cercles de genoux'],
    ['Cercles d’épaules', 'Mains vers les pieds', 'Cercles de cheville', 'Le chat'],
  ]
  const warm = sets[day % 2].map((n) => {
    const e = LIBRARY.find((x) => x.name === n)
    return it(n, e?.description ?? '', 30, e?.sides)
  })
  const main = [
    it('Squats', 'Descends comme pour t’asseoir, dos droit, à ton rythme.', 45),
    it('Pompes contre un mur ou un plan de travail', 'Corps gainé, descends lentement.', 45),
    it('Pont fessier', 'Allongé, monte le bassin et serre les fesses.', 45),
    it('Gainage sur les avant-bras', 'Sur les genoux si besoin, respire.', 30),
    it('Marche ou montées de genoux', 'Sur place, sans forcer.', 60),
  ]
  return { id: 'mobilite', name: 'Juste 10 min', items: [...warm, ...main, ...main.slice(0, 3)] }
}
