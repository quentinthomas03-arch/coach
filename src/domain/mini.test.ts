import { describe, expect, it } from 'vitest'
import { changeLine, progressLines } from './insights.week'
import { preventionLevel, preventionRoutine, tenMinutes } from './mini'
import { routineSec } from './routines'

describe('mini-séances', () => {
  it('la prévention s’adapte à l’habitude et à la douleur', () => {
    expect(preventionLevel(0, false)).toBe(1)
    expect(preventionLevel(9, false)).toBe(3)
    expect(preventionLevel(9, true)).toBe(0)
    expect(routineSec(preventionRoutine(1)) / 60).toBeGreaterThan(4)
    expect(routineSec(preventionRoutine(3)) / 60).toBeLessThan(11)
  })
  it('juste 10 min dure environ 10 minutes', () => {
    const min = routineSec(tenMinutes(0)) / 60
    expect(min).toBeGreaterThan(8)
    expect(min).toBeLessThan(12)
  })
  it('bilan : progrès et suite', () => {
    expect(progressLines({ minutes: 90, sessions: 3 }, { minutes: 60, sessions: 2 })).toHaveLength(2)
    expect(changeLine(100, 120)).toContain('monte')
    expect(changeLine(100, 102)).toContain('stable')
  })
})
