import { LIBRARY_ROWS } from './libraryData'
import type { Routine } from './routines'

export interface LibraryExercise {
  name: string
  muscle: string
  category: string
  level: number
  sides: boolean
  description: string
}

export const LIBRARY: LibraryExercise[] = LIBRARY_ROWS.map(([name, muscle, category, level, sides, description]) => ({ name, muscle, category, level, sides: !!sides, description }))

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function searchLibrary(opts: { text?: string; muscle?: string; category?: string }): LibraryExercise[] {
  const t = plain(opts.text?.trim() ?? '')
  return LIBRARY.filter((e) => (!opts.muscle || e.muscle === opts.muscle) && (!opts.category || e.category === opts.category) && (!t || plain(e.name).includes(t))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'fr'))
}

function routine(name: string, sec: number, names: string[]): Routine {
  return {
    id: 'mobilite',
    name,
    items: names.map((n) => {
      const e = LIBRARY.find((x) => x.name === n)
      if (!e) throw new Error(`Exercice absent : ${n}`)
      return { name: e.name, description: e.description, sec, sides: e.sides }
    }),
  }
}

/** Routines de souplesse guidées, composées avec les exercices de la bibliothèque. */
export const MOBILITY: Record<string, Routine> = {
  reveil: routine('Réveil articulaire', 30, ['Cercles d’épaules', 'Cercles de bras', 'Le chat', 'Cercles de hanches debout', 'Cercles de genoux', 'Cercles de cheville', 'Mains vers les pieds']),
  'apres-course': routine('Jambes après la course', 35, ['Mollet mains au mur', 'Soléaire et tendon d’Achille', 'Ischios assis', 'Fléchisseurs de hanche à genoux', 'Quadriceps allongé sur le côté', 'Fessier, cheville sur le genou']),
  dos: routine('Dos et nuque (bureau)', 30, ['Nuque sur le côté', 'Haut du dos', 'Coudes en arrière', 'Le chat', 'Posture de l’enfant', 'Genoux à la poitrine']),
  bureau: {
    id: 'mobilite',
    name: 'Pause bureau',
    items: [
      { name: 'Nuque : oui, non, peut-être', description: 'Lentement : menton vers la poitrine, regarde à droite et à gauche, puis incline la tête.', sec: 30 },
      { name: 'Épaules en arrière', description: 'Grands cercles lents vers l’arrière, en soufflant.', sec: 30 },
      { name: 'Ouverture de poitrine', description: 'Mains croisées dans le dos, éloigne-les doucement et regarde devant.', sec: 30 },
      { name: 'Grandir vers le plafond', description: 'Mains croisées au-dessus de la tête, paumes en haut, étire-toi.', sec: 30 },
      { name: 'Rotation du buste debout', description: 'Pieds fixes, tourne doucement les épaules d’un côté puis de l’autre.', sec: 30 },
      { name: 'Assis-debout', description: 'Lève-toi et rassieds-toi sur ta chaise, sans les mains, à ton rythme.', sec: 45 },
      { name: 'Montées sur pointes', description: 'Appui sur le bureau, monte sur la pointe des pieds et redescends lentement.', sec: 45 },
      { name: 'Fléchisseur de hanche debout', description: 'Un pied en arrière, serre la fesse et avance un peu le bassin.', sec: 30, sides: true },
    ],
  },
  soir: routine('Détente du soir', 45, ['Posture de l’enfant', 'Un genou à la poitrine', 'Fessier, genou croisé', 'Ouverture du flanc allongé', 'Genoux à la poitrine']),
}
