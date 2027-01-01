import { describe, expect, it } from 'vitest'
import { buildFocusStrength, buildRun, type RunRequest } from './alacarte'
import { toIntervalsText } from './workout'

const base: RunRequest = { choice: 'fractionne', minutes: 50, feeling: 'forme', canRunContinuously: true, hardRecently: false }

describe('course à la carte', () => {
  it('propose le fractionné quand tout va bien et tient dans le temps', () => {
    const p = buildRun(base)
    expect(p.kind).toBe('fractionne')
    expect(p.key).toBe(true)
    expect(p.durationMin).toBeLessThanOrEqual(50)
    expect(() => toIntervalsText(p.workout)).not.toThrow()
  })

  it('pas d’intensité fatigué, après une séance dure ou en reprise', () => {
    expect(buildRun({ ...base, feeling: 'fatigue' }).kind).toBe('recuperation')
    expect(buildRun({ ...base, hardRecently: true }).kind).toBe('endurance')
    expect(buildRun({ ...base, canRunContinuously: false }).kind).toBe('marche-course')
  })

  it('la marche-course suit le niveau de reprise et le temps', () => {
    for (const repriseLevel of [1, 4, 6, 9])
      for (const minutes of [30, 40, 70]) {
        const p = buildRun({ ...base, choice: 'footing', canRunContinuously: false, repriseLevel, minutes })
        expect(p.durationMin).toBeLessThanOrEqual(minutes + 3)
      }
    const run = (l: number) => buildRun({ ...base, choice: 'footing', canRunContinuously: false, repriseLevel: l }).workout
    expect(toIntervalsText(run(4))).not.toBe(toIntervalsText(run(1)))
  })

  it('séance trop courte : footing', () => {
    expect(buildRun({ ...base, choice: 'seuil', minutes: 30 }).kind).toBe('endurance')
  })

  it('tient dans le temps pour chaque type', () => {
    for (const choice of ['footing', 'fractionne', 'seuil', 'cotes', 'recuperation'] as const)
      for (const minutes of [40, 50, 60, 75]) expect(buildRun({ ...base, choice, minutes }).durationMin).toBeLessThanOrEqual(minutes + 1)
  })
})

describe('renfo ciblé', () => {
  it('cible la qualité choisie et respecte la durée', () => {
    const s = buildFocusStrength({ focus: 'mollets', minutes: 12, level: 2, feeling: 'normal', equipment: [] })
    expect(s.items.map((i) => i.exerciseId)).toContain('mollets-sol')
    expect(new Set(s.items.map((i) => i.exerciseId)).size).toBe(s.items.length)
    expect(s.durationMin).toBeLessThanOrEqual(12)
  })
})
