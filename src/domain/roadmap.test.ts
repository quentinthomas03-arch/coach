import { describe, expect, it } from 'vitest'
import { currentChallenge } from './challenge'
import { nextLevel } from './reprise'
import { abilityFromTest, weeksLeft } from './roadmap'

const w = (sessions: number, minutes = 0, renfo = 0, pain = false) => ({ sessions, minutes, renfo, pain })

describe('route vers 30 min', () => {
  it('place selon le test', () => {
    expect(abilityFromTest(30, 4)).toBe('plus-30')
    expect(abilityFromTest(30, 7)).toBe('20-30')
    expect(abilityFromTest(12, 5)).toBe('10-20')
    expect(weeksLeft(9)).toBe(2)
  })
  it('saute un niveau quand la semaine est très facile', () => {
    expect(nextLevel(3, { planned: 3, done: 3, avgRpe: 3, pain: false })).toMatchObject({ level: 5, change: 'monte' })
  })
})

describe('défi évolutif', () => {
  it('durcit après un succès et s’allège après un raté', () => {
    expect(currentChallenge([w(0)])).toMatchObject({ kind: 'sessions', tier: 1, target: 2 })
    expect(currentChallenge([w(2), w(0, 30)])).toMatchObject({ kind: 'minutes', tier: 2, target: 90, success: false })
    expect(currentChallenge([w(2), w(0, 10), w(0)])).toMatchObject({ kind: 'renfo', tier: 1 })
  })
})
