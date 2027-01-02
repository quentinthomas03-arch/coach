import { STRETCH_LABEL, WARMUP_LABEL } from './routines'
import { toIntervalsText, type Block, type Workout } from './workout'

/**
 * CE QUI PART SUR LA MONTRE : trois phases nettes, comme Kiprun.
 * Échauffement (une étape, avec son allure), séance, récupération (une étape, avec son allure).
 * La mobilité et les étirements guidés restent dans l'appli : sur la montre ils
 * ajoutaient des étapes sans allure.
 */
export function watchWorkout(w: Workout): Workout {
  const blocks: Block[] = []
  for (const b of w.blocks) {
    const steps = b.steps.filter((s) => s.label !== WARMUP_LABEL && s.label !== STRETCH_LABEL)
    if (!steps.length) continue
    if (b.role === 'main' || (b.repeat && b.repeat > 1)) {
      blocks.push({ ...b, steps })
      continue
    }
    const label = b.role === 'warmup' ? 'Échauffement' : 'Récupération'
    const timed = steps.every((s) => s.durationSec != null)
    const main = steps[steps.length - 1]
    blocks.push({ ...b, steps: timed ? [{ label, durationSec: steps.reduce((a, s) => a + s.durationSec!, 0), target: main.target }] : steps.map((s) => ({ ...s, label })) })
  }
  return { blocks }
}

export const watchText = (w: Workout) => toIntervalsText(watchWorkout(w))
