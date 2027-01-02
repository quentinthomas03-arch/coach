import { describe, expect, it } from 'vitest'
import { repriseWorkout } from './reprise'
import { withRoutines } from './routines'
import { adjustPaces, DEFAULT_PREFS } from './sessionPrefs'
import { applyPaces } from './sessionPaces'
import { watchText } from './watch'

describe('séance envoyée à la montre', () => {
  it('a trois phases, chacune avec une allure', () => {
    const paces = adjustPaces(undefined, { ...DEFAULT_PREFS, easyPace: 420 })
    const text = watchText(withRoutines(applyPaces(repriseWorkout(1), paces)))
    expect(text).toContain('Warmup\n- Échauffement 5m 9:00-12:00/km Pace')
    expect(text).toContain('8x\n- Course facile 1m 6:50-7:10/km Pace')
    expect(text).toContain('Cooldown\n- Récupération 5m 9:00-12:00/km Pace')
    expect(text).not.toMatch(/guidé/)
  })
})
