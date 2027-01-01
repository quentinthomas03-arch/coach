import { describe, expect, it } from 'vitest'
import { breathDelta, breathDue } from './breath'
import { cagnotteStatus } from './cagnotte'
import { CIRCUITS, movesFor } from './circuits'
import { MOBILITY } from './library'
import { quickPick, type Energy, type Minutes, type Place } from './quickPick'

describe('je fais quoi', () => {
  it('ne propose que des contenus qui existent', () => {
    for (const m of [5, 12, 20, 30] as Minutes[])
      for (const e of ['plat', 'normal', 'forme'] as Energy[])
        for (const p of ['maison', 'bureau', 'hotel'] as Place[]) {
          const { to } = quickPick(m, e, p)
          if (to.startsWith('/routine/')) expect(MOBILITY[to.split('/')[2]]).toBeDefined()
          else if (to.startsWith('/circuits')) expect(CIRCUITS.some((c) => to.includes(`c=${c.id}&`))).toBe(true)
          else expect(['express', '/carte']).toContain(to)
        }
  })
  it('les circuits de déplacement sont sans saut', () => {
    const names = CIRCUITS.filter((c) => c.travel).flatMap((c) => [...movesFor(c, 'doux'), ...movesFor(c, 'normal')]).map((m) => m.name)
    expect(names.length).toBeGreaterThan(0)
    expect(names.join(' ')).not.toMatch(/Burpees|Jumping|Montées de genoux|Mountain/)
  })
})

describe('cagnotte et souffle', () => {
  it('remplit la jauge et estime les jours restants', () => {
    expect(cagnotteStatus({ price: 100, spent: 10 }, 60, 5)).toEqual({ available: 50, pct: 50, reached: false, daysLeft: 10 })
    expect(cagnotteStatus({ price: 40, spent: 0 }, 60, 5).reached).toBe(true)
  })
  it('compare au premier test du même nombre d’étages', () => {
    const r = [
      { date: '2027-01-03', floors: 3, climbSec: 50, recoverySec: 120 },
      { date: '2027-01-10', floors: 3, climbSec: 45, recoverySec: 90 },
    ]
    expect(breathDelta(r)).toEqual({ climbSec: -5, recoverySec: -30 })
    expect(breathDue([], '2027-01-03')).toBe(true)
    expect(breathDue(r, '2027-01-11')).toBe(false)
    expect(breathDue(r, '2027-01-17')).toBe(true)
  })
})
